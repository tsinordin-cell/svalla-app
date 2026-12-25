import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Visning from './Visning'

/**
 * Förhandsvisning av Inställningar i riktning B med den riktiga koden och
 * exempeluppgifter, så sidan kan visas utan inloggning. ?vy=ny|konto|fore, ?t=ljus|mork.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Inställningar B',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ vy?: string; t?: string; mejl?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  return <Visning vy={sp.vy} t={sp.t} mejl={sp.mejl} />
}
