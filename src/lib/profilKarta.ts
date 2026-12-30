import { ISLAND_COORDS } from './islandCoords'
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
