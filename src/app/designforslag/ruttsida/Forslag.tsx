'use client'

/**
 * Tre utseenden för ruttsidan (2026-12-10). Bara förhandsvisning, se page.tsx.
 * Alla tre visar samma uppgifter som /planera/[id], men med minst hälften av
 * texten borta: siffror och ikoner i stället för meningar, förklaringar bakom
 * ett tryck. Säkerhetsinformationen (passager, sjökort, ansvar) finns kvar.
 */

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import PlaneraMap from '../../planera/[id]/PlaneraMapDynamic'
import Icon from '@/components/Icon'
import type { KartnalKategori } from '@/lib/kartnal'
import { estimateTravelTime, type BoatProfile } from '@/lib/routeTime'
import { useDagsljus } from '../../planera/[id]/PlaneraDagsljus'

export type Variant = 'a' | 'b' | 'c'
export type Langs = {
  key: string; namn: string; typ: string; under: string; ikon: string
  farg: string; distKm: number; t: number; href: string
}
type Rutt = {
  id: string; start: string; mal: string
  startLat: number; startLng: number; endLat: number; endLng: number
  intressen: string[]
}
type MapStop = { lat: number; lng: number; name: string; reason: string; color: string; emoji: string }
// Ruttsidans karta ritar Utforskas nålar sedan 2026-12-10 och vill ha kategorin.
const FORSLAG_KAT: Record<string, KartnalKategori> = {
  'Krog längs rutten': 'krog', 'Bastu längs rutten': 'bastu', 'Badplats längs rutten': 'bad',
  'Brygga att lägga till vid': 'brygga', 'Bränslestopp längs rutten': 'bensin',
}
type Vind = {
  band: string; medelMs: number; byarMs: number | null
  punkter: Array<{ namn: string; ms: number | null; grad: number | null; kompass: string | null }>
}
type Passage = {
  namn: string; maxDjupM: number | null; segelfriHojdM: number | null; skyltad?: boolean
  oppningsbarBro?: { namn: string; oppettider: string; kontakt: string } | null
}
type Quality = 'precomputed' | 'grid' | 'waypoint' | 'unavailable'

const SANS = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', system-ui, Helvetica, Arial, sans-serif"
const SERIF = "var(--font-display), Georgia, 'Times New Roman', serif"
const SIFFROR: CSSProperties = { fontFamily: SANS, fontVariantNumeric: 'lining-nums tabular-nums', letterSpacing: '-0.03em' }

const BAND: Record<string, string> = { calm: 'Lugnt', moderate: 'Måttligt', fresh: 'Friskt', strong: 'Hårt', unknown: 'Okänt' }
const BATAR: Array<{ p: BoatProfile; label: string; ikon: string }> = [
  { p: 'segel', label: 'Segel', ikon: 'sailboat' },
  { p: 'motor', label: 'Motor', ikon: 'ship' },
  { p: 'kajak', label: 'Kajak', ikon: 'paddle' },
]

const komma = (n: number) => String(n).replace('.', ',')
const kmText = (d: number) => (d < 1 ? '<1 km' : `${komma(Math.round(d * 10) / 10)} km`)

function pathKm(path: [number, number][]): number {
  let d = 0
  for (let i = 1; i < path.length; i++) {
    const [a1, o1] = path[i - 1]!
    const [a2, o2] = path[i]!
    const r = Math.PI / 180
    const x = Math.sin(((a2 - a1) * r) / 2) ** 2 + Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin(((o2 - o1) * r) / 2) ** 2
    d += 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))
  }
  return d
}

/** true på dator, false i mobil, null innan webbläsaren svarat. */
function useDesk(): boolean | null {
  const [d, setD] = useState<boolean | null>(null)
  useEffect(() => {
    const m = window.matchMedia('(min-width: 900px)')
    setD(m.matches)
    const f = () => setD(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return d
}

/** Hämtar sjöleden precis som ruttsidan gör. */
function useSjoled(r: Rutt) {
  const [path, setPath] = useState<[number, number][] | null>(null)
  const [quality, setQuality] = useState<Quality | null>(null)
  const [passager, setPassager] = useState<Passage[]>([])
  const [km, setKm] = useState<number>(0)
  useEffect(() => {
    let av = false
    fetch('/api/route/calculate', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ startLat: r.startLat, startLng: r.startLng, endLat: r.endLat, endLng: r.endLng, routeId: r.id }),
    })
      .then(res => res.json())
      .then((d: { path: [number, number][] | null; quality?: Quality; passager?: Passage[] }) => {
        if (av) return
        setPath(d.path); setQuality(d.quality ?? null); setPassager(d.passager ?? [])
        if (d.path && d.path.length > 1) setKm(Math.round(pathKm(d.path)))
      })
      .catch(() => {})
    return () => { av = true }
  }, [r])
  return { path, quality, passager, km }
}

