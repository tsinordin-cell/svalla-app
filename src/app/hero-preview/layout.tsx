import type { Metadata } from 'next'

/**
 * Testsida för hjältebilden. robots.txt stoppar bara crawling, inte indexering,
 * så sidan behöver noindex (granskningen 2026-11-27). Sidan är en klientkomponent
 * och kan inte exportera metadata själv, därför denna layout.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function HeroPreviewLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
