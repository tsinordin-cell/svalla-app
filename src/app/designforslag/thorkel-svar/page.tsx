import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import { byggPlatskort, type PlatskortRad } from '@/lib/thorkel/platskort'
import Exempel from './Exempel'

/**
 * Svarsstil B i Thorkel-chatten (2026-12-12, Tom: "B med spärrarna").
 * Riktiga platskort och karta ur databasen, med två exempelsvar: fyra krogar på
 * Marstrand (kartan visas) och ett boende på Björkö (en plats, ingen karta, ikon i
 * stället för foto). Texten i bubblorna är skriven för förhandsvisningen.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Thorkels svar med platskort',
  robots: { index: false, follow: false },
}

const MARSTRAND = [
  '2dab7f89-0677-4d6f-8967-0446aaf882d1', // Johans Krog
  '533ee2f7-30a4-468d-bef3-919fa771af28', // Arnell på kajen
  '39000738-60af-4680-a5ef-4a764774460c', // Lasse-Majas Krog
  'a30d8b73-9a18-4695-a81d-058613b6a959', // Marstrands Wärdshus
]
const BJORKO = ['fa39898b-b521-475e-a8a1-fd329c56f404'] // Solhem Björkö

export const dynamic = 'force-dynamic'

export default async function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const supabase = createPublicSupabaseClient()
  const { data } = await supabase
    .from('restaurants')
    .select('id, slug, name, type, categories, island, image_url, google_rating, google_ratings_total, booking_url, opening_hours, phone, contact_phone, latitude, longitude')
    .in('id', [...MARSTRAND, ...BJORKO])
  const rader = (data ?? []) as PlatskortRad[]
  return <Exempel marstrand={byggPlatskort(MARSTRAND, rader)} bjorko={byggPlatskort(BJORKO, rader)} />
}