/** Kartan från ruttsidan, men med höjd och hörn som förslaget vill ha. */
function Karta({ r, stops, path, quality, hojd, radie = 0, className }: {
  r: Rutt; stops: MapStop[]; path: [number, number][] | null; quality: Quality | null
  hojd: string; radie?: number; className?: string
}) {
  return (
    <div className={`dfk ${className ?? ''}`} style={{ ['--kh' as string]: hojd, ['--kr' as string]: `${radie}px` } as CSSProperties}>
      <PlaneraMap
        startLat={r.startLat} startLng={r.startLng} startName={r.start}
        endLat={r.endLat} endLng={r.endLng} endName={r.mal}
        stops={stops.map(s => ({ lat: s.lat, lng: s.lng, name: s.name, kat: FORSLAG_KAT[s.reason] ?? 'annat' }))} seaPath={path} quality={quality}
      />
    </div>
  )
}

const KARTCSS = `
.dfk{position:relative;z-index:0}
.dfk>div{margin-bottom:0!important}
.dfk>div[role=status]{height:var(--kh)!important;border-radius:var(--kr)!important;border:none!important}
.dfk>div>div:first-child>div:first-child{height:var(--kh)!important;border-radius:var(--kr)!important;border:none!important}
.dfk>div>div:last-child{display:none!important}
@media (max-width:899px){.dfk .leaflet-control-zoom{display:none}}
.df-scroll{scrollbar-width:none}.df-scroll::-webkit-scrollbar{display:none}
.df-tryck{transition:transform .12s ease}.df-tryck:active{transform:scale(.97)}
`

/** "2 h 9 min" med stora siffror och små enheter. */
function Tid({ p, km, stor, enhet }: { p: BoatProfile; km: number; stor: number; enhet: CSSProperties }) {
  if (!km) return <span style={{ ...SIFFROR, fontSize: stor, fontWeight: 700, opacity: 0.25 }}>–</span>
  const t = estimateTravelTime(km, p)
  return (
    <span style={{ ...SIFFROR, fontSize: stor, fontWeight: 700, lineHeight: 1 }}>
      {t.hours > 0 && <>{t.hours}<span style={enhet}> h </span></>}
      {t.hours > 0 ? String(t.minutes).padStart(2, '0') : t.minutes}
      <span style={enhet}> min</span>
    </span>
  )
}

function passageSammanfattning(ps: Passage[]): string {
  const djup = ps.map(p => p.maxDjupM).filter((x): x is number => x != null)
  const hojd = ps.map(p => p.segelfriHojdM).filter((x): x is number => x != null)
  const bitar: string[] = []
  if (djup.length) bitar.push(`max ${komma(Math.min(...djup))} m djupgående`)
  if (hojd.length) bitar.push(`${komma(Math.min(...hojd))} m segelfri höjd`)
  return bitar.join(' · ')
}

function passageRad(p: Passage): string {
  const b: string[] = []
  if (p.maxDjupM != null) b.push(`${p.skyltad ? 'skyltat ' : ''}max ${komma(p.maxDjupM)} m djupgående`)
  if (p.segelfriHojdM != null) b.push(`segelfri höjd ${komma(p.segelfriHojdM)} m${p.oppningsbarBro ? ' vid stängd bro' : ''}`)
  return b.join(', ')
}

const RADGIVNING = 'Kontrollera att din båt tar sig igenom och läs av aktuellt sjökort: djupet varierar med vattenstånd.'
const ANSVAR = 'Rutten är ett förslag, inte en navigationsanvisning. Använd alltid uppdaterat sjökort, GPS och VHF och kontrollera väder innan avgång. Svalla tar inte ansvar för navigationsbeslut.'

