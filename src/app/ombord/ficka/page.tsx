import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import FickaVy from './FickaVy'

/** Hela turen som ett enda ljud, för den som låser telefonen (2026-12-31). Finns bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Thorkel i fickan',
  description: 'Thorkel fortsätter berätta när telefonen är låst.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://svalla.se/ombord/ficka' },
}

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return <FickaVy />
}
