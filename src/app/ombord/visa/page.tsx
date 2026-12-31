import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import VisaVy from './VisaVy'

/** Visningsläget för scenen (Max 2026-12-31). Finns bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Thorkel ombord på 90 sekunder',
  description: 'Thorkel ombord på en scen: kartan, en ö, en fråga och svaret i Oxdjupet. Förslag.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://svalla.se/ombord/visa' },
}

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return <VisaVy />
}
