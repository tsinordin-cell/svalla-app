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
import { KLIPP, LANGD_KM, type Klipp } from '../data'
import { avstand, hallFor, iNarheten, kannetecken, meningar, mjukKurs, mjukPlats, NARA_KM, skrift, vykortUrl } from '../linje'
import Klockval from '../Klockval'
import { las, tyst, vack } from '../rost'
import { Laddar, PausIkon, PlayIkon } from '../ikoner'
import { OB_CSS } from '../stil'
import { SerDen, useStamplar } from '../Stamplar'

const OmbordKarta = dynamic(() => import('../OmbordKarta'), { ssr: false, loading: () => <Laddar /> })

const PLATSER = KLIPP.filter(k => k.lat !== undefined)
/** Provturen: kilometer i sekunden när Thorkel är tyst, och när han berättar. */
const FART = 0.22, LUGN_FART = 0.008
/** Så långt ska båten ha flyttat sig innan kursen räknas, i kilometer. */
const KURS_EFTER = 0.03

type Lage = { lat: number; lng: number; kurs: number }
type Nu = { klipp: Klipp; sida: 'h' | 'v'; rader: string[] }

const langt = (km: number) => (km < 0.95 ? `${Math.round(km * 10) * 100} m` : `${km.toFixed(1).replace('.', ',')} km`)
const sidan = (l: Lage, k: Klipp): 'h' | 'v' => (Math.sin(avstand(l.lat, l.lng, k.lat!, k.lng!).kurs - l.kurs) >= 0 ? 'h' : 'v')

/** Texten för en egen båt: inget "Välkommen till Vaxholm" och ingen ledtråd till en gåta man inte har fått. */
function manus(k: Klipp, sida: 'h' | 'v'): { rader: string[]; nyckel: string } {
  const hall = hallFor(k, sida)
  const rader = meningar({ ...k, sv: k.svhem ?? k.sv }, 'sv', hall)
  if (k.id === 'blockhus') return { rader: rader.slice(0, -1), nyckel: `sv-blockhusegen-${hall}` }
  if (k.id === 'vaxholm' && hall === 'hem') return { rader, nyckel: 'sv-vaxholmegen-hem' }
  return { rader, nyckel: k.svhem && hall === 'ut' ? '' : `sv-${k.id}-${hall}` }
}

