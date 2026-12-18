/**
 * GET /api/transit/resa?dest=<slug>[&date=YYYY-MM-DD][&lat=..&lng=..]
 *
 * Färja och buss i Planera (2026-12-17, upplägg A). Ett anrop ger allt
 * resesidan visar: de fyra första resorna till ön och dagens sista båt hem.
 *
 *  - Utan lat/lng: från öns avgångshamn i transit-stops.ts, som /utflykt.
 *  - Med lat/lng: från den positionen. ResRobot räknar själv ut promenaden och
 *    bussen eller tåget till båten. Positionen avrundas till tre decimaler
 *    (ungefär 100 m) innan den skickas vidare, och den sparas inte.
 *  - Sista båten hem: från ön till avgångshamnen (fetchLastTripOfDay, samma
 *    regel som ösidorna: benet som lämnar ön måste vara en båt).
 *
 * `date` som i /api/transit/departures: i dag t.o.m. 14 dagar fram. Utan date,
 * eller med dagens datum, räknas resorna från nu.
 *
 * Svar: { slug, destName, originName, fran: 'hamn' | 'position', date, note,
 *         bestallning, tidsObs, trips, hem, fel } eller { error }.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getIslandTransit, getIslandNoTransitReason, getReseplanerare } from '@/lib/transit-stops'
import { avrundaPosition, fetchLastTripOfDay, fetchTripsResult } from '@/lib/trafiklab'
import { parseTransitDate } from '@/lib/transitDate'
import { giltigPosition } from '@/lib/kollektivResa'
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

  const departAfter = datum ? { date: datum, time: '06:00' } : undefined
  const [resor, hem] = await Promise.all([
    fetchTripsResult(position ?? cfg.originStopId, cfg.destStopId, 4, departAfter),
    fetchLastTripOfDay(cfg.destStopId, cfg.originStopId, datum ?? undefined, 'start'),
  ])

  return NextResponse.json(
    {
      slug,
      destName: cfg.destStopName,
      originName: cfg.originStopName,
      fran: position ? 'position' : 'hamn',
      date: datum,
      note: cfg.note ?? null,
      bestallning: cfg.bestallning ?? null,
      bestallningTabell: cfg.bestallningTabell ?? null,
      tidsObs: cfg.tidsObs ?? null,
      reseplanerare: getReseplanerare(slug),
      trips: resor.trips,
      hem,
      fel: resor.fel,
      checkedAt: new Date().toISOString(),
    },
    // Med position är svaret personligt: ingen delad cache.
    { headers: { 'Cache-Control': position ? 'private, no-store' : 'public, s-maxage=60, stale-while-revalidate=300' } },
  )
}
