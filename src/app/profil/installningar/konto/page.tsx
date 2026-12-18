import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import KontoOchDataInnehall from './KontoOchDataInnehall'

export const metadata: Metadata = {
  title: 'Konto och data',
  robots: { index: false, follow: false },
}

/**
 * Konto och data, ett steg ner från Inställningar (2026-12-14). Tom ville inte ha
 * Radera mitt konto så tillgängligt, och Apples regel 5.1.1(v) kräver att kontot
 * går att radera inifrån appen. Själva raderingen är oförändrad på
 * /profil/installningar/radera: den visar vad som raderas och kräver RADERA och
 * en kryssruta (och lösenord eller ny inloggning om inloggningen är gammal).
 */
export default async function KontoOchDataPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/logga-in?returnTo=/profil/installningar/konto')

  return <KontoOchDataInnehall />
}
