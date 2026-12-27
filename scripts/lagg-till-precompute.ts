/**
 * lagg-till-precompute.ts — lägger till precomputed-rutter för hamnpar som
 * saknas i precomputed-routes.json, räknade mot DET RASTER SOM LIGGER I REPOT.
 *
 * VARFÖR (2026-09-29, kort d986cb85): de fem hamnarna i norra Mälarbassängen
 * (Sigtuna, Steninge, Flottvik, Skokloster, Stäket) lades till 2026-08-15 men
 * inget par därifrån fanns i precompute. Varje kall lambda fick därför köra
 * raster-A* (uppmätt i produktion 2026-09-29: Sigtuna→Stadshuskajen 2,8 s,
 * Skokloster→Birka 1,0 s) i stället för en uppslagning (Strömkajen→Vaxholm:
 * 0 ms beräkning).
 *
 * REGLER (samma som regenerera-precompute-mot-raster.ts)
 *   - Samma sökning som produktionen (findRasterPath i landMask.ts), samma
 *     raster. Ingen egen matematik.
 *   - Befintliga rutter rörs aldrig. Bara par som saknas (i båda riktningarna,
 *     samma 80 m-tolerans som lookupPrecomputed) läggs till.
 *   - Varje ny rutt måste klara validatePathLand (produktionens spärr). Faller
 *     en enda skrivs INGENTING.
 *   - Saknar rastret väg för ett par skrivs det ut som fynd — det är inte
 *     något att tysta. Ett sådant par får ingen rutt.
 *   - Ändpunkterna: rastersökningen snappar start/mål till närmaste vatten-
 *     cell. Hamnens exakta punkt läggs till bara om den ligger i vatten
 *     (samma regel som findPathViaGrid i seaPathfinder.ts).
 *
 * ALLA HAMNPAR (2026-12-27)
 *
 * Sedan 2026-12-26 tar vägsökningen den kortaste vägen (HEURISTIC_WEIGHT i
 * landMask.ts). Det kostar tid. MÄTT lokalt över de 1 396 hamnpar som saknade
 * färdig rutt: median 128 till cirka 350 ms, var tjugonde över 2,7 s, längst
 * 9,7 s. MÄTT i produktion (route_metrics, hamn till hamn): median 98 ms före
 * (78 sökningar), 332 ms dagen efter (8 sökningar, längst 1,06 s). En färdig
 * rutt slås upp på under en millisekund.
 *
 * Med --alla räknas därför varje hamnpar som vägsökningen i dag besvarar med
 * en rutnätsväg, och vägen sparas precis som produktionen lämnar ut den
 * (findSeaPathWithQuality, kvalitet 'grid'). Ingen linje ändras: det som
 * sparas är samma väg som annars hade räknats på nytt vid varje fråga. Par
 * som kräver sluss, ligger vid avskilt vatten eller saknar rutnätsväg får
 * ingen rutt här, de besvaras som förut. Hamnarna i VANTAR hoppas också över.
 *
 * Filen ska sedan hållas i takt med vägsökningen: ändras rastret, zonerna
 * eller sökningen körs regenerera-precompute-mot-raster.ts, som räknar om
 * varje rutt i filen med vägsökningen (samma anrop som --alla här) och skriver fingeravtrycket av underlaget
 * i _meta. Det här skriptet rör inte _meta: det intygar bara de rutter det
 * själv lägger till. Kör därför regenerera efteråt om underlaget har ändrats
 * sedan filen senast räknades om (testet i precomputedRoutes.test.ts säger till).
 *
 * KÖR
 *   npx tsx scripts/lagg-till-precompute.ts --alla             # alla hamnpar som saknas
 *   Fyra processer (MÄTT 2026-12-27: cirka fem minuter för 1 339 nya rutter):
 *   for k in 0 1 2 3; do npx tsx scripts/lagg-till-precompute.ts --alla --del=$k/4 & done; wait
 *   npx tsx scripts/lagg-till-precompute.ts --samla=4
 *   npx tsx scripts/lagg-till-precompute.ts --fran=sigtuna,steninge,flottvik,skokloster,staket --till=malaren
 *   npx tsx scripts/lagg-till-precompute.ts --fran=... --till=... --torr    # bara rapport
 *
 *   --fran  hamn-id:n ur DEPARTURES (planner-client.ts), kommaseparerade
 *   --till  hamn-id:n, eller ett vattensystem ('malaren' | 'saltsjon') = alla
 *           hamnar i det systemet. Par som kräver sluss hoppas över.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { findRasterPath, pointOnLand, validatePathLand, vagIRastervatten } from '../src/lib/landMask'
import { calculatePathDistanceKm, findSeaPathWithQuality } from '../src/lib/seaPathfinder'
import { DEPARTURES, requiresLock, waterOf, type Departure } from '../src/lib/planner-client'
import { delfil, forGammal, ruttunderlag } from './ruttunderlag'

type Route = {
  id: string
  from: { name: string; lat: number; lng: number }
  to: { name: string; lat: number; lng: number }
  validated: boolean
  distanceKm: number
  waypoints?: number[][]
  omraknad?: string
  tillagd?: string
}

const FIL = 'src/lib/data/precomputed-routes.json'
const TORR = process.argv.includes('--torr')
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? ''

const ALLA = process.argv.includes('--alla')
/**
 * Hamnar vars rutter inte läggs i filen än. De räknas vid varje fråga som
 * förut, så ingenting blir sämre av att de står här.
 *
 * hammarby-sjostad: varje väg dit går genom Danvikskanalens norra mynning,
 * där linjen tar ett sidsteg (29 m rakt norrut, sedan 78 grader österut).
 * MÄTT 2026-12-27: 37 av hamnens 57 rutter faller testet "ingen går i sidsteg
 * i ett sund" i src/lib/passagezoner.test.ts. Felet finns i vägsökningen och
 * ska rättas där, inte gömmas i filen. Ta bort hamnen härifrån och kör --alla
 * när mynningen är rättad.
 */
