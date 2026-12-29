import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import GrindaVy from './GrindaVy'

/** Förslag 2026-12-29. Finns bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Thorkel på bryggan, Grinda',
  description: 'Det som möter den som skannar QR koden på bryggan på Grinda. Förslag.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://svalla.se/ombord/grinda' },
}

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return <GrindaVy />
}
