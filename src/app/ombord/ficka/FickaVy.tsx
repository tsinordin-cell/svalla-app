'use client'

/**
 * Thorkel med telefonen i fickan, för alla turer (2026-12-31). Hela turen är ett enda ljud som telefonen syr ihop
 * och sparar före avgång. Klockan styr. Positionen rättar tiden, men bara när skärmen är tänd: släckt får sidan ingen.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import { trackEvent } from '@/lib/analytics'
import { SPRAK, type Riktning, type Sprak, type Tur } from '../data'
import { LANGT_BORT_KM, meningar, minutVid, motLinjen, omTid, ord, rimligt, skrift, storText } from '../linje'
import { LJUD, linjeMed } from '../linjer'
import { ljudnyckel, type Linje } from '../linjetyp'
import { PausIkon, PlayIkon } from '../ikoner'
import { klockanPa } from '../rost'
import { OB_CSS } from '../stil'
import { hamtaSpar, type Spar } from './lager'
import { delar, efterAvbrott, rattaTill, SLARV } from './spar'
import { monster } from './sy'
import { sparaSidan } from './utannat'

const MINNE = 'ob-ficka'
/** Stod ljudet still så här länge utan att någon tryckte på paus räknas det som ett avbrott, i sekunder. */
const STILLA = 5

type Val = { l: Linje; r: Riktning; t: Tur; s: Sprak; barn: boolean; ringer: boolean }
const nyckelFor = (v: Val) => ['v1', v.l.id, v.r, v.t, v.s, v.barn ? 'barn' : 'vuxna', v.ringer ? 'klocka' : 'utan'].join('-')
/** Samma ord i adressen som när man lyssnar ihop. */
function lasVal(sok: string): Val {
  let q = new URLSearchParams(sok)
  // Öppnas sidan utan val mitt i en tur gäller den turen.
  if (!q.has('l')) try {
    const [nar, vilken] = (localStorage.getItem(MINNE) ?? '').split(' '), [, id, h, t, s, b] = (vilken ?? '').split('-')
    if (id && Date.now() - Number(nar) < 2 * 3_600_000) q = new URLSearchParams({ l: id, h: h!, t: t!, s: s!, b: b === 'barn' ? '1' : '' })
  } catch { /* privat läge */ }
  const l = linjeMed(q.get('l')), s = SPRAK.find(([x]) => x === q.get('s'))?.[0] ?? 'sv', sprak = l.sprak.includes(s) ? s : 'sv'
  return { l, r: q.get('h') === 'hem' ? 'hem' : 'ut', t: l.turer.find(x => x === q.get('t')) ?? l.turer[0], s: sprak, barn: q.get('b') === '1' && l.barn.includes(sprak), ringer: klockanPa() }
}

const klocka = (sek: number) => `${Math.floor(sek / 60)}:${String(Math.floor(sek % 60)).padStart(2, '0')}`
const tid = (sek: number) => (sek < 60 ? `${Math.round(sek)} s` : `${Math.round(sek / 60)} min`)

