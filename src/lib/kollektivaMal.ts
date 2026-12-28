import { dagIslands } from './dagsplan'
import { ISLAND_TRANSIT } from './transit-stops'
import type { IslandChip } from './islandChips'

/**
 * Målen för Färja och buss i Planera (2026-12-17, Tom: "Ja, du kan börja bygga"
 * på upplägg A). Bara öar och orter med en Trafiklab-verifierad brygga i
 * ISLAND_TRANSIT, samma som /utflykt hämtar båttider för. Öar utan den datan
 * visas inte, så att ingen kan välja ett mål vi inte kan visa en resa till.
 * Räknas på servern; klienten får bara den här korta listan.
 */
export type KollektivtMal = {
  slug: string
  namn: string
  /** Regionrubriken i väljaren, t.ex. "Mellersta skärgården". */
  region: string
  /** Bryggan båten avgår från, t.ex. "Stockholm Strömkajen". */
  avgangshamn: string
  /** Öns brygga, så att FRÅN-väljaren kan dölja samma hållplats. */
  destStopId: string
  /** Öns vanliga startpunkt, så att väljaren kan visa knutpunkter på samma kust. */
  originStopId: string
  tagline: string
  chips: IslandChip[]
  /** Text från transit-stops.ts när bryggan inte trafikeras nu, annars null. */
  stangd: string | null
}

/** Regionernas ordning i väljaren: Stockholms skärgård norr till söder, sedan västkusten och resten. */
const REGIONORDNING = ['Norra skärgården', 'Mellersta skärgården', 'Södra skärgården', 'Mälaren', 'Göteborgs södra skärgård', 'Blekinge']

let cache: KollektivtMal[] | null = null

export function kollektivaMal(): KollektivtMal[] {
  if (cache) return cache
  const ut: KollektivtMal[] = []
  for (const o of dagIslands()) {
    const cfg = ISLAND_TRANSIT[o.slug]
    if (!cfg || o.noTransit) continue
    ut.push({
      slug: o.slug,
      namn: o.name,
      region: o.regionLabel || 'Övriga',
      avgangshamn: cfg.originStopName,
      destStopId: cfg.destStopId,
      originStopId: cfg.originStopId,
      tagline: o.tagline,
      chips: o.chips,
      stangd: cfg.stangd ?? null,
    })
  }
  const plats = (r: string) => { const i = REGIONORDNING.indexOf(r); return i === -1 ? REGIONORDNING.length : i }
  ut.sort((a, b) => plats(a.region) - plats(b.region) || a.region.localeCompare(b.region, 'sv') || a.namn.localeCompare(b.namn, 'sv'))
  cache = ut
  return ut
}

export function kollektivtMal(slug: string | null | undefined): KollektivtMal | null {
  if (!slug) return null
  return kollektivaMal().find(m => m.slug === slug) ?? null
}
