'use client'

/**
 * Thorkel i vilken båt som helst (förslag 2026-12-30): ingen linje och ingen
 * tidtabell. Telefonens läge och kurs avgör vad han berättar och åt vilket håll
 * man ska titta. För egna båtar, hyrbåtar, båttaxi och guidade turer.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import { useDragbartArk } from '@/app/planera/[id]/dragbartArk'
import Flikar from '../Flikar'
import { LANGD_KM, SPRAK, type Klipp, type Sprak } from '../data'
import { ord, avstand, egenKurs, type KursMinne, iNarheten, kannetecken, mjukKurs, mjukPlats, skrift, vykortUrl } from '../linje'
import Klockval from '../Klockval'
import { egenBerattelse, EGNA_PLATSER, linjeFor } from './berattelse'
import { las, tyst, vack } from '../rost'
import { Laddar, PausIkon, PlayIkon } from '../ikoner'
import { OB_CSS } from '../stil'
import { SerDen, useStamplar } from '../Stamplar'

const OmbordKarta = dynamic(() => import('../OmbordKarta'), { ssr: false, loading: () => <Laddar /> })

const PLATSER = EGNA_PLATSER
/** Längre bort än så här från närmaste plats säger han att han inte kan trakten, i kilometer. */
const FOR_LANGT_KM = 12
/** Provturen: kilometer i sekunden när Thorkel är tyst, och när han berättar. */
const FART = 0.22, LUGN_FART = 0.008

type Lage = { lat: number; lng: number; kurs: number }
type Nu = { klipp: Klipp; sida: 'h' | 'v'; rader: string[] }

const langt = (km: number, sprak: Sprak) => (km < 0.95 ? `${Math.round(km * 10) * 100} m` : `${sprak === 'en' ? km.toFixed(1) : km.toFixed(1).replace('.', ',')} km`)
const sidan = (l: Lage, k: Klipp): 'h' | 'v' => (Math.sin(avstand(l.lat, l.lng, k.lat!, k.lng!).kurs - l.kurs) >= 0 ? 'h' : 'v')

const T = {
  sv: { titel: 'Thorkel i din egen båt', under: 'Ingen linje, ingen tidtabell', hoger: 'Till höger', vanster: 'Till vänster', tyst: 'Tyst en stund', letar: 'Letar efter båten', narmast: 'Närmast', dela: 'Telefonen måste få dela sin position',
    vad: 'Han märker var du är, åt vilket håll du åker och vilken sida du ska titta på.', prov: 'Åk en påhittad tur', nu: 'Jag sitter i båten nu', platser: 'platser längs lederna till Vaxholm, Sandhamn och Vrångö',
    fin: 'Navigera efter sjökortet, inte efter den här kartan. Din position stannar i telefonen. Thorkels röst är gjord med AI.', fel: 'Telefonen delar inte sin position. Slå på platstjänster för webbläsaren, eller prova den påhittade turen.', vantar: 'Thorkel säger till när det finns något att titta på.',
    langt: 'Här kan inte Thorkel trakten än. Han vaknar när du kommer närmare.', paus: 'Pausa', spela: 'Fortsätt', nara: 'Närmast dig', hord: 'Hörd', foton: 'Foton', tillbaka: 'Till Thorkel ombord', avsluta: 'Avsluta', folj: 'Följ båten', allt: 'Visa allt', karta: 'Visa hela kartan', visa: 'Visa Thorkel' },
  en: { titel: 'Thorkel in your own boat', under: 'No route, no timetable', hoger: 'On your right', vanster: 'On your left', tyst: 'Quiet for a while', letar: 'Looking for the boat', narmast: 'Nearest', dela: 'The phone needs to share its position',
    vad: 'He knows where you are, which way you are going and which side to look at.', prov: 'Take a made up trip', nu: 'I am in the boat now', platser: 'places along the routes to Vaxholm, Sandhamn and Vrångö',
    fin: 'Navigate by the sea chart, not by this map. Your position stays on the phone. Thorkel has an AI voice.', fel: 'The phone does not share its position. Turn on location services for the browser, or take the made up trip.', vantar: 'Thorkel tells you when there is something to look at.',
    langt: 'Thorkel does not know these waters yet. He wakes up when you come closer.', paus: 'Pause', spela: 'Resume', nara: 'Near you', hord: 'Heard', foton: 'Photos', tillbaka: 'Back to Thorkel on board', avsluta: 'End', folj: 'Follow the boat', allt: 'Show all', karta: 'Show the whole map', visa: 'Show Thorkel' },
  de: { titel: 'Thorkel in deinem eigenen Boot', under: 'Keine Linie, kein Fahrplan', hoger: 'Rechts', vanster: 'Links', tyst: 'Eine Weile still', letar: 'Sucht das Boot', narmast: 'Am nächsten', dela: 'Das Telefon muss seinen Standort teilen',
    vad: 'Er merkt, wo du bist, wohin du fährst und auf welche Seite du schauen musst.', prov: 'Eine ausgedachte Fahrt machen', nu: 'Ich sitze jetzt im Boot', platser: 'Orte entlang der Strecken nach Vaxholm, Sandhamn und Vrångö',
    fin: 'Navigiere nach der Seekarte, nicht nach dieser Karte. Dein Standort bleibt im Telefon. Thorkels Stimme ist mit KI gemacht.', fel: 'Das Telefon teilt seinen Standort nicht. Schalte die Ortung für den Browser ein oder mach die ausgedachte Fahrt.', vantar: 'Thorkel sagt Bescheid, wenn es etwas zu sehen gibt.',
    langt: 'Hier kennt sich Thorkel noch nicht aus. Er wacht auf, wenn du näher kommst.', paus: 'Pause', spela: 'Weiter', nara: 'In deiner Nähe', hord: 'Gehört', foton: 'Fotos', tillbaka: 'Zurück zu Thorkel an Bord', avsluta: 'Beenden', folj: 'Dem Boot folgen', allt: 'Alles zeigen', karta: 'Ganze Karte zeigen', visa: 'Thorkel zeigen' },
} as const

