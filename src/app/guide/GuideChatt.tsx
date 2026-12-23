'use client'
import React, { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { createClient, getViewer } from '@/lib/supabase'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import ThorkelRouteCard from '@/components/thorkel/ThorkelRouteCard'
import ThorkelPlatser from '@/components/thorkel/ThorkelPlatser'
import { THORKEL } from '@/lib/thorkel/persona'
import { track } from '@/lib/analytics-events'
import type { PlanData, TransitData, Platskort } from '@/app/api/guide/route'
import { felText } from '@/lib/thorkel/felText'
import { sparaAnsprak } from '@/lib/ruttAnsprakKlient'
import { PIN_META } from '@/lib/kartnal'
import ThorkelRostKnapp from './ThorkelRostKnapp'
import ThorkelRostFalt from './ThorkelRostFalt'
import { useThorkelRost } from './useThorkelRost'
import { ROST_TEXT } from '@/lib/thorkel/rost'

export type Message = {
  role: 'user' | 'assistant'
  content: string
  followUps?: string[]
  planData?: PlanData | null
  transitData?: TransitData | null
  platskort?: Platskort[]
}

function renderMarkdown(text: string): React.ReactNode[] {
  const segments = text.split(/(\[.+?\]\(.+?\)|\*\*.+?\*\*)/g)
  return segments.map((seg, i) => {
    const link = seg.match(/^\[(.+?)\]\((.+?)\)$/)
    if (link) return <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sea)', fontWeight: 600, textDecoration: 'underline' }}>{link[1]}</a>
    const bold = seg.match(/^\*\*(.+?)\*\*$/)
    if (bold) return <strong key={i}>{bold[1]}</strong>
    return <span key={i}>{seg}</span>
  })
}

function ThinkingDots() {
  return (
    <span style={{ display: 'inline-flex', gap: 5, alignItems: 'center', height: 20 }}>
      {[0, 1, 2].map(i => (
        <span key={i} style={{
          width: 7, height: 7, borderRadius: '50%',
          background: 'var(--thor, #2b3e56)', opacity: 0.3,
          animation: `thorkel-think 1.2s ease-in-out ${i * 0.15}s infinite`,
        }} />
      ))}
      <style>{`
        @keyframes thorkel-think {
          0%, 80%, 100% { opacity: 0.25; transform: translateY(0) }
          40%           { opacity: 0.95; transform: translateY(-2px) }
        }
      `}</style>
    </span>
  )
}

function BlinkingCaret() {
  return (
    <>
      <span aria-hidden style={{
        display: 'inline-block', width: 2, height: '1em',
        marginLeft: 2, verticalAlign: '-0.15em',
        background: 'var(--thor, #2b3e56)',
        animation: 'thorkel-caret 1s steps(1) infinite',
      }} />
      <style>{`
        @keyframes thorkel-caret {
          0%, 49%   { opacity: 1 }
          50%, 100% { opacity: 0 }
        }
      `}</style>
    </>
  )
}

