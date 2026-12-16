import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

/**
 * De tre förslagen för Utforska sida vid sida i telefonstorlek. Finns bara i
 * förhandsversioner. ?w och ?h ändrar storleken, ?gardin=1 visar listan uppdragen.
 */
export const metadata: Metadata = { title: 'Utforska: tre förslag', robots: { index: false, follow: false } }

const RAMAR = [
  { titel: 'A. Glas', v: 'a' },
  { titel: 'B. Sjökort', v: 'b' },
  { titel: 'C. Bildkort', v: 'c' },
]

export default async function Page({ searchParams }: { searchParams: Promise<{ w?: string; h?: string; gardin?: string; lat?: string; lng?: string; z?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  const w = Math.min(Math.max(Number(sp.w) || 390, 320), 500)
  const h = Math.min(Math.max(Number(sp.h) || 844, 600), 1000)
  const extra = new URLSearchParams()
  if (sp.gardin) extra.set('gardin', '1')
  for (const k of ['lat', 'lng', 'z'] as const) { const x = sp[k]; if (x) extra.set(k, x) }
  return (
    <div style={{ padding: 20, background: '#e8e4dc', minHeight: '100vh' }}>
      <h1 style={{ fontSize: 18, margin: '0 0 14px', color: '#13202f', fontFamily: 'Inter, system-ui, sans-serif' }}>Utforska: tre förslag, {w} × {h}</h1>
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', overflowX: 'auto' }}>
        {RAMAR.map(r => (
          <figure key={r.v} style={{ margin: 0, flex: '0 0 auto' }}>
            <figcaption style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: '#13202f', fontFamily: 'Inter, system-ui, sans-serif' }}>{r.titel}</figcaption>
            <iframe src={`/designforslag/utforska-lyft?v=${r.v}${extra.toString() ? '&' + extra.toString() : ''}`} title={r.titel} width={w} height={h}
              style={{ border: '1px solid #d4cfc4', borderRadius: 24, background: '#fff', display: 'block' }} />
          </figure>
        ))}
      </div>
    </div>
  )
}
