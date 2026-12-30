'use client'

/**
 * Prov 2026-12-30: Thorkel med telefonen i fickan. Hela turen är ett enda ljud som sparas i telefonen
 * före avgång. Klockan styr. Positionen rättar tiden, men bara när skärmen är tänd: släckt får sidan ingen.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import { KLIPP, LJUDFILER } from '../data'
import { LANGT_BORT_KM, meningar, minutVid, motLinjen, omTid, rimligt, skrift, storText } from '../linje'
import { PausIkon, PlayIkon } from '../ikoner'
import { OB_CSS } from '../stil'
import { hamtaSpar } from './lager'
import { LANGDER } from './langder'
import { delar, efterAvbrott, rattaTill, SLARV, SPAR } from './spar'

const DELAR = delar(LANGDER)
const MINNE = 'ob-ficka'
/** Stod ljudet still så här länge utan att någon tryckte på paus räknas det som ett avbrott, i sekunder. */
const STILLA = 5

const namn = (id: string) => KLIPP.find(k => k.id === id)?.namn.sv ?? ''
const klocka = (sek: number) => `${Math.floor(sek / 60)}:${String(Math.floor(sek % 60)).padStart(2, '0')}`
const tid = (sek: number) => (sek < 60 ? `${Math.round(sek)} sekunder` : `${Math.round(sek / 60)} min`)

