import SvallaLogo from '@/components/SvallaLogo'
import Icon from '@/components/Icon'

/**
 * Delar till de två tillfälliga provsidorna toppen-a och toppen-b (Tom 2026-12-24: loggan och
 * ikonerna på Profil är suddiga i hemskärmsappen). Tas bort tillsammans med provsidorna.
 */
export const MORK = '#13202f'
export const HERO = 'linear-gradient(160deg, #0d2240 0%, #1a4a5e 50%, #0a7b8c 100%)'

/** Loggan och de tre ikonerna, samma storlek, linjetjocklek och marginaler som på Profil. */
export function Rad({ namn }: { namn?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, padding: '2px 8px 2px 16px', color: '#fff' }}>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
        <SvallaLogo color="#ffffff" />
        {namn ? <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.6 }}>{namn}</span> : null}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {(['messageCircle', 'bell', 'settings'] as const).map(n => (
          <span key={n} style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={n} size={22} stroke={2} />
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * Linjal mitt på skärmen. Siffran är avståndet från skärmens överkant i punkter, oavsett om
 * sidan börjar under klockan eller bakom den. Ett tunt streck var tionde punkt, siffra var
 * tjugonde. Tunna streck och liten text visar tydligast var telefonens oskärpa slutar.
 */
export function Linjal({ fran, till }: { fran: number; till: number }) {
  const streck: number[] = []
  for (let y = fran; y <= till; y += 10) streck.push(y)
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute', zIndex: 60, left: '50%', width: 124, marginLeft: -62,
        top: 'calc(-1 * env(safe-area-inset-top, 0px))', height: till + 10, pointerEvents: 'none', color: '#fff',
      }}
    >
      {streck.map(y => (
        <div key={y} style={{ position: 'absolute', left: 0, right: 0, top: y - 6, height: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ flex: 1, height: 1, background: '#fff' }} />
          {y % 20 === 0 ? <span style={{ fontSize: 12, lineHeight: '12px', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{y}</span> : null}
          <span style={{ flex: 1, height: 1, background: '#fff' }} />
        </div>
      ))}
    </div>
  )
}

/** Ljust innehåll att skrolla i. Minst en och en halv skärm, så att den fasta raden hinner upp. */
export function Fyllnad() {
  return (
    <div style={{ background: '#f2f8fa', color: '#13232f', padding: '20px 16px 160px', minHeight: '150vh', boxSizing: 'border-box' }}>
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} style={{ background: '#fff', border: '1px solid rgba(10,30,45,0.12)', borderRadius: 14, padding: '18px 16px', marginBottom: 12, fontSize: 16, lineHeight: 1.5 }}>
          Rad {i + 1}. Text att skrolla förbi.
        </div>
      ))}
    </div>
  )
}
