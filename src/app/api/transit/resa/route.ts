/**
 * GET /api/transit/resa?dest=<slug>[&date=YYYY-MM-DD][&lat=..&lng=..][&fran=<slug>]
 *
 * Färja och buss i Planera (2026-12-17, upplägg A). Ett anrop ger allt
 * resesidan visar: de fyra första resorna till ön och dagens sista båt hem.
 *
 *  - Utan lat/lng: från öns avgångshamn i transit-stops.ts, som /utflykt.
 *  - fran=<slug>: från en verifierad knutpunkt i avgangsplatser.ts (2026-12-28).
 *    Okänd slug ger 400. Position vinner över fran.
 *  - Med lat/lng: från den positionen. ResRobot räknar själv ut promenaden och
 *    bussen eller tåget till båten. Positionen avrundas till tre decimaler
 *    (ungefär 100 m) innan den skickas vidare, och den sparas inte.
 *  - Sista båten hem: från ön till avgångshamnen (fetchLastTripOfDay, samma
 *    regel som ösidorna: benet som lämnar ön måste vara en båt). Vid vald
 *    knutpunkt är avgångshamnen den knutpunkten.
 *
 * `date` som i /api/transit/departures: i dag t.o.m. 14 dagar fram. Utan date,
 * eller med dagens datum, räknas resorna från nu.
 *
 * När dagen saknar resor (Toms fråga 2026-12-17, Gräskö: "Här bör en annan rutt
 * föreslås eller en annan dag"):
 *  - batarHit: båtarna som ändå lägger till vid ön den dagen (ankomsttavlan), med
 *    bryggan där de börjar. Reseplaneraren kan sakna anslutningen dit fast båten går.
 *  - nastaResa: första resan de närmaste dagarna (högst en vecka från i dag), så
 *    att man slipper prova dag för dag.
 *
 * Svar: { slug, destName, originName, fran: 'hamn' | 'position', date, note,
 *         bestallning, tidsObs, trips, hem, fel, batarHit, nastaResa, nastaSokt }
 *       eller { error }.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getIslandTransit, getIslandNoTransitReason } from '@/lib/transit-stops'
import { avrundaPosition } from '@/lib/trafiklab'
import { hamtaResa } from '@/lib/kollektivResaServer'
import { parseTransitDate } from '@/lib/transitDate'
import { giltigPosition } from '@/lib/kollektivResa'
import { tolkaFran, ursprungFor } from '@/lib/avgangsplatser'
import { checkRateLimit } from '@/lib/rateLimit'
import { klientIp } from '@/lib/klientIp'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  // Kollektivresan hämtar en gång per ö och dag. 120/min och IP rymmer det,
  // även flera flikar, men inte en skrapare mot Trafiklab.
  if (!(await checkRateLimit(`transit-resa:${klientIp(req)}`, 120, 60_000))) {
    return NextResponse.json({ error: 'För många förfrågningar' }, { status: 429 })
  }

  const sp = req.nextUrl.searchParams
  const slug = sp.get('dest')?.trim().toLowerCase() ?? ''
  if (!slug) return NextResponse.json({ error: 'missing_dest' }, { status: 400 })
  const datum = parseTransitDate(sp.get('date'))
  if (datum === 'ogiltigt') return NextResponse.json({ error: 'invalid_date' }, { status: 400 })

  const latRaw = sp.get('lat'), lngRaw = sp.get('lng')
  let position: { lat: number; lng: number } | null = null
  if (latRaw !== null || lngRaw !== null) {
    const p = { lat: Number(latRaw), lng: Number(lngRaw) }
    if (!giltigPosition(p)) return NextResponse.json({ error: 'invalid_position' }, { status: 400 })
    position = avrundaPosition(p)
  }

  const utanTrafik = getIslandNoTransitReason(slug)
  if (utanTrafik) return NextResponse.json({ error: 'no_transit', slug, skal: utanTrafik })
  const cfg = getIslandTransit(slug)
  if (!cfg) return NextResponse.json({ error: 'unknown_destination', slug })
  if (cfg.stangd) return NextResponse.json({ error: 'stangd', slug, stangd: cfg.stangd })

  const franTolkat = tolkaFran(sp.get('fran'))
  if (!position && (franTolkat === 'ogiltig' || franTolkat.slag === 'position')) {
    return NextResponse.json({ error: 'invalid_origin' }, { status: 400 })
  }
  const ursprung = !position && franTolkat !== 'ogiltig' && franTolkat.slag === 'plats'
    ? ursprungFor(cfg, franTolkat)
    : null

  const svar = await hamtaResa(slug, cfg, datum, position, ursprung)

  return NextResponse.json(
    {
      ...svar,
      checkedAt: new Date().toISOString(),
    },
    // Med position är svaret personligt: ingen delad cache.
    { headers: { 'Cache-Control': position ? 'private, no-store' : 'public, s-maxage=60, stale-while-revalidate=300' } },
  )
}
