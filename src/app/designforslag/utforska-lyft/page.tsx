import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import VyGlas from './VyGlas'
import VySjokort from './VySjokort'
import VyBild from './VyBild'

/**
 * Tre förslag på ett mer premium utseende för Utforska (2026-12-16, Tom: "Alla
 * funktioner och innehåll är bra. Men tänker mer premium känsla").
 * ?v=a (Glas), b (Sjökort), c (Bildkort). ?gardin=1 visar listan uppdragen.
 * ?lat, ?lng, ?z flyttar kartan. Riktiga platser och riktigt väder.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = { title: 'Förslag: Utforska, mer premium', robots: { index: false, follow: false } }

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { v } = await searchParams
  if (v === 'b') return <VySjokort />
  if (v === 'c') return <VyBild />
  return <VyGlas />
}