export default function EgenVy() {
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
    const { rader, nyckel } = manus(klipp, sida)
    m.current.horda.add(klipp.id)
    m.current.pratar = true
    setHorda([...m.current.horda])
    setNu({ klipp, sida, rader }); setSenaste(klipp); setMening(0)
    las({ nyckel, rader, sprak: 'sv', ljud: true, klocka, vidMening: setMening, klar: () => { m.current.pratar = false; setNu(null) }, stoppad: () => { m.current.pratar = false; m.current.kor = false; setNu(null); setKor(false) } })
  }, [])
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
    let fran: { lat: number; lng: number } | null = null, kurs: number | null = null
    const id = navigator.geolocation.watchPosition(p => {
      const { latitude: lat, longitude: lng } = p.coords
      setFel(false)
      fran ??= { lat, lng }
      const a = avstand(fran.lat, fran.lng, lat, lng)
      if (a.km > KURS_EFTER) { kurs = a.kurs; fran = { lat, lng } }
      // Utan kurs vet vi inte vad som är höger. Då väntar han hellre än att peka fel.
      if (kurs === null) setLage({ lat, lng, kurs: 0 })
      else flytta({ lat, lng, kurs })
    }, () => setFel(true), { enableHighAccuracy: true, maximumAge: 4000 })
    return () => navigator.geolocation.clearWatch(id)
  }, [satt, flytta])

  useEffect(() => {
    if (satt === 'av' || !('wakeLock' in navigator)) return
    let vaken: WakeLockSentinel | null = null, borta = false
    navigator.wakeLock.request('screen').then(l => { if (borta) void l.release(); else vaken = l }).catch(() => {})
    return () => { borta = true; void vaken?.release().catch(() => {}) }
  }, [satt])

  const nara = useMemo(() => (lage
    ? PLATSER.map(k => ({ k, km: avstand(lage.lat, lage.lng, k.lat!, k.lng!).km })).sort((a, b) => a.km - b.km).slice(0, 5)
    : []), [lage])
  const synlig = nu?.klipp ?? senaste
  const foto = nu?.klipp.foto

  return (
    <div className="ob">
      <style>{OB_CSS}</style>
      <div className="ob-grid under-klockan">
        <div className="ob-karta" style={tackt === null ? undefined : { '--lyft': `${tackt}px` } as CSSProperties}>
          <div className="ob-kartyta">
            <OmbordKarta bat={null} egen={lage} tackt={tackt ?? 0} luftTopp={foto ? 96 : 60} luftHoger={foto && window.innerWidth < 900 ? 104 : 0}
              nalar={PLATSER.map(k => ({
                id: k.id, namn: k.namn.sv, lat: k.lat!, lng: k.lng!, liten: k.liten,
                lage: k.id === nu?.klipp.id ? 'nu' as const : horda.includes(k.id) ? 'klar' as const : 'vantar' as const,
              }))}
              vy={lage ? { typ: 'plats', lat: lage.lat, lng: lage.lng, sida: nu?.sida, zoom: 12.4 } : { typ: 'allt' }}
              onNal={id => { const k = PLATSER.find(x => x.id === id); if (k && lage) beratta(k, sidan(lage, k), false) }}
              folj={folj} foljText={lage ? 'Följ båten' : 'Visa allt'} etikett="Karta med båten och platserna Thorkel berättar om" />
          </div>
          <div className="ob-glas">
            {satt === 'av'
              ? <Link href="/ombord" prefetch={false} className="ob-rund" aria-label="Till Thorkel ombord"><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>
              : <button type="button" className="ob-rund" aria-label="Avsluta" onClick={sluta}><Icon name="x" size={18} stroke={2.4} /></button>}
            <Flikar vald="ombord" />
          </div>
          {foto && nu && (
            <figure className="ob-vykort" key={nu.klipp.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vykortUrl(foto.url)} alt="" />
              <figcaption>{nu.klipp.namn.sv}</figcaption>
            </figure>
          )}
        </div>

        <div className="ob-ark" ref={arkRef} data-lage={arkLage} onClick={arkLage === 'karta' ? () => sattArk('start') : undefined}>
          <button type="button" className="ob-handtag" aria-label={arkLage === 'karta' ? 'Visa Thorkel' : 'Visa hela kartan'}
            onClick={e => { e.stopPropagation(); window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); sattArk(arkLage === 'karta' ? 'start' : 'karta') }} />
          <div className="ob-topp" ref={titelRef}>
            <span className={nu && kor ? 'ob-figur ob-pratar' : 'ob-figur'}><ThorkelAvatar size={60} talking={!!nu && kor} priority /><span aria-hidden><i /><i /><i /><i /></span></span>
            {satt === 'av'
              ? <div><h1>Thorkel i din egen båt</h1><p className="ob-under">Ingen linje, ingen tidtabell</p></div>
              : nu
                ? <div><h1>{nu.klipp.namn.sv}</h1><p className="ob-under"><b>{nu.sida === 'h' ? 'Till höger' : 'Till vänster'}.</b> {kannetecken(nu.klipp, 'sv')}</p></div>
                : <div><h1>{lage ? 'Tyst en stund' : 'Letar efter båten'}</h1><p className="ob-under">{nara[0] ? `Närmast: ${nara[0].k.namn.sv}, ${langt(nara[0].km)}` : 'Telefonen måste få dela sin position'}</p></div>}
          </div>
          <div className="ob-innehall">
            {satt === 'av' ? (
              <>
                <p className="ob-text">Han märker var du är, åt vilket håll du åker och vilken sida du ska titta på. För egna båtar, hyrbåtar, båttaxi och guidade turer.</p>
                <button type="button" className="ob-start" onClick={() => borja('prov')}><PlayIkon />Åk en påhittad tur</button>
                <button type="button" className="ob-start ob-start-ljus" onClick={() => borja('gps')}><Icon name="navigation" size={18} stroke={2.2} linje />Jag sitter i båten nu</button>
                <Link href="/ombord/turer" prefetch={false} className="ob-lank">Guidade turer med lokala skeppare<Icon name="arrowRight" size={16} stroke={2.4} /></Link>
                <p className="ob-fin">Förslag från Svalla. Thorkel börjar när du är närmare än {Math.round(NARA_KM * 1000)} meter och platsen inte ligger bakom dig. Än så länge finns {PLATSER.length} platser mellan Strömkajen och Vaxholm. Navigera efter sjökortet, inte efter den här kartan. Din position stannar i telefonen.</p>
              </>
            ) : (
              <>
                <p className="ob-text" aria-live={nu ? 'off' : 'polite'}>
                  <span key={nu ? `${nu.klipp.id}${mening}` : fel ? 'fel' : 'tyst'}>
                    {nu ? skrift(nu.rader[mening] ?? '', 'sv') : fel ? 'Telefonen delar inte sin position. Slå på platstjänster för webbläsaren, eller prova den påhittade turen.' : 'Thorkel säger till när det finns något att titta på.'}
                  </span>
                </p>
                <div className="ob-strack" aria-hidden>{(nu ? nu.rader : ['']).map((_, i) => <i key={i} className={nu && i <= mening ? 'pa' : undefined} />)}</div>
                <div className="ob-knappar">
                  <button type="button" className="ob-play" onClick={paus}>{kor ? <PausIkon /> : <PlayIkon />}{kor ? 'Pausa' : 'Fortsätt'}</button>
                </div>
                {synlig && <SerDen key={synlig.id} klipp={synlig} sprak="sv" har={stamplar.includes(synlig.id)} ge={ge} />}
                <Klockval tyst={!!nu} />
                {lage && nara.length > 0 && (
                  <>
                    <h2>Närmast dig</h2>
                    <ul className="ob-lista">
                      {nara.map(({ k, km }) => (
                        <li key={k.id}>
                          <button type="button" className="ob-rad" onClick={() => beratta(k, sidan(lage, k), false)}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={k.foto?.url.replace('/1280px-', '/330px-')} alt="" loading="lazy" />
                            <span className="ob-rad-namn">{k.namn.sv}<small>{horda.includes(k.id) ? 'Hörd' : langt(km)}</small></span>
                            <Icon name="chevronRight" size={18} stroke={2.2} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            )}
            <p className="ob-fin">Foton: {PLATSER.map((k, i) => k.foto && (
              <span key={k.id}>{i > 0 && ', '}<a href={k.foto.kalla} target="_blank" rel="noopener noreferrer">{k.namn.sv}</a> {k.foto.fotograf} ({k.foto.licens})</span>
            ))}.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
