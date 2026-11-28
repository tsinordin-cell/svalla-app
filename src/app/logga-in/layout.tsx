import type { Metadata } from 'next'
import { OG_STANDARD } from '@/lib/og-standard'

/**
 * Inloggningssidan är robots-blockerad men Google hade ändå indexerat den — troligen
 * via interna länkar från innan blockeringen. robots.txt hindrar crawl, inte
 * indexering; bara ett noindex-svar gör det. Sidan är en klientkomponent och
 * kan inte exportera metadata själv, därför denna layout.
 */
export const metadata: Metadata = {
  title: 'Logga in',
  robots: { index: false, follow: false },
  openGraph: {
    images: OG_STANDARD,
    title: 'Logga in | Svalla',
    url: 'https://svalla.se/logga-in',
  },
}

export default function LoggaInLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
