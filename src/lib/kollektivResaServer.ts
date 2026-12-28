import { getReseplanerare, GOTEBORG_C_ID, SALTHOLMEN_ID, VASTTRAFIK_RESEPLANERARE, type IslandTransitConfig } from './transit-stops'
import { fetchBatarTill, fetchLastTripOfDay, fetchSistaResan, fetchTripsResult, nuIStockholm, resaViaBrygga, type BatHit, type TripPosition, type TripSummary } from './trafiklab'
import { harBat, nastaSokdagar, utanSlagna } from './kollektivResa'
import type { Ursprung } from './avgangsplatser'

/**
 * Det resesidan för Färja och buss visar, för ett mål och en dag (2026-12-17).
 * Utbrutet ur /api/transit/resa så att granskningssidan i förhandsversioner
 * (/designforslag/farjegranskning) ser exakt samma svar som besökaren.
 * Anroparen har redan kontrollerat att målet finns och inte är stängt.
 *
 * `ursprung` (2026-12-28): vald knutpunkt i FRÅN-väljaren. Utelämnad betyder
 * öns vanliga startpunkt, så granskningssidan och äldre anrop är oförändrade.
 */
export async function hamtaResa(
  slug: string,
  cfg: IslandTransitConfig,
  datum: string | null,
  position: TripPosition | null,
  ursprung?: Ursprung | null,
) {
  const originId = ursprung?.stopId ?? cfg.originStopId
  const originName = ursprung?.stopName ?? cfg.originStopName
  // Söktiderna nedan är inga visade tider, bara var sökningen börjar (uppmätt mot ResRobot 2026-12-17).
  const departAfter = datum ? { date: datum, time: '06:00' } : undefined
  const [resor, hem] = await Promise.all([
    fetchTripsResult(position ?? originId, cfg.destStopId, 4, departAfter),
    fetchLastTripOfDay(cfg.destStopId, originId, datum ?? undefined, 'start'),
  ])

  // Dagen utan resor: båtarna som ändå går dit, en resa ihopsatt vid bryggan där de
  // börjar, och annars nästa dag med en hel resa.
  const nu = nuIStockholm()
  const dag = datum ?? nu.date
  // Hela dagen för ett valt datum, annars från nu (uppmätt mot ResRobot 2026-12-17).
  const franTid = datum ? '00:00' : nu.time
  const dagensResor = resor.trips.filter(t => !t.startDate || t.startDate === dag)
  let trips: TripSummary[] = resor.trips
  let hemUt = hem
  let bytesVid: string | null = null
  let batarHit: BatHit[] = []
  let nastaResa: { date: string; startTime: string; endTime: string } | null = null
  let nastaSokt = 0
  if (!resor.fel && dagensResor.length === 0) {
    batarHit = await fetchBatarTill(cfg.destStopId, dag, franTid)
    // Bryggorna där båtarna börjar, flest turer först. En brygga man inte kan åka till
    // (till exempel en annan ö) ger ingen resa och hoppas över.
    const antal = new Map<string, { namn: string; n: number }>()
    for (const b of batarHit) {
      if (!b.fromId || b.fromId === cfg.destStopId) continue
      const g = antal.get(b.fromId) ?? { namn: b.fromName ?? '', n: 0 }
      g.n++
      antal.set(b.fromId, g)
    }
    const bryggor = [...antal.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 2)
    // Söktiden 05:00 är ingen visad tid: dagens första bussar till bryggan ska med, uppmätt mot ResRobot 2026-12-17.
    for (const [id, { namn }] of bryggor) {
      const via = await resaViaBrygga(position ?? originId, cfg.destStopId, id, originId, dag, datum ? '05:00' : nu.time)
      if (via.trips.length > 0) {
        trips = via.trips
        hemUt = hem ?? via.hem
        bytesVid = namn
        break
      }
    }
  }
  if (!resor.fel && dagensResor.length === 0 && !bytesVid) {
    const sokdagar = nastaSokdagar(dag, nu.date)
    nastaSokt = sokdagar.length
    // Nästa dag först (vanligast: kvällen är slut, i morgon går båten), resten bara
    // om den också är tom. Sparar anrop mot Trafiklabs kvot.
    // Samma fråga som sidan ställer för den dagen (fyra resor från 06:00), så att
    // knappen visar samma första avgång som dagen sedan visar, och svaret cachas.
    const sok = (d: string) => fetchTripsResult(position ?? originId, cfg.destStopId, 4, { date: d, time: '06:00' })
      .then(r => utanSlagna(r.trips.filter(t => t.startDate === d))[0] ?? null)
    const forsta = sokdagar[0] ? await sok(sokdagar[0]) : null
    if (forsta) {
      nastaResa = { date: sokdagar[0]!, startTime: forsta.startTime, endTime: forsta.endTime }
    } else if (sokdagar.length > 1) {
      const resten = await Promise.all(sokdagar.slice(1).map(sok))
      const i = resten.findIndex(t => t !== null)
      if (i >= 0) nastaResa = { date: sokdagar[i + 1]!, startTime: resten[i]!.startTime, endTime: resten[i]!.endTime }
    }
  }

  // Resor som en annan slår visas inte (granskningen 2026-12-17).
  trips = utanSlagna(trips)

  // Mål som nås utan båt (granskningen 2026-12-17: Furusund, Gräddö, Singö med flera):
  // hemresan är dagens sista resa, inte sista båten.
  const dagensTrips = trips.filter(t => t.startDate === dag)
  if (!hemUt && !resor.fel && dagensTrips.length > 0 && !harBat(dagensTrips)) {
    hemUt = await fetchSistaResan(cfg.destStopId, originId, dag)
  }

  const reseplanerare = (originId === SALTHOLMEN_ID || originId === GOTEBORG_C_ID)
    ? VASTTRAFIK_RESEPLANERARE
    : getReseplanerare(slug)

  return {
    slug,
    destName: cfg.destStopName,
    originName,
    fran: (position ? 'position' : 'hamn') as 'position' | 'hamn',
    date: datum,
    note: cfg.note ?? null,
    bestallning: cfg.bestallning ?? null,
    bestallningTabell: cfg.bestallningTabell ?? null,
    tidsObs: cfg.tidsObs ?? null,
    hemresaObs: cfg.hemresaObs ?? null,
    reseplanerare,
    trips,
    hem: hemUt,
    bytesVid,
    fel: resor.fel,
    felKod: resor.errorCode ?? null,
    batarHit,
    nastaResa,
    nastaSokt,
  }
}
