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
 *   - Samma sökning som produktionen: findSeaPathWithQuality med
 *     utanFardiga, alltså precis det API:t hade svarat om filen inte fanns.
 *     Ingen egen regel här. Förut räknade skriptet med findRasterPath och en
 *     egen kopia av regeln för ändpunkterna. MÄTT 2026-12-27: kopian gav
 *     samma svar för alla ändar i filen, men den hade inte följt med om
 *     vägsökningen ändrats. Svarar vägsökningen annat än 'grid' räknas
 *     rutten som SAKNAS och inget skrivs.
 *   - Varje rutt byts mot vägsökningens väg. Blir den mer än 2 % och 0,2 km
 *     längre skrivs det ut som LÄNGRE: den gamla gick då genom ett sund som
 *     rastret har stängt.
 *   - Varje ny rutt måste klara vagIRastervatten (hela vägen, ruta för ruta)
 *     och validatePathLand innan den skrivs. Faller en enda, eller saknas väg
 *     för en rutt som hade en, skrivs INGENTING.
 *
 * 2026-12-27: FILEN HAR NÄSTAN ALLA HAMNPAR (2 096 rutter, förut 757), se
 * lagg-till-precompute.ts --alla. Med --del räknar flera processer var sin
 * del, och --samla slår ihop dem och skriver. MÄTT samma dag: 5 min 45 s i
 * fyra processer. En ensam process är inte mätt. En hel omräkning skriver också fingeravtrycket av
 * underlaget i _meta (scripts/ruttunderlag.ts), som testet i
 * src/lib/precomputedRoutes.test.ts jämför mot datafilerna i varje bygge.
 *
 * NÄR LINJERNA ÄNDRAS: flytta också fram VAGSOKNING_FRAN i src/lib/landMask.ts
 * till strax efter publiceringen. Annars ligger vägar som användare har
 * sparat på sina rutter kvar med den gamla linjen.
 *
 * KÖR
 *   npx tsx scripts/regenerera-precompute-mot-raster.ts           # skriver
 *   npx tsx scripts/regenerera-precompute-mot-raster.ts --torr    # bara rapport
 *   npx tsx scripts/regenerera-precompute-mot-raster.ts --bara=stromkajen_to_gustavsberg
 *
 *   Fyra processer:
 *   for k in 0 1 2 3; do npx tsx scripts/regenerera-precompute-mot-raster.ts --del=$k/4 & done; wait
 *   npx tsx scripts/regenerera-precompute-mot-raster.ts --samla=4          # eller --samla=4 --torr
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { validatePathLand, vagIRastervatten } from '../src/lib/landMask'
import { calculatePathDistanceKm, findSeaPathWithQuality } from '../src/lib/seaPathfinder'
import { delfil, forGammal, ruttmeta, ruttunderlag } from './ruttunderlag'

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
const DEL = process.argv.find(a => a.startsWith('--del='))?.slice(6) // "k/n"
const SAMLA = Number(process.argv.find(a => a.startsWith('--samla='))?.slice(8) ?? 0)
if ([BARA, DEL, SAMLA || undefined].filter(Boolean).length > 1) { console.error('ange högst ett av --bara, --del och --samla'); process.exit(1) }
const [DEL_K, DEL_N] = DEL ? DEL.split('/').map(Number) as [number, number] : [0, 1]
type Delfil = { rutter: Record<string, Route>; rader: string[]; bytta: number; langre: number; saknas: number; oforandrade: number; ogiltiga: number; skapad: number; underlag: Record<string, string>; delar: number }

const data = JSON.parse(readFileSync(FIL, 'utf8')) as { routes: Route[]; _meta?: unknown }
let bytta = 0, langre = 0, saknas = 0, oforandrade = 0, ogiltiga = 0
const rader: string[] = []
const nya: Route[] = []
/** Rutter som den här processen har räknat om, per id. Bara med --del. */
const raknade: Record<string, Route> = {}

const km3 = (p: Array<[number, number]>): number => Number(calculatePathDistanceKm(p).toFixed(3))
const idag = new Date().toISOString().slice(0, 10)

