/**
 * bygg-oarnas-strand.ts — öarnas strandlinje ur land-rastret (2026-12-13).
 *
 * VARFÖR: Listan "Längs vägen" på ruttsidan mätte öarna som cirklar (nålen
 * minus en radie). Tom: "Jag vill inte ha några svagheter, fixa dem". Nu mäts
 * avståndet från sjöleden till öns verkliga strand.
 *
 * KÄLLA: samma 25 m-raster som sjöleden själv räknas och kontrolleras mot
 * (src/lib/data/land-raster.json, byggt från OSM:s kustlinje, se landMask.ts).
 * Lantmäteriets öppna data går inte att hämta härifrån (nätet släpper inte
 * fram lantmateriet.se, och nedladdningen kräver inloggning i Geotorget).
 *
 * METOD per ö (ösida med koordinat inom rastret):
 *  1. Landcellen vid nålen, eller närmaste landcell inom 600 m.
 *  2. Alla landceller som hänger ihop med den (4-grannar), men bara inom
 *     klippradien från nålen: öns uppmätta radie i islandCoords
 *     (platsRadieKm, annars radiusKm), annars 3 km. Klippet behövs där
 *     rastret binder ihop ön med grannöar eller fastlandet över smala sund
 *     (rastret målar land utåt) — utan klipp blir t.ex. Ingarö ett med Värmdö.
 *  3. Är den biten mindre än 40 celler (0,025 km²) medan radien säger att ön
 *     är större, ligger nålen på ett skär: då väljs den största biten land
 *     som når in inom 1 km från nålen (Gällnö).
 *  4. Strandceller = landceller i biten som har vatten som granne. De gallras
 *     till en punkt per 100 m-ruta och skrivs som [lat, lng] med 5 decimaler.
 *
 *   npx tsx scripts/bygg-oarnas-strand.ts          # skriver src/lib/data/oarnas-strand.json
 *   npx tsx scripts/bygg-oarnas-strand.ts --torr   # bara rapport
 */
import { writeFileSync } from 'node:fs'
import landRaster from '../src/lib/data/land-raster.json'
import { ALL_ISLANDS } from '../src/app/o/island-data'
import { ISLAND_COORD_MAP } from '../src/lib/islandCoords'

const R = landRaster as unknown as {
  bbox: { s: number; w: number; n: number; e: number }
  cellLat: number; cellLng: number; rows: number; cols: number; bits: string
}
const BITS = new Uint8Array(Buffer.from(R.bits, 'base64'))
const land = (r: number, c: number) =>
  r >= 0 && r < R.rows && c >= 0 && c < R.cols && (BITS[(r * R.cols + c) >> 3]! & (1 << ((r * R.cols + c) & 7))) !== 0

const torr = process.argv.includes('--torr')
const MIN_CELLER = 40
const GALLRING_M = 100

function km(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dy = (lat1 - lat2) * 111.195
  const dx = (lng1 - lng2) * 111.195 * Math.cos(((lat1 + lat2) / 2) * Math.PI / 180)
  return Math.hypot(dx, dy)
}
const cellLat = (r: number) => R.bbox.s + (r + 0.5) * R.cellLat
const cellLng = (c: number) => R.bbox.w + (c + 0.5) * R.cellLng

/** Sammanhängande land från (r0,c0), bara celler inom klippKm från nålen. */
function bit(r0: number, c0: number, pin: { lat: number; lng: number }, klippKm: number, sett: Set<number>): number[] {
  const ut: number[] = []
  const start = r0 * R.cols + c0
  if (sett.has(start)) return ut
  const stack = [start]; sett.add(start)
  while (stack.length) {
    const i = stack.pop()!
    ut.push(i)
    const r = Math.floor(i / R.cols), c = i % R.cols
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const r2 = r + dr, c2 = c + dc
      if (!land(r2, c2)) continue
      const j = r2 * R.cols + c2
      if (sett.has(j)) continue
      if (km(cellLat(r2), cellLng(c2), pin.lat, pin.lng) > klippKm) continue
      sett.add(j); stack.push(j)
    }
  }
  return ut
}

const resultat: Record<string, Array<[number, number]>> = {}
const rapport: string[] = []