const T = {
  sv: {
    titel: 'Thorkel i fickan', tillbaka: 'Till Thorkel ombord', hur: 'Spara turen i telefonen. Tryck när båten lägger ut, lås telefonen och lägg den i fickan. Thorkel säger till när det finns något att titta på.',
    stangdes: 'Sidan stängdes mitt i turen.', fortsatt: 'Fortsätt där båten är', nu: 'Vi lägger ut nu', spara: 'Spara turen i telefonen', sparar: 'Sparar', klart: 'Klart, du behöver inget nät', av: 'av',
    framme: 'Framme', harnast: 'Härnäst', las: 'Du kan låsa telefonen.', tack: 'Tack för sällskapet!', paus: 'Pausa', ratta: 'Rätta tiden efter var jag är',
    gps: { letar: 'Letar efter båten.', med: 'Tiden följer båten när skärmen är tänd.', borta: 'Du är inte vid linjen. Klockan styr.', nej: 'Ingen position. Klockan styr.' },
    hoppa: 'Hoppa till nästa historia', sluta: 'Avsluta', natfel: 'Det gick inte att spara. Kolla nätet och försök igen.', ljudfel: 'Telefonen släppte inte fram ljudet. Tryck en gång till.',
    fin: 'Ha sidan öppen i Safari eller Chrome och lås telefonen med knappen på sidan. Thorkels röst är gjord med AI.', lyssnar: 'Thorkel tittar på vattnet', smaprat: 'Thorkel småpratar', barn: 'för barn',
  },
  en: {
    titel: 'Thorkel in your pocket', tillbaka: 'Back to Thorkel on board', hur: 'Save the trip on your phone. Tap when the boat leaves, lock the phone and put it in your pocket. Thorkel tells you when there is something to look at.',
    stangdes: 'The page was closed during the trip.', fortsatt: 'Continue where the boat is', nu: 'We are leaving now', spara: 'Save the trip on my phone', sparar: 'Saving', klart: 'Done, you do not need a connection', av: 'of',
    framme: 'We have arrived', harnast: 'Next', las: 'You can lock the phone.', tack: 'Thank you for the company!', paus: 'Pause', ratta: 'Adjust the time to where I am',
    gps: { letar: 'Looking for the boat.', med: 'The time follows the boat when the screen is on.', borta: 'You are not on the route. The clock decides.', nej: 'No position. The clock decides.' },
    hoppa: 'Skip to the next story', sluta: 'End the trip', natfel: 'It could not be saved. Check your connection and try again.', ljudfel: 'The phone did not let the sound through. Tap once more.',
    fin: 'Keep the page open in Safari or Chrome and lock the phone with the side button. Thorkel has an AI voice.', lyssnar: 'Thorkel is looking at the water', smaprat: 'Thorkel is chatting', barn: 'for children',
  },
  de: {
    titel: 'Thorkel in der Tasche', tillbaka: 'Zurück zu Thorkel an Bord', hur: 'Speichere die Fahrt im Telefon. Tippe, wenn das Schiff ablegt, sperr das Telefon und steck es in die Tasche. Thorkel sagt Bescheid, wenn es etwas zu sehen gibt.',
    stangdes: 'Die Seite wurde während der Fahrt geschlossen.', fortsatt: 'Weiter, wo das Schiff ist', nu: 'Wir legen jetzt ab', spara: 'Fahrt im Telefon speichern', sparar: 'Speichert', klart: 'Fertig, du brauchst kein Netz', av: 'von',
    framme: 'Angekommen', harnast: 'Als Nächstes', las: 'Du kannst das Telefon sperren.', tack: 'Danke für die Gesellschaft!', paus: 'Pause', ratta: 'Zeit an meinen Standort anpassen',
    gps: { letar: 'Sucht das Schiff.', med: 'Die Zeit folgt dem Schiff, solange der Bildschirm an ist.', borta: 'Du bist nicht auf der Strecke. Die Uhr entscheidet.', nej: 'Kein Standort. Die Uhr entscheidet.' },
    hoppa: 'Zur nächsten Geschichte', sluta: 'Beenden', natfel: 'Speichern ging nicht. Prüf die Verbindung und versuch es noch mal.', ljudfel: 'Das Telefon hat den Ton nicht freigegeben. Tippe noch einmal.',
    fin: 'Lass die Seite in Safari oder Chrome offen und sperr das Telefon mit der Seitentaste. Thorkels Stimme ist mit KI gemacht.', lyssnar: 'Thorkel schaut aufs Wasser', smaprat: 'Thorkel plaudert', barn: 'für Kinder',
  },
} as const

/** Adressen läses i telefonen, inte på servern: sidan är densamma för alla. */
export default function FickaVy() {
  const [val, setVal] = useState<Val | null>(null)
  useEffect(() => setVal(lasVal(window.location.search)), [])
  if (!val) return <div className="ob"><style>{OB_CSS + CSS}</style></div>
  return <Ficka key={nyckelFor(val)} val={val} />
}

