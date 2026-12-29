import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { OBILDER } from '@/app/o/obilder.generated'
import { ISLAND_COORDS } from '@/lib/islandCoords'
import OarVy, { type Kort } from './OarVy'

/** Förslag 2026-12-29. Finns bara i förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Thorkel på varje ö',
  description: 'Tryck på Thorkel på kartan och få enklaste vägen till ön och en kort historia. Förslag.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://svalla.se/ombord/oar' },
}

const URVAL = ['vaxholm', 'grinda', 'fjaderholmarna', 'sandhamn', 'moja', 'finnhamn', 'uto', 'runmaro', 'svartso', 'ingmarso', 'gallno', 'namdo', 'landsort', 'arholma', 'husaro', 'ljustero']

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  // Allt är öarnas egna, källgranskade texter. Inget skrivs om här.
  const kort: Kort[] = URVAL.flatMap(slug => {
    const o = ALL_ISLANDS.find(i => i.slug === slug), p = ISLAND_COORDS.find(c => c.slug === slug)
    const lat = o?.lat ?? p?.lat, lng = o?.lng ?? p?.lng, vag = o?.getting_there[0], historia = o?.did_you_know
    if (!o || lat === undefined || lng === undefined || !vag?.from || !historia) return []
    const b = OBILDER[slug]
    return [{
      slug, namn: o.name, lat, lng, historia,
      vag: { satt: vag.method, fran: vag.from, tid: vag.time ?? '' },
      foto: b ? { url: b.url, kalla: b.kalla, text: `${b.fotograf ?? ''} (${b.licens})` } : null,
    }]
  })
  return <OarVy kort={kort} />
}
