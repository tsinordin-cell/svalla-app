import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Riktningar from './Riktningar'

/**
 * Tre riktningar för appens topprad (AppTopBar), 2026-12-14.
 * Tom: "Jag gillar Instagrams top bar ... Tycker vår ser lite tråkig ut, inte så premium."
 * Bara bilder att välja mellan; den riktiga toppraden är orörd.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 * ?r=flikar: tre förslag för flikraden Flöde, Forum, Topplista (Tom 2026-12-14 19:56Z).
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: toppraden',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ r?: string; t?: string; l?: string; bild?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  return <Riktningar r={sp.r} t={sp.t} l={sp.l} bild={sp.bild} />
}