/** Passagerna på en rad, listan bakom ett tryck. Samma uppgifter som i dag. */
function Passager({ ps, mork }: { ps: Passage[]; mork?: boolean }) {
  const [oppen, setOppen] = useState(false)
  if (!ps.length) return null
  const amber = mork ? '#f5b34a' : '#a4561e'
  return (
    <div style={{
      borderRadius: 16,
      background: mork ? 'rgba(245,179,74,0.10)' : 'rgba(232,146,74,0.10)',
      border: `1px solid ${mork ? 'rgba(245,179,74,0.25)' : 'rgba(232,146,74,0.28)'}`,
    }}>
      <button type="button" onClick={() => setOppen(o => !o)} style={{
        all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%',
        display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
      }}>
        <span style={{ color: amber, display: 'inline-flex' }}><Icon name="warning" size={18} stroke={2.2} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: mork ? '#fff' : 'var(--txt)' }}>
            {ps.length} {ps.length === 1 ? 'trång passage' : 'trånga passager'}
          </span>
          <span style={{ display: 'block', fontSize: 12.5, color: mork ? 'rgba(255,255,255,0.65)' : 'var(--txt2)' }}>
            {passageSammanfattning(ps)}
          </span>
        </span>
        <span style={{ color: mork ? 'rgba(255,255,255,0.6)' : 'var(--txt3)', display: 'inline-flex', transform: oppen ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>
          <Icon name="chevronRight" size={18} />
        </span>
      </button>
      {oppen && (
        <div style={{ padding: '0 14px 12px 44px', fontSize: 13, lineHeight: 1.5, color: mork ? 'rgba(255,255,255,0.8)' : 'var(--txt2)' }}>
          {ps.map(p => (
            <div key={p.namn} style={{ padding: '4px 0' }}>
              <strong style={{ color: mork ? '#fff' : 'var(--txt)' }}>{p.namn}</strong>: {passageRad(p)}.
              {p.oppningsbarBro && <> {p.oppningsbarBro.namn} öppnas {p.oppningsbarBro.oppettider} ({p.oppningsbarBro.kontakt}).</>}
            </div>
          ))}
          <div style={{ marginTop: 6 }}>{RADGIVNING}</div>
        </div>
      )}
    </div>
  )
}

/** Ansvarstexten som en rad, hela texten bakom "Läs mer". */
function Ansvar({ mork }: { mork?: boolean }) {
  const [oppen, setOppen] = useState(false)
  const f = mork ? 'rgba(255,255,255,0.55)' : 'var(--txt3)'
  return (
    <p style={{ fontSize: 12, lineHeight: 1.5, color: f, margin: 0, textAlign: 'center' }}>
      {oppen ? ANSVAR : 'Förslag, inte navigationsanvisning. Följ sjökort.'}{' '}
      {!oppen && (
        <button type="button" onClick={() => setOppen(true)} style={{ all: 'unset', cursor: 'pointer', textDecoration: 'underline', fontWeight: 600 }}>
          Läs mer
        </button>
      )}
    </p>
  )
}

function Segment({ val, setVal, mork }: { val: BoatProfile; setVal: (p: BoatProfile) => void; mork?: boolean }) {
  return (
    <div style={{
      display: 'flex', padding: 3, borderRadius: 12, gap: 2,
      background: mork ? 'rgba(255,255,255,0.08)' : 'rgba(30,92,130,0.08)',
    }}>
      {BATAR.map(b => {
        const vald = b.p === val
        return (
          <button key={b.p} type="button" onClick={() => setVal(b.p)} style={{
            all: 'unset', cursor: 'pointer', flex: 1, textAlign: 'center',
            padding: '7px 0', borderRadius: 9, fontSize: 13, fontWeight: 650, fontFamily: SANS,
            background: vald ? (mork ? 'rgba(255,255,255,0.16)' : '#fff') : 'transparent',
            color: vald ? (mork ? '#fff' : 'var(--sea)') : (mork ? 'rgba(255,255,255,0.6)' : 'var(--txt3)'),
            boxShadow: vald && !mork ? '0 1px 3px rgba(0,30,50,0.12)' : 'none',
          }}>
            {b.label}
          </button>
        )
      })}
    </div>
  )
}

