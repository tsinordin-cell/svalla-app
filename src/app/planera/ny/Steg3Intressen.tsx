'use client'
/**
 * Steg 3 i guiden för ny rutt, "Vad vill du uppleva?" (2026-12-15, Tom valde
 * förslag A, "Kör A", bland tre förslag på /designforslag/planera-steg3).
 *
 * Samma djupblå havsband med våg som nya Planera överst, med tillbaka, tre streck
 * för stegen, rubriken och rutten. Under bandet sex kort med intressena, var och
 * ett med samma färg och ikon som kartnålarna (PIN_META i kartnal.ts). Valt kort
 * får ram, ljus ton och bock i kategorins färg. Knappen ligger direkt under
 * korten, så att den inte hamnar under menyn eller tipsa-knappen.
 */
import { PIN_META, type KartnalKategori } from '@/lib/kartnal'
import { haversineKm, type Departure, type Interest } from '@/lib/planner-client'

const INTRESSEN: { v: Interest; namn: string; nal: KartnalKategori }[] = [
  { v: 'krog', namn: 'Krog & mat', nal: 'krog' },
  { v: 'bastu', namn: 'Bastu', nal: 'bastu' },
  { v: 'bad', namn: 'Bad & klippor', nal: 'bad' },
  { v: 'brygga', namn: 'Brygga & hamn', nal: 'brygga' },
  { v: 'natur', namn: 'Natur & vandring', nal: 'naturhamn' },
  { v: 'bensin', namn: 'Bränslestopp', nal: 'bensin' },
]

const HAV = 'linear-gradient(160deg, #13202f 0%, #1b3550 50%, #1e5c82 100%)'
const BLA = '#1e5c82'
const SERIF = 'var(--font-display), Georgia, serif'
/** Läses upp av skärmläsare men syns inte. */
const DOLD: React.CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }

function NalIkon({ nal }: { nal: KartnalKategori }) {
  const { color, icon } = PIN_META[nal]
  return (
    <span aria-hidden className="steg3-ikon" style={{
      width: 42, height: 42, borderRadius: '50%', background: color, flexShrink: 0,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <svg width="55%" height="55%" viewBox="0 0 24 24" fill="none" stroke="#fff"
        strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: icon }} />
    </span>
  )
}

