import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

/**
 * Visar kontrollsidan i en telefonram (t.ex. 390 x 844), eftersom testwebbläsaren
 * inte kan bli smalare än 500 px. Bara förhandsversioner.
 *
 * lage=krymper: som i appen på hemskärmen (Toms bild 2): sidan krymper ovanför tangentbordet.
 * lage=over:    som i Safari: tangentbordet lägger sig över sidan.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Redigera profil i telefonram',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ w?: string; h?: string; kb?: string; lage?: string; skroll?: string; prov?: string; bild?: string; bort?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  const w = Number(sp.w) || 390
  const h = Number(sp.h) || 844
  const kb = Number(sp.kb) || 0
  const lage = sp.lage === 'over' ? 'over' : 'krymper'
  const q = new URLSearchParams()
  if (kb) { q.set('fokus', 'bio'); if (lage === 'over') { q.set('kb', String(kb)); q.set('lage', 'over') } }
  if (sp.skroll === 'botten') q.set('skroll', 'botten')
  if (sp.prov === 'bild') q.set('prov', 'bild')
  if (sp.bild === '1') q.set('bild', '1')
  if (sp.bort) q.set('bort', sp.bort)
  const ramH = kb && lage === 'krymper' ? h - kb : h
  return (
    <div style={{ padding: 8, background: '#222', minHeight: '100vh', boxSizing: 'border-box' }}>
      <div style={{ width: w, height: h, background: '#000', overflow: 'hidden', borderRadius: 18 }}>
        <iframe title="Redigera profil" src={`/designforslag/redigera-profil?${q}`} style={{ width: w, height: ramH, border: 0, display: 'block' }} />
        {kb > 0 && lage === 'krymper' && (
          <div style={{ height: kb, background: '#cfd3d9', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '600 14px system-ui', color: '#555' }}>Tangentbord (simulerat)</div>
        )}
      </div>
    </div>
  )
}
