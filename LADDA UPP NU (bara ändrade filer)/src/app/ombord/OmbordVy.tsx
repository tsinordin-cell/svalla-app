'use client'

/**
 * Thorkel ombord (förslag 2026-12-29, Max idé). En guide för skärgårdsbåten
 * mellan Strömkajen och Vaxholm: kartan först, som på ruttsidan, och Thorkel
 * i panelen. Han berättar när båten passerar en plats och är tyst emellan.
 *
 * Två sätt att åka: en provtur som kör båten själv, snabbare än i verkligheten,
 * och telefonens position för den som sitter på båten.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import { useDragbartArk } from '@/app/planera/[id]/dragbartArk'
import { trackEvent } from '@/lib/analytics'
import { BRYGGOR, KLIPP, LANGD_KM, PLAN, type Klipp, type Riktning, type Sprak, type Tur } from './data'
import Kod from './Kod'
import Stamplar, { SerDen, useStamplar } from './Stamplar'
import { kannetecken, klippHar, kmVid, meningar, minutVid, motLinjen, rimligt, sidaFor, skrift, vartTitta } from './linje'
import { bakat, forbered, las, tyst, vack } from './rost'
import { OB_CSS } from './stil'
import { IgenIkon, Laddar, LjudIkon, NastaIkon, PausIkon, PlayIkon } from './ikoner'
import Flikar from './Flikar'
import type { Nal, Vy } from './scen'
import type { Bat } from './typer'

const OmbordKarta = dynamic(() => import('./OmbordKarta'), { ssr: false, loading: () => <Laddar /> })

const PLATSER = KLIPP.filter(k => k.lat !== undefined)
/** Berättelserna mellan öarna: de hör till en tid på turen och inte till en plats. */
const MELLAN = KLIPP.filter(k => k.lat === undefined && k.id !== 'hej')
/** Provturen: så många minuter går på en sekund när Thorkel är tyst. */
const FART = 1.5
/** En historia som börjat för så här många minuter sedan är missad när positionen styr. */
const MISSAD_EFTER = 2.5
/** Så länge utan ny position innan tidtabellen tar över. */
const POSITION_GAMMAL_MS = 20_000
/** Längre bort än så här från linjen är man inte ombord. */
const LANGT_BORT_KM = 1.5