function Bock({ farg }: { farg: string }) {
  return (
    <span aria-hidden style={{ width: 22, height: 22, borderRadius: '50%', background: farg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    </span>
  )
}

export default function Steg3Intressen({ start, mal, valda, vaxla, bytRiktning, tillbaka, skapa, fel, sparar }: {
  start: Departure
  mal: Departure
  valda: Interest[]
  vaxla: (v: Interest) => void
  bytRiktning: () => void
  tillbaka: () => void
  skapa: () => void
  fel: string | null
  sparar: boolean
}) {
  const km = Math.round(haversineKm(start.lat, start.lng, mal.lat, mal.lng))
  const turtyp = km < 20 ? 'Kort dagstur' : km < 50 ? 'Dagstur' : km < 100 ? 'Helgtur' : 'Flerdagstur'
  const aktiv = valda.length > 0 && !sparar

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingBottom: 'calc(var(--fb-top) + 16px)' }}>
      <div style={{ position: 'relative', background: HAV, padding: '12px 20px 34px', paddingTop: 'calc(12px + env(safe-area-inset-top, 0px))', overflow: 'hidden' }}>
        <div style={{ maxWidth: 520, margin: '0 auto' }}>
          <div className="steg3-topprad" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <button type="button" onClick={tillbaka} disabled={sparar} aria-label="Föregående steg" style={{
              width: 34, height: 34, borderRadius: 17, border: '1px solid rgba(255,255,255,0.16)', cursor: 'pointer', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, background: 'rgba(255,255,255,0.12)',
            }}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M15 19l-7-7 7-7" /></svg>
            </button>
            <span aria-hidden style={{ flex: 1, display: 'flex', gap: 6 }}>
              {[0, 1, 2].map(i => <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: '#fff', opacity: i < 2 ? 0.55 : 1 }} />)}
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.7)' }}>Steg 3 av 3</span>
          </div>

          <h1 className="steg3-rubrik" style={{ fontFamily: SERIF, fontSize: 28, fontWeight: 700, lineHeight: 1.12, color: '#fff', margin: '0 0 6px', letterSpacing: '-0.01em' }}>Vad vill du uppleva?</h1>
          <p style={{ fontSize: 14, lineHeight: 1.45, color: 'rgba(255,255,255,0.78)', margin: '0 0 14px' }}>
            Välj ett eller flera, så föreslår Svalla stopp längs vägen.
          </p>

          <div className="steg3-rutt" style={{
            display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px 10px 14px', borderRadius: 16,
            border: '1px solid rgba(255,255,255,0.16)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
            background: 'rgba(255,255,255,0.10)',
          }}>
            <span aria-hidden style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
              <span style={{ width: 10, height: 10, borderRadius: 5, border: '2px solid #fff', boxSizing: 'border-box' }} />
              <span style={{ height: 12, borderLeft: '2px dotted rgba(255,255,255,0.45)' }} />
              <span style={{ width: 10, height: 10, borderRadius: 5, background: 'var(--acc)' }} />
            </span>
            <span style={{ flex: 1, minWidth: 0, lineHeight: 1.35 }}>
              <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                <span style={DOLD}>Från </span>{start.name}
              </span>
              <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 6 }}>
                <span style={DOLD}>Till </span>{mal.name}
              </span>
            </span>
            <span style={{ textAlign: 'right', flexShrink: 0 }}>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 800, color: '#fff' }}>~{km} km</span>
              <span style={{ display: 'block', fontSize: 11.5, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>{turtyp}</span>
            </span>
            <button type="button" onClick={bytRiktning} disabled={sparar} aria-label="Byt riktning" title="Byt riktning" style={{
              width: 32, height: 32, borderRadius: 16, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid rgba(255,255,255,0.25)', color: '#fff', cursor: 'pointer', padding: 0, background: 'transparent',
            }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 4v16M7 4 3.5 7.5M7 4l3.5 3.5M17 20V4m0 16-3.5-3.5M17 20l3.5-3.5" /></svg>
            </button>
          </div>
        </div>
        <svg aria-hidden viewBox="0 0 390 28" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -1, width: '100%', height: 28, display: 'block' }}>
          <path d="M0 18 C 65 4, 130 4, 195 14 S 325 26, 390 10 L 390 28 L 0 28 Z" fill="var(--bg)" />
        </svg>
      </div>

      <div style={{ padding: '10px 16px 0', maxWidth: 552, margin: '0 auto', boxSizing: 'border-box' }}>
        <div className="steg3-rutnat" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {INTRESSEN.map(i => {
            const pa = valda.includes(i.v)
            const farg = PIN_META[i.nal].color
            return (
              <button key={i.v} type="button" aria-pressed={pa} disabled={sparar} onClick={() => vaxla(i.v)} className="planera-yta steg3-kort" style={{
                position: 'relative', textAlign: 'left', cursor: sparar ? 'default' : 'pointer', fontFamily: 'inherit', color: 'var(--txt)',
                padding: '16px 14px 14px', borderRadius: 20, minHeight: 112,
                display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14,
                border: pa ? `2px solid ${farg}` : '2px solid transparent',
                boxShadow: pa ? `0 8px 22px ${farg}33` : '0 1px 2px rgba(19,32,47,0.05), 0 6px 18px rgba(19,32,47,0.06)',
                background: pa ? `color-mix(in srgb, ${farg} 7%, var(--white))` : 'var(--white)',
              }}>
                <NalIkon nal={i.nal} />
                <span className="steg3-namn" style={{ fontSize: 15, fontWeight: 700, color: 'var(--txt)', lineHeight: 1.3 }}>{i.namn}</span>
                {pa && <span style={{ position: 'absolute', top: 12, right: 12 }}><Bock farg={farg} /></span>}
              </button>
            )
          })}
        </div>

        {fel && <p role="alert" style={{ fontSize: 13, color: 'var(--red, #c03)', margin: '14px 0 0' }}>{fel}</p>}

        <button type="button" onClick={skapa} disabled={!aktiv} aria-busy={sparar} className="steg3-knapp" style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16,
          padding: '14px 18px', borderRadius: 16, border: 'none', fontFamily: 'inherit', fontSize: 15.5, fontWeight: 800,
          cursor: aktiv ? 'pointer' : 'default', boxSizing: 'border-box', color: '#fff',
          boxShadow: aktiv || sparar ? '0 6px 16px rgba(30,92,130,0.28)' : 'none',
          // Bakgrunden sist: regeln D1 i globals.css gör annars blå knappar orange i ljust läge.
          background: aktiv || sparar ? BLA : 'rgba(30,92,130,0.35)',
        }}>
          {sparar ? <>
            <span aria-hidden style={{ width: 16, height: 16, borderRadius: '50%', border: '2.5px solid rgba(255,255,255,0.35)', borderTopColor: '#fff', animation: 'steg3-snurr 0.8s linear infinite' }} />
            Letar stopp längs vägen…
            <style>{`@keyframes steg3-snurr { to { transform: rotate(360deg) } }`}</style>
          </> : aktiv ? <>Hitta stopp längs vägen <span style={{ opacity: 0.75, fontWeight: 700 }}>· {valda.length} valda</span></> : 'Välj minst ett intresse'}
        </button>
      </div>
      {/* Låga skärmar (som iPhone SE): tätare kort så att knappen syns ovanför
          menyn och tipsa-knappen utan att man behöver skrolla. */}
      <style>{`@media (max-height: 760px) {
  .steg3-topprad { margin-bottom: 10px !important; }
  .steg3-rubrik { font-size: 24px !important; }
  .steg3-rutt { padding: 8px 12px 8px 14px !important; }
  .steg3-rutnat { gap: 8px !important; }
  .steg3-kort { min-height: 0 !important; padding: 9px 12px 10px !important; gap: 5px !important; border-radius: 18px !important; }
  .steg3-ikon { width: 30px !important; height: 30px !important; }
  .steg3-namn { font-size: 14px !important; }
  .steg3-knapp { margin-top: 12px !important; padding: 12px 18px !important; }
}`}</style>
    </div>
  )
}
