import { revalidatePath, revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { tripCacheTag } from '@/lib/trip-cache'
import { checkRateLimit } from '@/lib/rateLimit'
import { PLATS_TURER_TAG, platsIdTag, platsSlugTag } from '@/lib/platsSidaData'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * POST /api/revalidate-feed
 * Body (valfri): { tripId?: string }
 *
 * Tömmer /feed. Skickas tripId töms även tursidans datacache (tagg
 * trip:<id>, se src/lib/trip-cache.ts). Anropas efter spara, redigera,
 * radera och synlighetsbyte — det är det som gör att den cachade publika
 * tursidan alltid är färsk utan tidsbaserad ISR.
 *
 * Kräver inloggning. Taggen töms bara om den inloggade äger turen — annars
 * kunde vem som helst tömma andras cache i en loop.
 */
export async function POST(req: Request) {
  let userId: string
  let supabase
  try {
    supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    userId = user.id
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Spara, dela och byt synlighet anropar en gång per handling. 60/min är
  // långt över vad en människa hinner, och stoppar en loop som tömmer cachen.
  if (!(await checkRateLimit(`revalidate-feed:${userId}`, 60, 60_000))) {
    return NextResponse.json({ error: 'För många förfrågningar' }, { status: 429 })
  }

  let tripId: string | undefined
  try {
    const body = await req.json() as { tripId?: unknown }
    if (typeof body?.tripId === 'string' && UUID.test(body.tripId)) tripId = body.tripId
  } catch { /* tom body är ok — bara feed */ }

  revalidatePath('/feed')

  let tripRevalidated = false
  if (tripId) {
    // RLS: ägaren ser sin egen tur även om den är privat eller nyss raderad
    // (deleted_at filtreras inte här — annars kan raderingen inte tömmas).
    const { data } = await supabase.from('trips').select('user_id, location_name').eq('id', tripId).maybeSingle()
    if (data?.user_id === userId) {
      revalidateTag(tripCacheTag(tripId))
      revalidateTag(PLATS_TURER_TAG)
      tripRevalidated = true
      // Platssidans HTML är ISR-cachad. Töm de sidor vars ö eller namn matchar
      // turens plats, samma regel som turerTillPlatsen.
      const ort = ((data.location_name ?? '').split(',')[0] ?? '').trim()
      if (ort) {
        const [{ data: viaOn }, { data: viaNamn }] = await Promise.all([
          supabase.from('restaurants').select('id, slug').ilike('island', ort).limit(20),
          supabase.from('restaurants').select('id, slug').ilike('name', ort).limit(20),
        ])
        const sedda = new Set<string>()
        for (const p of [...(viaOn ?? []), ...(viaNamn ?? [])]) {
          if (!p?.id || sedda.has(p.id)) continue
          sedda.add(p.id)
          revalidateTag(platsIdTag(p.id))
          revalidatePath(`/upptack/${p.id}`)
          if (p.slug) {
            revalidateTag(platsSlugTag(p.slug))
            revalidatePath(`/upptack/${p.slug}`)
          }
        }
      }
    }
  }

  return NextResponse.json({ revalidated: true, tripRevalidated })
}