function getContextualSuggestions(): string[] {
  const now = new Date()
  const month = now.getMonth() + 1 // 1–12
  const day = now.getDay()         // 0=sön, 6=lör
  const isWeekend = day === 0 || day === 6
  const isSummer  = month >= 6 && month <= 8
  const isSpring  = month >= 4 && month <= 5
  const isAutumn  = month >= 9 && month <= 10

  if (isWeekend && isSummer) return [
    'Perfekt dagstur för hela familjen i sommar?',
    'Var äter man bäst i ytterskärgården just nu?',
    'Vilka öar ska man undvika i högsäsong?',
    'Bästa naturhamnar att ankra i utan folk?',
    'Övernattning på en ö, vad rekommenderar du?',
    'Bra seglingsrutt för en hel sommardag från Stockholm?',
    'Hur hyr man kajak nära Stockholm?',
    'Brygga med el och dusch nära Sandhamn?',
  ]
  if (isWeekend && isSpring) return [
    'Bra vårtur när öarna precis vaknat?',
    'Var är det lugnt och vackert i maj?',
    'Familjeutflykt till en nära ö i vår?',
    'Var kan man äta bra utan att boka i förväg?',
    'Bästa dagstur med Waxholmsbåten i vår?',
    'Romantisk helgtur för oss två i vår?',
    'Bra öar att segla till i maj?',
    'Är det badbart i skärgården i maj?',
  ]
  if (isWeekend && isAutumn) return [
    'Lugna höstöar utan turister?',
    'Bästa skärgårdstur i september eller oktober?',
    'Var är det fortfarande öppet efter midsommar?',
    'Kräftskiva i skärgården. Var och hur?',
    'Höstvandring i skärgården. Var börjar jag?',
    'Övernattning när det är lugnt och lite billigare?',
    'Fiskeäventyr på hösten, vad rekommenderar du?',
    'Hummerpremären i Bohuslän, när och var?',
  ]
  if (isWeekend) return [
    'Vintervandring eller skidtur i skärgården?',
    'Var kan man ta en varm fika vintertid?',
    'Öar att besöka när det är is och snö?',
    'Lugn helgtur för oss två i vinter?',
    'Öppen restaurang i ytterskärgården på vintern?',
    'Bästa vinterfiske. Var börjar jag?',
    'Kan man segla på vintern i skärgården?',
    'Bästa ön att besöka i januari eller februari?',
  ]
  // Veckodagar — mer praktiska, kortare turer
  //
  // De fem sista tillagda 2026-09-14. Urvalet är inte slumpmässigt: de speglar
  // frågor där Svallas egen data är bättre än konkurrenternas — färjetider,
  // dagskostnad, bilfria öar, havsbastu och badplatser. Havsbastu är dessutom
  // den enda sökterm där vi ligger på plats 1 i Google.
  //
  // Lägg inte till frågor vi inte kan svara bra på. En exempelfråga är ett
  // löfte, och ett tomt svar på en fråga vi själva föreslagit är värre än
  // ingen fråga alls.
  return [
    'Vad passar för en familj med barn under 10 år?',
    'Romantisk helgtur för oss två, budget?',
    'Var kan man boka bord i skärgården nu?',
    'Bra seglingsrutt en hel dag från Stockholm?',
    'Var kan man äta bra utan att ha båt?',
    'Nybörjare, vilken tur börjar jag med?',
    'Bästa stället att bada i ytterskärgården?',
    'Äventyrlig tur med flera stopp och matrestopp?',
    'Hur planerar man sin första skärgårdsresa?',
    'Vad kostar det att hyra båt för en dag?',
    'Vad gör man vid man överbord?',
    'Vad behöver man ha ombord för säkerhets skull?',
    'Vilken ö når jag med Waxholmsbåten på under en timme?',
    'Vad kostar en dagstur till en ö, ungefär?',
    'Vilka öar är bilfria?',
    'Var finns havsbastu i skärgården?',
    'Vilken ö passar om jag aldrig varit i skärgården?',
  ]
}

