import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import FickaVy from './FickaVy'

/** Prov 2026-12-30. Finns bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Thorkel i fickan, prov',
  description: 'Prov: Thorkel fortsätter berätta när telefonen är låst.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://svalla.se/ombord/ficka' },
}

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return <FickaVy />
}
