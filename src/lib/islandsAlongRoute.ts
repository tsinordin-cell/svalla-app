import { ALL_ISLANDS, type Island } from '../app/o/island-data'
import { ISLAND_COORD_MAP } from './islandCoords'
import { crossTrack, haversineKm } from './planner'
import { crossTrackDistanceToPath, findSeaPath } from './seaPathfinder'
import { MAX_STOPP_KM } from './stoppNara'
import { chipsFor, type IslandChip } from './islandChips'

/**
 * Öar längs en planerad rutt (2026-09-28, ruttplanerarens nästa steg).
 *
 * Ruttsidan visade krogar och bryggor ur platstabellen men inte öarna —
 * Svallas starkaste innehåll. Här väljs de ösidor som ligger nära den räta
 * linjen start→mål, i ordning längs rutten.
 *
 * Koordinat: ösidans egen (island.lat/lng) i första hand, annars
 * ISLAND_COORD_MAP (55 Stockholmsöar, kontrollerade mot Lantmäteriet/OSM).
 * Öar utan koordinat (i dag 47, mest Bohuslän/Göteborg/Gotland) kan inte
 * hittas och utelämnas tyst — det är tomt, inte fel.
 *
 * Chips bygger bara på vad ösidan faktiskt innehåller (se lib/islandChips.ts,
 * delad med dagsplaneraren). Inget hittas på.
 */

export type { IslandChip }

export type IslandAlongRoute = {
  slug: string
  name: string
  tagline: string
  regionLabel: string
  lat: number
  lng: number
  /**
   * Avstånd i km, en decimal. Med sjöled: från leden till öns strand
   * (avståndet till ö-nålen minus öns uppmätta radie). Utan sjöled: till
   * ö-nålen från den räta linjen start→mål.
   */
  distKm: number
  /** Läge längs rutten 0–1 (0 = start, 1 = mål). */
  t: number
  chips: IslandChip[]
}

const REGION_LABEL: Record<Island['region'], string> = {
  norra: 'Norra skärgården',
  mellersta: 'Mellersta skärgården',
  'södra': 'Södra skärgården',
  bohuslan: 'Bohuslän',
  goteborg: 'Göteborgs skärgård',
  ovriga: '',
}

function coordFor(island: Island): { lat: number; lng: number } | null {
  if (typeof island.lat === 'number' && typeof island.lng === 'number') return { lat: island.lat, lng: island.lng }
  const c = ISLAND_COORD_MAP[island.slug]
  return c ? { lat: c.lat, lng: c.lng } : null
}

/**
 * Öns radie i km (uppmätt mot strandlinjen i islandCoords: platsRadieKm i
 * första hand, annars radiusKm). Öar utan uppmätt radie får 0, så de mäts
 * från nålen och kommer bara med om nålen själv ligger nära leden.
 */
function radieFor(slug: string): number {
  const c = ISLAND_COORD_MAP[slug]
  return c?.platsRadieKm ?? c?.radiusKm ?? 0
}

/** Ligger punkten på ön? Inom öns radie, eller 1,5 km från nålen om radie saknas. */
function punktPaOn(lat: number, lng: number, c: { lat: number; lng: number }, radie: number): boolean {
  return haversineKm(lat, lng, c.lat, c.lng) <= (radie > 0 ? radie : 1.5)
}

/**
 * Öar längs rutten, sorterade från start till mål.
 *
 * Med `path` (sjöleden, 2026-12-13): en ö kommer med om dess strand ligger
 * högst 2 km från leden, samma gräns som stoppen (stoppNara.ts). Tom såg Rindö
 * på 4,6 km och Vindö på 4,4 km på Strömkajen → Möja; mätt mot den räta linjen
 * och till ö-nålen med upp till 5 km kom öar med som leden inte passerar.
 *
 * Utan `path` gäller det gamla sättet: ö-nålen högst `maxKm` (5 km) från den
 * räta linjen start→mål.
 *
 * Start- och målpunkten själva räknas alltid med om de ligger på en ö med
 * ösida — det är dit man ska, och sidan är det bästa vi har om platsen.
 */
export function islandsAlongRoute(
  startLat: number, startLng: number,
  endLat: number, endLng: number,
  opts: { maxKm?: number; limit?: number; path?: Array<[number, number]> | null } = {},
): IslandAlongRoute[] {
  const led = Array.isArray(opts.path) && opts.path.length >= 2 ? opts.path : null
  const maxKm = opts.maxKm ?? (led ? MAX_STOPP_KM : 5)
  const limit = opts.limit ?? 8
  const out: IslandAlongRoute[] = []
  for (const island of ALL_ISLANDS) {
    const c = coordFor(island)
    if (!c) continue
    let distKm: number
    let t: number
    if (led) {
      const radie = radieFor(island.slug)
      const m = crossTrackDistanceToPath(c.lat, c.lng, led)
      distKm = Math.max(0, m.distKm - radie)
      t = m.tAlongPath
      if (punktPaOn(startLat, startLng, c, radie)) { distKm = 0; t = 0 }
      else if (punktPaOn(endLat, endLng, c, radie)) { distKm = 0; t = 1 }
    } else {
      ;({ distKm, t } = crossTrack(c.lat, c.lng, startLat, startLng, endLat, endLng))
    }
    if (distKm > maxKm) continue
    out.push({
      slug: island.slug,
      name: island.name,
      tagline: island.tagline,
      regionLabel: REGION_LABEL[island.region] ?? '',
      lat: c.lat, lng: c.lng,
      distKm: Math.round(distKm * 10) / 10,
      t,
      chips: chipsFor(island),
    })
  }
  out.sort((a, b) => a.t - b.t || a.distKm - b.distKm)
  if (!led) return out.slice(0, limit)
  if (out.length <= limit) return out
  // Fler öar än plats: start- och målön stannar alltid kvar (förut kunde målet
  // klippas bort på långa rutter, t.ex. Sandhamn på Strömkajen → Sandhamn),
  // resten fylls med de öar som ligger närmast leden, i ruttordning.
  const anda = (o: IslandAlongRoute) => o.distKm === 0 && (o.t === 0 || o.t === 1)
  const kvar = out.filter(anda)
  const ovriga = out.filter(o => !anda(o)).sort((a, b) => a.distKm - b.distKm || a.t - b.t)
  return [...kvar, ...ovriga.slice(0, Math.max(0, limit - kvar.length))]
    .sort((a, b) => a.t - b.t || a.distKm - b.distKm)
}

/**
 * Sjöleden för en sparad rutt: cached_path om den är giltig. Annars räknas den
 * fram med findSeaPath (samma led som stoppen mäts mot i planner.ts), eller,
 * med `rakna: false`, den räta linjen start→mål. Rutt-listan (ruttkort.ts)
 * räknar inte om leder för varje kort, så där gäller den räta linjen när
 * ingen led är sparad (4 av 39 publicerade rutter 2026-12-13).
 */
export function sjoledFor(
  r: { start_lat: number; start_lng: number; end_lat: number; end_lng: number; cached_path?: unknown },
  opts: { rakna?: boolean } = {},
): Array<[number, number]> {
  if (Array.isArray(r.cached_path)) {
    const pts = (r.cached_path as unknown[]).filter(
      (p): p is [number, number] => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]),
    )
    if (pts.length >= 2) return pts
  }
  if (opts.rakna === false) return [[r.start_lat, r.start_lng], [r.end_lat, r.end_lng]]
  return findSeaPath(r.start_lat, r.start_lng, r.end_lat, r.end_lng)
}