for (const o of ALL_ISLANDS) {
  const pin = typeof o.lat === 'number' && typeof o.lng === 'number' ? { lat: o.lat, lng: o.lng } : ISLAND_COORD_MAP[o.slug]
  if (!pin) continue
  if (pin.lat < R.bbox.s || pin.lat >= R.bbox.n || pin.lng < R.bbox.w || pin.lng >= R.bbox.e) {
    rapport.push(`${o.slug}: utanför rastret, mäts från nålen`)
    continue
  }
  const radie = ISLAND_COORD_MAP[o.slug]?.platsRadieKm ?? ISLAND_COORD_MAP[o.slug]?.radiusKm
  const klippKm = radie ?? 3
  const r0 = Math.floor((pin.lat - R.bbox.s) / R.cellLat)
  const c0 = Math.floor((pin.lng - R.bbox.w) / R.cellLng)

  // Kandidatstarter: nålens cell, annars landceller inom 600 m (närmast först).
  const nara: Array<[number, number, number]> = []
  const sokKm = 1.0
  const dr = Math.ceil(sokKm / (R.cellLat * 111.195))
  const dc = Math.ceil(sokKm / (R.cellLng * 111.195 * Math.cos(pin.lat * Math.PI / 180)))
  for (let a = -dr; a <= dr; a++) for (let b = -dc; b <= dc; b++) {
    if (!land(r0 + a, c0 + b)) continue
    const d = km(cellLat(r0 + a), cellLng(c0 + b), pin.lat, pin.lng)
    if (d <= sokKm) nara.push([r0 + a, c0 + b, d])
  }
  nara.sort((x, y) => x[2] - y[2])
  if (nara.length === 0 || nara[0]![2] > 0.6) {
    rapport.push(`${o.slug}: inget land inom 600 m från nålen, mäts från nålen`)
    continue
  }
  const sett = new Set<number>()
  let vald = bit(nara[0]![0], nara[0]![1], pin, klippKm, sett)
  let not = ''
  if (vald.length < MIN_CELLER && (radie ?? 3) > 0.5) {
    for (const [r, c] of nara) {
      const b = bit(r, c, pin, klippKm, sett)
      if (b.length > vald.length) vald = b
    }
    not = ` (nålen låg på ett skär; valde största landbiten inom 1 km)`
  }
  // Strandceller, gallrade till en per 100 m-ruta.
  const rutor = new Map<string, [number, number]>()
  const gLat = GALLRING_M / 111195
  const gLng = GALLRING_M / (111195 * Math.cos(pin.lat * Math.PI / 180))
  let strand = 0
  for (const i of vald) {
    const r = Math.floor(i / R.cols), c = i % R.cols
    const kant = !land(r + 1, c) || !land(r - 1, c) || !land(r, c + 1) || !land(r, c - 1)
    if (!kant) continue
    strand++
    const lat = cellLat(r), lng = cellLng(c)
    const k = `${Math.floor(lat / gLat)}:${Math.floor(lng / gLng)}`
    if (!rutor.has(k)) rutor.set(k, [Math.round(lat * 1e5) / 1e5, Math.round(lng * 1e5) / 1e5])
  }
  if (rutor.size === 0) {
    rapport.push(`${o.slug}: ingen strand hittad, mäts från nålen`)
    continue
  }
  resultat[o.slug] = [...rutor.values()]
  const km2 = (vald.length * R.cellLat * 111.195 * R.cellLng * 111.195 * Math.cos(pin.lat * Math.PI / 180)).toFixed(1)
  rapport.push(`${o.slug}: ${km2} km², ${strand} strandceller → ${rutor.size} punkter, klipp ${klippKm} km${not}`)
}

console.log(rapport.join('\n'))
const antal = Object.values(resultat).reduce((s, p) => s + p.length, 0)
console.log(`\n${Object.keys(resultat).length} öar, ${antal} strandpunkter`)
if (!torr) {
  const ut = {
    _meta: {
      byggd: new Date().toISOString().slice(0, 10),
      kalla: 'land-raster.json (25 m, OSM:s kustlinje), samma raster som sjöleden kontrolleras mot',
      metod: 'scripts/bygg-oarnas-strand.ts: sammanhängande land från nålen, klippt vid öns uppmätta radie (annars 3 km), strandceller gallrade till en per 100 m',
    },
    strand: resultat,
  }
  writeFileSync('src/lib/data/oarnas-strand.json', JSON.stringify(ut))
  console.log('skrev src/lib/data/oarnas-strand.json')
}
