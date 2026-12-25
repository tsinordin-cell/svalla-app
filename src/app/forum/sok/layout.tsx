import type { Metadata } from 'next'

// Sidan är stängd för sökmotorer i robots.ts. Titeln är till för webbläsarens flik och historik.
export const metadata: Metadata = {
  title: 'Sök i forumet',
  alternates: { canonical: 'https://svalla.se/forum/sok' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
