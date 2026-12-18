import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Prov from './Prov'

/**
 * Kontrollsida för rutan "Redigera tur", 2026-12-16 (Toms val A, glas).
 * Samma komponent som på tursidan, med testdata och utan att spara.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 *
 * ?version=idag   dagens ruta (före-bild)
 * ?tema=mork      mörkt läge
 * ?privat=nej     växeln på (Synlig för alla)
 * ?lang=ja        lång text i Berätta om turen
 * Visa i telefonstorlek: /designforslag/telefonram?sida=/designforslag/redigera-tur
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Redigera tur',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ version?: string; tema?: string; privat?: string; lang?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  return <Prov idag={sp.version === 'idag'} mork={sp.tema === 'mork'} privat={sp.privat !== 'nej'} lang={sp.lang === 'ja'} />
}
