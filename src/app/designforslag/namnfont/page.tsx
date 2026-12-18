import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Visning from './Visning'

/**
 * Förhandsvisning: användarnamn i vanlig font i stället för rubrikfonten, på de sex
 * ställen där namnet står i en rubrik. ?vy=ny|fore, ?t=ljus|mork, ?ram=390.
 * Rutorna är kopior av markupen med ett exempelnamn, så allt kan visas utan inloggning.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: användarnamn i vanlig font',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ vy?: string; t?: string; ram?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  return <Visning vy={sp.vy} t={sp.t} ram={sp.ram} />
}