export default function FickaVy() {
  const [andel, setAndel] = useState<number | null>(null)
  const [sparad, setSparad] = useState<string | null>(null)
  const [fel, setFel] = useState('')
  const [pa, setPa] = useState(false)
  const [spelar, setSpelar] = useState(false)
  const [nu, setNu] = useState(0)
  const [bruten, setBruten] = useState<number | null>(null)
  const [gps, setGps] = useState<'av' | 'letar' | 'med' | 'borta' | 'nej'>('av')
  const [logg, setLogg] = useState<string[]>([])
  const ljud = useRef<HTMLAudioElement | null>(null)
  /** Klockslaget då båten lade ut, så som spåret räknar. Flyttas när positionen rättar. */
  const start = useRef(0)
  const skriv = useCallback((rad: string) => {
    const t = new Date()
    setLogg(l => [`${t.getHours()}.${String(t.getMinutes()).padStart(2, '0')}  ${rad}`, ...l].slice(0, 30))
  }, [])
  const minns = () => { try { localStorage.setItem(MINNE, String(start.current)) } catch { /* privat läge */ } }
  const glom = () => { try { localStorage.removeItem(MINNE) } catch { /* privat läge */ } }

  const spara = useCallback(async (baraSparad: boolean) => {
    setFel('')
    if (!baraSparad) setAndel(0)
    try {
      const b = await hamtaSpar(SPAR.src, baraSparad, setAndel)
      if (b) setSparad(URL.createObjectURL(b))
    } catch { setFel('Det gick inte att spara. Kolla nätet och försök igen.') }
    setAndel(null)
  }, [])

  // Ligger turen redan i telefonen behöver den inte hämtas igen. Pågick en tur har telefonen stängt sidan.
  useEffect(() => {
    void spara(true)
    try {
      const s = Number(localStorage.getItem(MINNE)), gatt = (Date.now() - s) / 1000
      if (s && gatt > 0 && gatt < SPAR.langd) setBruten(s)
      else localStorage.removeItem(MINNE)
    } catch { /* privat läge */ }
  }, [spara])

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
      const till = efterAvbrott((Date.now() - start.current) / 1000, a.currentTime, DELAR)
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
      const till = rattaTill((Date.now() - start.current) / 1000, a.currentTime, DELAR)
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
  const nasta = DELAR.find(d => d.fran > nu)
  const rad = useMemo(() => {
    const k = del && KLIPP.find(x => x.id === del.id)
    if (!del || !k) return ''
    const tider = LJUDFILER[`sv-${del.id}-ut`]?.tider ?? []
    const i = Math.max(0, tider.filter(t => nu - del.fran >= t).length - 1)
    return skrift(meningar(k, 'sv', 'ut')[i] ?? '', 'sv')
  }, [del, nu])

  // Det som syns på låsskärmen. Bara spela och paus: ett tryck på framåt i fickan skulle ge fel ö.
  const titel = del ? namn(del.id) : 'Thorkel lyssnar på vågorna'
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : undefined
    if (!pa || !ms) return
    ms.metadata = new MediaMetadata({ title: titel, artist: 'Thorkel ombord', album: 'Strömkajen till Vaxholm', artwork: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] })
    const satt = (h: MediaSessionAction, f: (() => void) | null) => { try { ms.setActionHandler(h, f) } catch { /* äldre webbläsare */ } }
    satt('play', () => { ljud.current?.play().catch(() => {}) })
    satt('pause', () => ljud.current?.pause())
    for (const h of ['seekforward', 'seekbackward', 'seekto', 'nexttrack', 'previoustrack'] as const) satt(h, null)
  }, [pa, titel])

  const borja = (fran: number | null) => {
    const a = ljud.current
    if (!a || !sparad) return
    start.current = fran ?? Date.now()
    minns()
    setLogg([]); setFel(''); setBruten(null); setPa(true)
    a.src = sparad
    const vid = fran === null ? 0 : efterAvbrott((Date.now() - fran) / 1000, 0, DELAR) ?? 0
    a.addEventListener('loadedmetadata', () => { a.currentTime = vid }, { once: true })
    a.play().then(() => skriv(fran === null ? 'Båten lade ut' : 'Fortsatte där båten är')).catch(() => { setFel('Telefonen släppte inte fram ljudet. Tryck en gång till.'); setPa(false) })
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
      const a = ljud.current, har = motLinjen(p.coords.latitude, p.coords.longitude)
      if (!a || a.paused) return
      if (har.bortKm > LANGT_BORT_KM) { setGps('borta'); return }
      if (!rimligt(forra, har.km, p.timestamp, p.coords.accuracy)) return
      forra = { km: har.km, vid: p.timestamp }
      setGps('med')
      // Vid kajen vet positionen inte om båten har lagt ut.
      if (har.km < 0.2) return
      const till = rattaTill(minutVid(har.km, '55', 'ut') * 60, a.currentTime, DELAR)
      if (till === null) return
      skriv(`Platsen flyttade ljudet ${tid(Math.abs(till - a.currentTime))} ${till > a.currentTime ? 'framåt' : 'bakåt'}`)
      a.currentTime = till
      start.current = Date.now() - till * 1000
      minns()
    }, e => setGps(e.code === e.PERMISSION_DENIED ? 'nej' : 'letar'), { enableHighAccuracy: true, maximumAge: 4000 })
    return () => navigator.geolocation.clearWatch(id)
  }, [pa, gpsPa, skriv])

  return (
    <div className="ob">
      <style>{OB_CSS + CSS}</style>
      <main className="ob-ficka">
        <Link href="/ombord" prefetch={false} className="ob-rund" aria-label="Till Thorkel ombord"><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>
        <div className="ob-topp">
          <span className={del && spelar ? 'ob-figur ob-pratar' : 'ob-figur'}><ThorkelAvatar size={60} talking={!!del && spelar} priority /><span aria-hidden><i /><i /><i /><i /></span></span>
          <div><h1>Thorkel i fickan</h1><p className="ob-under">Strömkajen till Vaxholm, 55 min, svenska. Prov.</p></div>
        </div>

        {!pa && (
          <>
            <p className="ob-text">Spara turen i telefonen. Tryck när båten lägger ut, lås telefonen och lägg den i fickan. Thorkel säger till när det finns något att titta på.</p>
            {bruten !== null && sparad && (
              <>
                <div className="ob-ruta" role="status">Sidan stängdes mitt i turen.</div>
                <button type="button" className="ob-start" onClick={() => borja(bruten)}><PlayIkon />Fortsätt där båten är</button>
              </>
            )}
            {sparad
              ? <button type="button" className={bruten !== null ? 'ob-start ob-start-ljus' : 'ob-start'} onClick={() => borja(null)}><Icon name="ship" size={20} />Vi lägger ut nu</button>
              : <button type="button" className="ob-start" disabled={andel !== null} onClick={() => void spara(false)}>{andel === null ? `Spara turen, ${SPAR.mb} MB` : `Sparar, ${Math.round(andel * 100)} %`}</button>}
            {sparad && <p className="ob-sparat ob-klart" role="status"><Icon name="check" size={15} stroke={2.8} />Klart, du behöver inget nät</p>}
          </>
        )}

        {pa && (
          <>
            <p className="ob-ficka-tid"><b>{klocka(nu)}</b> av {klocka(SPAR.langd)}</p>
            <h2>{del ? namn(del.id) : nasta ? omTid((nasta.fran - nu) / 60, 'sv') : 'Framme i Vaxholm'}</h2>
            <p className={rad ? storText(rad) : 'ob-text'} aria-live={rad && spelar ? 'off' : 'polite'}><span key={rad}>{rad || (nasta ? `Härnäst: ${namn(nasta.id)}. Du kan låsa telefonen.` : 'Tack för sällskapet!')}</span></p>
            <div className="ob-knappar">
              <button type="button" className="ob-play" onClick={() => { const a = ljud.current; if (a) { if (a.paused) a.play().catch(() => {}); else a.pause() } }}>{spelar ? <PausIkon /> : <PlayIkon />}{spelar ? 'Pausa' : 'Fortsätt där båten är'}</button>
            </div>
            {gps === 'av' && <button type="button" className="ob-start ob-start-ljus" onClick={() => setGps('letar')}>Rätta tiden efter var jag är</button>}
            {gps !== 'av' && <p className="ob-under" role="status">{{ letar: 'Letar efter båten.', med: 'Tiden följer båten när skärmen är tänd.', borta: 'Du är inte vid linjen. Klockan styr.', nej: 'Ingen position. Klockan styr.' }[gps]}</p>}
            <div className="ob-ficka-rad">
              {nasta && <button type="button" onClick={hoppa}>Hoppa till nästa historia</button>}
              <button type="button" onClick={sluta}>Avsluta</button>
            </div>
          </>
        )}
        {fel && <div className="ob-ruta" role="alert">{fel}</div>}

        {logg.length > 0 && (
          <>
            <h2>Så gick provet</h2>
            <ul className="ob-ficka-logg">{logg.map((l, i) => <li key={logg.length - i}>{l}</li>)}</ul>
          </>
        )}
        <p className="ob-fin">Prov från Svalla. Ha sidan öppen i Safari eller Chrome och lås telefonen med knappen på sidan. Thorkels röst är gjord med AI.</p>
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
