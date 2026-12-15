import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

/**
 * Visar en förhandsvisningssida i en telefonram (t.ex. 390 x 844), eftersom
 * testwebbläsaren inte kan bli smalare än 500 px. Bara sidor under
 * /designforslag/. Bara förhandsversioner, aldrig på svalla.se (2026-12-15).
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning i telefonram',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ sida?: string; w?: string; h?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  const sida = sp.sida ?? ''
  if (!sida.startsWith('/designforslag/') || sida.startsWith('/designforslag/telefonram')) notFound()
  const w = Math.min(Math.max(Number(sp.w) || 390, 320), 500)
  const h = Math.min(Math.max(Number(sp.h) || 844, 500), 1000)
  return (
    <div style={{ padding: 8, background: '#222', minHeight: '100vh', boxSizing: 'border-box' }}>
      <div style={{ width: w, height: h, background: '#000', overflow: 'hidden', borderRadius: 18 }}>
        <iframe title="Förhandsvisning" src={sida} style={{ width: w, height: h, border: 0, display: 'block' }} />
      </div>
    </div>
  )
}