function Rund({ ikon, farg = '#1e5c82', storlek = 40, bg }: { ikon: string; farg?: string; storlek?: number; bg?: string }) {
  return (
    <span style={{
      width: storlek, height: storlek, borderRadius: '50%', flexShrink: 0,
      background: bg ?? 'rgba(30,92,130,0.08)', color: farg,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <Icon name={ikon as 'pin'} size={Math.round(storlek * 0.5)} stroke={2} />
    </span>
  )
}

function Handling({ ikon, label, mork }: { ikon: string; label: string; mork?: boolean }) {
  return (
    <div className="df-tryck" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
      <span style={{
        width: 52, height: 52, borderRadius: 16,
        background: mork ? 'rgba(255,255,255,0.08)' : 'rgba(30,92,130,0.08)',
        border: mork ? '1px solid rgba(255,255,255,0.08)' : 'none',
        color: mork ? '#fff' : 'var(--sea)',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name={ikon as 'pin'} size={22} stroke={2} />
      </span>
      <span style={{ fontSize: 12, fontWeight: 600, color: mork ? 'rgba(255,255,255,0.8)' : 'var(--txt2)' }}>{label}</span>
    </div>
  )
}

function VindPil({ grad, farg }: { grad: number | null; farg: string }) {
  if (grad == null) return null
  // Pilen pekar dit vinden blåser, alltså motsatt håll mot där den kommer ifrån.
  return (
    <svg viewBox="0 0 24 24" width={14} height={14} style={{ transform: `rotate(${grad + 180}deg)` }} aria-hidden>
      <path d="M12 3l5 14-5-3-5 3z" fill={farg} />
    </svg>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

export default function Forslag(props: {
  variant: Variant; rutt: Rutt; langs: Langs[]; mapStops: MapStop[]
  passageT: Record<string, number>; vind: Vind | null
}) {
  return (
    <>
      <style>{KARTCSS}</style>
      {props.variant === 'a' && <ForslagA {...props} />}
      {props.variant === 'b' && <ForslagB {...props} />}
      {props.variant === 'c' && <ForslagC {...props} />}
    </>
  )
}

type P = Parameters<typeof Forslag>[0]

// ── A: Kartan först (Apple Maps) ────────────────────────────────────────────
function ForslagA({ rutt, langs, mapStops, vind }: P) {
  const { path, quality, passager, km } = useSjoled(rutt)
  const [batt, setBatt] = useState<BoatProfile>('segel')
  const dl = useDagsljus(km, rutt.endLat, rutt.endLng)
  const verifierad = quality === 'precomputed' || quality === 'grid'

  return (
    <div className="dfa" style={{ background: 'var(--bg)', minHeight: '100dvh', fontFamily: SANS }}>
      <style>{`
        .dfa-grid{display:block}
        .dfa-karta{position:relative}
        .dfa-ark{position:relative;z-index:2;margin-top:-28px;border-radius:28px 28px 0 0}
        @media (min-width:900px){
          .dfa-grid{display:grid;grid-template-columns:minmax(0,1fr) 460px;min-height:100vh}
          .dfa-karta{position:sticky;top:0;height:100vh}
          .dfa-ark{margin-top:0;border-radius:0;box-shadow:-12px 0 40px rgba(0,30,50,0.08);max-height:100vh;overflow-y:auto}
          .dfa-handtag{display:none}
        }
      `}</style>
      <div className="dfa-grid">
        <div className="dfa-karta">
          <Karta r={rutt} stops={mapStops} path={path} quality={quality} hojd="min(62vh, 560px)" className="dfa-kartyta" />
          <style>{'@media (min-width:900px){.dfa-kartyta{--kh:100vh!important}}'}</style>
          {/* Glasknappar ovanpå kartan */}
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, zIndex: 3, pointerEvents: 'none',
            padding: 'calc(14px + env(safe-area-inset-top,0px)) 16px 40px',
            background: 'linear-gradient(180deg, rgba(10,30,45,0.35), transparent)',
            display: 'flex', justifyContent: 'space-between',
          }}>
            {['chevronLeft', 'send'].map(i => (
              <span key={i} style={{
                pointerEvents: 'auto', width: 40, height: 40, borderRadius: '50%',
                background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
                boxShadow: '0 2px 10px rgba(0,30,50,0.18)', color: '#14303f',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Icon name={i as 'pin'} size={18} stroke={2.4} />
              </span>
            ))}
          </div>
        </div>

        <div className="dfa-ark" style={{ background: 'var(--white)', padding: '10px 20px 120px' }}>
          <div className="dfa-handtag" style={{ width: 38, height: 5, borderRadius: 3, background: 'rgba(0,30,50,0.15)', margin: '0 auto 16px' }} />
          <div style={{ paddingTop: 6 }}>
            <h1 style={{ fontFamily: SERIF, fontSize: 30, lineHeight: 1.1, fontWeight: 700, color: 'var(--txt)', margin: 0, letterSpacing: '-0.02em' }}>
              {rutt.start} <span style={{ color: 'var(--acc)' }}>→</span> {rutt.mal}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, fontSize: 13.5, color: 'var(--txt3)' }}>
              <span>{km ? `${km} km sjöväg` : 'Beräknar…'}</span>
              {verifierad && <>
                <span>·</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#157a3e', fontWeight: 600 }}>
                  <Icon name="check" size={14} stroke={2.6} /> Beräknad sjöled
                </span>
              </>}
            </div>
          </div>

          <div style={{ marginTop: 20 }}><Segment val={batt} setVal={setBatt} /></div>

          {/* Tre stora siffror */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr 1fr', marginTop: 18, color: 'var(--txt)' }}>
            {[
              { v: <Tid p={batt} km={km} stor={30} enhet={{ fontSize: 14, fontWeight: 600, color: 'var(--txt3)', letterSpacing: 0 }} />, l: 'Restid' },
              { v: <span style={{ ...SIFFROR, fontSize: 30, fontWeight: 700 }}>{dl?.senast[batt].text ?? '–'}</span>, l: 'Avgå senast' },
              { v: <span style={{ ...SIFFROR, fontSize: 30, fontWeight: 700 }}>{dl?.ner ?? '–'}</span>, l: 'Solnedgång' },
            ].map((x, i) => (
              <div key={i} style={{ paddingLeft: i ? 14 : 0, borderLeft: i ? '1px solid rgba(0,30,50,0.08)' : 'none' }}>
                <div>{x.v}</div>
                <div style={{ fontSize: 12, color: 'var(--txt3)', marginTop: 6, fontWeight: 500 }}>{x.l}</div>
              </div>
            ))}
          </div>

          {/* Vind på en rad */}
          {vind && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 20, padding: '12px 0', borderTop: '1px solid rgba(0,30,50,0.07)', borderBottom: '1px solid rgba(0,30,50,0.07)' }}>
              <Rund ikon="wind" storlek={34} />
              <span style={{ flex: 1, fontSize: 14, color: 'var(--txt)' }}>
                <strong>{BAND[vind.band] ?? ''}</strong>
                <span style={{ color: 'var(--txt2)' }}> · {komma(vind.medelMs)} m/s{vind.byarMs != null && `, byar ${komma(vind.byarMs)}`}</span>
              </span>
              <span style={{ display: 'flex', gap: 6 }}>
                {vind.punkter.map(p => <VindPil key={p.namn} grad={p.grad} farg="#2a9d5c" />)}
              </span>
            </div>
          )}

          <div style={{ marginTop: 14 }}><Passager ps={passager} /></div>

          {/* Huvudknapp och fyra handlingar */}
          <div className="df-tryck" style={{
            marginTop: 20, height: 56, borderRadius: 16, background: '#b5591a', color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
            fontSize: 17, fontWeight: 700, boxShadow: '0 8px 24px rgba(181,89,26,0.30)', cursor: 'pointer',
          }}>
            <Icon name="navigation" size={20} stroke={2.4} /> Starta turen
          </div>
          <div style={{ display: 'flex', marginTop: 18 }}>
            <Handling ikon="check" label="Logga" />
            <Handling ikon="flag" label="Besökt" />
            <Handling ikon="bookmark" label="Spara" />
            <Handling ikon="send" label="Dela" />
          </div>

          {/* Längs vägen: kort i sidled */}
          <h2 style={{ fontFamily: SANS, fontSize: 19, fontWeight: 700, color: 'var(--txt)', margin: '30px 0 12px', letterSpacing: '-0.01em' }}>
            Längs vägen <span style={{ color: 'var(--txt3)', fontWeight: 500 }}>{langs.length}</span>
          </h2>
          <div className="df-scroll" style={{ display: 'flex', gap: 10, overflowX: 'auto', margin: '0 -20px', padding: '2px 20px 6px' }}>
            {langs.map(l => (
              <div key={l.key} className="df-tryck" style={{
                flex: '0 0 150px', borderRadius: 18, padding: 14, background: '#fff',
                boxShadow: '0 1px 2px rgba(0,30,50,0.06), 0 6px 18px rgba(0,30,50,0.06)',
              }}>
                <Rund ikon={l.ikon} farg={l.farg} storlek={38} bg={`${l.farg}14`} />
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt)', marginTop: 12, lineHeight: 1.25, minHeight: 36 }}>{l.namn}</div>
                <div style={{ fontSize: 12, color: 'var(--txt3)', marginTop: 4 }}>{l.typ} · {kmText(l.distKm)}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 32 }}><Ansvar /></div>
        </div>
      </div>
    </div>
  )
}

// ── B: Siffror och tidslinje (Strava, Komoot) ───────────────────────────────
function ForslagB({ rutt, langs, mapStops, vind, passageT }: P) {
  const { path, quality, passager, km } = useSjoled(rutt)
  const [batt, setBatt] = useState<BoatProfile>('segel')
  const dl = useDagsljus(km, rutt.endLat, rutt.endLng)

  // Start, öar, stopp, passager och mål i den ordning man möter dem.
  type Nod = { key: string; t: number; typ: 'start' | 'mal' | 'plats' | 'passage'; l?: Langs; p?: Passage }
  const noder: Nod[] = [
    { key: 'start', t: -1, typ: 'start' },
    ...langs.map((l): Nod => ({ key: l.key, t: l.t, typ: 'plats', l })),
    ...passager.map((p): Nod => ({ key: `p-${p.namn}`, t: passageT[p.namn] ?? 0.99, typ: 'passage', p })),
    { key: 'mal', t: 2, typ: 'mal' },
  ]
  noder.sort((a, b) => a.t - b.t)
  const desk = useDesk()

  const stat = (v: ReactNode, l: string, i: number) => (
    <div key={l} style={{ flex: 1, paddingLeft: i ? 18 : 0, borderLeft: i ? '1px solid rgba(0,30,50,0.1)' : 'none' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--txt3)', marginBottom: 6 }}>{l}</div>
      <div style={{ color: 'var(--txt)' }}>{v}</div>
    </div>
  )
  const enhet: CSSProperties = { fontSize: 16, fontWeight: 600, color: 'var(--txt3)', letterSpacing: 0 }

  return (
    <div style={{ background: '#fffdf8', minHeight: '100dvh', fontFamily: SANS }}>
      <style>{`
        .dfb-wrap{max-width:560px;margin:0 auto;padding:calc(18px + env(safe-area-inset-top,0px)) 20px 140px}
        .dfb-cols{display:block}
        .dfb-karta{margin:22px 0 26px}
        @media (min-width:900px){
          .dfb-wrap{max-width:1120px;padding:40px 40px 80px}
          .dfb-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:48px;align-items:start}
          .dfb-karta{position:sticky;top:32px;margin:0}
        }
      `}</style>
      <div className="dfb-wrap">
        <div className="dfb-cols">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--sea)', fontSize: 14, fontWeight: 600 }}>
              <Icon name="chevronLeft" size={18} stroke={2.4} /> Rutter
            </div>
            <h1 style={{ fontFamily: SERIF, fontSize: 40, lineHeight: 1.02, fontWeight: 700, color: 'var(--txt)', margin: '18px 0 0', letterSpacing: '-0.025em' }}>
              {rutt.start}<br /><span style={{ color: 'var(--acc)' }}>→</span> {rutt.mal}
            </h1>

            <div style={{ display: 'flex', marginTop: 26 }}>
              {[
                stat(<span style={{ ...SIFFROR, fontSize: 34, fontWeight: 700 }}>{km || '–'}<span style={enhet}> km</span></span>, 'Sjöväg', 0),
                stat(<Tid p={batt} km={km} stor={34} enhet={enhet} />, 'Restid', 1),
                stat(<span style={{ ...SIFFROR, fontSize: 34, fontWeight: 700 }}>{dl?.senast[batt].text ?? '–'}</span>, 'Avgå senast', 2),
              ]}
            </div>

            {/* Båttyp som text med understreck */}
            <div style={{ display: 'flex', gap: 22, marginTop: 20, borderBottom: '1px solid rgba(0,30,50,0.08)' }}>
              {BATAR.map(b => (
                <button key={b.p} type="button" onClick={() => setBatt(b.p)} style={{
                  all: 'unset', cursor: 'pointer', padding: '0 0 10px', fontSize: 14, fontWeight: 650,
                  color: b.p === batt ? 'var(--txt)' : 'var(--txt3)',
                  borderBottom: `2px solid ${b.p === batt ? 'var(--acc)' : 'transparent'}`, marginBottom: -1,
                }}>{b.p === 'kajak' ? 'Kajak' : `${b.label}båt`}</button>
              ))}
              {vind && (
                <span style={{ marginLeft: 'auto', paddingBottom: 10, fontSize: 13, color: 'var(--txt2)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <VindPil grad={vind.punkter[1]?.grad ?? null} farg="var(--txt2)" />
                  {komma(vind.medelMs)} m/s
                </span>
              )}
            </div>

            {desk === false && (
              <div className="dfb-karta">
                <Karta r={rutt} stops={mapStops} path={path} quality={quality} hojd="280px" radie={20} />
              </div>
            )}

            {/* Tidslinjen */}
            <div style={{ marginTop: 8 }}>
              {noder.map((n, i) => {
                const sist = i === noder.length - 1
                const punkt = n.typ === 'start' || n.typ === 'mal'
                const farg = n.typ === 'start' ? '#0e8a52' : n.typ === 'mal' ? '#a14515' : n.typ === 'passage' ? '#c47820' : (n.l?.farg ?? '#1e5c82')
                return (
                  <div key={n.key} style={{ display: 'flex', gap: 16 }}>
                    <div style={{ width: 28, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <span style={{
                        width: punkt ? 16 : 28, height: punkt ? 16 : 28, marginTop: punkt ? 4 : 0, borderRadius: '50%', flexShrink: 0,
                        background: punkt ? farg : '#fff', border: punkt ? '3px solid #fff' : `1.5px solid ${farg}40`,
                        boxShadow: punkt ? `0 0 0 2px ${farg}` : 'none', color: farg,
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        {!punkt && <Icon name={(n.typ === 'passage' ? 'warning' : n.l!.ikon) as 'pin'} size={14} stroke={2.2} />}
                      </span>
                      {!sist && <span style={{ flex: 1, width: 2, background: 'rgba(30,92,130,0.15)', margin: '4px 0' }} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0, paddingBottom: sist ? 0 : 20 }}>
                      {n.typ === 'start' && <Rubrik namn={rutt.start} under="Start" />}
                      {n.typ === 'mal' && <Rubrik namn={rutt.mal} under={dl ? `Mål · solen går ner ${dl.ner}` : 'Mål'} />}
                      {n.typ === 'plats' && <Rubrik namn={n.l!.namn} under={`${n.l!.typ} · ${kmText(n.l!.distKm)} från rutten`} />}
                      {n.typ === 'passage' && <Rubrik namn={n.p!.namn} under={passageRad(n.p!)} varning />}
                    </div>
                  </div>
                )
              })}
              {passager.length > 0 && (
                <p style={{ fontSize: 12.5, color: 'var(--txt3)', margin: '14px 0 0 44px', lineHeight: 1.5 }}>{RADGIVNING}</p>
              )}
            </div>

            <div className="df-tryck" style={{
              marginTop: 30, height: 56, borderRadius: 28, background: '#14303f', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
              fontSize: 16.5, fontWeight: 700, cursor: 'pointer',
            }}>
              <Icon name="navigation" size={19} stroke={2.4} /> Starta turen
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 22, marginTop: 16, fontSize: 14, fontWeight: 600, color: 'var(--sea)' }}>
              <span>Logga tur</span><span>Spara</span><span>Dela</span>
            </div>
            <div style={{ marginTop: 28 }}><Ansvar /></div>
          </div>

          {desk === true && (
            <div className="dfb-karta">
              <Karta r={rutt} stops={mapStops} path={path} quality={quality} hojd="calc(100vh - 64px)" radie={24} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Rubrik({ namn, under, varning }: { namn: string; under: string; varning?: boolean }) {
  return (
    <div style={{ paddingTop: 3 }}>
      <div style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--txt)', lineHeight: 1.25 }}>{namn}</div>
      <div style={{ fontSize: 13, color: varning ? '#a4561e' : 'var(--txt3)', marginTop: 2, fontWeight: varning ? 600 : 400 }}>{under}</div>
    </div>
  )
}

// ── C: Kväll till sjöss (mörk) ──────────────────────────────────────────────
function ForslagC({ rutt, langs, mapStops, vind }: P) {
  const { path, quality, passager, km } = useSjoled(rutt)
  const [batt, setBatt] = useState<BoatProfile>('segel')
  const dl = useDagsljus(km, rutt.endLat, rutt.endLng)
  // Den mörka kartstilen väljs efter sajtens tema, så temat sätts före kartan.
  const [klar, setKlar] = useState(false)
  useEffect(() => {
    const html = document.documentElement
    const fore = html.getAttribute('data-theme')
    html.setAttribute('data-theme', 'dark')
    setKlar(true)
    return () => { if (fore) html.setAttribute('data-theme', fore); else html.removeAttribute('data-theme') }
  }, [])

  const BG = '#07141e'
  const glas: CSSProperties = {
    background: 'linear-gradient(160deg, rgba(255,255,255,0.07), rgba(255,255,255,0.03))',
    border: '1px solid rgba(255,255,255,0.08)', borderRadius: 22, padding: 16,
  }
  const etikett: CSSProperties = { fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)' }
  const enhet: CSSProperties = { fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.5)', letterSpacing: 0 }

  return (
    <div style={{ background: BG, minHeight: '100dvh', fontFamily: SANS, color: '#fff' }}>
      <style>{`
        .dfc-in{max-width:560px;margin:0 auto;padding:0 18px 140px}
        .dfc-rutor{display:grid;grid-template-columns:1fr 1fr;gap:10px}
        .dfc-lista{display:flex;flex-direction:column;gap:2px}
        @media (min-width:900px){
          .dfc-in{max-width:1120px;padding:0 40px 80px}
          .dfc-rutor{grid-template-columns:repeat(4,1fr);gap:14px}
          .dfc-lista{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px}
          .dfc-hero{--kh:62vh!important}
          .dfc-titel{font-size:56px!important}
        }
      `}</style>
      <div style={{ position: 'relative' }}>
        {klar ? <Karta r={rutt} stops={mapStops} path={path} quality={quality} hojd="440px" className="dfc-hero" />
          : <div style={{ height: 440 }} />}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none',
          background: `linear-gradient(180deg, rgba(7,20,30,0.55) 0%, rgba(7,20,30,0) 22%, rgba(7,20,30,0) 50%, ${BG} 100%)`,
        }} />
        <div style={{ position: 'absolute', top: 'calc(14px + env(safe-area-inset-top,0px))', left: 16, zIndex: 4 }}>
          <span style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.15)' }}>
            <Icon name="chevronLeft" size={18} stroke={2.4} />
          </span>
        </div>
        <div className="dfc-in" style={{ position: 'absolute', left: 0, right: 0, bottom: 4, zIndex: 4, paddingBottom: 0 }}>
          <div style={{ ...etikett, color: '#f5b34a' }}>Planerad rutt</div>
          <h1 className="dfc-titel" style={{ fontFamily: SERIF, fontSize: 36, lineHeight: 1.02, fontWeight: 700, margin: '8px 0 0', letterSpacing: '-0.02em', color: '#fff', textShadow: '0 2px 20px rgba(0,0,0,0.4)' }}>
            {rutt.start} → {rutt.mal}
          </h1>
        </div>
      </div>

      <div className="dfc-in" style={{ paddingTop: 22 }}>
        <Segment val={batt} setVal={setBatt} mork />

        <div className="dfc-rutor" style={{ marginTop: 12 }}>
          <div style={glas}>
            <div style={etikett}>Restid</div>
            <div style={{ marginTop: 10 }}><Tid p={batt} km={km} stor={32} enhet={enhet} /></div>
          </div>
          <div style={glas}>
            <div style={etikett}>Avgå senast</div>
            <div style={{ ...SIFFROR, fontSize: 32, fontWeight: 700, marginTop: 10 }}>{dl?.senast[batt].text ?? '–'}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginTop: 6 }}>Solen ner {dl?.ner ?? '–'}</div>
          </div>
          <div style={glas}>
            <div style={etikett}>Vind</div>
            <div style={{ ...SIFFROR, fontSize: 32, fontWeight: 700, marginTop: 10 }}>
              {vind ? komma(vind.medelMs) : '–'}<span style={enhet}> m/s</span>
            </div>
            <div style={{ fontSize: 12, color: '#6fd39b', marginTop: 6, fontWeight: 600 }}>
              {vind ? `${BAND[vind.band]}${vind.byarMs != null ? ` · byar ${komma(vind.byarMs)}` : ''}` : ''}
            </div>
          </div>
          <div style={glas}>
            <div style={etikett}>Sjöväg</div>
            <div style={{ ...SIFFROR, fontSize: 32, fontWeight: 700, marginTop: 10 }}>{km || '–'}<span style={enhet}> km</span></div>
            <div style={{ fontSize: 12, color: '#6fd39b', marginTop: 6, fontWeight: 600 }}>
              {quality === 'precomputed' || quality === 'grid' ? 'Beräknad sjöled' : ''}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 10 }}><Passager ps={passager} mork /></div>

        <div className="df-tryck" style={{
          marginTop: 18, height: 58, borderRadius: 18, color: '#1a0d03',
          background: 'linear-gradient(135deg, #f7b955, #e8803a)',
          boxShadow: '0 10px 30px rgba(232,128,58,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
          fontSize: 17, fontWeight: 800, cursor: 'pointer',
        }}>
          <Icon name="navigation" size={20} stroke={2.4} /> Starta turen
        </div>
        <div style={{ display: 'flex', marginTop: 18 }}>
          <Handling ikon="check" label="Logga" mork />
          <Handling ikon="flag" label="Besökt" mork />
          <Handling ikon="bookmark" label="Spara" mork />
          <Handling ikon="send" label="Dela" mork />
        </div>

        <div style={{ ...etikett, margin: '34px 0 10px' }}>Längs vägen · {langs.length}</div>
        <div className="dfc-lista">
          {langs.map(l => (
            <div key={l.key} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <span style={{ width: 42, height: 42, borderRadius: 14, background: 'rgba(255,255,255,0.92)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: l.farg }}>
                <Icon name={l.ikon as 'pin'} size={22} stroke={2} />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 15, fontWeight: 650 }}>{l.namn}</span>
                <span style={{ display: 'block', fontSize: 12.5, color: 'rgba(255,255,255,0.5)', marginTop: 2 }}>{l.typ}{l.under ? ` · ${l.under}` : ''}</span>
              </span>
              <span style={{ ...SIFFROR, fontSize: 13, color: 'rgba(255,255,255,0.55)' }}>{kmText(l.distKm)}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 30 }}><Ansvar mork /></div>
      </div>
    </div>
  )
}
