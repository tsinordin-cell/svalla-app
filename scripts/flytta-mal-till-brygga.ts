/**
 * flytta-mal-till-brygga.ts — flyttar färdigräknade rutter (precomputed-routes.json)
 * från ett ömål mitt på land till öns brygga, och räknar om leden (2026-12-13).
 *
 * VARFÖR: Tom skickade Värtahamnen → Ingarö. Målpunkten låg mitt på ön, så rutten
 * slutade vid närmaste vatten 2 km från nålen. Samma sak för Utö, Möja, Ornö,
 * Runmarö och Trosa. Tom valde "Flytta till brygga" (2026-12-13). Samma kväll
 * Gustavsberg (Kattholmen) och Ekerö (Tappström) med lägen ur Lantmäteriets Min
 * karta. Ingarö, Lovö, Färentuna och Singö står kvar: ingen myndighet eller
 * operatör anger ett säkert läge för en brygga där.
 * Bryggornas lägen kommer från Samtrafikens hållplatsregister (ResRobot), via
 * /api/transit/stop-lookup, se planner-client.ts.
 *
 * Samma sökning och spärr som regenerera-precompute-mot-raster.ts: findRasterPath
 * och validatePathLand. Faller en enda rutt skrivs INGENTING.
 *
 *   npx tsx scripts/flytta-mal-till-brygga.ts --torr
 *   npx tsx scripts/flytta-mal-till-brygga.ts
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { findRasterPath, pointOnLand, validatePathLand } from '../src/lib/landMask'
import { calculatePathDistanceKm } from '../src/lib/seaPathfinder'

type P = { name: string; lat: number; lng: number }
type Route = { id: string; from: P; to: P; validated: boolean; distanceKm: number; waypoints?: number[][]; omraknad?: string }

export const FLYTTAR: Array<{ namn: string; fran: [number, number]; till: [number, number] }> = [
  { namn: 'Utö', fran: [58.9361, 18.2503], till: [58.970415, 18.325113] },
  { namn: 'Möja', fran: [59.4266, 18.8861], till: [59.404027, 18.874767] },
  { namn: 'Ornö', fran: [59.0582, 18.4006], till: [59.052099, 18.4331] },
  { namn: 'Runmarö', fran: [59.2769, 18.7743], till: [59.296238, 18.771796] },
  { namn: 'Trosa', fran: [58.9027, 17.5495], till: [58.891714, 17.553038] },
  // 2026-12-13 kväll: lägen från Lantmäteriets Min karta, se planner-client.ts.
  { namn: 'Gustavsberg', fran: [59.3144, 18.3985], till: [59.324615, 18.376669] },
  { namn: 'Ekerö', fran: [59.2798, 17.7902], till: [59.292121, 17.814238] },
]

const FIL = 'src/lib/data/precomputed-routes.json'
const TORR = process.argv.includes('--torr')
const TOL = 0.0008
const data = JSON.parse(readFileSync(FIL, 'utf8')) as { routes: Route[]; _meta?: unknown }

function flyttad(p: P): P {
  for (const f of FLYTTAR) {
    if (Math.abs(p.lat - f.fran[0]) < TOL && Math.abs(p.lng - f.fran[1]) < TOL) return { ...p, lat: f.till[0], lng: f.till[1] }
  }
  return p
}

let andrade = 0, saknas = 0, ogiltiga = 0
const rader: string[] = []
const nya: Route[] = []
type Led = Array<[number, number]>
const km = (p: Led) => Math.round(calculatePathDistanceKm(p) * 10) / 10
const sok = (a: [number, number], b: [number, number]): Led | null => {
  const p = findRasterPath(a[0], a[1], b[0], b[1])
  return p && p.length >= 2 ? (p as Led) : null
}

for (const r of data.routes) {
  const from = flyttad(r.from), to = flyttad(r.to)
  if (from === r.from && to === r.to) { nya.push(r); continue }

  // A: hela leden sökt på nytt mellan de nya punkterna.
  const kandidater: Array<{ led: Led; hur: string }> = []
  const a = sok([from.lat, from.lng], [to.lat, to.lng])
  if (a) {
    const led: Led = []
    if (!pointOnLand(from.lat, from.lng)) led.push([from.lat, from.lng])
    led.push(...a)
    if (!pointOnLand(to.lat, to.lng)) led.push([to.lat, to.lng])
    kandidater.push({ led, hur: 'ny' })
  }
  // B: den godkända leden behålls och får en sista bit till bryggan. Rastret i
  // repot har ändrats sedan rutterna räknades (2026-09-13), så en ny sökning kan
  // bli längre av skäl som inte har med bryggan att göra.
  if (r.waypoints && r.waypoints.length >= 2) {
    let led = r.waypoints.map(q => [q[0]!, q[1]!] as [number, number])
    let ok = true
    if (to !== r.to) {
      const bit = sok(led[led.length - 1]!, [to.lat, to.lng])
      if (!bit) ok = false
      else { led = [...led, ...bit.slice(1)]; if (!pointOnLand(to.lat, to.lng)) led.push([to.lat, to.lng]) }
    }
    if (ok && from !== r.from) {
      const bit = sok([from.lat, from.lng], led[0]!)
      if (!bit) ok = false
      else { led = [...bit.slice(0, -1), ...led]; if (!pointOnLand(from.lat, from.lng)) led.unshift([from.lat, from.lng]) }
    }
    if (ok) kandidater.push({ led, hur: 'gammal+bit' })
  }
  const godkanda = kandidater.filter(k => validatePathLand(k.led).ok).sort((x, y) => km(x.led) - km(y.led))
  if (kandidater.length === 0) { saknas++; rader.push(`  SAKNAS  ${r.id}`); nya.push(r); continue }
  if (godkanda.length === 0) { ogiltiga++; rader.push(`  OGILTIG ${r.id}`); nya.push(r); continue }
  const vald = godkanda[0]!
  andrade++
  rader.push(`  FLYTTAD ${r.id.padEnd(36)} ${String(r.distanceKm).padStart(6)} → ${String(km(vald.led)).padStart(6)} km  (${vald.hur})`)
  nya.push({ ...r, from, to, validated: true, distanceKm: km(vald.led), waypoints: vald.led.map(([x, y]) => [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5]), omraknad: `brygga ${new Date().toISOString().slice(0, 10)}` })
}
console.log(rader.join('\n'))
console.log(`\nflyttade: ${andrade}  saknas (gamla kvar): ${saknas}  ogiltiga: ${ogiltiga}`)
if (ogiltiga || saknas) { console.error('AVBRYTER: inget skrivet.'); process.exit(1) }
if (TORR) { console.log('TORRKÖRNING — inget skrivet.'); process.exit(0) }
writeFileSync(FIL, JSON.stringify({ ...data, routes: nya }))
console.log('skrivet', FIL)
