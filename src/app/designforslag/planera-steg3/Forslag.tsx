'use client'
/**
 * Tre förslag på steg 3 i guiden för ny rutt, "Vad vill du uppleva?" (2026-12-15,
 * Tom: "Dags att uppdatera denna sida ... kom med lite förslag", "Ge flera förslag
 * att välja mellan"). Bara förhandsvisning; den riktiga sidan är PlaneraNyClient.
 *
 * Gemensamt för alla tre: samma djupblå havsband med våg som nya Planera, samma
 * kategorifärger och ikoner som kartnålarna och taggarna på ruttkorten (kartnal.ts),
 * och knappen i Planeras blå.
 *
 *   a  Rutnät: sex kort med stor ikon i kategorins färg, bock när valt.
 *   b  Lista: en rad per intresse med vad Svalla letar efter, bock till höger.
 *   c  Allt i havsbandet: rutten, intressena som knappar och knappen på bandet.
 */
import { useState } from 'react'
import { PIN_META, type KartnalKategori } from '@/lib/kartnal'

type Val = 'krog' | 'bastu' | 'bad' | 'brygga' | 'natur' | 'bensin'

/** Beskrivningarna följer det planeraren faktiskt letar efter (INTEREST_PATTERNS i planner.ts). */
const INTRESSEN: { v: Val; namn: string; om: string; nal: KartnalKategori }[] = [
  { v: 'krog', namn: 'Krog & mat', om: 'Restauranger, caféer och barer', nal: 'krog' },
  { v: 'bastu', namn: 'Bastu', om: 'Bastur nära vattnet', nal: 'bastu' },
  { v: 'bad', namn: 'Bad & klippor', om: 'Stränder, badplatser och klippbad', nal: 'bad' },
  { v: 'brygga', namn: 'Brygga & hamn', om: 'Gästhamnar, naturhamnar och ankringsplatser', nal: 'brygga' },
  { v: 'natur', namn: 'Natur & vandring', om: 'Naturreservat och vandringsleder', nal: 'naturhamn' },
  { v: 'bensin', namn: 'Bränslestopp', om: 'Sjömackar med bensin och diesel', nal: 'bensin' },
]

const HAV = 'linear-gradient(160deg, #13202f 0%, #1b3550 50%, #1e5c82 100%)'
const BLA = '#1e5c82'
const SERIF = 'var(--font-display), Georgia, serif'

function NalIkon({ nal, storlek, ring }: { nal: KartnalKategori; storlek: number; ring?: boolean }) {
  const { color, icon } = PIN_META[nal]
  return (
    <span aria-hidden style={{
      width: storlek, height: storlek, borderRadius: '50%', background: color, flexShrink: 0,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      boxShadow: ring ? '0 0 0 2px rgba(255,255,255,0.9)' : undefined,
    }}>
      <svg width={Math.round(storlek * 0.55)} height={Math.round(storlek * 0.55)} viewBox="0 0 24 24" fill="none" stroke="#fff"
        strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: icon }} />
    </span>
  )
}

