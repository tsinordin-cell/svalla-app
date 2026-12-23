import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Besökarboten',
  description: 'Prototyp för Svallas publika besökarbot. Läser bara synliga platser i Svallas data.',
  robots: { index: false, follow: false },
}

export default function GastLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
