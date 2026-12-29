import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Prov from './Prov'

/** Den egna profilen med påhittade konton (2026-12-29). Bara förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Profil',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ konto?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { konto } = await searchParams
  return <Prov konto={konto === 'nytt' || konto === 'en' || konto === 'manga' ? konto : 'fa'} />
}