if (SAMLA) {
  // Slå ihop delarna. Varje rutt med väg ska ha räknats av exakt en process.
  const allaRaknade: Record<string, Route> = {}
  for (let k = 0; k < SAMLA; k++) {
    if (!existsSync(delfil('omr', k))) { console.error(`AVBRYTER: del ${k} saknas, inget skrivet. Kör alla delar 0 till ${SAMLA - 1} av ${SAMLA}.`); process.exit(1) }
    const d = JSON.parse(readFileSync(delfil('omr', k), 'utf8')) as Delfil
    // En del från en äldre körning, eller räknad på andra datafiler än dagens, får inte intyga något.
    if (forGammal(d.skapad) || d.delar !== SAMLA || JSON.stringify(d.underlag) !== JSON.stringify(ruttunderlag())) {
      console.error(`AVBRYTER: del ${k} är från en äldre körning, från en körning med annat antal delar eller räknad på annat underlag, inget skrivet. Kör delarna igen.`); process.exit(1)
    }
    Object.assign(allaRaknade, d.rutter)
    rader.push(...d.rader)
    bytta += d.bytta; langre += d.langre; saknas += d.saknas; oforandrade += d.oforandrade; ogiltiga += d.ogiltiga
  }
  for (const r of data.routes) {
    if (!r.validated || !r.waypoints || r.waypoints.length < 2) { nya.push(r); continue }
    const ny = allaRaknade[r.id]
    if (!ny) { console.error(`AVBRYTER: ${r.id} saknas i delarna, inget skrivet. Kör alla delar 0 till ${SAMLA - 1} av ${SAMLA}.`); process.exit(1) }
    nya.push(ny)
  }
}
let plats = -1
for (const r of SAMLA ? [] : data.routes) {
  if ((BARA && r.id !== BARA) || !r.validated || !r.waypoints || r.waypoints.length < 2) { nya.push(r); continue }
  plats++
  if (DEL && plats % DEL_N !== DEL_K) continue
  const gammal = r.waypoints.map(q => [q[0]!, q[1]!] as [number, number])
  const kmGammal = km3(gammal)
  // Precis det produktionen hade svarat utan filen.
  const svar = findSeaPathWithQuality(r.from.lat, r.from.lng, r.to.lat, r.to.lng, { utanFardiga: true })
  if (svar.quality !== 'grid' || !svar.path || svar.path.length < 2) { saknas++; rader.push(`  SAKNAS  ${r.id}: vägsökningen svarar '${svar.quality}', gammal behålls (${kmGammal} km)`); nya.push(r); continue }
  const path: Array<[number, number]> = svar.path.map(([a, b]) => [a, b])
  const v = validatePathLand(path), full = vagIRastervatten(path)
  if (!v.ok || !full.ok) { ogiltiga++; rader.push(`  OGILTIG ${r.id}: ny väg faller kontrollen vid ${v.ok ? full.landVid : v.crossesAt}`); nya.push(r); continue }
  const km = km3(path)
  if (km > kmGammal * 1.02 && km > kmGammal + 0.2) {
    langre++
    rader.push(`  LÄNGRE  ${r.id.padEnd(36)} ${String(kmGammal).padStart(8)} → ${String(km).padStart(8)} km`)
  }
  const waypoints = path.map(([a, b]) => [a, b])
  if (JSON.stringify(waypoints) === JSON.stringify(r.waypoints)) { oforandrade++; nya.push(r); raknade[r.id] = r; continue }
  bytta++
  if (km < kmGammal * 0.98 && km < kmGammal - 0.2) rader.push(`  BYTT    ${r.id.padEnd(36)} ${String(kmGammal).padStart(8)} → ${String(km).padStart(8)} km`)
  else rader.push(`  ÄNDRAD  ${r.id.padEnd(36)} ${String(kmGammal).padStart(8)} → ${String(km).padStart(8)} km`)
  const ny = { ...r, distanceKm: Math.round(km * 10) / 10, waypoints, omraknad: `motorn ${idag}` }
  nya.push(ny); raknade[r.id] = ny
}

if (DEL) {
  // En rutt som saknar väg eller föll kontrollen står kvar som den var, och räknas i summan.
  for (const r of nya) if (r.validated && r.waypoints && r.waypoints.length >= 2 && !raknade[r.id]) raknade[r.id] = r
  const del: Delfil = { rutter: raknade, rader, bytta, langre, saknas, oforandrade, ogiltiga, skapad: Date.now(), underlag: ruttunderlag(), delar: DEL_N }
  writeFileSync(delfil('omr', DEL_K), JSON.stringify(del))
  console.log(`del ${DEL}: ${Object.keys(raknade).length} rutter räknade, bytta ${bytta}, ogiltiga ${ogiltiga}, saknas ${saknas}`)
  process.exit(0)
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

// En hel omräkning intygar att varje rutt är räknad på dagens underlag. Med
// --bara räknas en enda rutt, och då står _meta kvar som det var.
writeFileSync(FIL, JSON.stringify(BARA ? { ...data, routes: nya } : { ...data, _meta: ruttmeta(), routes: nya }))
for (let k = 0; k < SAMLA; k++) rmSync(delfil('omr', k), { force: true })
console.log('skrivet:', FIL)