function Bock({ farg, storlek = 22 }: { farg: string; storlek?: number }) {
  return (
    <span aria-hidden style={{ width: storlek, height: storlek, borderRadius: '50%', background: farg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width={storlek * 0.6} height={storlek * 0.6} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    </span>
  )
}

/** Havsbandets topp: tillbaka, steg 3 av 3 med tre streck, rubrik och rutten. */
function Band({ children, extraBotten = 34, helsida = false }: { children?: React.ReactNode; extraBotten?: number; helsida?: boolean }) {
  return (
    <div style={{ position: 'relative', padding: `12px 20px ${extraBotten}px`, overflow: helsida ? 'visible' : 'hidden', ...(helsida ? { flex: 1, display: 'flex', flexDirection: 'column' } : {}), background: HAV }}>
      <div style={{ maxWidth: 520, width: '100%', margin: '0 auto', ...(helsida ? { flex: 1, display: 'flex', flexDirection: 'column' } : {}) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <span aria-label="Föregående steg" style={{ width: 34, height: 34, borderRadius: 17, background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M15 19l-7-7 7-7" /></svg>
          </span>
          <span style={{ flex: 1, display: 'flex', gap: 6 }} aria-label="Steg 3 av 3">
            {[0, 1, 2].map(i => <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: '#fff', opacity: i < 2 ? 0.55 : 1 }} />)}
          </span>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.7)' }}>Steg 3 av 3</span>
        </div>
        {children}
      </div>
      {!helsida && <svg aria-hidden viewBox="0 0 390 28" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -1, width: '100%', height: 28, display: 'block' }}>
        <path d="M0 18 C 65 4, 130 4, 195 14 S 325 26, 390 10 L 390 28 L 0 28 Z" fill="var(--bg)" />
      </svg>}
    </div>
  )
}

/** Rutten som i Från/Till-rutan på Planera: ring för start, orange prick för mål. */
function Rutt({ ljus }: { ljus: boolean }) {
  const text = ljus ? '#fff' : 'var(--txt)'
  const sek = ljus ? 'rgba(255,255,255,0.7)' : 'var(--txt3)'
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px 10px 14px', borderRadius: 16,
      background: ljus ? 'rgba(255,255,255,0.10)' : 'var(--white)', border: ljus ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(10,30,50,0.06)',
      backdropFilter: ljus ? 'blur(8px)' : undefined, WebkitBackdropFilter: ljus ? 'blur(8px)' : undefined,
    }}>
      <span aria-hidden style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
        <span style={{ width: 10, height: 10, borderRadius: 5, border: `2px solid ${ljus ? '#fff' : BLA}` }} />
        <span style={{ height: 12, borderLeft: `2px dotted ${ljus ? 'rgba(255,255,255,0.45)' : 'rgba(30,92,130,0.35)'}` }} />
        <span style={{ width: 10, height: 10, borderRadius: 5, background: 'var(--acc)' }} />
      </span>
      <span style={{ flex: 1, minWidth: 0, lineHeight: 1.35 }}>
        <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700, color: text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Hammarby Sjöstad</span>
        <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700, color: text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 6 }}>Värtahamnen</span>
      </span>
      <span style={{ textAlign: 'right', flexShrink: 0 }}>
        <span style={{ display: 'block', fontSize: 15, fontWeight: 800, color: text }}>~5 km</span>
        <span style={{ display: 'block', fontSize: 11.5, color: sek, marginTop: 2 }}>Kort dagstur</span>
      </span>
      <span aria-label="Byt riktning" style={{
        width: 32, height: 32, borderRadius: 16, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: ljus ? '1px solid rgba(255,255,255,0.25)' : '1px solid rgba(10,30,50,0.10)', color: ljus ? '#fff' : BLA,
      }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 4v16M7 4 3.5 7.5M7 4l3.5 3.5M17 20V4m0 16-3.5-3.5M17 20l3.5-3.5" /></svg>
      </span>
    </div>
  )
}

function Knapp({ antal, vit }: { antal: number; vit?: boolean }) {
  const aktiv = antal > 0
  return (
    <button type="button" disabled={!aktiv} style={{
      width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      padding: '14px 18px', borderRadius: 16, border: 'none', fontFamily: 'inherit', fontSize: 15.5, fontWeight: 800,
      cursor: aktiv ? 'pointer' : 'default', boxSizing: 'border-box',
      color: vit ? (aktiv ? BLA : 'rgba(255,255,255,0.75)') : '#fff',
      boxShadow: aktiv ? (vit ? '0 6px 18px rgba(0,0,0,0.25)' : '0 6px 16px rgba(30,92,130,0.28)') : 'none',
      // Bakgrunden sist: regeln D1 i globals.css gör annars blå knappar orange i ljust läge.
      background: vit ? (aktiv ? '#fff' : 'rgba(255,255,255,0.14)') : (aktiv ? BLA : 'rgba(30,92,130,0.35)'),
    }}>
      {aktiv ? <>Hitta stopp längs vägen <span style={{ opacity: 0.75, fontWeight: 700 }}>· {antal} valda</span></> : 'Välj minst ett intresse'}
    </button>
  )
}

/** Knappen ligger fast nederst, ovanför menyn, så att den alltid syns. */
/** På dator ligger knappen direkt under valen i stället för längst ner i fönstret. */
function DatorStil() {
  return <style>{`@media (min-width: 760px) { .steg3-innehall { flex: none !important; } .steg3-fast { position: static !important; } .steg3-luft { flex: none !important; height: 4px; } }`}</style>
}

