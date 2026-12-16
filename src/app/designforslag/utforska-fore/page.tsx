import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Laddare from './Laddare'

/**
 * Utforska som i dag, för före-bilderna till Glas (2026-12-16). Öppnas med
 * ?provkarta i testwebbläsaren som saknar WebGL. Bara i förhandsversioner.
 */
export const metadata: Metadata = { title: 'Före: Utforska i dag', robots: { index: false, follow: false } }

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return (
    <div className="upptack-shell">
      <Laddare />
    </div>
  )
}
