import type { Metadata } from 'next'
import { OG_STANDARD } from '@/lib/og-standard'

/**
 * Sidan är en klientkomponent och kan inte exportera metadata själv. Utan den
 * här layouten fick fliken den generiska titeln "Svalla | Sveriges samlade
 * skärgårdssida" (granskningen 2026-11-22).
 */
export const metadata: Metadata = {
  title: 'Sök',
  description: 'Sök bland öar, turer och platser på Svalla.',
  alternates: { canonical: 'https://svalla.se/sok' },
  openGraph: {
    images: OG_STANDARD,
    title: 'Sök | Svalla',
    description: 'Sök bland öar, turer och platser på Svalla.',
    url: 'https://svalla.se/sok',
  },
}

export default function SokLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