// ── Fyra förslag med ikon på den tomma sidan (designriktning B "Havet", 2026-12-13) ──
// Nyckeln är den fullständiga frågan ur listorna ovan; det är den som skickas till Thorkel.
// Resten av frågorna finns kvar bakom "Fler förslag", så inga frågor försvinner.
const IKON = {
  kaffe: '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M6 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/>',
  sno: '<path d="M2 12h20"/><path d="M12 2v20"/><path d="m4.9 4.9 14.2 14.2"/><path d="m19.1 4.9-14.2 14.2"/><path d="m9 4 3 3 3-3"/><path d="m9 20 3-3 3 3"/><path d="m4 9 3 3-3 3"/><path d="m20 9-3 3 3 3"/>',
  hjarta: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>',
  ankare: '<path d="M12 22V8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><circle cx="12" cy="5" r="3"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  familj: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  lov: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  steg: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/>',
  fisk: '<path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/>',
  kompass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"/>',
  cykel: '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
  bat: '<path d="M12 10.19V14"/><path d="M12 2v3"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-8.19-3.64a2 2 0 0 0-1.62 0L3 14a11.6 11.6 0 0 0 2.81 7.76"/><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
  hoger: '<path d="m9 18 6-6-6-6"/>',
  bak: '<path d="m15 18-6-6 6-6"/>',
  ny: '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.4 2.6a1 1 0 0 1 3 3l-9 9a2 2 0 0 1-.85.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.85z"/>',
  upp: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
}
const TOPPFORSLAG: Record<string, { t: string; ik: string; f: string }> = {
  // Vinterhelg
  'Var kan man ta en varm fika vintertid?':          { t: 'Varm fika', ik: IKON.kaffe, f: '#c2410c' },
  'Öar att besöka när det är is och snö?':           { t: 'Is och snö', ik: IKON.sno, f: '#0e7490' },
  'Lugn helgtur för oss två i vinter?':              { t: 'Helg för två', ik: IKON.hjarta, f: '#9f1239' },
  'Öppen restaurang i ytterskärgården på vintern?':  { t: 'Öppet i vinter', ik: PIN_META.krog.icon, f: '#1e5c82' },
  // Sommarhelg
  'Perfekt dagstur för hela familjen i sommar?':     { t: 'Dagstur med familjen', ik: IKON.familj, f: '#0e7490' },
  'Var äter man bäst i ytterskärgården just nu?':    { t: 'Bästa maten', ik: PIN_META.krog.icon, f: '#c2410c' },
  'Bästa naturhamnar att ankra i utan folk?':        { t: 'Lugna naturhamnar', ik: IKON.ankare, f: '#1e5c82' },
  'Övernattning på en ö, vad rekommenderar du?':     { t: 'Sova på en ö', ik: PIN_META.boende.icon, f: '#7e22ce' },
  // Vårhelg
  'Bra vårtur när öarna precis vaknat?':             { t: 'Vårtur', ik: IKON.sol, f: '#b45309' },
  'Familjeutflykt till en nära ö i vår?':            { t: 'Familjeutflykt', ik: IKON.familj, f: '#0e7490' },
  'Var kan man äta bra utan att boka i förväg?':     { t: 'Äta utan bokning', ik: PIN_META.krog.icon, f: '#c2410c' },
  'Romantisk helgtur för oss två i vår?':            { t: 'Helg för två', ik: IKON.hjarta, f: '#9f1239' },
  // Hösthelg
  'Lugna höstöar utan turister?':                    { t: 'Lugna höstöar', ik: IKON.lov, f: '#b45309' },
  'Var är det fortfarande öppet efter midsommar?':   { t: 'Öppet efter säsong', ik: PIN_META.krog.icon, f: '#c2410c' },
  'Höstvandring i skärgården. Var börjar jag?':      { t: 'Höstvandring', ik: IKON.steg, f: '#15803d' },
  'Fiskeäventyr på hösten, vad rekommenderar du?':   { t: 'Höstfiske', ik: IKON.fisk, f: '#1e5c82' },
  // Vardagar (de frågor där Svallas egen data är starkast, se kommentaren ovan)
  'Vilken ö passar om jag aldrig varit i skärgården?':      { t: 'Första gången', ik: IKON.kompass, f: '#1e5c82' },
  'Vilken ö når jag med Waxholmsbåten på under en timme?':  { t: 'Nära med båt', ik: IKON.bat, f: '#0e7490' },
  'Var finns havsbastu i skärgården?':                      { t: 'Havsbastu', ik: PIN_META.bastu.icon, f: '#be123c' },
  'Vilka öar är bilfria?':                                  { t: 'Bilfria öar', ik: IKON.cykel, f: '#15803d' },
}

function Ikon({ d, size = 20, color = 'currentColor', w = 2 }: { d: string; size?: number; color?: string; w?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={w}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, display: 'block' }}
    dangerouslySetInnerHTML={{ __html: d }} />
}

// Havet bakom Thorkel: samma kvällsblå som uniformen, ner mot Svallas sjöblå.
const HAV = 'linear-gradient(165deg, #13202f 0%, #22384f 45%, #1e5c82 100%)'

function Vagor() {
  return (
    <svg viewBox="0 0 390 200" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      {[30, 62, 94, 126, 158, 190].map((y, i) => (
        <path key={y} d={`M-10 ${y} C 60 ${y - 14}, 120 ${y + 14}, 195 ${y} S 330 ${y - 14}, 400 ${y}`} fill="none" stroke="#fff" strokeOpacity={0.09 * (1 - i * 0.1)} strokeWidth="1.2" />
      ))}
    </svg>
  )
}