const VANTAR = new Set(['hammarby-sjostad'])
const DEL = arg('del') // "k/n": bara var n:te par, för att köra flera processer
const SAMLA = Number(arg('samla') || 0)
if (DEL && !ALLA) { console.error('--del gäller bara tillsammans med --alla'); process.exit(1) }

const byId = new Map(DEPARTURES.map(d => [d.id, d]))
const fran = ALLA || SAMLA ? [...DEPARTURES] : arg('fran').split(',').filter(Boolean).map(id => {
  const d = byId.get(id)
  if (!d) { console.error(`okänd hamn i --fran: ${id}`); process.exit(1) }
  return d
})
const tillArg = arg('till')
const till: Departure[] = ALLA || SAMLA ? [...DEPARTURES] : tillArg === 'malaren' || tillArg === 'saltsjon'
  ? DEPARTURES.filter(d => waterOf(d) === tillArg)
  : tillArg.split(',').filter(Boolean).map(id => {
    const d = byId.get(id)
    if (!d) { console.error(`okänd hamn i --till: ${id}`); process.exit(1) }
    return d
  })
if (fran.length === 0 || till.length === 0) { console.error('ange --alla, eller --fran och --till'); process.exit(1) }

const data = JSON.parse(readFileSync(FIL, 'utf8')) as { routes: Route[]; _meta?: unknown }
const raster = JSON.parse(readFileSync('src/lib/data/land-raster.json', 'utf8')) as { _meta: { byggd: string } }

const TOL = 0.0008 // samma som lookupPrecomputed
const nara = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.abs(a.lat - b.lat) < TOL && Math.abs(a.lng - b.lng) < TOL
type Punkt = { lat: number; lng: number }
function finnsRutt(a: Punkt, b: Punkt): boolean {
  return data.routes.some(r => (nara(r.from, a) && nara(r.to, b)) || (nara(r.from, b) && nara(r.to, a)))
}
const samma = (a: Punkt, b: Punkt) => a.lat === b.lat && a.lng === b.lng
/**
 * Rutten som uppslaget lämnar ut för paret: den första i filen inom
 * toleransen, åt endera hållet. Den ska ha hamnarnas exakta koordinater.
 * Har en hamn flyttats mindre än 80 m träffar uppslaget fortfarande den gamla
 * rutten, som slutar där hamnen låg förut (granskningen 2026-12-27). Då
 * avbryts körningen: den gamla rutten ska bort ur filen först.
 */
const forsta = (a: Punkt, b: Punkt) => data.routes.find(r => (nara(r.from, a) && nara(r.to, b)) || (nara(r.from, b) && nara(r.to, a)))
const flyttade: string[] = []
const finns = (a: Departure, b: Departure): boolean => {
  const r = forsta(a, b)
  if (!r) return false
  const exakt = (samma(r.from, a) && samma(r.to, b)) || (samma(r.from, b) && samma(r.to, a))
  if (!exakt) flyttade.push(`${r.id} (för ${a.id} och ${b.id})`)
  return true
}