function FastKnapp({ antal }: { antal: number }) {
  return (
    <div className="steg3-fast" style={{ position: 'sticky', bottom: 0, padding: '14px 16px 18px', background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, var(--bg) 28%)' }}>
      <div style={{ maxWidth: 520, margin: '0 auto' }}><Knapp antal={antal} /></div>
    </div>
  )
}

function Rubrik({ ljus = true }: { ljus?: boolean }) {
  return (
    <>
      <h1 style={{ fontFamily: SERIF, fontSize: 28, fontWeight: 700, lineHeight: 1.12, color: ljus ? '#fff' : 'var(--txt)', margin: '0 0 6px', letterSpacing: '-0.01em' }}>Vad vill du uppleva?</h1>
      <p style={{ fontSize: 14, lineHeight: 1.45, color: ljus ? 'rgba(255,255,255,0.78)' : 'var(--txt3)', margin: '0 0 14px' }}>
        Välj ett eller flera, så föreslår Svalla stopp längs vägen.
      </p>
    </>
  )
}

export default function Forslag({ v, start }: { v: 'a' | 'b' | 'c'; start: Val[] }) {
  const [valda, setValda] = useState<Val[]>(start)
  const vaxla = (x: Val) => setValda(p => p.includes(x) ? p.filter(y => y !== x) : [...p, x])

  if (v === 'a') {
    return (
      <div style={{ minHeight: '100dvh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
        <Band><Rubrik /><Rutt ljus /></Band>
        <div className="steg3-innehall" style={{ flex: 1, padding: '10px 16px 0', maxWidth: 552, margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {INTRESSEN.map(i => {
              const pa = valda.includes(i.v)
              const farg = PIN_META[i.nal].color
              return (
                <button key={i.v} type="button" aria-pressed={pa} onClick={() => vaxla(i.v)} className="planera-yta" style={{
                  position: 'relative', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit',
                  padding: '16px 14px 14px', borderRadius: 20, minHeight: 112,
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14,
                  border: pa ? `2px solid ${farg}` : '2px solid transparent',
                  boxShadow: pa ? `0 8px 22px ${farg}33` : '0 1px 2px rgba(19,32,47,0.05), 0 6px 18px rgba(19,32,47,0.06)',
                  background: pa ? `color-mix(in srgb, ${farg} 7%, var(--white))` : 'var(--white)',
                }}>
                  <NalIkon nal={i.nal} storlek={42} />
                  <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>{i.namn}</span>
                  {pa && <span style={{ position: 'absolute', top: 12, right: 12 }}><Bock farg={farg} /></span>}
                </button>
              )
            })}
          </div>
        </div>
        <FastKnapp antal={valda.length} />
        <DatorStil />
      </div>
    )
  }

  if (v === 'b') {
    return (
      <div style={{ minHeight: '100dvh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
        <Band><Rubrik /><Rutt ljus /></Band>
        <div className="steg3-innehall" style={{ flex: 1, padding: '10px 16px 0', maxWidth: 552, margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
          <div className="planera-yta" style={{ background: 'var(--white)', borderRadius: 22, overflow: 'hidden', boxShadow: '0 1px 2px rgba(19,32,47,0.05), 0 8px 24px rgba(19,32,47,0.07)' }}>
            {INTRESSEN.map((i, n) => {
              const pa = valda.includes(i.v)
              return (
                <button key={i.v} type="button" aria-pressed={pa} onClick={() => vaxla(i.v)} style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '13px 16px', cursor: 'pointer',
                  fontFamily: 'inherit', textAlign: 'left', border: 'none',
                  borderTop: n === 0 ? 'none' : '1px solid rgba(10,30,50,0.06)',
                  background: pa ? 'rgba(30,92,130,0.05)' : 'transparent',
                }}>
                  <NalIkon nal={i.nal} storlek={40} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>{i.namn}</span>
                    <span className="planera-sekundar" style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', marginTop: 2, lineHeight: 1.35 }}>{i.om}</span>
                  </span>
                  {pa ? <Bock farg={BLA} storlek={24} /> : <span aria-hidden style={{ width: 24, height: 24, borderRadius: 12, border: '2px solid rgba(10,30,50,0.18)', flexShrink: 0, boxSizing: 'border-box' }} />}
                </button>
              )
            })}
          </div>
        </div>
        <FastKnapp antal={valda.length} />
        <DatorStil />
      </div>
    )
  }

  // c: allt på havsbandet
  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: HAV }}>
      <Band extraBotten={20} helsida>
        <Rubrik />
        <Rutt ljus />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '18px 0 20px' }}>
          {INTRESSEN.map(i => {
            const pa = valda.includes(i.v)
            return (
              <button key={i.v} type="button" aria-pressed={pa} onClick={() => vaxla(i.v)} style={{
                display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 14px 7px 7px', borderRadius: 24,
                cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 700,
                border: pa ? '1px solid #fff' : '1px solid rgba(255,255,255,0.22)',
                color: pa ? '#13202f' : '#fff',
                background: pa ? '#fff' : 'rgba(255,255,255,0.08)',
              }}>
                <NalIkon nal={i.nal} storlek={28} ring={!pa} />
                {i.namn}
              </button>
            )
          })}
        </div>
        <div className="steg3-luft" style={{ flex: 1 }} />
        <div style={{ position: 'sticky', bottom: 0, paddingBottom: 'max(4px, env(safe-area-inset-bottom))' }}>
          <Knapp antal={valda.length} vit />
        </div>
      </Band>
      <DatorStil />
    </div>
  )
}
