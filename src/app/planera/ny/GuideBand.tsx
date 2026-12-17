'use client'
/**
 * Det djupblå havsbandet överst i guiden för ny rutt, samma i alla tre steg
 * (steg 3 2026-12-15, steg 1 och 2 2026-12-16 på Toms "Gör samma på steg 1–2").
 * Tillbaka, tre streck för stegen, rubrik i Playfair, en rad under och valfritt
 * innehåll (rutten i steg 3), med vågen mot sidans bakgrund nederst.
 * Utan innehåll (steg 1 och 2) blir bandet lägre, på Toms "du kan göra den lite
 * mindre. Tar en del plats nu" 2026-12-16, så att listan med hamnar syns tidigare.
 */

const HAV = 'linear-gradient(160deg, #13202f 0%, #1b3550 50%, #1e5c82 100%)'
const SERIF = 'var(--font-display), Georgia, serif'

export default function GuideBand({ steg, tillbaka, tillbakaEtikett, inaktiv, rubrik, underrad, children }: {
  steg: 1 | 2 | 3
  tillbaka: () => void
  tillbakaEtikett: string
  inaktiv?: boolean
  rubrik: string
  underrad: React.ReactNode
  children?: React.ReactNode
}) {
  const kompakt = !children
  const vag = kompakt ? 18 : 28
  return (
    <div className="under-klockan under-klockan--mork" style={{ position: 'relative', background: HAV, padding: `10px 20px ${kompakt ? 22 : 34}px`, paddingTop: `calc(${kompakt ? 10 : 12}px + env(safe-area-inset-top, 0px))`, overflow: 'hidden' }}>
      <div style={{ maxWidth: 520, margin: '0 auto' }}>
        <div className="guide-topprad" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: kompakt ? 10 : 16 }}>
          <button type="button" onClick={tillbaka} disabled={inaktiv} aria-label={tillbakaEtikett} style={{
            width: 34, height: 34, borderRadius: 17, border: '1px solid rgba(255,255,255,0.16)', cursor: 'pointer', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, background: 'rgba(255,255,255,0.12)',
          }}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M15 19l-7-7 7-7" /></svg>
          </button>
          <span aria-hidden style={{ flex: 1, display: 'flex', gap: 6 }}>
            {[1, 2, 3].map(i => (
              <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: '#fff', opacity: i < steg ? 0.55 : i === steg ? 1 : 0.18, transition: 'opacity 0.3s ease' }} />
            ))}
          </span>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.7)' }}>Steg {steg} av 3</span>
        </div>

        <h1 className="guide-rubrik" style={{ fontFamily: SERIF, fontSize: kompakt ? 23 : 28, fontWeight: 700, lineHeight: 1.12, color: '#fff', margin: kompakt ? '0 0 3px' : '0 0 6px', letterSpacing: '-0.01em' }}>{rubrik}</h1>
        <p style={{ fontSize: kompakt ? 13.5 : 14, lineHeight: kompakt ? 1.4 : 1.45, color: 'rgba(255,255,255,0.78)', margin: children ? '0 0 14px' : 0 }}>
          {underrad}
        </p>
        {children}
      </div>
      <svg aria-hidden viewBox="0 0 390 28" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -1, width: '100%', height: vag, display: 'block' }}>
        <path d="M0 18 C 65 4, 130 4, 195 14 S 325 26, 390 10 L 390 28 L 0 28 Z" fill="var(--bg)" />
      </svg>
    </div>
  )
}