function Ficka({ val }: { val: Val }) {
  const { l: L, r: riktning, t: tur, s: sprak, barn } = val, t = T[sprak], nyckel = nyckelFor(val)
  const plan = useMemo(() => monster(L, riktning, tur, sprak, barn, val.ringer), [L, riktning, tur, sprak, barn, val.ringer])
  const klipp = useMemo(() => new Map([...L.klipp, ...(L.mer ?? []), ...(L.snack ?? [])].map(k => [k.id, k])), [L])
  const namn = (id: string) => { const k = klipp.get(id); return !k ? '' : k.lat === undefined && id.startsWith('snack-') ? t.smaprat : ord(k.namn, sprak) }
  /** Var allt hamnade när spåret syddes ihop. Innan dess gäller planen. */
  const [spar, setSpar] = useState<Spar | null>(null)
  const DELAR = useMemo(() => delar(spar?.stygn ?? plan.stygn), [spar, plan]), langd = spar?.langd ?? plan.langd
  const [fran, till] = riktning === 'ut' ? [L.start, L.mal] : [L.mal, L.start]
  const [andel, setAndel] = useState<number | null>(null)
  const [sparad, setSparad] = useState<string | null>(null)
  const matt = useRef({ DELAR, langd })
  matt.current = { DELAR, langd }
  const [fel, setFel] = useState('')
  const [pa, setPa] = useState(false)
  const [spelar, setSpelar] = useState(false)
  const [nu, setNu] = useState(0)
  const [bruten, setBruten] = useState<number | null>(null)
  const [mitt, setMitt] = useState(false)
  // Har telefonen redan sagt ja till positionen rättas tiden av sig själv så fort skärmen tänds.
  const fragaPlats = () => {
    navigator.permissions?.query({ name: 'geolocation' }).then(r => { if (r.state === 'granted') setGps('letar') }).catch(() => {})
  }
  const [gps, setGps] = useState<'av' | 'letar' | 'med' | 'borta' | 'nej'>('av')
  const [logg, setLogg] = useState<string[]>([])
  const ljud = useRef<HTMLAudioElement | null>(null)
  /** Klockslaget då båten lade ut, så som spåret räknar. Flyttas när positionen rättar. */
  const start = useRef(0)
  const skriv = useCallback((rad: string) => {
    const n = new Date()
    setLogg(l => [`${n.getHours()}.${String(n.getMinutes()).padStart(2, '0')}  ${rad}`, ...l].slice(0, 30))
  }, [])
  const minns = () => { try { localStorage.setItem(MINNE, `${start.current} ${nyckel}`) } catch { /* privat läge */ } }
  const glom = () => { try { localStorage.removeItem(MINNE) } catch { /* privat läge */ } }

  const spara = useCallback(async (baraSparad: boolean) => {
    setFel('')
    if (!baraSparad) setAndel(0)
    try {
      const b = await hamtaSpar(nyckel, plan, baraSparad, setAndel)
      if (b) { setSpar(b); setSparad(URL.createObjectURL(b.blob)); void sparaSidan() }
    } catch { setFel(t.natfel) }
    setAndel(null)
  }, [nyckel, plan, t])

  // Ligger turen redan i telefonen behöver den inte hämtas igen. Pågick en tur har telefonen stängt sidan.
  useEffect(() => {
    void spara(true)
    // Kommer man hit mitt i en resa vet länken när båten lade ut, i sekunder. Då är det bara att spara och fortsätta.
    const avgick = parseInt(new URLSearchParams(window.location.search).get('n') ?? '', 36) * 1000
    if (avgick && Date.now() - avgick > 0 && Date.now() - avgick < plan.langd * 1000) { setBruten(avgick); setMitt(true); return }
    try {
      const [nar, vilken] = (localStorage.getItem(MINNE) ?? '').split(' '), s = Number(nar), gatt = (Date.now() - s) / 1000
      if (s && vilken === nyckel && gatt > 0 && gatt < plan.langd) setBruten(s)
      else if (s && gatt > 2 * 3600) localStorage.removeItem(MINNE)
    } catch { /* privat läge */ }
  }, [spara, nyckel, plan])

  useEffect(() => {
    const a = new Audio()
    a.preload = 'auto'
    ljud.current = a
    let stannade = 0
    const gar = () => {
      setSpelar(true)
      if (!stannade) return
      const borta = (Date.now() - stannade) / 1000
      stannade = 0
      const till = efterAvbrott((Date.now() - start.current) / 1000, a.currentTime, matt.current.DELAR, matt.current.langd)
      if (till !== null) a.currentTime = till
      skriv(`Fortsatte efter ${tid(borta)}`)
    }
    const stannar = () => {
      setSpelar(false)
      if (a.ended) return
      stannade = Date.now()
      skriv('Ljudet pausades')
    }
    const slut = () => { setSpelar(false); setPa(false); glom(); skriv('Hela turen spelad') }
    const tick = () => {
      setNu(a.currentTime)
      // Telefonen kan stå still en stund utan att säga till. Då hinner han ikapp så fort han är tyst.
      if (a.paused || a.seeking || (Date.now() - start.current) / 1000 - a.currentTime < SLARV) return
      const till = rattaTill((Date.now() - start.current) / 1000, a.currentTime, matt.current.DELAR, matt.current.langd)
      if (till === null) return
      skriv(`Ljudet låg ${tid(till - a.currentTime)} efter och hoppade ikapp`)
      a.currentTime = till
    }
    a.addEventListener('playing', gar); a.addEventListener('pause', stannar); a.addEventListener('ended', slut); a.addEventListener('timeupdate', tick)
    return () => {
      a.removeEventListener('playing', gar); a.removeEventListener('pause', stannar); a.removeEventListener('ended', slut); a.removeEventListener('timeupdate', tick)
      a.pause(); a.removeAttribute('src'); a.load()
    }
  }, [skriv])

  // Kvittot: hur länge skärmen var släckt, och om ljudet gick hela tiden.
  useEffect(() => {
    if (!pa) return
    let slackt = 0, da = 0
    const byt = () => {
      const a = ljud.current
      if (!a) return
      if (document.visibilityState === 'hidden') { slackt = Date.now(); da = a.currentTime; return }
      if (!slackt) return
      const borta = (Date.now() - slackt) / 1000, stilla = borta - (a.currentTime - da)
      slackt = 0
      setNu(a.currentTime)
      if (borta < STILLA) return
      skriv(`Sidan var borta i ${tid(borta)}. ${stilla > STILLA ? `Ljudet stod still i ${tid(stilla)}` : 'Ljudet gick hela tiden'}`)
    }
    document.addEventListener('visibilitychange', byt)
    return () => document.removeEventListener('visibilitychange', byt)
  }, [pa, skriv])

  const del = DELAR.find(d => nu >= d.fran && nu < d.till)
  const nasta = DELAR.find(d => d.fran > nu && !d.id.startsWith('snack-'))
  const rad = useMemo(() => {
    const k = del && klipp.get(del.id)
    // Klockan klingar ut innan han börjar tala. Då finns ingen text än.
    if (!del || !k || nu < del.talar) return ''
    const egen = barn ? LJUD[ljudnyckel(L, sprak, `barn-${del.id}`, riktning)] : undefined
    const tider = (egen ?? LJUD[ljudnyckel(L, sprak, del.id, riktning)])?.tider ?? []
    const i = Math.max(0, tider.filter(x => nu - del.talar >= x).length - 1)
    return skrift(meningar(k, sprak, riktning, !!egen)[i] ?? '', sprak)
  }, [del, nu, klipp, barn, L, sprak, riktning])

  // Det som syns på låsskärmen. Bara spela och paus: ett tryck på framåt i fickan skulle ge fel ö.
  const titel = del ? namn(del.id) : t.lyssnar
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : undefined
    if (!pa || !ms) return
    ms.metadata = new MediaMetadata({ title: titel, artist: 'Thorkel ombord', album: `${fran} → ${till}`, artwork: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] })
    const satt = (h: MediaSessionAction, f: (() => void) | null) => { try { ms.setActionHandler(h, f) } catch { /* äldre webbläsare */ } }
    satt('play', () => { ljud.current?.play().catch(() => {}) })
    satt('pause', () => ljud.current?.pause())
    for (const h of ['seekforward', 'seekbackward', 'seekto', 'nexttrack', 'previoustrack'] as const) satt(h, null)
  }, [pa, titel, fran, till])

  const borja = (nar: number | null) => {
    const a = ljud.current
    if (!a || !sparad) return
    start.current = nar ?? Date.now()
    trackEvent('ombord_ficka', { linje: L.id, riktning, sprak, barn, fortsatt: nar !== null })
    minns()
    // Från och med nu gäller tiden i minnet. Den flyttas när positionen rättar, det gör inte länkens.
    window.history.replaceState(null, '', `/ombord/ficka?l=${L.id}&h=${riktning}&t=${tur}&s=${sprak}${barn ? '&b=1' : ''}`)
    setLogg([]); setFel(''); setBruten(null); setPa(true)
    fragaPlats()
    a.src = sparad
    const vid = nar === null ? 0 : efterAvbrott((Date.now() - nar) / 1000, 0, DELAR, langd) ?? 0
    a.addEventListener('loadedmetadata', () => { a.currentTime = vid }, { once: true })
    a.play().then(() => skriv(nar === null ? 'Båten lade ut' : 'Fortsatte där båten är')).catch(() => { setFel(t.ljudfel); setPa(false) })
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }
  const sluta = () => {
    ljud.current?.pause()
    glom(); setPa(false); setGps('av'); setNu(0)
  }
  /** För provet hemma: strax före nästa historia. */
  const hoppa = () => {
    const a = ljud.current
    if (!a || !nasta) return
    const till = Math.max(a.currentTime, nasta.fran - 10)
    start.current = Date.now() - till * 1000
    minns()
    a.currentTime = till
  }

  // Positionen rättar tiden. Telefonen lämnar den bara medan sidan syns.
  const gpsPa = gps !== 'av' && gps !== 'nej'
  useEffect(() => {
    if (!pa || !gpsPa) return
    if (!('geolocation' in navigator)) { setGps('nej'); return }
    let forra: { km: number; vid: number } | null = null
    const id = navigator.geolocation.watchPosition(p => {
      const a = ljud.current, har = motLinjen(p.coords.latitude, p.coords.longitude, L, forra?.km)
      if (!a || a.paused) return
      if (har.bortKm > LANGT_BORT_KM) { setGps('borta'); return }
      if (!rimligt(forra, har.km, p.timestamp, p.coords.accuracy)) return
      forra = { km: har.km, vid: p.timestamp }
      setGps('med')
      // Vid kajen vet positionen inte om båten har lagt ut.
      if (Math.abs(har.km - (riktning === 'ut' ? 0 : L.langdKm)) < 0.2) return
      const till = rattaTill(minutVid(har.km, tur, riktning, L) * 60, a.currentTime, matt.current.DELAR, matt.current.langd)
      if (till === null) return
      skriv(`Platsen flyttade ljudet ${tid(Math.abs(till - a.currentTime))} ${till > a.currentTime ? 'framåt' : 'bakåt'}`)
      a.currentTime = till
      start.current = Date.now() - till * 1000
      minns()
    }, e => setGps(e.code === e.PERMISSION_DENIED ? 'nej' : 'letar'), { enableHighAccuracy: true, maximumAge: 4000 })
    return () => navigator.geolocation.clearWatch(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pa, gpsPa, skriv, L, riktning, tur])

  return (
    <div className="ob">
      <style>{OB_CSS + CSS}</style>
      <main className="ob-ficka">
        <Link href={`/ombord?l=${L.id}&h=${riktning}&t=${tur}&s=${sprak}${barn ? '&b=1' : ''}`} prefetch={false} className="ob-rund" aria-label={t.tillbaka}><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>
        <div className="ob-topp">
          <span className={del && spelar ? 'ob-figur ob-pratar' : 'ob-figur'}><ThorkelAvatar size={60} talking={!!del && spelar} priority /><span aria-hidden><i /><i /><i /><i /></span></span>
          <div><h1>{t.titel}</h1><p className="ob-under">{fran} → {till}, {Math.round(langd / 60)} min{barn ? `, ${t.barn}` : ''}</p></div>
        </div>

        {!pa && (
          <>
            <p className="ob-text">{t.hur}</p>
            {bruten !== null && sparad && (
              <>
                {!mitt && <div className="ob-ruta" role="status">{t.stangdes}</div>}
                <button type="button" className="ob-start" onClick={() => borja(bruten)}><PlayIkon />{t.fortsatt}</button>
              </>
            )}
            {sparad
              ? <button type="button" className={bruten !== null ? 'ob-start ob-start-ljus' : 'ob-start'} onClick={() => borja(null)}><Icon name="ship" size={20} />{t.nu}</button>
              : <button type="button" className="ob-start" disabled={andel !== null} onClick={() => void spara(false)}>{andel === null ? t.spara : `${t.sparar}, ${Math.round(andel * 100)} %`}</button>}
            {sparad && <p className="ob-sparat ob-klart" role="status"><Icon name="check" size={15} stroke={2.8} />{t.klart}</p>}
          </>
        )}

        {pa && (
          <>
            <p className="ob-ficka-tid"><b>{klocka(nu)}</b> {t.av} {klocka(Math.round(langd))}</p>
            <h2>{del ? namn(del.id) : nasta ? omTid((nasta.talar - nu) / 60, sprak) : t.framme}</h2>
            <p className={rad ? storText(rad) : 'ob-text'} aria-live={rad && spelar ? 'off' : 'polite'}><span key={rad}>{rad || (nasta ? `${t.harnast}: ${namn(nasta.id)}. ${t.las}` : t.tack)}</span></p>
            <div className="ob-knappar">
              <button type="button" className="ob-play" onClick={() => { const a = ljud.current; if (a) { if (a.paused) a.play().catch(() => {}); else a.pause() } }}>{spelar ? <PausIkon /> : <PlayIkon />}{spelar ? t.paus : t.fortsatt}</button>
            </div>
            {gps === 'av' && <button type="button" className="ob-start ob-start-ljus" onClick={() => setGps('letar')}>{t.ratta}</button>}
            {gps !== 'av' && <p className="ob-under" role="status">{t.gps[gps]}</p>}
            <div className="ob-ficka-rad">
              {nasta && <button type="button" onClick={hoppa}>{t.hoppa}</button>}
              <button type="button" onClick={sluta}>{t.sluta}</button>
            </div>
          </>
        )}
        {fel && <div className="ob-ruta" role="alert">{fel}</div>}

        {/* Kvittot för den som provar på båten. Bara på svenska. */}
        {sprak === 'sv' && logg.length > 0 && (
          <>
            <h2>Så gick provet</h2>
            <ul className="ob-ficka-logg">{logg.map((l, i) => <li key={logg.length - i}>{l}</li>)}</ul>
          </>
        )}
        <p className="ob-fin">{t.fin}</p>
      </main>
    </div>
  )
}

