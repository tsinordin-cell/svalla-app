import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import OmbordVy from './OmbordVy'

/** Förslag 2026-12-29. Finns bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Thorkel ombord, till Vaxholm, Sandhamn och Vrångö',
  description: 'Thorkel berättar om öarna när båten åker förbi. Förslag för båtarna till Vaxholm, Sandhamn och Vrångö.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://svalla.se/ombord' },
}

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return <OmbordVy />
}
