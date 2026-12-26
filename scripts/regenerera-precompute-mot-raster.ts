/**
 * regenerera-precompute-mot-raster.ts — räknar om precomputed-routes mot
 * DET RASTER SOM LIGGER I REPOT och byter ut rutter som blivit kortare.
 *
 * VARFÖR (2026-09-13): rutterna i precomputed-routes.json var A*-sökta mot
 * ett raster där Skurusundet och Baggensstäket var avskurna från havet.
 * Passagerna öppnades i rastret (farbara-passager.json, Tom 2026-08-14), men
 * precompute räknades aldrig om — så /planera fortsatte leverera
 * Strömkajen→Gustavsberg som 87 km "verifierad sjöled" när sjövägen genom
 * Skurusundet är 21 km. 26 av 645 rutter hade omvägskvot > 2,5.
 *
 * 2026-12-26: VARJE RUTT BYTS. Förut byttes en rutt bara om den nya var mer
 * än 2 % kortare, för att en gammal godkänd rutt inte skulle bytas mot en som
 * strök längs en strand. Nu är det de gamla som stryker längs stränderna: de
 * räknades i augusti på ett 50 m-raster och förenklades med prov var 30:e
 * meter. MÄTT 2026-12-26: 82 av 724 klarade vägsökningens egen kontroll
 * (vagIRastervatten), och 405 korta landsträckor låg kvar mot kartan.
 * Vägsökningen håller i dag en halv ruta till land, följer mittlinjen i
 * sunden och går inte genom en delruta som kartan har land i (finmasken).
 *
 * Först provades att behålla de gamla rutter som var kortare än de nya. De
 * var 79, och det var just de som hade land enligt kartan: 87 landsträckor
 * från 5 m i 53 av dem, mot 0 i de 645 utbytta. De går genom smala sund som
 * rastret har stängt, tätt intill stranden. Ett sådant sund öppnas på riktigt
 * med en mittlinje i farbara-passager.json, inte genom att en gammal linje
 * längs strandkanten får ligga kvar.
 *
 * REGLER
 *   - Samma sökning som produktionen: findRasterPath med exakta ändar och
 *     samma regel för anroparens punkter som findPathViaGrid i
 *     seaPathfinder.ts. Ingen egen matematik.
 *   - Varje rutt byts mot vägsökningens väg. Blir den mer än 2 % och 0,2 km
 *     längre skrivs det ut som LÄNGRE: den gamla gick då genom ett sund som
 *     rastret har stängt.
 *   - Varje ny rutt måste klara vagIRastervatten (hela vägen, ruta för ruta)
 *     och validatePathLand innan den skrivs. Faller en enda, eller saknas väg
 *     för en rutt som hade en, skrivs INGENTING.
 *
 * KÖR
 *   npx tsx scripts/regenerera-precompute-mot-raster.ts           # skriver
 *   npx tsx scripts/regenerera-precompute-mot-raster.ts --torr    # bara rapport
 *   npx tsx scripts/regenerera-precompute-mot-raster.ts --bara=stromkajen_to_gustavsberg
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { findRasterPath, pointOnLand, validatePathLand, vagIRastervatten } from '../src/lib/landMask'
import { calculatePathDistanceKm } from '../src/lib/seaPathfinder'

type Route = {
  id: string
  from: { name: string; lat: number; lng: number }
  to: { name: string; lat: number; lng: number }
  validated: boolean
  distanceKm: number
  waypoints?: number[][]
  omraknad?: string
}

const FIL = 'src/lib/data/precomputed-routes.json'
const TORR = process.argv.includes('--torr')
const BARA = process.argv.find(a => a.startsWith('--bara='))?.slice(7)

const data = JSON.parse(readFileSync(FIL, 'utf8')) as { routes: Route[]; _meta?: unknown }
let bytta = 0, langre = 0, saknas = 0, oforandrade = 0, ogiltiga = 0
const rader: string[] = []
const nya: Route[] = []

const km3 = (p: Array<[number, number]>): number => Number(calculatePathDistanceKm(p).toFixed(3))
const idag = new Date().toISOString().slice(0, 10)

for (const r of data.routes) {
  if ((BARA && r.id !== BARA) || !r.validated || !r.waypoints || r.waypoints.length < 2) { nya.push(r); continue }
  const gammal = r.waypoints.map(q => [q[0]!, q[1]!] as [number, number])
  const kmGammal = km3(gammal)
  const p = findRasterPath(r.from.lat, r.from.lng, r.to.lat, r.to.lng, undefined, { exaktaAndar: true })
  if (!p || p.length < 2) { saknas++; rader.push(`  SAKNAS  ${r.id}: ingen väg i rastret, gammal behålls (${kmGammal} km)`); nya.push(r); continue }
  // Anroparens punkter, samma regel som findPathViaGrid.
  const path: Array<[number, number]> = []
  const forst = p[0]!, sist = p[p.length - 1]!
  if (!(forst[0] === r.from.lat && forst[1] === r.from.lng) && !pointOnLand(r.from.lat, r.from.lng)
    && vagIRastervatten([[r.from.lat, r.from.lng], forst]).ok) path.push([r.from.lat, r.from.lng])
  path.push(...p)
  if (!(sist[0] === r.to.lat && sist[1] === r.to.lng) && !pointOnLand(r.to.lat, r.to.lng)
    && vagIRastervatten([sist, [r.to.lat, r.to.lng]]).ok) path.push([r.to.lat, r.to.lng])
  const v = validatePathLand(path), full = vagIRastervatten(path)
  if (!v.ok || !full.ok) { ogiltiga++; rader.push(`  OGILTIG ${r.id}: ny väg faller kontrollen vid ${v.ok ? full.landVid : v.crossesAt}`); nya.push(r); continue }
  const km = km3(path)
  if (km > kmGammal * 1.02 && km > kmGammal + 0.2) {
    langre++
    rader.push(`  LÄNGRE  ${r.id.padEnd(36)} ${String(kmGammal).padStart(8)} → ${String(km).padStart(8)} km`)
  }
  const waypoints = path.map(([a, b]) => [a, b])
  if (JSON.stringify(waypoints) === JSON.stringify(r.waypoints)) { oforandrade++; nya.push(r); continue }
  bytta++
  if (km < kmGammal * 0.98 && km < kmGammal - 0.2) rader.push(`  BYTT    ${r.id.padEnd(36)} ${String(kmGammal).padStart(8)} → ${String(km).padStart(8)} km`)
  nya.push({ ...r, distanceKm: Math.round(km * 10) / 10, waypoints, omraknad: `motorn ${idag}` })
}

console.log(rader.join('\n'))
console.log(`\nrutter: ${data.routes.length}  bytta: ${bytta}  varav längre: ${langre}  oförändrade: ${oforandrade}  saknas: ${saknas}  ogiltiga: ${ogiltiga}`)

if (ogiltiga > 0 || saknas > 0) { console.error('AVBRYTER: en ny väg föll kontrollen eller saknas, inget skrivet.'); process.exit(1) }
if (TORR) { console.log('TORRKÖRNING — inget skrivet.'); process.exit(0) }

// Sista spärren före skrivning: varenda rutt i filen måste klara produktionens validering.
let underkanda = 0
for (const r of nya) {
  if (!r.waypoints || r.waypoints.length < 2) continue
  const v = validatePathLand(r.waypoints as Array<[number, number]>)
  if (!v.ok) { underkanda++; console.error(`  UNDERKÄND vid skrivning: ${r.id} korsar land vid ${v.crossesAt}`) }
}
if (underkanda) { console.error(`AVBRYTER: ${underkanda} rutter underkända — inget skrivet.`); process.exit(1) }

writeFileSync(FIL, JSON.stringify({ ...data, routes: nya }))
console.log('skrivet:', FIL)
