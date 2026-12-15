import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hamtaRutter, hamtaVader } from '../planera-nytt/data'
import KartaVy from './KartaVy'

/**
 * Förslag 1 till en ny Planera-sida: Kartan först (2026-12-15).
 * Riktiga sparade rutter, stopp och SMHI-väder. Finns bara i förhandsversioner.
 */
export const metadata: Metadata = { title: 'Förslag 1: Planera, kartan först', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const [rutter, vader] = await Promise.all([hamtaRutter(), hamtaVader()])
  return <KartaVy rutter={rutter} vader={vader[0] ?? null} />
}
