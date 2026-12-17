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
import { getIslandTransit, getIslandNoTransitReason, getReseplanerare } from '@/lib/transit-stops'
import { avrundaPosition, fetchBatarTill, fetchLastTripOfDay, fetchTripsResult, nuIStockholm, type BatHit } from '@/lib/trafiklab'
import { parseTransitDate } from '@/lib/transitDate'
import { giltigPosition, nastaSokdagar } from '@/lib/kollektivResa'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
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

  // Dagen utan resor: båtarna som ändå går dit, och nästa dag med en hel resa.
  const nu = nuIStockholm()
  const dag = datum ?? nu.date
  const dagensResor = resor.trips.filter(t => !t.startDate || t.startDate === dag)
  let batarHit: BatHit[] = []
  let nastaResa: { date: string; startTime: string; endTime: string } | null = null
  let nastaSokt = 0
  if (!resor.fel && dagensResor.length === 0) {
    const sokdagar = nastaSokdagar(dag, nu.date)
    nastaSokt = sokdagar.length
    // Nästa dag först (vanligast: kvällen är slut, i morgon går båten), resten bara
    // om den också är tom. Sparar anrop mot Trafiklabs kvot.
    // Samma fråga som sidan ställer för den dagen (fyra resor från 06:00), så att
    // knappen visar samma första avgång som dagen sedan visar, och svaret cachas.
    const sok = (d: string) => fetchTripsResult(position ?? cfg.originStopId, cfg.destStopId, 4, { date: d, time: '06:00' })
      .then(r => r.trips.filter(t => t.startDate === d).sort((a, b) => a.startTime.localeCompare(b.startTime))[0] ?? null)
    const [batar, forsta] = await Promise.all([
      fetchBatarTill(cfg.destStopId, dag, datum ? '00:00' : nu.time),
      sokdagar[0] ? sok(sokdagar[0]) : Promise.resolve(null),
    ])
    batarHit = batar
    if (forsta) {
      nastaResa = { date: sokdagar[0]!, startTime: forsta.startTime, endTime: forsta.endTime }
    } else if (sokdagar.length > 1) {
      const resten = await Promise.all(sokdagar.slice(1).map(sok))
      const i = resten.findIndex(t => t !== null)
      if (i >= 0) nastaResa = { date: sokdagar[i + 1]!, startTime: resten[i]!.startTime, endTime: resten[i]!.endTime }
    }
  }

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
      batarHit,
      nastaResa,
      nastaSokt,
      checkedAt: new Date().toISOString(),
    },
    // Med position är svaret personligt: ingen delad cache.
    { headers: { 'Cache-Control': position ? 'private, no-store' : 'public, s-maxage=60, stale-while-revalidate=300' } },
  )
}
