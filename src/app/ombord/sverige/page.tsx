import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import SverigeVy from './SverigeVy'
import { berattelser } from './oar'

/** Förslag 2026-12-31. Finns bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Thorkel berättar om öarna, från Koster till Arholma',
  description: 'Tryck på Thorkel på kartan och hör en kort historia om ön. Förslag.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://svalla.se/ombord/sverige' },
}

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return <SverigeVy oar={berattelser()} />
}
