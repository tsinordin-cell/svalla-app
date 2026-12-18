import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import { byggPlatskort, type PlatskortRad } from '@/lib/thorkel/platskort'
import Visning from './Visning'

/**
 * Riktning B "Havet" byggd i den riktiga chatten (src/app/guide/GuideChatt.tsx), med
 * exempelmeddelanden eftersom chatten kräver inloggning. Platskorten och kartan är riktiga
 * (ur databasen), texten i bubblorna är exempeltext. ?v=tom | tangentbord | chatt | krediter-fore | krediter, och &tema=mork för mörkt läge.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Thorkel-chatten, riktning B',
  robots: { index: false, follow: false },
}

const MARSTRAND = [
  '2dab7f89-0677-4d6f-8967-0446aaf882d1', // Johans Krog
  '533ee2f7-30a4-468d-bef3-919fa771af28', // Arnell på kajen
  '39000738-60af-4680-a5ef-4a764774460c', // Lasse-Majas Krog
]
const BJORKO = ['fa39898b-b521-475e-a8a1-fd329c56f404'] // Solhem Björkö

export const dynamic = 'force-dynamic'

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string; tema?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { v, tema } = await searchParams
  const supabase = createPublicSupabaseClient()
  const { data } = await supabase
    .from('restaurants')
    .select('id, slug, name, type, categories, island, image_url, google_rating, google_ratings_total, booking_url, opening_hours, phone, contact_phone, latitude, longitude')
    .in('id', [...MARSTRAND, ...BJORKO])
  const rader = (data ?? []) as PlatskortRad[]
  return <Visning v={v ?? 'chatt'} mork={tema === 'mork'} marstrand={byggPlatskort(MARSTRAND, rader)} bjorko={byggPlatskort(BJORKO, rader)} />
}
