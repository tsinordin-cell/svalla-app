/**
 * Listan bakom hemmahamnen i guiden (OnboardingFlow, HamnVal). Publika platsnamn,
 * samma för alla. Nya hamnar i databasen kommer med inom ett dygn.
 *
 * Svarar databasen inte skickas ö-sidornas hamnar och orter ändå, men det kortare
 * svaret cachas inte. Annars skulle listan vara halv i ett dygn.
 */
import { NextResponse } from 'next/server'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import { hamtaAllaSidor } from '@/lib/hamtaAllaSidor'
import { byggHamnval, type HamnRad } from '@/lib/hamnvalData'

export const dynamic = 'force-dynamic'

async function hamtaRader(): Promise<HamnRad[] | null> {
  try {
    const supabase = createPublicSupabaseClient()
    const { data } = await hamtaAllaSidor<HamnRad>((fran, till) => supabase
      .from('restaurants')
      .select('name, type, island, archipelago_region')
      .is('hidden_at', null)
      .order('id')
      .range(fran, till))
    return data
  } catch {
    return null
  }
}

export async function GET() {
  const rader = await hamtaRader()
  return NextResponse.json(byggHamnval(rader ?? []), {
    headers: {
      'Cache-Control': rader
        ? 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800'
        : 'no-store',
    },
  })
}
