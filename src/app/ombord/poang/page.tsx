import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PoangVy from './PoangVy'

/** Hit kommer den som skannar någon annans poäng (2027-01-02). Finns bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Poängen ombord',
  description: 'Lägg ihop poängen från frågesporten med sällskapet.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://svalla.se/ombord/poang' },
}

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return <PoangVy />
}