/** Kvällshimmel, öar och vatten bakom Thorkel på den tomma sidan. Ingen riktig plats, bara stämning. */
function Kvallshav() {
  return (
    <svg viewBox="0 0 390 330" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      <defs>
        <linearGradient id="thorkel-himmel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#13202f" /><stop offset=".62" stopColor="#2b3e56" /><stop offset=".9" stopColor="#8a6a58" /><stop offset="1" stopColor="#c98a5a" />
        </linearGradient>
        <linearGradient id="thorkel-vatten" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24425f" /><stop offset="1" stopColor="#13202f" />
        </linearGradient>
      </defs>
      <rect width="390" height="330" fill="url(#thorkel-himmel)" />
      <path d="M0 292 C 40 274, 84 270, 124 286 C 150 279, 172 280, 196 292 Z" fill="#1a2b3d" />
      <path d="M226 292 C 262 266, 306 262, 342 280 C 362 274, 380 277, 390 283 L390 292 Z" fill="#16263a" />
      <rect y="292" width="390" height="38" fill="url(#thorkel-vatten)" />
      {[300, 310, 322].map((y, i) => <path key={y} d={`M${40 + i * 20} ${y} h${310 - i * 40}`} stroke="#efe4cc" strokeOpacity={0.14 - i * 0.03} strokeWidth="1.3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
    </svg>
  )
}

const RUND_KNAPP: React.CSSProperties = {
  width: 38, height: 38, borderRadius: '50%', flexShrink: 0, padding: 0,
  background: 'rgba(255,255,255,0.14)', border: 'none', color: '#fff', cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}

/**
 * Thorkel-chatten. Används av /guide och av förhandsvisningen /designforslag/thorkel-chatt
 * (som skickar in exempelmeddelanden, eftersom chatten kräver inloggning).
 */
export default function GuideChatt({ startMeddelanden, tvingaSmal, forhandsvisning }: {
  startMeddelanden?: Message[]
  /** Bara förhandsvisning: visa skrivfältet utan inloggning (att skicka kräver ändå inloggning). */
  forhandsvisning?: boolean
  /** Bara förhandsvisning: visa den smala balken som när tangentbordet är uppe. */
  tvingaSmal?: boolean
} = {}) {
  const suggestions = getContextualSuggestions()
  const searchParams = useSearchParams()
  const router = useRouter()
  const preselectedTour = searchParams.get('tur')
  const preselectedQ = searchParams.get('fråga') ?? searchParams.get('fraga')

  const [messages, setMessages] = useState<Message[]>(startMeddelanden ?? [])
  const [input, setInput] = useState(
    preselectedQ ? preselectedQ
    : preselectedTour ? `Berätta mer om turen: ${preselectedTour}`
    : ''
  )
  const [loading, setLoading] = useState(false)
  const [authChecked, setAuthChecked] = useState(!!forhandsvisning)
  const [isLoggedIn, setIsLoggedIn] = useState(!!forhandsvisning)
  const [savingPlan, setSavingPlan] = useState(false)
  const [visaFler, setVisaFler] = useState(false)
  // Tangentbordet uppe på telefon: synliga ytan krymper. Då blir havsbilden en smal balk.
  const [tangentbord, setTangentbord] = useState(false)
  const [rostFel, setRostFel] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const rostAktivRef = useRef(false)

  useEffect(() => {
    if (forhandsvisning) return
    const supabase = createClient()
    getViewer(supabase).then(({ data: { user } }) => {
      setIsLoggedIn(!!user)
      setAuthChecked(true)
    })
  }, [])

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const kolla = () => setTangentbord(vv.height < window.innerHeight * 0.78)
    kolla()
    vv.addEventListener('resize', kolla)
    return () => vv.removeEventListener('resize', kolla)
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (!authChecked) return
    if (preselectedQ && isLoggedIn) {
      const timer = setTimeout(() => send(preselectedQ), 400)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 300)
    return () => clearTimeout(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authChecked, isLoggedIn])

  async function savePlan(planData: PlanData) {
    setSavingPlan(true)
    try {
      const res = await fetch('/api/planera/create', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(planData),
      })
      const json = await res.json()
      if (json.id && typeof json.ansprak === 'string') sparaAnsprak(json.id, json.ansprak)
      if (json.id) router.push(`/planera/${json.id}`)
    } catch { /* silent */ } finally {
      setSavingPlan(false)
    }
  }

  async function send(text?: string): Promise<string | null> {
    const msg = (text ?? input).trim()
    if (!msg || loading) return null
    setInput('')

    const userMsg: Message = { role: 'user', content: msg }
    const apiMessages = [...messages, userMsg]
    const assistantIdx = apiMessages.length

    // Add user message + empty assistant slot immediately for streaming display
    setMessages([...apiMessages, { role: 'assistant', content: '' }])
    setLoading(true)
    track('thorkel_fraga', { tecken: msg.length, sida: 'guide' })

    try {
      // ?simulera=krediter på sidan förs vidare; servern bryr sig bara om den på förhandsvisningar.
      const simulera = new URLSearchParams(window.location.search).get('simulera')
      const res = await fetch(simulera ? `/api/guide?simulera=${encodeURIComponent(simulera)}` : '/api/guide', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages.map(m => ({ role: m.role, content: m.content })),
        }),
      })

      if (res.status === 401) {
        const text401 = 'Du behöver logga in för att prata med mig. Jag sparar mina bästa tips till mina egna seglare.'
        setIsLoggedIn(false)
        setMessages(prev => {
          const u = [...prev]
          u[assistantIdx] = { role: 'assistant', content: text401 }
          return u
        })
        return text401
      }
      if (res.status === 429) {
        const text429 = 'Tar en paus, vänta en minut så pratar vi vidare.'
        setMessages(prev => {
          const u = [...prev]
          u[assistantIdx] = { role: 'assistant', content: text429 }
          return u
        })
        return text429
      }

      if (res.body && res.headers.get('content-type')?.includes('text/event-stream')) {
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let accText = ''
        let fick = false
        let felSvar: string | null = null

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            try {
              const event = JSON.parse(line.slice(6)) as { t?: string; done?: boolean; fel?: string; followUps?: string[]; planData?: PlanData | null; transitData?: TransitData | null; platskort?: Platskort[] }
              if (event.fel !== undefined) {
                fick = true
                felSvar = felText(event.fel)
                setMessages(prev => {
                  const u = [...prev]
                  u[assistantIdx] = { role: 'assistant', content: felSvar! }
                  return u
                })
              } else if (event.t !== undefined) {
                fick = true
                accText += event.t
                setMessages(prev => {
                  const u = [...prev]
                  u[assistantIdx] = { role: 'assistant', content: accText }
                  return u
                })
              } else if (event.done) {
                fick = true
                setMessages(prev => {
                  const u = [...prev]
                  u[assistantIdx] = {
                    role: 'assistant',
                    content: accText,
                    followUps: event.followUps ?? [],
                    planData: event.planData ?? null,
                    transitData: event.transitData ?? null,
                    platskort: Array.isArray(event.platskort) ? event.platskort : [],
                  }
                  return u
                })
              }
            } catch { /* ignore malformed SSE line */ }
          }
        }
        if (!fick) throw new Error('tomt svar')
        return felSvar ?? accText
      } else {
        // Fallback for non-stream JSON (shouldn't happen for 200 responses)
        const data = await res.json().catch(() => ({} as { reply?: string }))
        const reply = data.reply ?? 'Något gick fel, försök igen.'
        setMessages(prev => {
          const u = [...prev]
          u[assistantIdx] = { role: 'assistant', content: reply }
          return u
        })
        return reply
      }
    } catch {
      const miss = 'Kunde inte nå Thorkel just nu.'
      setMessages(prev => {
        const u = [...prev]
        u[assistantIdx] = { role: 'assistant', content: miss }
        return u
      })
      return miss
    } finally {
      setLoading(false)
      if (!rostAktivRef.current) setTimeout(() => inputRef.current?.focus(), 100)
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  // Visa separat thinking-bubbla bara om det INTE redan finns en tom assistant-msg
  // i listan (annars renderar messages.map en egen ThinkingDots inuti den bubblan).
  const lastMsg = messages[messages.length - 1]
  const showLoadingDots = loading && lastMsg?.role !== 'assistant'

  const tom = messages.length === 0
  // Stor havsbild bara på den tomma sidan med tangentbordet nere; annars en smal balk.
  const smal = !tom || tangentbord || !!tvingaSmal
  const topp = suggestions.filter(q => TOPPFORSLAG[q]).slice(0, 4)
  const resten = suggestions.filter(q => !topp.includes(q))
  const rost = useThorkelRost({
    tillaten: authChecked && isLoggedIn,
    fragaThorkel: send,
    onFel: setRostFel,
  })
  rostAktivRef.current = rost.aktiv

  useEffect(() => {
    if (!rost.aktiv) return
    inputRef.current?.blur()
    const aktiv = document.activeElement
    if (aktiv instanceof HTMLElement) aktiv.blur()
  }, [rost.aktiv])

  async function tillText() {
    await rost.stoppa()
    window.setTimeout(() => inputRef.current?.focus(), 80)
  }

  return (
    <div className="thorkel-sida under-klockan under-klockan--mork" style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: 'var(--ark)' }}>
      {/* Toppen: havet bakom Thorkel. Stor på den tomma sidan, smal när man chattar.
          Medvetet en div och inte <header>: mörkt läge skriver över alla <header> med en platt bakgrund. */}
      <div style={{
        position: 'relative', flexShrink: 0, overflow: 'hidden', color: '#fff',
        background: HAV,
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: smal ? 46 : 44,
      }}>
        {!smal ? <Kvallshav /> : <>
          <Vagor />
          <svg viewBox="0 0 390 30" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 22, width: '100%', height: 26 }}>
            <path d="M0 30 C 30 16, 70 12, 104 24 C 124 18, 142 19, 160 30 Z" fill="#13202f" fillOpacity=".55" />
            <path d="M214 30 C 250 8, 296 6, 332 20 C 352 14, 374 16, 390 22 L390 30 Z" fill="#13202f" fillOpacity=".5" />
          </svg>
        </>}
        <div style={{ position: 'relative', maxWidth: 760, margin: '0 auto' }}>
          <div style={{ minHeight: 60, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px 0' }}>
            <Link href="/feed" prefetch={false} aria-label="Tillbaka" style={RUND_KNAPP}>
              <Ikon d={IKON.bak} size={22} color="#fff" w={2.4} />
            </Link>
            {smal && <>
              <span style={{ borderRadius: '50%', boxShadow: '0 0 0 2px rgba(239,228,204,0.85)', display: 'inline-flex' }}>
                <ThorkelAvatar size={42} talking={loading} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 20, fontWeight: 700, lineHeight: 1.1 }}>{THORKEL.name}</div>
                <div style={{ fontSize: 12.5, color: 'rgba(239,228,204,0.85)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{THORKEL.aiRad}</div>
              </div>
              {!tom && (
                <button
                  onClick={() => { void rost.stoppa(); setMessages([]); setInput(''); setVisaFler(false); setRostFel(null) }}
                  aria-label="Starta ny konversation" title="Ny konversation"
                  style={RUND_KNAPP}
                >
                  <Ikon d={IKON.ny} size={19} color="#fff" />
                </button>
              )}
            </>}
          </div>
          {!smal && (
            <div style={{ textAlign: 'center', padding: '22px 16px 0' }}>
              <span style={{ display: 'inline-flex', borderRadius: '50%', boxShadow: '0 0 0 3px rgba(239,228,204,0.9), 0 14px 36px rgba(0,0,0,0.35)' }}>
                <ThorkelAvatar size={86} priority />
              </span>
              <div style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 30, fontWeight: 700, marginTop: 14, letterSpacing: '-0.01em' }}>{THORKEL.name}</div>
              <div style={{ fontSize: 14, color: 'rgba(239,228,204,0.85)', marginTop: 4 }}>{THORKEL.aiRad}</div>
            </div>
          )}
        </div>
      </div>

      {/* Arket: allt innehåll ligger i ett ljust ark som går upp över havet, som i Apple Maps. */}
      <div style={{
        flex: 1, minHeight: 0, marginTop: -24, position: 'relative',
        background: 'var(--ark)', borderRadius: '24px 24px 0 0',
        overflowY: 'auto', WebkitOverflowScrolling: 'touch',
      }}>
        <div style={{ maxWidth: 760, margin: '0 auto', padding: tom ? '12px 18px 16px' : '22px 16px 8px' }}>
        {tom && (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span aria-hidden="true" style={{ alignSelf: 'center', width: 38, height: 5, borderRadius: 3, background: 'var(--ark-grepp)', marginBottom: 16 }} />
            <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--txt)', margin: '0 0 14px', letterSpacing: '-0.01em', fontFamily: 'inherit' }}>Vad vill du göra?</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {topp.map(q => {
                const f = TOPPFORSLAG[q]
                if (!f) return null
                return (
                  <button key={q} onClick={() => send(q)} aria-label={q} className="thorkel-rad" style={{
                    display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 54, padding: '0 14px',
                    background: 'var(--bubbla)', border: 'none', borderRadius: 16, cursor: 'pointer', textAlign: 'left',
                    boxShadow: '0 1px 2px rgba(19,32,47,0.05)',
                  }}>
                    <span style={{ width: 32, height: 32, borderRadius: '50%', background: f.f, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Ikon d={f.ik} size={17} color="#fff" />
                    </span>
                    <span style={{ flex: 1, fontSize: 16, fontWeight: 600, color: 'var(--txt)' }}>{f.t}</span>
                    <Ikon d={IKON.hoger} size={18} color="var(--txt3)" />
                  </button>
                )
              })}
            </div>
            {resten.length > 0 && !visaFler && (
              <button onClick={() => setVisaFler(true)} style={{
                alignSelf: 'center', marginTop: 14, padding: '8px 14px', background: 'none', border: 'none',
                fontSize: 15, fontWeight: 600, color: 'var(--sea)', cursor: 'pointer',
              }}>
                Fler förslag
              </button>
            )}
            {visaFler && (
              <div style={{ marginTop: 18, background: 'var(--bubbla)', borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 2px rgba(19,32,47,0.05)' }}>
                {resten.map((q, i) => (
                  <button key={q} onClick={() => send(q)} className="thorkel-rad" style={{
                    display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 50, padding: '12px 14px',
                    background: 'none', border: 'none', borderTop: i ? '1px solid var(--ark-linje)' : 'none',
                    fontSize: 15, color: 'var(--txt)', textAlign: 'left', cursor: 'pointer', lineHeight: 1.35,
                  }}>
                    <span style={{ flex: 1 }}>{q}</span>
                    <Ikon d={IKON.hoger} size={16} color="var(--txt3)" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((m, i) => (
          m.role === 'user' ? (
            <div key={i} style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 18 }}>
              <div style={{
                maxWidth: '78%', padding: '11px 16px', borderRadius: '20px 20px 6px 20px',
                background: 'linear-gradient(160deg, #2b3e56, #1e5c82)', color: '#fff',
                fontSize: 16, lineHeight: 1.45, whiteSpace: 'pre-wrap',
                boxShadow: '0 6px 18px rgba(30,92,130,0.22)',
              }}>
                {m.content}
              </div>
            </div>
          ) : (
          <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 18, alignItems: 'flex-start' }}>
            <div style={{ flexShrink: 0 }}>
              <ThorkelAvatar size={32} talking={loading && i === messages.length - 1} />
            </div>
            {/* Svaret får full bredd, så att kartan och platskorten (svarsstil B) får plats. */}
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{
                alignSelf: 'flex-start', maxWidth: '100%',
                padding: '13px 16px', borderRadius: '6px 20px 20px 20px',
                background: 'var(--bubbla)', color: 'var(--txt)',
                fontSize: 16, lineHeight: 1.55, whiteSpace: 'pre-wrap',
                boxShadow: '0 1px 2px rgba(19,32,47,0.06), 0 6px 20px rgba(19,32,47,0.08)',
              }}>
                {m.content === ''
                  ? <ThinkingDots />
                  : <>{renderMarkdown(m.content)}{loading && i === messages.length - 1 && <BlinkingCaret />}</>
                }
              </div>

              {/* Karta och platskort ur Svallas data (svarsstil B) */}
              {m.platskort && m.platskort.length > 0 && (
                <ThorkelPlatser kort={m.platskort} />
              )}

              {/* Följdfrågor */}
              {m.followUps && m.followUps.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {m.followUps.map((q, qi) => (
                    <button key={qi} onClick={() => send(q)} disabled={loading} style={{
                      minHeight: 40, padding: '9px 14px', borderRadius: 999,
                      background: 'var(--val-bg)', border: 'none',
                      fontSize: 15, color: 'var(--val-txt)', fontWeight: 600, lineHeight: 1.3,
                      cursor: loading ? 'default' : 'pointer', textAlign: 'left',
                    }}>
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {/* Transit route card — shown when Thorkel queried Trafiklab */}
              {m.transitData && m.transitData.trips.length > 0 && (
                <ThorkelRouteCard data={m.transitData} />
              )}

              {/* Save as plan button — shown when Thorkel ran the route planner */}
              {m.planData && (
                <button
                  onClick={() => savePlan(m.planData!)}
                  disabled={savingPlan}
                  style={{
                    padding: '10px 18px', borderRadius: 999,
                    background: savingPlan ? 'rgba(10,123,140,0.4)' : 'var(--sea-knapp)',
                    color: '#fff',
                    border: 'none', cursor: savingPlan ? 'default' : 'pointer',
                    fontSize: 15, fontWeight: 700,
                    alignSelf: 'flex-start',
                    transition: 'all 0.2s',
                  }}
                >
                  {savingPlan ? 'Sparar…' : 'Spara som plan →'}
                </button>
              )}
            </div>
          </div>
          )
        ))}

        {/* Loading dots — only show before first streaming chunk arrives */}
        {showLoadingDots && (
          <div style={{ display: 'flex', gap: 10, marginBottom: 18, alignItems: 'flex-start' }}>
            <ThorkelAvatar size={32} talking />
            <div style={{
              padding: '15px 16px', borderRadius: '6px 20px 20px 20px',
              background: 'var(--bubbla)', boxShadow: '0 1px 2px rgba(19,32,47,0.06), 0 6px 20px rgba(19,32,47,0.08)',
            }}>
              <ThinkingDots />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
        </div>
      </div>

      {/* Skrivfältet. /guide har ingen bottenmeny, så inget utrymme reserveras för en. */}
      <div style={{
        flexShrink: 0, background: 'var(--bubbla)', borderTop: '1px solid var(--ark-linje)',
        padding: '10px 14px calc(env(safe-area-inset-bottom, 0px) + 10px)',
      }}>
        <div style={{ maxWidth: 760, margin: '0 auto' }}>
        {authChecked && !isLoggedIn ? (
          <Link href="/logga-in?returnTo=/guide" style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            minHeight: 48, padding: '12px 18px', borderRadius: 999,
            background: HAV, color: '#fff',
            fontSize: 16, fontWeight: 700, textDecoration: 'none',
            boxShadow: '0 6px 18px rgba(30,92,130,0.25)',
          }}>
            Logga in för att prata med Thorkel →
          </Link>
        ) : (
        <>
        {rost.aktiv ? (
          <ThorkelRostFalt
            fas={rost.fas}
            onSkriv={() => { setRostFel(null); void tillText() }}
            onAvsluta={() => { setRostFel(null); void rost.stoppa() }}
          />
        ) : (
        <div className="thorkel-falt" style={{ display: 'flex', gap: 8, alignItems: 'flex-end', background: 'var(--falt)', borderRadius: 24, padding: 5 }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder={rost.platshallare}
            aria-label="Fråga Thorkel"
            rows={1}
            style={{
              flex: 1, padding: '9px 6px 9px 13px', border: 'none',
              background: 'transparent', fontSize: 16, lineHeight: 1.4, resize: 'none', outline: 'none',
              fontFamily: 'inherit', color: 'var(--txt)',
              maxHeight: 120, overflowY: 'auto',
            }}
          />
          <ThorkelRostKnapp
            aktiv={false}
            fas={rost.fas}
            disabled={loading}
            onClick={() => {
              setRostFel(null)
              inputRef.current?.blur()
              const aktiv = document.activeElement
              if (aktiv instanceof HTMLElement) aktiv.blur()
              void rost.vaxla()
            }}
          />
          <button
            onClick={() => send()}
            disabled={loading || !input.trim()}
            aria-label="Skicka"
            style={{
              width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
              background: input.trim() && !loading ? HAV : 'var(--ark-grepp)',
              border: 'none', cursor: input.trim() && !loading ? 'pointer' : 'default',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 0.2s',
            }}
          >
            <Ikon d={IKON.upp} size={19} color="#fff" w={2.4} />
          </button>
        </div>
        )}
        <span className="sr-only" role="status">{rost.aktiv ? rost.platshallare : ''}</span>
        {rostFel && (
          <p style={{ margin: '8px 6px 0', fontSize: 13, color: 'var(--txt2)', lineHeight: 1.4 }}>{rostFel}</p>
        )}
        {rost.aktiv && rost.forhandsvisning && !rostFel && (
          <p style={{ margin: '8px 6px 0', fontSize: 13, color: 'var(--txt2)', lineHeight: 1.4 }}>{ROST_TEXT.forhandsvisning}</p>
        )}
        </>
        )}
        </div>
      </div>

      <style>{`
        .thorkel-sida {
          --ark: #f5f7fa; --ark-linje: rgba(19,32,47,0.07); --ark-grepp: rgba(19,32,47,0.16);
          --bubbla: #ffffff; --falt: #eef2f6;
          --val-bg: rgba(30,92,130,0.10); --val-txt: #1e5c82;
        }
        [data-theme="dark"] .thorkel-sida {
          --ark: #0b1622; --ark-linje: rgba(255,255,255,0.08); --ark-grepp: rgba(255,255,255,0.18);
          --bubbla: #132130; --falt: #1a2a3b;
          --val-bg: rgba(74,184,212,0.14); --val-txt: #8fd3e6;
        }
        .thorkel-sida textarea::placeholder { color: var(--txt3); }
        /* Fokusringen ritas runt hela det runda fältet i stället för som en fyrkant inuti det. */
        .thorkel-falt textarea:focus, .thorkel-falt textarea:focus-visible { outline: none !important; box-shadow: none !important; }
        /* Mörkt läge ger alla fält en egen bakgrund och kant; här ska fältet smälta in i den runda rutan. */
        [data-theme="dark"] .thorkel-falt textarea { background: transparent !important; border: none !important; }
        .thorkel-falt:focus-within { box-shadow: 0 0 0 2.5px rgba(30,92,130,0.35); }
        .thorkel-rad { transition: transform 120ms ease; }
        .thorkel-rad:active { transform: scale(0.98); }
      `}</style>
    </div>
  )
}

