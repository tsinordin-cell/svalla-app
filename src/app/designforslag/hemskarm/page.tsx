import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Hemskarm from './Hemskarm'

/**
 * Hemskärmsappen på iPhone, simulerad (2026-12-17, Tom: "ser väldigt konstigt ut i toppen").
 * I hemskärmsläget (apple-mobile-web-app-status-bar-style black-translucent) ligger sidan under
 * telefonens klocka och env(safe-area-inset-top) är 47 px på en iPhone med Dynamic Island.
 * En vanlig webbläsare ger alltid 0, så sidorna visas här i ramar där varje env(safe-area-inset-top)
 * i sidans CSS och style-attribut byts mot 47 px, med klockan och ön ritade ovanpå.
 * ?sidor=/feed,/logga-in  ?ned=300 skrollar ned  ?upp=80 sedan upp  ?morkt=1 mörkt läge  ?inset=47
 * Bara förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: hemskärmsappen',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function Page({ searchParams }: { searchParams: Promise<{ sidor?: string; ned?: string; upp?: string; morkt?: string; inset?: string; w?: string; h?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  const sidor = (sp.sidor ?? '/feed').split(',').map(s => s.trim()).filter(s => s.startsWith('/') && !s.startsWith('//') && !s.includes('://') && !s.startsWith('/designforslag/hemskarm')).slice(0, 6)
  if (!sidor.length) notFound()
  const tal = (v: string | undefined, def: number, min: number, max: number) => Math.min(Math.max(Number(v) || def, min), max)
  return (
    <Hemskarm
      sidor={sidor}
      ned={tal(sp.ned, 0, 0, 20000)}
      upp={tal(sp.upp, 0, 0, 20000)}
      morkt={sp.morkt === '1'}
      inset={tal(sp.inset, 47, 0, 80)}
      w={tal(sp.w, 390, 320, 500)}
      h={tal(sp.h, 844, 500, 1000)}
    />
  )
}
