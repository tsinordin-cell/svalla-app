import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import EgenVy from './EgenVy'

/** Förslag 2026-12-30. Finns bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Thorkel i din egen båt',
  description: 'Thorkel berättar om det du åker förbi, oavsett vilken båt du sitter i. Förslag.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://svalla.se/ombord/egen' },
}

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return <EgenVy />
}