const gcKm = (a: Departure, b: Departure) => {
  const R = 6371.0088, toR = (x: number) => x * Math.PI / 180
  const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

let tillagda = 0, fannsRedan = 0, saknas = 0, ogiltiga = 0, sluss = 0, annanKvalitet = 0, vantar = 0
const nya: Route[] = []

// --samla=n: slå ihop delarna från n processer och skriv filen.
const ordningAv = new Map<string, number>()
const ordning: number[] = []
/**
 * Ett id som inte redan finns i filen. Tre äldre rutter har en hamns namn men
 * en koordinat som hamnen inte längre har (MÄTT 2026-12-27:
 * stromkajen_to_fjaderholmarna, stavsnas_to_bullero, ingaro_to_bullero). De
 * träffas inte av en hamnsökning och står kvar orörda.
 */
const tagnaId = new Set(data.routes.map(r => r.id))
const ledigtId = (id: string): string => {
  let ny = id
  for (let n = 1; tagnaId.has(ny); n++) ny = n === 1 ? `${id}_hamnpar` : `${id}_hamnpar${n}`
  tagnaId.add(ny)
  return ny
}
if (SAMLA) {
  for (let k = 0; k < SAMLA; k++) {
    if (!existsSync(delfil('ny', k))) { console.error(`AVBRYTER: del ${k} saknas, inget skrivet. Kör alla delar 0 till ${SAMLA - 1} av ${SAMLA}.`); process.exit(1) }
    const del = JSON.parse(readFileSync(delfil('ny', k), 'utf8')) as { nya: Route[]; ordning: number[]; ogiltiga: number; skapad?: number; delar?: number; underlag?: Record<string, string> }
    if (forGammal(del.skapad) || del.delar !== SAMLA || JSON.stringify(del.underlag) !== JSON.stringify(ruttunderlag())) {
      console.error(`AVBRYTER: del ${k} är från en äldre körning, från en körning med annat antal delar eller räknad på annat underlag, inget skrivet. Kör delarna igen.`); process.exit(1)
    }
    if (del.ogiltiga > 0) { console.error(`AVBRYTER: del ${k} hade ${del.ogiltiga} ogiltiga vägar, inget skrivet.`); process.exit(1) }
    del.nya.forEach((r, i) => { nya.push(r); ordningAv.set(r.id, del.ordning[i]!) })
  }
  // Samma ordning som en enda körning hade gett: parens ordning i genomgången.
  nya.sort((x, y) => ordningAv.get(x.id)! - ordningAv.get(y.id)!)
  if (new Set([...data.routes, ...nya].map(r => r.id)).size !== data.routes.length + nya.length) { console.error('AVBRYTER: två rutter har samma id, inget skrivet.'); process.exit(1) }
  const dubbla = nya.filter(r => finnsRutt(r.from, r.to))
  if (dubbla.length) { console.error(`AVBRYTER: ${dubbla.length} av de nya finns redan i filen, inget skrivet.`); process.exit(1) }
  let fel = 0
  for (const r of nya) {
    const w = r.waypoints as Array<[number, number]>
    if (!validatePathLand(w).ok || !vagIRastervatten(w).ok) { fel++; console.error(`  UNDERKÄND vid skrivning: ${r.id}`) }
  }
  if (fel) { console.error(`AVBRYTER: ${fel} rutter underkända, inget skrivet.`); process.exit(1) }
  if (!TORR) {
    writeFileSync(FIL, JSON.stringify({ ...data, routes: [...data.routes, ...nya] }))
    for (let k = 0; k < SAMLA; k++) rmSync(delfil('ny', k), { force: true })
  }
  console.log(`${TORR ? 'TORRKÖRNING' : 'skrivet'}: ${FIL} (${data.routes.length} → ${data.routes.length + nya.length} rutter)`)
  process.exit(0)
}

const klara = new Set<string>()
const idag = new Date().toISOString().slice(0, 10)

for (const a of fran) {
  for (const b of till) {
    if (a.id === b.id) continue
    const nyckel = [a.id, b.id].sort().join('|')
    if (klara.has(nyckel)) continue
    klara.add(nyckel)
    if (requiresLock(a, b)) { sluss++; continue }
    if (finns(a, b)) { fannsRedan++; continue }
    if (ALLA) {
      if (VANTAR.has(a.id) || VANTAR.has(b.id)) { vantar++; continue }
      if (DEL) { const [k, n] = DEL.split('/').map(Number); if ((klara.size - 1) % n! !== k) continue }
      // Precis det produktionen lämnar ut i dag för paret.
      const svar = findSeaPathWithQuality(a.lat, a.lng, b.lat, b.lng, { utanFardiga: true })
      if (svar.quality !== 'grid' || !svar.path || svar.path.length < 2) { annanKvalitet++; console.log(`  HOPPAS  ${a.id} → ${b.id}: ${svar.quality}`); continue }
      const full = vagIRastervatten(svar.path), grov = validatePathLand(svar.path)
      if (!full.ok || !grov.ok) { ogiltiga++; console.log(`  OGILTIG ${a.id} → ${b.id}: vägen faller kontrollen`); continue }
      tillagda++
      ordning.push(klara.size)
      nya.push({
        id: ledigtId(`${a.id}_to_${b.id}`),
        from: { name: a.name, lat: a.lat, lng: a.lng },
        to: { name: b.name, lat: b.lat, lng: b.lng },
        validated: true,
        distanceKm: Math.round(calculatePathDistanceKm(svar.path) * 10) / 10,
        waypoints: svar.path.map(([x, y]) => [x, y]),
        tillagd: `alla hamnpar ${idag}`,
        omraknad: `motorn ${idag}`,
      })
      continue
    }
    const t0 = Date.now()
    const p = findRasterPath(a.lat, a.lng, b.lat, b.lng)
    const ms = Date.now() - t0
    if (!p || p.length < 2) { saknas++; console.log(`  SAKNAS  ${a.id} → ${b.id}: ingen väg i rastret (${ms} ms) — FYND, ingen rutt skrivs`); continue }
    const path: Array<[number, number]> = []
    if (!pointOnLand(a.lat, a.lng)) path.push([a.lat, a.lng])
    path.push(...p)
    if (!pointOnLand(b.lat, b.lng)) path.push([b.lat, b.lng])
    const v = validatePathLand(path)
    if (!v.ok) { ogiltiga++; console.log(`  OGILTIG ${a.id} → ${b.id}: vägen korsar land vid ${v.crossesAt}`); continue }
    const km = Math.round(calculatePathDistanceKm(path) * 10) / 10
    const fagel = gcKm(a, b)
    tillagda++
    console.log(`  NY      ${(a.id + '_to_' + b.id).padEnd(34)} ${String(km).padStart(6)} km  (fågel ${fagel.toFixed(1)}, kvot ${(km / fagel).toFixed(1)}x, ${path.length} pkt, ${ms} ms)`)
    nya.push({
      id: `${a.id}_to_${b.id}`,
      from: { name: a.name, lat: a.lat, lng: a.lng },
      to: { name: b.name, lat: b.lat, lng: b.lng },
      validated: true,
      distanceKm: km,
      waypoints: path.map(([x, y]) => [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5]),
      tillagd: `raster ${raster._meta.byggd}, ${idag}`,
    })
  }
}

console.log(`\npar: ${klara.size}  nya: ${tillagda}  fanns redan: ${fannsRedan}  sluss (hoppade): ${sluss}  saknas väg: ${saknas}  annan kvalitet än rutnät: ${annanKvalitet}  väntar (VANTAR): ${vantar}  ogiltiga: ${ogiltiga}`)
if (flyttade.length) {
  console.error(`AVBRYTER: ${flyttade.length} hamnpar träffar en rutt i filen som inte har hamnarnas koordinater. En hamn har flyttats: ta bort de gamla rutterna ur filen först. Inget skrivet.`)
  for (const f of flyttade.slice(0, 20)) console.error(`  ${f}`)
  process.exit(1)
}
if (ALLA && DEL) {
  const k = Number(DEL.split('/')[0])
  writeFileSync(delfil('ny', k), JSON.stringify({ nya, ordning, ogiltiga, skapad: Date.now(), delar: Number(DEL.split('/')[1]), underlag: ruttunderlag() }))
  console.log(`del ${DEL} skriven: ${nya.length} rutter`)
  process.exit(ogiltiga > 0 ? 1 : 0)
}
if (ogiltiga > 0) { console.error('AVBRYTER: en ny väg korsade land — inget skrivet.'); process.exit(1) }
if (TORR) { console.log('TORRKÖRNING — inget skrivet.'); process.exit(0) }
if (tillagda === 0) { console.log('Inget att skriva.'); process.exit(0) }

// Sista spärren före skrivning: varenda ny rutt måste klara produktionens validering (avrundade koordinater).
let underkanda = 0
for (const r of nya) {
  const v = validatePathLand(r.waypoints as Array<[number, number]>)
  if (!v.ok) { underkanda++; console.error(`  UNDERKÄND vid skrivning: ${r.id} korsar land vid ${v.crossesAt}`) }
}
if (underkanda) { console.error(`AVBRYTER: ${underkanda} rutter underkända — inget skrivet.`); process.exit(1) }

writeFileSync(FIL, JSON.stringify({ ...data, routes: [...data.routes, ...nya] }))
console.log('skrivet:', FIL, `(${data.routes.length} → ${data.routes.length + nya.length} rutter)`)
