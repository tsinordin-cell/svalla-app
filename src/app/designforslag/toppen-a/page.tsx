import type { Metadata } from 'next'
import { Fyllnad, HERO, Linjal, MORK, Rad } from '../_topprov/Delar'

/**
 * Tillfällig provsida A (Tom 2026-12-24: loggan och ikonerna på Profil är suddiga i
 * hemskärmsappen). Samma läge som appen har i dag: sidan ligger bakom klockan
 * (black-translucent). Linjalen visar hur långt ner telefonens egen oskärpa når, och den fasta
 * raden visar om en topprad som sitter fast också blir suddig. Inte länkad, inte i sajtkartan,
 * inte indexerad. Tas bort när svaret finns.
 */
export const metadata: Metadata = {
  title: 'Prov A',
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Prov A' },
}

export default function Page() {
  return (
    <div style={{ position: 'relative', background: '#f2f8fa' }}>
      <div style={{ background: HERO, color: '#fff', paddingBottom: 28 }}>
        <Linjal fran={60} till={220} />
        <Rad />
        <div style={{ height: 150 }} />
        <div style={{ padding: '0 20px' }}>
          <p style={{ fontSize: 24, fontWeight: 700, margin: '0 0 6px' }}>Prov A</p>
          <p style={{ fontSize: 16, lineHeight: 1.5, margin: '0 0 14px' }}>Appen som den är i dag.</p>
          <p style={{ fontSize: 16, lineHeight: 1.5, margin: '0 0 4px' }}>1. Ta en skärmbild nu.</p>
          <p style={{ fontSize: 16, lineHeight: 1.5, margin: 0 }}>2. Skrolla tills raden FAST RAD sitter högst upp. Ta en skärmbild till.</p>
        </div>
      </div>
      <div style={{ position: 'sticky', top: 'env(safe-area-inset-top, 0px)', zIndex: 5, background: MORK }}>
        <Rad namn="FAST RAD" />
      </div>
      <Fyllnad />
    </div>
  )
}