export default function EgenVy() {
  const [sprak, setSprak] = useState<Sprak>('sv')
  useEffect(() => { const s = new URLSearchParams(window.location.search).get('s'); setSprak(SPRAK.find(([x]) => x === s)?.[0] ?? 'sv') }, [])
  const t = T[sprak], namn = (k: Klipp) => ord(k.namn, sprak)
  const [satt, setSatt] = useState<'av' | 'prov' | 'gps'>('av')
  const [kor, setKor] = useState(false)
  const [lage, setLage] = useState<Lage | null>(null)
  const [nu, setNu] = useState<Nu | null>(null)
  const [mening, setMening] = useState(0)
  const [horda, setHorda] = useState<string[]>([])
  const [senaste, setSenaste] = useState<Klipp | null>(null)
  const [fel, setFel] = useState(false)
  const [folj, setFolj] = useState(0)
  const { har: stamplar, ge } = useStamplar()
  const m = useRef({ horda: new Set<string>(), pratar: false, kor: false })
  const arkRef = useRef<HTMLDivElement>(null)
  const titelRef = useRef<HTMLDivElement>(null)
  const { lage: arkLage, satt: sattArk, tackt } = useDragbartArk(arkRef, titelRef)

  const sattKor = (v: boolean) => { m.current.kor = v; setKor(v) }
  const beratta = useCallback((klipp: Klipp, sida: 'h' | 'v', klocka: boolean) => {
    const { rader, nyckel, hopp } = egenBerattelse(klipp, sida, sprak)
    m.current.horda.add(klipp.id)
    m.current.pratar = true
    setHorda([...m.current.horda])
    setNu({ klipp, sida, rader }); setSenaste(klipp); setMening(0)
    las({ nyckel, rader, hopp, sprak, ljud: true, klocka, vidMening: setMening, klar: () => { m.current.pratar = false; setNu(null) }, stoppad: () => { m.current.pratar = false; m.current.kor = false; setNu(null); setKor(false) } })
  }, [sprak])
  const flytta = useCallback((l: Lage) => {
    setLage(l)
    if (!m.current.kor || m.current.pratar) return
    const n = iNarheten(l.lat, l.lng, l.kurs, m.current.horda, PLATSER)
    if (n) beratta(n.klipp, n.sida, true)
  }, [beratta])
  useEffect(() => tyst, [])

  const borja = (s: 'prov' | 'gps') => {
    vack('/ombord/sv/hej-ut.mp3')
    m.current.horda = new Set()
    setHorda([]); setSenaste(null); setFel(false); setLage(null); setSatt(s); sattKor(true); setFolj(n => n + 1); sattArk('start')
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }
  const sluta = useCallback(() => {
    tyst()
    m.current.pratar = false
    m.current.kor = false
    setNu(null); setKor(false); setSatt('av'); setLage(null); setFolj(n => n + 1)
  }, [])
  const paus = () => {
    if (kor && nu) {
      // En avbruten historia får berättas igen.
      m.current.horda.delete(nu.klipp.id)
      setHorda([...m.current.horda])
      tyst()
      m.current.pratar = false
      setNu(null)
    }
    sattKor(!kor)
  }

  // Provturen: en båt på väg in från Vaxholm. Den vet inget om linjen, bara var den är och vart den är på väg.
  useEffect(() => {
    if (satt !== 'prov') return
    let km = LANGD_KM - 0.6, raf = 0, sen = performance.now(), visad = 0
    const steg = (t: number) => {
      raf = requestAnimationFrame(steg)
      const dt = Math.min(0.1, Math.max(0, (t - sen) / 1000))
      sen = t
      if (!m.current.kor) return
      km -= dt * (m.current.pratar ? LUGN_FART : FART)
      if (km <= 0.7) { sluta(); return }
      if (t - visad < 90) return
      visad = t
      const [lat, lng] = mjukPlats(km)
      flytta({ lat, lng, kurs: mjukKurs(km) + Math.PI })
    }
    raf = requestAnimationFrame(steg)
    return () => cancelAnimationFrame(raf)
  }, [satt, flytta, sluta])

  useEffect(() => {
    if (satt !== 'gps') return
    if (!('geolocation' in navigator)) { setFel(true); return }
    const minne: KursMinne = { fran: null, kurs: null }
    const id = navigator.geolocation.watchPosition(p => {
      const { latitude: lat, longitude: lng } = p.coords, kurs = egenKurs(minne, p.coords)
      setFel(false)
      // Utan kurs vet vi inte vad som är höger. Då väntar han hellre än att peka fel.
      if (kurs === null) setLage({ lat, lng, kurs: 0 })
      else flytta({ lat, lng, kurs })
    }, () => setFel(true), { enableHighAccuracy: true, maximumAge: 4000 })
    return () => navigator.geolocation.clearWatch(id)
  }, [satt, flytta])

  useEffect(() => {
    if (satt === 'av' || !('wakeLock' in navigator)) return
    let vaken: WakeLockSentinel | null = null, borta = false
    const be = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock.request('screen').then(l => { if (borta) void l.release(); else vaken = l }).catch(() => {})
    }
    be()
    document.addEventListener('visibilitychange', be)
    return () => { borta = true; document.removeEventListener('visibilitychange', be); void vaken?.release().catch(() => {}) }
  }, [satt])

  const nara = useMemo(() => (lage
    ? PLATSER.map(k => ({ k, km: avstand(lage.lat, lage.lng, k.lat!, k.lng!).km })).sort((a, b) => a.km - b.km).slice(0, 5)
    : []), [lage])
  const synlig = nu?.klipp ?? senaste
  const foto = nu?.klipp.foto

  return (
    <div className="ob" lang={sprak}>
      <style>{OB_CSS}</style>
      <div className="ob-grid under-klockan">
        <div className="ob-karta" style={tackt === null ? undefined : { '--lyft': `${tackt}px` } as CSSProperties}>
          <div className="ob-kartyta">
            <OmbordKarta sprak={sprak} bat={null} egen={lage} tackt={tackt ?? 0} luftTopp={foto ? 96 : 60} luftHoger={foto && window.innerWidth < 900 ? 104 : 0}
              nalar={PLATSER.map(k => ({
                id: k.id, namn: namn(k), lat: k.lat!, lng: k.lng!, liten: k.liten,
                lage: k.id === nu?.klipp.id ? 'nu' as const : horda.includes(k.id) ? 'klar' as const : 'vantar' as const,
              }))}
              vy={lage ? { typ: 'plats', lat: lage.lat, lng: lage.lng, sida: nu?.sida, zoom: 12.4 } : { typ: 'allt' }}
              onNal={id => { const k = PLATSER.find(x => x.id === id); if (k && lage) beratta(k, sidan(lage, k), false) }}
              folj={folj} foljText={lage ? t.folj : t.allt} etikett={t.titel} />
          </div>
          <div className="ob-glas">
            {satt === 'av'
              ? <Link href={`/ombord?s=${sprak}`} prefetch={false} className="ob-rund" aria-label={t.tillbaka}><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>
              : <button type="button" className="ob-rund" aria-label={t.avsluta} onClick={sluta}><Icon name="x" size={18} stroke={2.4} /></button>}
            <Flikar vald="ombord" />
          </div>
          {foto && nu && (
            <figure className="ob-vykort" key={nu.klipp.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vykortUrl(foto.url)} alt="" />
              <figcaption>{namn(nu.klipp)}</figcaption>
            </figure>
          )}
        </div>

        <div className="ob-ark" ref={arkRef} data-lage={arkLage} onClick={arkLage === 'karta' ? () => sattArk('start') : undefined}>
          <button type="button" className="ob-handtag" aria-label={arkLage === 'karta' ? t.visa : t.karta}
            onClick={e => { e.stopPropagation(); window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); sattArk(arkLage === 'karta' ? 'start' : 'karta') }} />
          <div className="ob-topp" ref={titelRef}>
            <span className={nu && kor ? 'ob-figur ob-pratar' : 'ob-figur'}><ThorkelAvatar size={60} talking={!!nu && kor} priority /><span aria-hidden><i /><i /><i /><i /></span></span>
            {satt === 'av'
              ? <div><h1>{t.titel}</h1><p className="ob-under">{t.under}</p></div>
              : nu
                ? <div><h1>{namn(nu.klipp)}</h1><p className="ob-under"><b>{nu.sida === 'h' ? t.hoger : t.vanster}.</b> {kannetecken(nu.klipp, sprak, linjeFor(nu.klipp))}</p></div>
                : <div><h1>{lage ? t.tyst : t.letar}</h1><p className="ob-under">{nara[0] ? `${t.narmast}: ${namn(nara[0].k)}, ${langt(nara[0].km, sprak)}` : t.dela}</p></div>}
          </div>
          <div className="ob-innehall">
            {satt === 'av' ? (
              <>
                <p className="ob-text">{t.vad}</p>
                <button type="button" className="ob-start" onClick={() => borja('prov')}><PlayIkon />{t.prov}</button>
                <button type="button" className="ob-start ob-start-ljus" onClick={() => borja('gps')}><Icon name="navigation" size={18} stroke={2.2} linje />{t.nu}</button>
                {sprak === 'sv' && <Link href="/ombord/turer" prefetch={false} className="ob-lank">Guidade turer med lokala skeppare<Icon name="arrowRight" size={16} stroke={2.4} /></Link>}
                <p className="ob-fin">{PLATSER.length} {t.platser}. {t.fin}</p>
              </>
            ) : (
              <>
                <p className="ob-text" aria-live={nu ? 'off' : 'polite'}>
                  <span key={nu ? `${nu.klipp.id}${mening}` : fel ? 'fel' : 'tyst'}>
                    {nu ? skrift(nu.rader[mening] ?? '', sprak) : fel ? t.fel : (nara[0]?.km ?? 0) > FOR_LANGT_KM ? t.langt : t.vantar}
                  </span>
                </p>
                <div className="ob-strack" aria-hidden>{(nu ? nu.rader : ['']).map((_, i) => <i key={i} className={nu && i <= mening ? 'pa' : undefined} />)}</div>
                <div className="ob-knappar">
                  <button type="button" className="ob-play" onClick={paus}>{kor ? <PausIkon /> : <PlayIkon />}{kor ? t.paus : t.spela}</button>
                </div>
                {synlig && <SerDen key={synlig.id} klipp={synlig} sprak={sprak} har={stamplar.includes(synlig.id)} ge={ge} />}
                <Klockval sprak={sprak} tyst={!!nu} />
                {lage && nara.length > 0 && (
                  <>
                    <h2>{t.nara}</h2>
                    <ul className="ob-lista">
                      {nara.map(({ k, km }) => (
                        <li key={k.id}>
                          <button type="button" className="ob-rad" onClick={() => beratta(k, sidan(lage, k), false)}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={k.foto?.url.replace('/1280px-', '/330px-')} alt="" loading="lazy" />
                            <span className="ob-rad-namn">{namn(k)}<small>{horda.includes(k.id) ? t.hord : langt(km, sprak)}</small></span>
                            <Icon name="chevronRight" size={18} stroke={2.2} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            )}
            <p className="ob-fin">{t.foton}: {PLATSER.map((k, i) => k.foto && (
              <span key={k.id}>{i > 0 && ', '}<a href={k.foto.kalla} target="_blank" rel="noopener noreferrer">{namn(k)}</a> {k.foto.fotograf} ({k.foto.licens})</span>
            ))}.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
