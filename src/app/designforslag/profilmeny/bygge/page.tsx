import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Visning from './Visning'

/**
 * Förhandsvisning av profilens ⋯-ark i riktning A med den riktiga koden och ett
 * exempelnamn, så arket kan visas utan inloggning. ?vy=ny|fore, ?t=ljus|mork.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: profilmenyn A',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ vy?: string; t?: string; ram?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  return <Visning vy={sp.vy} t={sp.t} ram={sp.ram} />
}