const T = {
  sv: {
    ingress: 'Thorkel berättar när båten åker förbi', sprakAntal: 'Språk', restid: 'Restid', historier: 'Historier',
    starta: 'Starta provturen', ombord: 'Jag är på båten nu', riktning: 'Vart ska du?', bat: 'Hur lång är turen?', sprak: 'Språk',
    langs: 'Längs vägen', tystRubrik: 'Tyst en stund', harnast: 'Härnäst', kvar: 'min kvar', nasta: 'Nästa brygga', framme: 'Framme',
    paus: 'Pausa', spela: 'Fortsätt', hoppa: 'Nästa historia', igenSag: 'Säg det igen', ljudAv: 'Stäng av ljudet', ljudPa: 'Sätt på ljudet', avsluta: 'Avsluta',
    folj: 'Följ båten', hela: 'Visa hela turen', nu: 'Berättar nu', hort: 'Hörd', lyssna: 'Lyssna', omMin: 'min in på turen',
    klarRubrik: 'Tack för sällskapet!', klarText: 'Resan är slut, men skärgården fortsätter', igen: 'Åk en gång till',
    vantar: 'Letar efter båten', nekad: 'Telefonen delar inte sin position. Det gör inget, Thorkel kan följa tidtabellen.',
    vem: 'Vem lyssnar?', vuxna: 'Vuxna', barnen: 'Barn', ihop: 'Lyssna ihop', egen: 'Egen båt',
    ihopText: 'Låt de andra skanna koden. Då spelar era telefoner samtidigt.', dela: 'Dela länken', delad: 'Länken är kopierad',
    bjuden: 'Du är bjuden att lyssna ihop', hang: 'Häng med', ihopKod: 'Kod för att lyssna ihop', ihopSnart: 'Thorkel börjar om en liten stund. Låt de andra skanna koden så länge.', svaret: 'Gåtans svar', horSvaret: 'Hör svaret',
    borta: 'Du är inte på linjen än. Tryck när båten lägger ut, så följer Thorkel tidtabellen.',
    ladeUt: 'Båten lade ut nu', missade: 'Du missade', lyssnaNu: 'Lyssna nu', sparat: 'Rösterna är sparade i telefonen och hörs även utan täckning',
    horlurar: 'Ta gärna fram hörlurarna innan ni lägger ut', tyckte: 'Berätta vad du tyckte', karta: 'Karta över båtturen',
    visaKarta: 'Visa hela kartan', visaPanel: 'Visa Thorkel', tillbaka: 'Till startsidan', upptack: 'Nu när du är framme', foton: 'Foton: ',
    fin: 'Förslag från Svalla, inte ett samarbete med något båtbolag. Thorkels röst är gjord med AI. Barnspåret läses av telefonens egen röst tills han har spelat in det. Provturen går snabbare än båten. Din position stannar i telefonen.',
  },
  en: {
    ingress: 'Thorkel tells the story as the boat passes', sprakAntal: 'Languages', restid: 'Travel time', historier: 'Stories',
    starta: 'Start the demo trip', ombord: 'I am on the boat now', riktning: 'Where are you going?', bat: 'How long is the trip?', sprak: 'Language',
    langs: 'Along the way', tystRubrik: 'Quiet for a while', harnast: 'Next', kvar: 'min left', nasta: 'Next stop', framme: 'Arrived',
    paus: 'Pause', spela: 'Resume', hoppa: 'Next story', igenSag: 'Say that again', ljudAv: 'Turn sound off', ljudPa: 'Turn sound on', avsluta: 'End',
    folj: 'Follow the boat', hela: 'Show the whole trip', nu: 'Playing now', hort: 'Heard', lyssna: 'Listen', omMin: 'min into the trip',
    klarRubrik: 'Thanks for coming along!', klarText: 'The trip is over, but the archipelago goes on', igen: 'Take the trip again',
    vantar: 'Looking for the boat', nekad: 'Your phone is not sharing its position. No problem, Thorkel can follow the timetable.',
    vem: 'Who is listening?', vuxna: 'Adults', barnen: 'Children', ihop: 'Listen together', egen: 'Your own boat',
    ihopText: 'Let the others scan the code. Then your phones play at the same time.', dela: 'Share the link', delad: 'Link copied',
    bjuden: 'You are invited to listen together', hang: 'Join in', ihopKod: 'Code for listening together', ihopSnart: 'Thorkel starts in a moment. Let the others scan the code in the meantime.', svaret: 'The answer to the riddle', horSvaret: 'Hear the answer',
    borta: 'You are not on the route yet. Tap when the boat leaves, and Thorkel will follow the timetable.',
    ladeUt: 'The boat just left', missade: 'You missed', lyssnaNu: 'Listen now', sparat: 'The voices are saved on your phone and play without coverage',
    horlurar: 'Get your headphones out before you leave', tyckte: 'Tell us what you thought', karta: 'Map of the boat trip',
    visaKarta: 'Show the whole map', visaPanel: 'Show Thorkel', tillbaka: 'To the start page', upptack: 'Now that you are here', foton: 'Photos: ',
    fin: 'A proposal from Svalla, not a partnership with any boat company. The voice of Thorkel is made with AI. Your phone reads the version for children until he has recorded it. The demo trip runs faster than the boat. Your position stays on your phone.',
  },
} as const

