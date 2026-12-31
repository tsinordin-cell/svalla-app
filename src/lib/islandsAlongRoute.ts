import { ALL_ISLANDS, type Island } from '../app/o/island-data'
import { ISLAND_COORD_MAP } from './islandCoords'
import { crossTrack, haversineKm } from './planner'
import { crossTrackDistanceToPath, findSeaPath } from './seaPathfinder'
import { hamnIPunkten, planeraHamnForO } from './planner-client'
import { MAX_STOPP_KM } from './stoppNara'
import { sparadVagHaller } from './kuststrackor'
import oarnasStrand from './data/oarnas-strand.json'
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
   * (oarnas-strand.json), eller till nålen för öar utan strandlinje. Utan
   * sjöled: till ö-nålen från den räta linjen start→mål.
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

type Strand = { punkter: Array<[number, number]>; maxKm: number }

/**
 * Öarnas strandlinje (2026-12-13), byggd av scripts/bygg-oarnas-strand.ts ur
 * samma 25 m-raster som sjöleden räknas mot: strandpunkter med högst 100 m
 * mellanrum. maxKm är längsta avståndet från nålen till en strandpunkt och
 * används bara för att snabbt hoppa över öar långt från leden.
 */
const STRAND: Record<string, Strand> = (() => {
  const ut: Record<string, Strand> = {}
  const data = (oarnasStrand as unknown as { strand: Record<string, Array<[number, number]>> }).strand
  for (const [slug, punkter] of Object.entries(data)) {
    const island = ALL_ISLANDS.find(i => i.slug === slug)
    const c = island ? coordFor(island) : null
    let maxKm = 0
    if (c) for (const [lat, lng] of punkter) maxKm = Math.max(maxKm, haversineKm(lat, lng, c.lat, c.lng))
    ut[slug] = { punkter, maxKm }
  }
  return ut
})()

/** Avstånd från leden till öns strand, och var längs leden det närmaste stället ligger. */
function tillStrand(strand: Strand, led: Array<[number, number]>): { distKm: number; t: number } {
  let distKm = Infinity
  let t = 0
  for (const [lat, lng] of strand.punkter) {
    const m = crossTrackDistanceToPath(lat, lng, led)
    if (m.distKm < distKm) { distKm = m.distKm; t = m.tAlongPath }
  }
  return { distKm, t }
}

/** Öns hamn i planeraren (id), eller null. Räknas en gång per ö: namnträffen går igenom hela hamnlistan. */
const ONS_HAMN = new Map<string, string | null>()
function onsHamnId(island: Island, c: { lat: number; lng: number }): string | null {
  let id = ONS_HAMN.get(island.slug)
  if (id === undefined) { id = planeraHamnForO(island.name, c.lat, c.lng)?.id ?? null; ONS_HAMN.set(island.slug, id) }
  return id
}

/** Ligger punkten vid öns strand (högst 300 m från en strandpunkt)? */
function vidStrand(lat: number, lng: number, strand: Strand): boolean {
  return strand.punkter.some(([a, b]) => haversineKm(lat, lng, a, b) <= 0.3)
}

/**
 * Öar längs rutten, sorterade från start till mål.
 *
 * Med `path` (sjöleden, 2026-12-13): en ö kommer med om dess strand ligger
 * högst 2 km från leden, samma gräns som stoppen (stoppNara.ts). Tom såg Rindö
 * på 4,6 km och Vindö på 4,4 km på Strömkajen → Möja; mätt mot den räta linjen
 * och till ö-nålen med upp till 5 km kom öar med som leden inte passerar.
 * Stranden är öns verkliga strandlinje (oarnas-strand.json). Öar utanför
 * rastret saknar strandlinje och mäts från nålen, så de kommer hellre med för
 * sällan än för ofta.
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
  // Börjar eller slutar rutten i en hamn ur planerarens lista, och hör hamnen
  // till en ö med ösida (samma namnträff som länken "Planera en rutt hit"), är
  // den ön start- eller målö. Strandlinjen räcker inte för det: den är klippt
  // vid öns radie från nålen, och på stora öar ligger hamnen utanför klippet.
  // MÄTT 2026-12-27, sedan hamnarna flyttats till sina bryggor: Linanäs ligger
  // 4,6 km från närmaste strandpunkt i filen för Ljusterö, och Ljusterö föll
  // bort ur listan på 42 av 56 rutter dit.
  const startHamn = led ? hamnIPunkten(startLat, startLng) : null
  const malHamn = led ? hamnIPunkten(endLat, endLng) : null
  for (const island of ALL_ISLANDS) {
    const c = coordFor(island)
    if (!c) continue
    let distKm: number
    let t: number
    if (led) {
      const strand = STRAND[island.slug]
      const onsHamn = startHamn || malHamn ? onsHamnId(island, c) : null
      if (onsHamn && onsHamn === startHamn?.id) { distKm = 0; t = 0 }
      else if (onsHamn && onsHamn === malHamn?.id) { distKm = 0; t = 1 }
      else if (strand) {
        // Snabbt bortval: nålen ligger så långt från leden att ingen strand kan nå 2 km.
        const grov = crossTrackDistanceToPath(c.lat, c.lng, led)
        if (grov.distKm - strand.maxKm > maxKm) continue
        ;({ distKm, t } = tillStrand(strand, led))
        const [sLat, sLng] = led[0]!
        const [eLat, eLng] = led[led.length - 1]!
        if (vidStrand(sLat, sLng, strand) || vidStrand(startLat, startLng, strand)) { distKm = 0; t = 0 }
        else if (vidStrand(eLat, eLng, strand) || vidStrand(endLat, endLng, strand)) { distKm = 0; t = 1 }
      } else {
        const m = crossTrackDistanceToPath(c.lat, c.lng, led)
        distKm = m.distKm
        t = m.tAlongPath
      }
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
 *
 * 2026-12-26: en sparad led som går över land i ett av de trånga sunden
 * räknas som om ingen vore sparad (sparadVagHaller i landMask.ts).
 */
export function sjoledFor(
  r: { start_lat: number; start_lng: number; end_lat: number; end_lng: number; cached_path?: unknown },
  opts: { rakna?: boolean } = {},
): Array<[number, number]> {
  if (Array.isArray(r.cached_path)) {
    const pts = (r.cached_path as unknown[]).filter(
      (p): p is [number, number] => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]),
    )
    if (pts.length >= 2 && sparadVagHaller(pts)) return pts
  }
  if (opts.rakna === false) return [[r.start_lat, r.start_lng], [r.end_lat, r.end_lng]]
  return findSeaPath(r.start_lat, r.start_lng, r.end_lat, r.end_lng)
}
