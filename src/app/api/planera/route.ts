import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient as createClient } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/supabase-admin'
import { suggestStops, type Interest, type PlaceInput } from '@/lib/planner'
import { checkRateLimit } from '@/lib/rateLimit'
import { logger } from '@/lib/logger'
import { hamtaAllaSidor } from '@/lib/hamtaAllaSidor'
// TODO: wrap handlers with withSentrySimple(handler, 'planera') — se src/lib/api-handler.ts

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * POST /api/planera
 * Tar ett planned_route id, hämtar platser, kör algoritmen,
 * sparar suggested_stops och returnerar dem.
 */
export async function POST(req: NextRequest) {
  try {
    // Rate limit per IP (anrop är öppet — lazy compute triggas från publik sida)
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      ?? req.headers.get('x-real-ip')
      ?? 'unknown'
    if (!(await checkRateLimit(`planera:${ip}`, 10, 60_000))) {
      return NextResponse.json({ error: 'För många förfrågningar, försök igen om en minut' }, { status: 429 })
    }

    const { routeId } = await req.json()
    if (!routeId || typeof routeId !== 'string' || !UUID_RE.test(routeId)) {
      return NextResponse.json({ error: 'Ogiltig routeId' }, { status: 400 })
    }

    const supabase = await createClient()

    // Hämta endast publicerade rutter (matchar beteendet på /planera/[id])
    // Genom funktionen planerad_rutt (2026-11-20): tabellen går bara att läsa för ägaren.
    const { data: ruttRad, error: routeErr } = await supabase.rpc('planerad_rutt', { p_id: routeId }).maybeSingle()
    const route = ruttRad as {
      id: string; status: string
      start_lat: number; start_lng: number; end_lat: number; end_lng: number
      interests: string[] | null; suggested_stops: unknown
    } | null

    if (routeErr || !route || route.status !== 'published') {
      return NextResponse.json({ error: 'Rutten hittades inte' }, { status: 404 })
    }

    // Idempotens: om stopp redan beräknats, returnera dem utan att köra om algoritmen
    if (Array.isArray(route.suggested_stops) && route.suggested_stops.length > 0) {
      return NextResponse.json({ stops: route.suggested_stops })
    }

    // Hämta alla platser
    // 2026-11-28: tabellen passerade 1000 synliga platser (Supabases tak per
    // anrop), så frågan hämtas nu sida för sida.
    const { data: places, error: placesErr } = await hamtaAllaSidor((fran, till) => supabase
      .from('restaurants')
      .select('id, name, latitude, longitude, type, categories, tags, island')
      // Dolda platser (hidden_at) föreslås inte som stopp (granskning 2026-11-22).
      .is('hidden_at', null)
      .order('id')
      .range(fran, till))

    if (placesErr) {
      return NextResponse.json({ error: 'Kunde inte hämta platser' }, { status: 500 })
    }

    const allPlaces: PlaceInput[] = (places ?? []).map(p => ({
      id:         p.id,
      name:       p.name,
      lat:        p.latitude,
      lng:        p.longitude,
      type:       p.type ?? null,
      categories: p.categories ?? null,
      tags:       p.tags ?? null,
      island:     p.island ?? null,
    }))

    const stops = suggestStops(
      { lat: route.start_lat, lng: route.start_lng },
      { lat: route.end_lat,   lng: route.end_lng },
      route.interests as Interest[],
      allPlaces,
    )

    // Spara tillbaka — med tjänsteklienten (revision 2026-10-02). Stoppen räknas
    // fram här på servern och besökaren är oftast inte ruttens ägare, så
    // besökarens session ska inte behöva skrivrätt till andras rutter. Bara
    // suggested_stops på en publicerad rutt med känt id skrivs.
    const { error: sparFel } = await getAdminClient()
      .from('planned_routes')
      .update({ suggested_stops: stops })
      .eq('id', routeId)
      .eq('status', 'published')
    if (sparFel) logger.error('planera', 'kunde inte spara suggested_stops', { routeId, e: sparFel.message })

    return NextResponse.json({ stops })
  } catch (err) {
    logger.error('planera', 'unhandled exception', { error: String(err) })
    return NextResponse.json({ error: 'Serverfel' }, { status: 500 })
  }
}
