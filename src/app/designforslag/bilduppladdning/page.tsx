import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Prov from './Prov'

/** Kontrollsida för bilder som laddas upp (2026-12-24). Bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Förhandsvisning: bilder som laddas upp',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return <Prov />
}