const VIDARE = [
  ['/o/vaxholm', 'Vaxholm', KLIPP.find(k => k.id === 'vaxholm')?.foto?.url],
  ['/o/grinda', 'Grinda', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Grinda_V%C3%A4rdshuset.jpg/1280px-Grinda_V%C3%A4rdshuset.jpg'],
  ['/o/fjaderholmarna', 'Fjäderholmarna', KLIPP.find(k => k.id === 'fjader')?.foto?.url],
] as const

type Fas = 'start' | 'resa' | 'klar'
type Satt = 'prov' | 'gps' | 'ihop'
type Lyssna = { klocka?: boolean; fran?: number }

const hitta = (id: string) => KLIPP.find(k => k.id === id)

export default function OmbordVy() {
  const [sprak, setSprak] = useState<Sprak>('sv')
  const [riktning, setRiktning] = useState<Riktning>('ut')
  const [tur, setTur] = useState<Tur>('55')
  const [fas, setFas] = useState<Fas>('start')
  const [satt, setSatt] = useState<Satt>('prov')
  const [kor, setKor] = useState(false)
  const [ljud, setLjud] = useState(true)
  const [akt, setAkt] = useState<string | null>(null)
  const [mening, setMening] = useState(0)
  const [horda, setHorda] = useState<string[]>([])
  const [minut, setMinut] = useState(0)
  const [gps, setGps] = useState<'vantar' | 'nekad' | 'borta' | 'ok' | 'tabell'>('vantar')
  const [sparat, setSparat] = useState(false)
  const [folj, setFolj] = useState(0)
  const [barn, setBarn] = useState(false)
  /** Lyssna ihop: när den som bjöd in tryckte på start, i millisekunder. */
  const [inbjudan, setInbjudan] = useState<number | null>(null)
  const [lank, setLank] = useState('')
  const [delad, setDelad] = useState(false)
  const [senasteId, setSenasteId] = useState<string | null>(null)
  const { har: stamplar, ge: geStampel } = useStamplar()
  const t = T[sprak]

  const bat = useRef<Bat>({ km: 0, riktning: 'ut' })
  /** Det som ändras under resan och läses varje bildruta. */
  const m = useRef({ tid: 0, akt: null as string | null, horda: new Set<string>(), kor: false, ljud: true })
  /** Senast kända läge i minuter på turen. Härifrån räknar tidtabellen när positionen saknas. */
  const ankare = useRef<{ tid: number; vid: number } | null>(null)
  const arkRef = useRef<HTMLDivElement>(null)
  const titelRef = useRef<HTMLDivElement>(null)
  const { lage, satt: sattArk, tackt } = useDragbartArk(arkRef, titelRef)

  const startNamn = riktning === 'ut' ? 'Strömkajen' : 'Vaxholm'
  const malNamn = riktning === 'ut' ? 'Vaxholm' : 'Strömkajen'
  const plan = PLAN[riktning][tur]

  // Vilken kod man skannade, och om någon har bjudit in till att lyssna ihop.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const plats = q.get('q')
    if (plats && /^[a-z]{2,12}$/.test(plats)) trackEvent('ombord_kod', { plats })
    const nar = parseInt(q.get('ihop') ?? '', 36)
    if (!Number.isFinite(nar) || Date.now() - nar > 85 * 60_000 || nar - Date.now() > 60 * 60_000) return
    setInbjudan(nar)
    setRiktning(q.get('h') === 'hem' ? 'hem' : 'ut')
    setTur(q.get('t') === '80' ? '80' : '55')
    setSprak(q.get('s') === 'en' ? 'en' : 'sv')
  }, [])

  // Båten står vid rätt kaj innan turen har börjat.
  useEffect(() => {
    if (fas === 'start') bat.current = { km: riktning === 'ut' ? 0 : LANGD_KM, riktning }
  }, [fas, riktning])

  const sattKor = useCallback((v: boolean) => { m.current.kor = v; setKor(v) }, [])

  const beratta = useCallback((k: Klipp, hur: Lyssna = {}) => {
    m.current.akt = k.id
    m.current.horda.add(k.id)
    setHorda([...m.current.horda])
    setAkt(k.id)
    if (k.lat !== undefined) setSenasteId(k.id)
    setMening(0)
    las({
      nyckel: barn ? `${sprak}-barn-${k.id}-${riktning}` : `${sprak}-${k.id}-${riktning}`,
      rader: meningar(k, sprak, riktning, barn), sprak, ljud: m.current.ljud, ...hur,
      vidMening: setMening,
      klar: () => { m.current.akt = null; setAkt(null) },
    })
  }, [riktning, sprak, barn])

  const tystna = useCallback(() => { tyst(); m.current.akt = null; setAkt(null) }, [])
  const sluta = useCallback((till: Fas) => { tystna(); sattKor(false); setFas(till) }, [sattKor, tystna])

  const tillTid = useCallback((tid: number) => {
    m.current.tid = tid
    bat.current = { km: kmVid(tid, tur, riktning), riktning }
    setMinut(tid)
  }, [riktning, tur])

  const tillToppen = () => {
    setFolj(n => n + 1)
    sattArk('start')
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    if (arkRef.current) arkRef.current.scrollTop = 0
  }

  const borja = (s: Satt, fran = Date.now()) => {
    m.current.horda = new Set()
    ankare.current = s === 'ihop' ? { tid: 0, vid: fran } : null
    tillTid(s === 'ihop' ? Math.min(Number(tur), Math.max(0, (Date.now() - fran) / 60_000)) : 0)
    setSenasteId(null)
    setDelad(false)
    setLank(s === 'ihop' ? `${window.location.origin}/ombord?ihop=${fran.toString(36)}&h=${riktning}&t=${tur}&s=${sprak}` : '')
    vack(s === 'ihop' ? '/ombord/sv/hej-ut.mp3' : undefined)
    trackEvent('ombord_start', { satt: s, riktning, sprak, barn })
    setSparat(false)
    forbered(KLIPP.map(k => `${sprak}-${k.id}-${riktning}`)).then(setSparat).catch(() => {})
    setHorda([]); setGps('vantar'); setSatt(s); setFas('resa'); sattKor(true)
    tillToppen()
    // Direkt i trycket: iPhone släpper bara fram ljud som startas av ett finger.
    if (s !== 'ihop') beratta(hitta('hej')!)
  }

  // Provturen: klockan går fort när Thorkel är tyst och i vanlig takt när han berättar.
  useEffect(() => {
    if (fas !== 'resa' || satt !== 'prov') return
    let raf = 0, sen = performance.now(), visad = -1
    const slut = Number(tur)
    const steg = (nu: number) => {
      raf = requestAnimationFrame(steg)
      const dt = Math.min(0.1, Math.max(0, (nu - sen) / 1000))
      sen = nu
      const l = m.current
      if (!l.kor) return
      l.tid = Math.min(slut, l.tid + dt * (l.akt ? 1 / 60 : FART))
      bat.current = { km: kmVid(l.tid, tur, riktning), riktning }
      const hel = Math.floor(l.tid)
      if (hel !== visad) { visad = hel; setMinut(l.tid) }
      if (l.akt) return
      const nasta = plan.find(p => !l.horda.has(p[0]))
      if (nasta && l.tid >= nasta[1]) beratta(hitta(nasta[0])!, { klocka: true })
      else if (l.tid >= slut) sluta('klar')
    }
    raf = requestAnimationFrame(steg)
    return () => cancelAnimationFrame(raf)
  }, [fas, satt, tur, riktning, plan, beratta, sluta])

  // På båten: telefonens position flyttar båten och väljer historia. Positionen lämnar aldrig telefonen.
  useEffect(() => {
    if (fas !== 'resa' || satt === 'prov') return
    const ihop = satt === 'ihop'
    let senast = 0
    let forsta: number | null = null
    let bra: { km: number; vid: number } | null = null, konstiga = 0
    // Den som har valt fel håll står redan vid slutet. Resan är över först när båten har åkt en bit.
    const framme = (tid: number) => {
      forsta ??= tid
      if (tid >= Number(tur) - 0.2 && tid - forsta > 3) sluta('klar')
    }
    const id = ihop ? null : 'geolocation' in navigator ? navigator.geolocation.watchPosition(p => {
      const har = motLinjen(p.coords.latitude, p.coords.longitude)
      // Ett hopp räknas inte förrän det har kommit fyra gånger i rad. Då är det båten som är där, inte telefonen som gissar.
      const vid = Date.now()
      if (!rimligt(bra, har.km, vid, p.coords.accuracy) && ++konstiga < 4) { if (!ankare.current && konstiga > 2) setGps('borta'); return }
      konstiga = 0
      if (har.bortKm > LANGT_BORT_KM) { if (!ankare.current) setGps('borta'); return }
      setGps('ok')
      bra = { km: har.km, vid }
      senast = vid
      const tid = minutVid(har.km, tur, riktning)
      ankare.current = { tid, vid: senast }
      bat.current = { km: har.km, riktning }
      setMinut(tid)
      if (!m.current.kor || m.current.akt) return
      const k = PLATSER.find(x => !m.current.horda.has(x.id) && klippHar(har.km, riktning, x))
      const emellan = MELLAN.find(x => {
        const start = plan.find(q => q[0] === x.id)![1]
        return !m.current.horda.has(x.id) && tid >= start && tid < start + MISSAD_EFTER
      })
      if (k ?? emellan) beratta((k ?? emellan)!, { klocka: true })
      else framme(tid)
    }, () => { if (!ankare.current) setGps('nekad') }, { enableHighAccuracy: true, maximumAge: 5000 }) : null
    if (id === null) setGps(ihop ? 'tabell' : 'nekad')
    // Telefoner tappar positionen: tunnlar, kameran, batterisparläge. Då räknar tidtabellen vidare.
    const klocka = window.setInterval(() => {
      const a = ankare.current
      if (!a || Date.now() - senast < POSITION_GAMMAL_MS) return
      const tid = Math.min(Number(tur), Math.max(0, a.tid + (Date.now() - a.vid) / 60_000))
      setGps('tabell')
      bat.current = { km: kmVid(tid, tur, riktning), riktning }
      setMinut(tid)
      if (!m.current.kor || m.current.akt) return
      const p = plan.find(x => !m.current.horda.has(x[0]) && tid >= x[1] && tid < x[1] + MISSAD_EFTER)
      // Tillsammans hoppar alla in på samma sekund. Då spelar telefonerna lika, även för den som kom sent.
      if (p) beratta(hitta(p[0])!, ihop ? { fran: (tid - p[1]) * 60 } : { klocka: true })
      else framme(tid)
    }, ihop ? 100 : 1000)
    return () => { if (id !== null) navigator.geolocation.clearWatch(id); window.clearInterval(klocka) }
  }, [fas, satt, tur, riktning, plan, beratta, sluta])
  const ladeUt = () => { ankare.current = { tid: 0, vid: Date.now() }; setGps('tabell') }

  // Skärmen ska inte slockna mitt i en historia.
  useEffect(() => {
    if (fas !== 'resa' || !('wakeLock' in navigator)) return
    let vaken: WakeLockSentinel | null = null, borta = false
    const be = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock.request('screen').then(l => { if (borta) void l.release(); else vaken = l }).catch(() => {})
    }
    be()
    // Telefonen släpper låset när man byter app. Be om det igen när man kommer tillbaka.
    document.addEventListener('visibilitychange', be)
    return () => { borta = true; document.removeEventListener('visibilitychange', be); void vaken?.release().catch(() => {}) }
  }, [fas])

  useEffect(() => tyst, [])

  const forbi = (start: number) => satt !== 'prov' && minut > start + MISSAD_EFTER
  const nastaId = plan.find(p => !horda.includes(p[0]) && !forbi(p[1]))?.[0]

  // Nästa plats foto hämtas i förväg, så att vykortet är färdigt när Thorkel börjar.
  useEffect(() => {
    const url = fas === 'resa' && nastaId ? hitta(nastaId)?.foto?.url : undefined
    if (url) new Image().src = url
  }, [fas, nastaId])

  const paus = () => {
    if (!kor) { sattKor(true); return }
    // En avbruten historia börjar om när man fortsätter.
    if (m.current.akt) { m.current.horda.delete(m.current.akt); setHorda([...m.current.horda]) }
    tystna()
    sattKor(false)
  }
  const vaxlaLjud = () => {
    m.current.ljud = !ljud
    setLjud(!ljud)
    const k = akt && hitta(akt)
    if (k) beratta(k)
  }
  /** Flyttar provturen till en historia och börjar berätta. */
  const till = (id: string) => {
    const k = hitta(id), start = plan.find(p => p[0] === id)?.[1]
    if (!k || start === undefined) return
    const prov = fas !== 'resa' || satt === 'prov'
    if (prov) {
      m.current.horda = new Set(plan.filter(p => p[1] < start).map(p => p[0]))
      tillTid(start)
      if (fas !== 'resa') { setSatt('prov'); setFas('resa') }
    }
    sattKor(true)
    tillToppen()
    beratta(k)
  }
  const hoppa = () => {
    // På båten hoppar man till nästa plats framför sig, inte till en som redan har passerats.
    if (nastaId) till(nastaId)
    else { if (satt === 'prov') tillTid(Number(tur)); sluta('klar') }
  }

  /** Vad sa han? Meningen en gång till, eller hela den senaste historien om han redan är tyst. */
  const sagIgen = () => {
    const id = m.current.akt ?? horda[horda.length - 1], k = id && hitta(id)
    if (!k) return
    if (m.current.akt && bakat(`${sprak}-${barn ? 'barn-' : ''}${k.id}-${riktning}`)) return
    if (!kor) sattKor(true)
    beratta(k)
  }

  const delaLank = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'Thorkel ombord', url: lank })
      else { await navigator.clipboard.writeText(lank); setDelad(true) }
    } catch { /* avbruten delning */ }
  }
  const horSvaret = () => {
    vack()
    las({ nyckel: `${sprak}-svar-${riktning}`, rader: meningar(hitta('svar')!, sprak, riktning), sprak, ljud: m.current.ljud, vidMening: () => {}, klar: () => {} })
  }

  const nu = akt ? hitta(akt) ?? null : null
  // Hörlurarnas knappar och låsskärmen styr Thorkel, så att telefonen kan ligga i knät.
  const knappar = useRef({ paus, hoppa, sagIgen })
  useEffect(() => { knappar.current = { paus, hoppa, sagIgen } })
  useEffect(() => {
    if (fas !== 'resa' || !('mediaSession' in navigator)) return
    const s = navigator.mediaSession
    const val: Array<[MediaSessionAction, () => void]> = [
      ['play', () => knappar.current.paus()], ['pause', () => knappar.current.paus()],
      ['nexttrack', () => knappar.current.hoppa()], ['previoustrack', () => knappar.current.sagIgen()],
    ]
    const satt = (a: MediaSessionAction, f: (() => void) | null) => { try { s.setActionHandler(a, f) } catch { /* knappen finns inte här */ } }
    val.forEach(([a, f]) => satt(a, f))
    return () => { val.forEach(([a]) => satt(a, null)); s.metadata = null }
  }, [fas])
  useEffect(() => {
    if (!nu || !('mediaSession' in navigator)) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: nu.namn[sprak], artist: 'Thorkel', album: 'Svalla', artwork: nu.foto ? [{ src: nu.foto.url.replace('/1280px-', '/330px-') }] : [],
    })
  }, [nu, sprak])
  const rader = useMemo(() => (nu ? meningar(nu, sprak, riktning, barn) : []), [nu, sprak, riktning, barn])
  const missadId = fas === 'resa' && !nu ? plan.filter(p => hitta(p[0])?.lat !== undefined && !horda.includes(p[0]) && forbi(p[1])).pop()?.[0] : undefined
  const missad = missadId ? hitta(missadId) : undefined
  const nasta = nastaId ? hitta(nastaId) : undefined
  const synlig = fas === 'resa' && !missad ? (nu?.lat !== undefined ? nu : !nu && senasteId ? hitta(senasteId) : undefined) : undefined
  const kvar = Math.max(0, Math.ceil(Number(tur) - minut))
  const km = kmVid(minut, tur, riktning)
  const nastaBrygga = riktning === 'ut' ? BRYGGOR.find(b => b.km > km + 0.05) : [...BRYGGOR].reverse().find(b => b.km < km - 0.05)

  const ordnade = riktning === 'ut' ? PLATSER : [...PLATSER].reverse()
  const nalar: Nal[] = PLATSER.map(k => ({
    id: k.id, namn: k.namn[sprak], lat: k.lat!, lng: k.lng!, liten: k.liten,
    lage: k.id === akt ? 'nu' : fas === 'resa' && horda.includes(k.id) ? 'klar' : fas === 'resa' && k.id === nastaId ? 'nasta' : 'vantar',
  }))
  const vy: Vy = fas === 'klar' ? { typ: 'runt' } : fas === 'start' ? { typ: 'allt' }
    : nu?.lat !== undefined && nu.lng !== undefined ? { typ: 'plats', lat: nu.lat, lng: nu.lng, sida: sidaFor(nu, riktning) }
      : { typ: 'bat', sida: nasta?.sida ? sidaFor(nasta, riktning) : 'v' }

  const gpsText = satt === 'gps' && !nu && gps !== 'ok' && gps !== 'tabell' ? (gps === 'nekad' ? t.nekad : gps === 'borta' ? t.borta : t.vantar) : null
  const vantaText = gpsText ?? (satt === 'ihop' && !nu && minut < (plan[0]?.[1] ?? 0) ? t.ihopSnart : null)
  const vart = nu ? vartTitta(nu, sprak, riktning) : ''

  return (
    <div className="ob" lang={sprak}>
      <style>{OB_CSS}</style>
      <div className="ob-grid under-klockan">
        <div className="ob-karta" style={tackt === null ? undefined : { '--lyft': `${tackt}px` } as CSSProperties}>
          <div className="ob-kartyta">
            <OmbordKarta nalar={nalar} bat={bat} vy={vy} tackt={tackt ?? 0} luftTopp={nu?.foto ? 96 : 60} luftHoger={nu?.foto && window.innerWidth < 900 ? 104 : 0}
              onNal={till} folj={folj} foljText={fas === 'resa' ? t.folj : t.hela} etikett={t.karta} />
          </div>
          <div className="ob-glas">
            {fas === 'start'
              ? <Link href="/" prefetch={false} className="ob-rund" aria-label={t.tillbaka}><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>
              : <button type="button" className="ob-rund" aria-label={t.avsluta} onClick={() => { sluta('start'); setFolj(n => n + 1); setMinut(0); setHorda([]) }}><Icon name="x" size={18} stroke={2.4} /></button>}
            {fas === 'resa'
              ? <span className="ob-pill"><Icon name="clock" size={16} stroke={2.2} linje />{kvar > 0 ? `${kvar} ${t.kvar}` : t.framme}</span>
              : <Flikar vald="ombord" />}
          </div>
          {nu?.foto && (
            <figure className="ob-vykort" key={nu.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={nu.foto.url} alt="" style={{ backgroundImage: `url("${nu.foto.url.replace('/1280px-', '/330px-')}")` }} />
              <figcaption>{nu.namn[sprak]}</figcaption>
            </figure>
          )}
        </div>

        <div className="ob-ark" ref={arkRef} data-lage={lage} onClick={lage === 'karta' ? () => sattArk('start') : undefined}>
          <button type="button" className="ob-handtag" aria-label={lage === 'karta' ? t.visaPanel : t.visaKarta}
            onClick={e => { e.stopPropagation(); window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); sattArk(lage === 'karta' ? 'start' : 'karta') }} />

          <div className="ob-topp" ref={titelRef}>
            <span className={nu && kor ? 'ob-figur ob-pratar' : 'ob-figur'}><ThorkelAvatar size={60} talking={!!nu && kor} priority /><span aria-hidden><i /><i /><i /><i /></span></span>
            {fas === 'start' ? (
              <div><h1>{startNamn} <span style={{ color: 'var(--acc)' }}>→</span> {malNamn}</h1><p className="ob-under">{t.ingress}</p></div>
            ) : fas === 'klar' ? (
              <div><h1>{t.klarRubrik}</h1><p className="ob-under">{t.klarText}</p></div>
            ) : (
              <div>
                <h1>{nu ? nu.namn[sprak] : t.tystRubrik}</h1>
                <p className="ob-under">{vart && nu ? <><b>{vart}.</b> {kannetecken(nu, sprak)}</> : nastaBrygga ? `${t.nasta}: ${nastaBrygga.namn}` : t.framme}</p>
              </div>
            )}
          </div>

          <div className="ob-innehall">
            {fas === 'start' && (
              <>
                <dl className="ob-siffror">
                  <div><dt>{t.restid}</dt><dd>{tur} min</dd></div>
                  <div><dt>{t.historier}</dt><dd>{KLIPP.length - 1}</dd></div>
                  <div><dt>{t.sprakAntal}</dt><dd>2</dd></div>
                </dl>
                <div className="ob-val ob-val-topp">
                  <Val namn={t.sprak} varde={sprak} satt={setSprak} val={[['sv', 'Svenska'], ['en', 'English']]} />
                </div>
                {inbjudan !== null && (
                  <div className="ob-bjuden">
                    <p>{t.bjuden}</p>
                    <button type="button" className="ob-start" onClick={() => borja('ihop', inbjudan)}><PlayIkon />{t.hang}</button>
                  </div>
                )}
                <button type="button" className={inbjudan === null ? 'ob-start' : 'ob-start ob-start-ljus'} onClick={() => borja('prov')}><PlayIkon />{t.starta}</button>
                <button type="button" className="ob-start ob-start-ljus" onClick={() => borja('gps')}>
                  <Icon name="navigation" size={18} stroke={2.2} linje />{t.ombord}
                </button>
                <div className="ob-tva">
                  <button type="button" className="ob-start ob-start-ljus" onClick={() => borja('ihop')}><Icon name="users" size={18} stroke={2.2} linje />{t.ihop}</button>
                  <Link href="/ombord/egen" prefetch={false} className="ob-start ob-start-ljus" style={{ textDecoration: 'none' }}><Icon name="sailboat" size={18} stroke={2.2} linje />{t.egen}</Link>
                </div>
                <p className="ob-sparat"><Icon name="music" size={15} stroke={2.2} />{t.horlurar}</p>
                <div className="ob-val">
                  <Val namn={t.vem} varde={barn ? 'barn' : 'vuxna'} satt={v => setBarn(v === 'barn')} val={[['vuxna', t.vuxna], ['barn', t.barnen]]} />
                  <Val namn={t.riktning} varde={riktning} satt={setRiktning} val={[['ut', 'Vaxholm'], ['hem', 'Stockholm']]} />
                  <Val namn={t.bat} varde={tur} satt={setTur} val={[['55', '55 min'], ['80', '80 min']]} />
                </div>
              </>
            )}

            {fas === 'resa' && (
              <>
                <Resa km={km} riktning={riktning} horda={horda} akt={akt} />
                <p className="ob-text" aria-live="polite">
                  <span key={nu ? `${nu.id}${mening}` : vantaText ?? nastaId ?? 'mal'}>
                    {nu ? skrift(rader[mening] ?? '', sprak) : vantaText ?? `${t.harnast}: ${nasta ? nasta.namn[sprak] : malNamn}`}
                  </span>
                </p>
                <div className="ob-strack" aria-hidden>
                  {(nu ? rader : ['']).map((_, i) => <i key={i} className={nu && i <= mening ? 'pa' : undefined} />)}
                </div>
                {gpsText && gps !== 'vantar' && <button type="button" className="ob-start" onClick={ladeUt}><Icon name="ship" size={24} />{t.ladeUt}</button>}
                {missad && (
                  <button type="button" className="ob-missad" onClick={() => till(missad.id)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={missad.foto?.url.replace('/1280px-', '/330px-')} alt="" />
                    <span>{t.missade} {missad.namn[sprak]}<b>{t.lyssnaNu}</b></span><PlayIkon />
                  </button>
                )}
                <div className="ob-knappar">
                  <button type="button" className="ob-sido" aria-label={ljud ? t.ljudAv : t.ljudPa} onClick={vaxlaLjud}><LjudIkon pa={ljud} /></button>
                  <button type="button" className="ob-sido" aria-label={t.igenSag} title={t.igenSag} disabled={horda.length === 0} onClick={sagIgen}><IgenIkon /></button>
                  <button type="button" className="ob-play" onClick={paus}>{kor ? <PausIkon /> : <PlayIkon />}{kor ? t.paus : t.spela}</button>
                  <button type="button" className="ob-sido" aria-label={t.hoppa} onClick={hoppa}><NastaIkon /></button>
                </div>
                {synlig && <SerDen key={synlig.id} klipp={synlig} sprak={sprak} har={stamplar.includes(synlig.id)} ge={geStampel} />}
                {satt === 'ihop' && lank && (
                  <div className="ob-ihop">
                    <Kod text={lank} etikett={t.ihopKod} />
                    <div><strong>{t.ihop}</strong><p>{t.ihopText}</p>
                      <button type="button" className="ob-lankknapp" onClick={() => void delaLank()}><Icon name="send" size={16} stroke={2.4} />{delad ? t.delad : t.dela}</button></div>
                  </div>
                )}
                {sparat && <p className="ob-sparat"><Icon name="check" size={15} stroke={2.8} />{t.sparat}</p>}
              </>
            )}

            {fas === 'klar' && (
              <>
                <button type="button" className="ob-start" onClick={() => borja('prov')}><PlayIkon />{t.igen}</button>
                <button type="button" className="ob-start ob-start-ljus" onClick={() => window.dispatchEvent(new CustomEvent('svalla:openFeedback', { detail: { type: 'tips' } }))}>{t.tyckte}</button>
                <section className="ob-svar">
                  <Icon name="lock" size={22} stroke={2.2} linje />
                  <h2>{t.svaret}</h2>
                  {meningar(hitta('svar')!, sprak, riktning).slice(0, -1).map(r => <p key={r}>{r}</p>)}
                  <button type="button" className="ob-lankknapp" onClick={horSvaret}><PlayIkon />{t.horSvaret}</button>
                </section>
                <Stamplar har={stamplar} sprak={sprak} />
                <h2>{t.upptack}</h2>
                <ul className="ob-lista">
                  {VIDARE.map(([href, namn, bild]) => (
                    <li key={href}>
                      <Link href={href} prefetch={false} className="ob-rad">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={bild?.replace('/1280px-', '/330px-')} alt="" loading="lazy" />
                        <span className="ob-rad-namn">{namn}</span>
                        <Icon name="chevronRight" size={18} stroke={2.2} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {fas !== 'klar' && (
              <>
                <h2>{t.langs}</h2>
                <ol className="ob-lista">
                  {ordnade.map((k, i) => (
                    <li key={k.id}>
                      <button type="button" className="ob-rad" onClick={() => till(k.id)} aria-label={`${t.lyssna}: ${k.namn[sprak]}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={k.foto?.url.replace('/1280px-', '/330px-')} alt="" loading="lazy" />
                        <span className="ob-rad-namn">{i + 1}. {k.namn[sprak]}
                          <small className={k.id === akt ? 'nu' : undefined}>
                            {k.id === akt ? t.nu : fas === 'resa' && horda.includes(k.id) ? t.hort : `${Math.round(plan.find(p => p[0] === k.id)?.[1] ?? 0)} ${t.omMin}`}
                          </small>
                        </span>
                        <Icon name="chevronRight" size={18} stroke={2.2} />
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            )}

            <p className="ob-fin">
              {t.fin}<br />{t.foton}
              {PLATSER.map((k, i) => k.foto && (
                <span key={k.id}>{i > 0 && ', '}<a href={k.foto.kalla} target="_blank" rel="noopener noreferrer">{k.namn[sprak]}</a> {k.foto.fotograf} ({k.foto.licens})</span>
              ))}{fas === 'klar' && <>, <a href="https://commons.wikimedia.org/wiki/File:Grinda_V%C3%A4rdshuset.jpg" target="_blank" rel="noopener noreferrer">Grinda</a> Brion VIBBER (CC BY 2.5)</>}.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Resan i en rad: färjan åker mellan kajerna och historierna tänds när de har berättats. */
function Resa({ km, riktning, horda, akt }: { km: number; riktning: Riktning; horda: string[]; akt: string | null }) {
  const andel = (k: number) => `${(100 * (riktning === 'ut' ? k : LANGD_KM - k)) / LANGD_KM}%`
  return (
    <div className="ob-resa" aria-hidden style={{ '--har': andel(km) } as CSSProperties}>
      <span className="ob-resa-gjord" />
      {PLATSER.map(k => <i key={k.id} className={k.id === akt ? 'nu' : horda.includes(k.id) ? 'klar' : undefined} style={{ left: andel(k.km ?? 0) }} />)}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/kreativ/scen-angbat.webp" alt="" />
    </div>
  )
}

function Val<V extends string>({ namn, varde, satt, val }: { namn: string; varde: V; satt: (v: V) => void; val: Array<[V, string]> }) {
  return (
    <div role="group" aria-label={namn}>
      <p>{namn}</p>
      <div className="ob-seg">
        {val.map(([v, text]) => <button key={v} type="button" aria-pressed={v === varde} onClick={() => satt(v)}>{text}</button>)}
      </div>
    </div>
  )
}
