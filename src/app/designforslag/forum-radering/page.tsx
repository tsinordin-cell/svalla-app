import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Prov from './Prov'

/** TILLFÄLLIG kontrollsida för knapparna i forumet och granskningskön. Finns aldrig på svalla.se. */
export const metadata: Metadata = { title: 'Förhandsvisning: Ta bort i forumet', robots: { index: false, follow: false } }

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return <Prov />
}
