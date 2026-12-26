import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Ställ en fråga i forumet',
  robots: { index: false, follow: false },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
