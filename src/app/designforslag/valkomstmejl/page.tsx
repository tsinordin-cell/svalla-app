import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { renderEmail } from '@/lib/email'

/**
 * Förhandsvisning av välkomstmejlet (2026-12-15), före och efter.
 * Knappen pekade på /min-skargard, som kräver inloggning. Nu /oar, som är öppen.
 * ?v=fore visar det gamla. Renderas av samma kod som skickar mejlet.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: välkomstmejlet',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { v } = await searchParams
  const r = renderEmail('welcome', { first_name: 'Anna' })
  let html = r.html ?? ''
  if (v === 'fore') {
    html = html
      .replaceAll('https://svalla.se/oar', 'https://svalla.se/min-skargard')
      .replaceAll('Bläddra bland öarna', 'Öppna din profil')
  }
  // Mejlets egen HTML, renderad av samma kod som skickar det (ingen data utifrån).
  return <div style={{ background: '#fff', minHeight: '100dvh' }} dangerouslySetInnerHTML={{ __html: html }} />
}