const CSS = `
.ob-ficka{max-width:480px;margin:0 auto;box-sizing:border-box;padding:calc(10px + env(safe-area-inset-top,0px)) 20px calc(var(--nav-h,64px) + env(safe-area-inset-bottom,0px) + 32px)}
.ob-ficka .ob-topp{margin-top:20px}
.ob-ficka .ob-ruta{margin:16px 0 0}
.ob-ficka .ob-start:disabled{opacity:.7;cursor:default}
.ob-ficka .ob-klart{margin-top:12px}
.ob-ficka-tid{margin:24px 0 0;font-size:16px;color:var(--txt2);font-variant-numeric:tabular-nums}
.ob-ficka-tid b{font-size:32px;font-weight:700;color:var(--txt);letter-spacing:-.02em}
.ob .ob-ficka-tid+h2{margin-top:12px}
.ob-ficka-rad{display:flex;justify-content:space-between;gap:12px;margin-top:8px}
.ob-ficka-rad button{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;display:inline-flex;align-items:center;font-size:14px;font-weight:600;color:var(--sea)}
.ob-ficka-logg{list-style:none;margin:8px 0 0;padding:0;font-size:14px;line-height:1.45;color:var(--txt2);font-variant-numeric:tabular-nums}
.ob-ficka-logg li{padding:8px 0;border-top:1px solid var(--ob-linje)}
`
