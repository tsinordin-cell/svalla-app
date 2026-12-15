import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hamtaRutter, hamtaVader } from '../planera-nytt/data'
import LagetVy from './LagetVy'

/**
 * Förslag 3 till en ny Planera-sida: Läget i dag (2026-12-15).
 * Sidan börjar med vädret på sjön (SMHI, fyra orter) och visar för varje
 * sparad rutt när du senast kan åka för att vara framme före mörkret
 * (samma uträkning som ruttsidan, PlaneraDagsljus.tsx). Finns bara i förhandsversioner.
 */
export const metadata: Metadata = { title: 'Förslag 3: Planera, läget i dag', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const [rutter, vader] = await Promise.all([hamtaRutter(), hamtaVader()])
  return <LagetVy rutter={rutter} vader={vader} />
}
