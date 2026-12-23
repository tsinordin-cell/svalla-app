/**
 * GET /api/transit/last-departure?dest=<slug>[&date=YYYY-MM-DD]
 *
 * `date` (2026-09-28, dagsplaneraren): sista avgång en annan dag, i dag
 * t.o.m. 14 dagar fram. Ogiltigt datum → 400.
 *
 * Returnerar dagens SISTA avgång från fastlandet → ön (forward) OCH
 * dagens sista avgång från ön → fastlandet (return). Den senare är det
 * användaren faktiskt bryr sig om när hen står på en brygga kl 18 och
 * undrar "när måste jag åka hem för att inte fastna här?".
 *
 * Svarsformat:
 *   {
 *     slug, originName, destName,
 *     outbound: TripSummary | null,   // fastlandet → ön (idag)
 *     return:   TripSummary | null,   // ön → fastlandet (idag)
 *     checkedAt: ISO timestamp,
 *   }
 *
 * Cachas 10 min (i dag) eller 30 min (annan dag) via ResRobot-cachen i lib/trafiklab.ts. CDN-edge cachar
 * 60 s + 5 min stale-while-revalidate — tidtabeller ändras inte ofta.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getIslandTransit } from '@/lib/transit-stops'
import { fetchLastTripOfDayMedFel } from '@/lib/trafiklab'
import { parseTransitDate } from '@/lib/transitDate'
import { checkRateLimit } from '@/lib/rateLimit'
import { klientIp } from '@/lib/klientIp'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  // Ösidan pollar var 60:e sekund. 120/min och IP rymmer det, även flera
  // flikar och utflyktens per-ö-hämtning, men inte en skrapare mot Trafiklab.
  if (!(await checkRateLimit(`transit-last-departure:${klientIp(req)}`, 120, 60_000))) {
    return NextResponse.json({ error: 'För många förfrågningar' }, { status: 429 })
  }

  const slug = req.nextUrl.searchParams.get('dest')?.trim().toLowerCase() ?? ''
  if (!slug) {
    return NextResponse.json({ error: 'missing_dest' }, { status: 400 })
  }
  const datum = parseTransitDate(req.nextUrl.searchParams.get('date'))
  if (datum === 'ogiltigt') {
    return NextResponse.json({ error: 'invalid_date' }, { status: 400 })
  }

  const cfg = getIslandTransit(slug)
  if (!cfg) {
    return NextResponse.json(
      { error: 'unknown_destination', slug, outbound: null, return: null },
      { status: 200 },
    )
  }
  // P0 24 (2026-11-17, Redaktören): avstängd brygga (stangd i transit-stops.ts) ger inga tider.
  if (cfg.stangd) {
    return NextResponse.json({ error: 'stangd', slug, stangd: cfg.stangd, outbound: null, return: null }, { status: 200 })
  }

  // Parallella anrop: outbound och return är oberoende
  const [ut, hem] = await Promise.all([
    fetchLastTripOfDayMedFel(cfg.originStopId, cfg.destStopId, datum ?? undefined, 'slut'),
    fetchLastTripOfDayMedFel(cfg.destStopId, cfg.originStopId, datum ?? undefined, 'start'),
  ])
  const fel = ut.fel ?? hem.fel ?? null

  return NextResponse.json(
    {
      slug,
      originName: cfg.originStopName,
      destName: cfg.destStopName,
      date: datum,
      bestallning: cfg.bestallning ?? null,
      tidsObs: cfg.tidsObs ?? null,
      outbound: ut.trip,
      return: hem.trip,
      fel,
      checkedAt: new Date().toISOString(),
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    },
  )
}
