import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hamtaRutter, hamtaVader } from './data'
import VyA from './VyA'
import VyB from './VyB'
import VyC from './VyC'

/**
 * Tre förslag på nytt utseende för Planera (2026-12-15). ?v=a, b eller c.
 * Samma innehåll och ordning som i dag, riktiga rutter och SMHI-väder.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = { title: 'Förslag: Planera, nytt utseende', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { v } = await searchParams
  const [rutter, vader] = await Promise.all([hamtaRutter(), hamtaVader()])
  if (v === 'b') return <VyB rutter={rutter} vader={vader} />
  if (v === 'c') return <VyC rutter={rutter} vader={vader} />
  return <VyA rutter={rutter} vader={vader} />
}
