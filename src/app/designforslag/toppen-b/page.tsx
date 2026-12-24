import type { Metadata } from 'next'
import { Fyllnad, HERO, Linjal, MORK, Rad } from '../_topprov/Delar'

/**
 * Tillfällig provsida B (Tom 2026-12-24: loggan och ikonerna på Profil är suddiga i
 * hemskärmsappen). Här börjar sidan under klockan i stället för bakom den (statusBarStyle
 * default), och överst sitter en fast, heltäckande rad i en enda färg. Andra utvecklare
 * rapporterar att telefonen då färgar remsan bakom klockan i radens färg och släpper oskärpan.
 * Det är inte prövat på Toms telefon, och det är vad den här sidan är till för. Läget läses när
 * ikonen läggs till på hemskärmen, så sidan måste läggas till som en egen ikon.
 * Inte länkad, inte i sajtkartan, inte indexerad. Tas bort när svaret finns.
 */
export const metadata: Metadata = {
  title: 'Prov B',
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Prov B' },
}

export default function Page() {
  return (
    <div style={{ position: 'relative', background: '#f2f8fa' }}>
      {/* Bandet bakom klockan hör till dagens läge och ska inte vara det telefonen läser av. */}
      <style>{'.statusrad{display:none !important}'}</style>
      <header
        style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 70, boxSizing: 'border-box',
          minHeight: 'calc(44px + env(safe-area-inset-top, 0px))', paddingTop: 'env(safe-area-inset-top, 0px)',
          backgroundColor: MORK,
        }}
      >
        <Rad namn="FAST RAD" />
      </header>
      <div style={{ background: HERO, color: '#fff', paddingTop: 44, paddingBottom: 28 }}>
        <Linjal fran={60} till={220} />
        <div style={{ height: 194 }} />
        <div style={{ padding: '0 20px' }}>
          <p style={{ fontSize: 24, fontWeight: 700, margin: '0 0 6px' }}>Prov B</p>
          <p style={{ fontSize: 16, lineHeight: 1.5, margin: '0 0 14px' }}>Sidan börjar under klockan, med en fast rad i en enda färg.</p>
          <p style={{ fontSize: 16, lineHeight: 1.5, margin: '0 0 4px' }}>1. Ta en skärmbild nu.</p>
          <p style={{ fontSize: 16, lineHeight: 1.5, margin: 0 }}>2. Skrolla ner en bit. Ta en skärmbild till.</p>
        </div>
      </div>
      <Fyllnad />
    </div>
  )
}
