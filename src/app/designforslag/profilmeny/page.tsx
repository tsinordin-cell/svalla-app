import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Riktningar from './Riktningar'

/**
 * Tre riktningar för rutan bakom ⋯ på en annan användares profil, 2026-12-14.
 * Bara bilder att välja mellan; den riktiga rutan är orörd.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: profilmenyn, tre riktningar',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ r?: string; t?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  return <Riktningar r={sp.r} t={sp.t} />
}
