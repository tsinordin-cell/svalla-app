import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import { byggPlatskort, type PlatskortRad } from '@/lib/thorkel/platskort'
import Riktningar from './Riktningar'

/**
 * Tre riktningar för Thorkel-chattsidan (/guide), 2026-12-13.
 * Tom: "Behöver få denna sida att se mer premium ut".
 * Bara bilder att välja mellan; /guide är orörd. Texten i bubblorna är exempeltext,
 * platskortet är riktigt (Solhem Björkö ur databasen) och ritas med samma komponent
 * som i chatten i dag. Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Thorkel-chatten, tre riktningar',
  robots: { index: false, follow: false },
}

const BJORKO = ['fa39898b-b521-475e-a8a1-fd329c56f404'] // Solhem Björkö

export const dynamic = 'force-dynamic'

export default async function Page({ searchParams }: { searchParams: Promise<{ r?: string; s?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  const supabase = createPublicSupabaseClient()
  const { data } = await supabase
    .from('restaurants')
    .select('id, slug, name, type, categories, island, image_url, google_rating, google_ratings_total, booking_url, opening_hours, phone, contact_phone, latitude, longitude')
    .in('id', BJORKO)
  const rader = (data ?? []) as PlatskortRad[]
  return <Riktningar kort={byggPlatskort(BJORKO, rader)} r={sp.r} s={sp.s} />
}
