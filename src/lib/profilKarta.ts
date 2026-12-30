import { ISLAND_COORDS } from './islandCoords'
import { forenklaLatLng } from './forenklaLinje'
import { platsnyckel } from './platsnamn'

type Punkt = { lat: number; lng: number }

/** Stockholms skärgård, när vi inte vet var någon håller till. */
const SKARGARDEN: Punkt[] = [{ lat: 59.45, lng: 18.3 }, { lat: 59.25, lng: 18.85 }]
const PLATSER = new Map<string, Punkt>(ISLAND_COORDS.map(o => [platsnyckel(o.name), o]))

/** Farvattnet på profilens karta för den som inte har någon rutt: runt den första platsen vi känner igen. */
export function profilOmrade(platser: (string | null | undefined)[]): Punkt[] {
  const p = platser.map(n => PLATSER.get(platsnyckel(n))).find(Boolean)
  return p ? [{ lat: p.lat - 0.05, lng: p.lng - 0.12 }, { lat: p.lat + 0.05, lng: p.lng + 0.12 }] : SKARGARDEN
}

/** Så många rutter ritas högst på profilens karta, de senaste. */
export const RUTTER_PA_KARTAN = 30
/** Rutter inom så här många kilometer räknas till samma farvatten. */
const FARVATTEN_KM = 50
const PUNKTER_PER_RUTT = 40

const mitten = (rutt: Punkt[]): Punkt => {
  const lat = rutt.map(p => p.lat), lng = rutt.map(p => p.lng)
  return { lat: (Math.min(...lat) + Math.max(...lat)) / 2, lng: (Math.min(...lng) + Math.max(...lng)) / 2 }
}
const km = (a: Punkt, b: Punkt) => Math.hypot((a.lat - b.lat) * 111.2, (a.lng - b.lng) * 111.2 * Math.cos((a.lat * Math.PI) / 180))

/**
 * Rutterna på profilens karta. Turerna ska komma med den senaste först. Är de spridda visas farvattnet
 * med flest rutter, annars blir kartan för utzoomad. `tur` är den senaste där, `fler` de övriga, förenklade.
 */
export function kartrutter<T extends { route_points?: Punkt[] | null }>(trips: T[]): { tur: T | null; fler: Punkt[][] } {
  const med = trips.filter(t => (t.route_points?.length ?? 0) >= 2).slice(0, RUTTER_PA_KARTAN).map(t => ({ t, rutt: t.route_points!, m: mitten(t.route_points!) }))
  let grupp: typeof med = []
  for (const a of med) {
    const nara = med.filter(b => km(a.m, b.m) <= FARVATTEN_KM)
    if (nara.length > grupp.length) grupp = nara
  }
  const [forst, ...ovriga] = grupp
  return {
    tur: forst?.t ?? null,
    fler: ovriga.map(({ rutt }) => forenklaLatLng(rutt, 20, PUNKTER_PER_RUTT).map(p => ({ lat: Math.round(p.lat * 1e4) / 1e4, lng: Math.round(p.lng * 1e4) / 1e4 }))),
  }
}
