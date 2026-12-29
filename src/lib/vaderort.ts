/**
 * Orten som väderraden på Planera gäller (2026-12-29, Tom: "Varför visar det
 * Vaxholm när jag inte är där ens?"). Vald start går före delad position, och
 * den går före Vaxholm. Se PlaneraVader.tsx.
 */
import { DEPARTURES, hamnMedId, haversineKm, type Departure } from './planner-client'
import { ISLAND_COORDS } from './islandCoords'
import { AVGANGSPLATSER } from './avgangsplatser'

export type Vaderort = { namn: string; lat: number; lng: number }

/** "Stora Nassa (naturhamn vid Bäckskäret)" → "Stora Nassa": tillägget hör till väljaren, inte till vädret. */
export function kortHamnnamn(namn: string): string {
  return namn.replace(/\s*\([^()]*\)\s*$/, '').trim()
}

export function vaderortForHamn(hamn: Departure | null): Vaderort | null {
  return hamn ? { namn: kortHamnnamn(hamn.name), lat: hamn.lat, lng: hamn.lng } : null
}

/** Startpunkter i Färja och buss som också är båthamnar i planeraren: samma läge. */
const SAMMA_SOM_HAMN: Record<string, string> = {
  stromkajen: 'stromkajen', vaxholm: 'vaxholm', stavsnas: 'stavsnäs', sollenkroka: 'sollenkroka',
  dalaro: 'dalaroe', nynashamn: 'nynashamn', furusund: 'furusund',
}

// KÄLLA: https://api.resrobot.se/v2.1/location.name, hållplatsernas lägen i Trafiklabs
// ResRobot, lästa 2026-12-29 via /api/transit/stop-lookup på samma stop-id som i avgangsplatser.ts.
const HALLPLATSLAGE: Record<string, { lat: number; lng: number }> = {
  slussen: { lat: 59.31934, lng: 18.074539 },
  'stockholm-c': { lat: 59.330136, lng: 18.058151 },
  arsta: { lat: 59.082888, lng: 18.173069 },
  asattra: { lat: 59.505524, lng: 18.637434 },
  saltholmen: { lat: 57.660794, lng: 11.843513 },
  'goteborg-c': { lat: 57.708895, lng: 11.973479 },
  'karlskrona-c': { lat: 56.166706, lng: 15.585381 },
}

/**
 * Startpunkten som står i Från på Färja och buss: den valda knutpunkten, annars
 * öns vanliga startpunkt när en ö är vald. "Där jag är nu" och tomt val ger null,
 * och då gäller positionen eller Vaxholm.
 */
export function vaderortForKollektivt(fran: string, originStopId: string | null | undefined): Vaderort | null {
  if (fran === 'position') return null
  const plats = fran === 'hamn'
    ? AVGANGSPLATSER.find(p => p.stopId === originStopId)
    : AVGANGSPLATSER.find(p => p.slug === fran)
  if (!plats) return null
  const lage = HALLPLATSLAGE[plats.slug]
  if (lage) return { namn: plats.namn, ...lage }
  // Hamnens korta namn: "Stavsnäs" i stället för "Stavsnäs vinterhamn", så att raden får plats.
  return vaderortForHamn(hamnMedId(SAMMA_SOM_HAMN[plats.slug] ?? ''))
}

/**
 * Närmaste hamn eller ö som Svalla känner till, om den ligger inom `maxKm`. En
 * kilometer är lika fint som SMHI:s punkt, så vädret är detsamma. Längre bort
 * säger vi inte att man är där. Ger ett namn direkt och utan att positionen
 * skickas till en karttjänst.
 */
export function kandOrtNara(lat: number, lng: number, maxKm = 1): string | null {
  let namn: string | null = null
  let bast = maxKm
  for (const o of [...DEPARTURES, ...ISLAND_COORDS]) {
    const km = haversineKm(lat, lng, o.lat, o.lng)
    if (km < bast) { bast = km; namn = kortHamnnamn(o.name) }
  }
  return namn
}

/** Vaxholm: porten till innerskärgården, när ingen start är vald och ingen position är delad. */
export const STANDARDORT: Vaderort =
  vaderortForHamn(DEPARTURES.find(d => d.id === 'vaxholm') ?? null) ?? { namn: 'Vaxholm', lat: 59.4022, lng: 18.352 }
