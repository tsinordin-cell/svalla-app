/**
 * kontrollera-rutter-mot-kustlinje.ts: provar varje färdigräknad rutt
 * (precomputed-routes.json) mot OpenStreetMaps kustlinje, och rättar på
 * begäran de bitar som går över land.
 *
 * VARFÖR (2026-12-24): /planera visade de här rutterna som "Verifierad sjöled"
 * (etiketten byttes samma dag till "Beräknad sjöled", se PlaneraRouteSection.tsx).
 * All kontroll hittills har gjorts mot vårt eget 25 m-raster, och det rastret
 * är konservativt: en cell är land om någon del av den är land. En rutt genom
 * ett smalt sund ser därför ut att gå över land på cellnivå fast den inte gör
 * det, så produktionens kontroll (validatePathLand) underkänner bara det som
 * ligger DJUPT i land. Då slinker en genväg över en smal udde igenom. Rastret
 * saknar dessutom kobbar som kartan har.
 *
 * MÄTT 2026-12-24 (karta 2026-12-20, 724 rutter, 7,8 miljoner prov).
 * Före rättningen hade 182 rutter minst en landsträcka på 25 m eller mer:
 *   - 43 rutter utanför de trånga passagerna: 49 landsträckor, 31 olika, på
 *     16 platser. Störst: Kapellöns ostudde vid Älvsnabben, som mest 250 m
 *     över land.
 *   - 139 rutter i fyra trånga passager (Baggensstäket västra passagen 64,
 *     Stäketsundet 75, Knapens hål 50, Skurusundet 5). Rättas inte här, se
 *     avsnittet Trånga passager nedan.
 * Ytterligare 60 rutter gick över eller tätt intill samma land utan egen
 * landsträcka på 25 m, se punkt 4 under HUR. --ratta lade om alla 103.
 * Efter rättningen: ingen landsträcka från 25 m utanför passagerna, och ingen
 * rutt med land inom 20 m vid känt land. De 139 i passagerna är kvar.
 *
 * PASSAGERNA RÄTTADE (MÄTT 2026-12-26, samma karta, med --strikt). Sundens
 * mittlinjer räknades ur kartan (scripts/mittlinje-ur-kartan.mjs), rutorna
 * runt dem sattes efter kartan (scripts/oppna-passager-i-raster.mjs) och 165
 * rutter lades om genom sunden (scripts/lagg-om-rutter-genom-sunden.ts).
 * Efter det: ingen rutt har en landsträcka från 25 m, varken i passagerna
 * eller utanför, och --strikt ger felkod 0. Kvar är 405 rutter med
 * landsträckor under 25 m, se INTE RÄTTAT nedan.
 *
 * POSTER SOM ALDRIG LÄMNAS UT (MÄTT 2026-12-24). Talen ovan räknar poster i
 * filen, inte linjer som någon får se. Uppslaget i src/lib/seaPathfinder.ts
 * (lookupPrecomputed) tar den första posten vars ändpunkter stämmer, åt
 * endera hållet. Finns en sträcka som två poster (A till B och B till A)
 * lämnas bara den första ut, bakvänd när det behövs. 448 poster lämnas ut
 * och 276 gör det aldrig. Alla 276 har en annan linje än posten som vinner.
 * Räknat på de 448 som lämnas ut:
 *   - före: 128 med landsträcka från 25 m. 18 utanför passagerna (längst
 *     200 m, Kapellön) och 110 bara i passagerna.
 *   - omlagda: 57, på 12 av de 16 platserna. De 18, och 39 som gick tätt
 *     intill samma land. 29 fick ändrad längd, ingen med mer än 0,2 km.
 *   - efter: 110, alla i passagerna (Stäketsundet 75, Baggensstäket västra
 *     passagen 35, Knapens hål 28, Skurusundet 3).
 * Rapporten skriver ut båda talen. De 276 rättas på samma sätt som de andra,
 * så att filen håller måttet även om ordningen i den ändras.
 *
 * En första kontroll som bara provade punkter som rastret kallar land hittade
 * ett trettiotal rutter. Den missade allt land som rastret saknar. Prova
 * därför alltid alla punkter mot kartan, utan förfilter.
 *
 * RÄTTAT 2026-12-26: det som stod som INTE RÄTTAT här nedan är löst på det
 * sätt som texten pekar ut. Alla 724 rutter räknades om med vägsökningen
 * (scripts/regenerera-precompute-mot-raster.ts), som håller en halv ruta till
 * land i rastret och inte går genom en delruta som kartan har land i
 * (land-finmask.json). MÄTT efteråt med --min=5: 0 prov på land av 7,74
 * miljoner, 0 rutter med landsträcka från 5 m. Före: 843 prov på land.
 * Listan står kvar som den var, för att det ska gå att se vad som mättes.
 *
 * INTE RÄTTAT (MÄTT 2026-12-24, efter rättningen)
 *   - 406 landsträckor på 5 till 20 m utanför passagerna, i 238 rutter på
 *     198 platser (215 i 118 av de poster som lämnas ut). De räknas och skrivs ut som antal men fäller inte: var och
 *     en ligger under vad underlaget kan avgöra (rutterna är lagda på ett
 *     25 m-raster och kustlinjen i OpenStreetMap är inte mätt på metern).
 *     Sänk --min för att se dem. PROVAT 2026-12-24 med --min=5 --ratta --torr:
 *     213 rutter gick att lägga om och 47 gick inte, i trånga lägen vid kajer
 *     och sund. Det som löser dem är att räkna om alla rutter med marginal
 *     mot både kartan och rastret, inte att lappa en plats i taget.
 *   - Rutter som stryker tätt förbi land utan att röra det, på platser där
 *     ingen rutt har en landsträcka från 25 m. Exempel: åtta poster som
 *     lämnas ut, bland dem dalaroe_to_kapellskar, går mellan kobbarna öster
 *     om Stenkobben vid [59.5775, 19.0787] med landbitar på upp till 15 m.
 *     Fristående mätning (prov var 10:e meter, 8 håll, utanför ändzoner och
 *     passager): 180 av de 448 har inget land inom 10 m någonstans.
 *   - Gamla hack i linjerna. Exempel: norrtälje_to_dalaroe (lämnas aldrig
 *     ut) går vid [59.3771, 18.7234] 71 m åt sydost och 50 m tillbaka. Av de
 *     448 som lämnas ut har 44 någon sväng på 90 grader eller mer utanför
 *     ändzonerna. Vilka av dem som är hack är inte genomgånget.
 *
 * HUR
 *   1. Varje rutt provas var 5:e meter mot vattenytorna i OpenStreetMaps
 *      vektorrutor (zoom 14, lagret "water", hämtade från OpenFreeMap). En
 *      provpunkt som inte ligger i någon vattenyta räknas som land.
 *   2. Landprov i följd blir en landsträcka. Sträckor från --min meter
 *      (förvalt 25) är fel. Kortare sträckor räknas men fäller inte.
 *   3. De första och sista --andpunkt meterna (förvalt 150) provas inte.
 *      Rutten slutar vid en brygga, och bryggan står på land.
 *   4. KÄNT LAND. Varje landsträcka från --min meter utanför passagerna
 *      sparas i src/lib/data/kanda-landtraffar.json. Inom 100 m från en sådan
 *      sträcka får ingen rutt ha land inom 20 m (provat åt 16 håll på 5, 10,
 *      15 och 20 m). En rutt som snuddar samma udde, eller stryker förbi den,
 *      är samma fel som den som skär rakt över. Filen gör att kontrollen går
 *      att göra om efter en rättning, när landsträckorna inte finns kvar att
 *      mäta från. Testet i src/lib/precomputedRoutes.test.ts läser samma fil.
 *   5. --ratta byter biten runt varje sådan sträcka mot den kortaste
 *      vattenvägen som håller marginal till land, se omvagar(). Resten av
 *      rutten rörs inte.
 *   6. Landsträckor i de trånga passagerna (farbara-passager.json) redovisas
 *      för sig och rättas inte här.
 *
 * FELKOD
 *   0  inget att rätta utanför passagerna: ingen landsträcka från --min
 *      meter, och ingen rutt med land inom 20 m vid känt land
 *   1  minst en sådan, eller en rättning som inte gick
 *   Med --strikt ger även landsträckor i passagerna felkod 1. Passagerna är
 *   rättade sedan 2026-12-26: kör med --strikt.
 *
 * REGLER FÖR --ratta
 *   - Bytet görs mellan två punkter som ligger på den gamla linjen, före och
 *     efter sträckan. Den nya biten måste ligga i vatten enligt BÅDE kartan
 *     och rastret, med marginal till land: 75 m om det går, annars 50 eller
 *     25. Måtten som provas står i FORSOK. Går det inte alls rörs rutten
 *     inte, och det skrivs ut.
 *   - En rättad rutt måste klara fyra kontroller innan något skrivs: inget
 *     kvar att rätta utanför passagerna, inte fler landsträckor i passagerna
 *     än förut, inte fler landprov än förut, och produktionens
 *     validatePathLand.
 *   - Faller en enda rutt skrivs INGENTING.
 *   - Kartan säger var det är land. Den säger ingenting om djup, grund eller
 *     farled. En rättad linje går inte över land enligt två källor. Mer än så
 *     är den inte kontrollerad mot.
 *   - MÄTT 2026-12-24 med en fristående mätning (egen kod, 24 håll, steg om
 *     2,5 m): före rättningen gick 109 rutter närmare land än 25 m vid känt
 *     land, 54 av dem över land. Efter: ingen närmare än 22,5 m.
 *
 * KÖR
 *   npx tsx scripts/kontrollera-rutter-mot-kustlinje.ts            # bara rapport
 *   npx tsx scripts/kontrollera-rutter-mot-kustlinje.ts --ratta    # rättar och skriver
 *   npx tsx scripts/kontrollera-rutter-mot-kustlinje.ts --ratta --torr   # rättar utan att skriva
 *   npx tsx scripts/kontrollera-rutter-mot-kustlinje.ts --bara=dalaroe_to_nynashamn
 *   Tillval: --min=25 --andpunkt=150 --cache=<mapp> --lista=<fil.json> --strikt
 *            --fil=<ruttfil.json> (bara rapport, se vid FIL nedan)
 *            --felsok (skriver varför varje försök till omväg föll)
 *
 * Kräver nätet första gången (kartrutorna sparas i --cache, förvalt
 * node_modules/.cache/kustlinje). `pbf` och `@mapbox/vector-tile` följer med
 * maplibre-gl och är inte egna beroenden i package.json. Körs för hand, inte
 * i bygget: en ny kartversion kan ge nya fynd, och bygget ska inte falla på
 * att någon har ritat om en strand i OpenStreetMap.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import Pbf from 'pbf'
import { VectorTile } from '@mapbox/vector-tile'
import { pointOnLand, validatePathLand } from '../src/lib/landMask'
import { calculatePathDistanceKm } from '../src/lib/seaPathfinder'
import passagedata from '../src/lib/data/farbara-passager.json'

type Punkt = [number, number]
type Route = {
  id: string
  from: { name: string; lat: number; lng: number }
  to: { name: string; lat: number; lng: number }
  validated: boolean
  distanceKm: number
  waypoints?: number[][]
  omraknad?: string
}

const RUTTFIL = 'src/lib/data/precomputed-routes.json'
const TILEJSON = 'https://tiles.openfreemap.org/planet'
const KLIENT = 'route-land-check/1.0'
const Z = 14
const STEG_M = 5
// Samma tolerans som COORD_TOLERANCE i src/lib/seaPathfinder.ts. Ändras den där
// ska den ändras här, annars räknar rapporten fel poster som utlämnade.
const UPPSLAG_TOLERANS = 0.0008

const flagga = (namn: string): string | undefined =>
  process.argv.find(a => a.startsWith(`--${namn}=`))?.slice(namn.length + 3)
const MIN_M = Number(flagga('min') ?? 25)
const ANDPUNKT_M = Number(flagga('andpunkt') ?? 150)
const CACHE = flagga('cache') ?? 'node_modules/.cache/kustlinje'
const BARA = flagga('bara')
const LISTA = flagga('lista')
// --fil=<ruttfil> provar en annan fil med samma form, till exempel vägarna för
// höga båtar (scripts/bygg-hojdvarianter.ts --som-rutter=<fil>). Bara rapport:
// de vägarna räknas om av sitt eget skript och rättas aldrig här.
const FIL = flagga('fil') ?? RUTTFIL
const RATTA = process.argv.includes('--ratta')
if (RATTA && FIL !== RUTTFIL) { console.error('--ratta går inte ihop med --fil: en annan ruttfil rättas inte här.'); process.exit(2) }
const TORR = process.argv.includes('--torr')
const STRIKT = process.argv.includes('--strikt')
const FELSOK = process.argv.includes('--felsok')
const felsok = (text: string): void => { if (FELSOK) console.error(`      ${text}`) }
const I_DAG = new Date().toISOString().slice(0, 10)

// ── Geometri ────────────────────────────────────────────────────────────────

const rad = (g: number): number => (g * Math.PI) / 180
function avstM(a: Punkt, b: Punkt): number {
  const x = Math.sin(rad(b[0] - a[0]) / 2) ** 2
    + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2
  return 2 * 6371008.8 * Math.asin(Math.sqrt(x))
}

/** Kartruta och läge i rutan (0 till 4096) för en punkt, Web Mercator. */
function rutlage(lat: number, lng: number): { tx: number; ty: number; px: number; py: number } {
  const n = 2 ** Z
  const fx = ((lng + 180) / 360) * n
  const fy = ((1 - Math.asinh(Math.tan(rad(lat))) / Math.PI) / 2) * n
  const tx = Math.floor(fx), ty = Math.floor(fy)
  return { tx, ty, px: (fx - tx) * 4096, py: (fy - ty) * 4096 }
}

// ── Kartrutor: vattenytor ur OpenStreetMap ──────────────────────────────────

type Yta = { ringar: Float64Array[]; x0: number; y0: number; x1: number; y1: number }
const rutor = new Map<string, Yta[]>()
let rutmapp = ''

function avkoda(buf: Uint8Array): Yta[] {
  const lager = new VectorTile(new Pbf(buf)).layers['water']
  const ytor: Yta[] = []
  if (!lager) return ytor // ingen vattenyta i rutan: allt är land
  for (let i = 0; i < lager.length; i++) {
    const f = lager.feature(i)
    if (f.type !== 3) continue
    const skala = 4096 / f.extent
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    const ringar = f.loadGeometry().map(ring => {
      const r = new Float64Array(ring.length * 2)
      ring.forEach((p, k) => {
        const x = p.x * skala, y = p.y * skala
        r[2 * k] = x
        r[2 * k + 1] = y
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      })
      return r
    })
    ytor.push({ ringar, x0, y0, x1, y1 })
  }
  return ytor
}

function vattenytor(tx: number, ty: number): Yta[] {
  const nyckel = `${tx}_${ty}`
  let ytor = rutor.get(nyckel)
  if (!ytor) {
    const fil = join(rutmapp, `${Z}_${nyckel}.pbf`)
    if (!existsSync(fil)) throw new Error(`kartrutan ${Z}/${tx}/${ty} är inte hämtad`)
    ytor = avkoda(readFileSync(fil))
    rutor.set(nyckel, ytor)
  }
  return ytor
}

/** Ligger punkten i en vattenyta enligt OpenStreetMap? Jämn-udda över ytans alla ringar. */
function iVatten(lat: number, lng: number): boolean {
  const { tx, ty, px, py } = rutlage(lat, lng)
  for (const yta of vattenytor(tx, ty)) {
    if (px < yta.x0 || px > yta.x1 || py < yta.y0 || py > yta.y1) continue
    let inne = false
    for (const r of yta.ringar) {
      const n = r.length / 2
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const yi = r[2 * i + 1]!, yj = r[2 * j + 1]!
        if ((yi > py) === (yj > py)) continue
        const xi = r[2 * i]!, xj = r[2 * j]!
        if (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inne = !inne
      }
    }
    if (inne) return true
  }
  return false
}

let rutmall = ''
async function hamtaRutor(behov: Set<string>): Promise<void> {
  if (!rutmall) {
    const svar = await fetch(TILEJSON, { headers: { 'User-Agent': KLIENT } })
    if (!svar.ok) throw new Error(`kunde inte läsa ${TILEJSON}: HTTP ${svar.status}`)
    rutmall = ((await svar.json()) as { tiles: string[] }).tiles[0]!
  }
  const mall = rutmall
  // Mallen bär kartans datum (…/planet/20261220_080001_pt/{z}/{x}/{y}.pbf).
  // Rutorna sparas per datum, så en ny karta blandas aldrig med en gammal.
  const version = mall.split('/').find(d => /^\d{8}_/.test(d)) ?? 'okand'
  rutmapp = join(CACHE, version)
  mkdirSync(rutmapp, { recursive: true })
  const saknas = [...behov].filter(k => !existsSync(join(rutmapp, `${Z}_${k}.pbf`)))
  console.log(`kartrutor: ${behov.size} behövs, ${saknas.length} hämtas (karta ${version})`)
  let nasta = 0
  const arbetare = async (): Promise<void> => {
    while (nasta < saknas.length) {
      const k = saknas[nasta++]!
      const [x, y] = k.split('_')
      const url = mall.replace('{z}', String(Z)).replace('{x}', x!).replace('{y}', y!)
      const r = await fetch(url, { headers: { 'User-Agent': KLIENT } })
      if (!r.ok) throw new Error(`kartrutan ${url} gav HTTP ${r.status}`)
      writeFileSync(join(rutmapp, `${Z}_${k}.pbf`), new Uint8Array(await r.arrayBuffer()))
    }
  }
  await Promise.all(Array.from({ length: 6 }, arbetare))
}

// ── Provtagning längs en rutt ───────────────────────────────────────────────

type Linje = { w: Punkt[]; kum: number[]; langd: number }
function linje(w: Punkt[]): Linje {
  const kum = [0]
  for (let k = 1; k < w.length; k++) kum.push(kum[k - 1]! + avstM(w[k - 1]!, w[k]!))
  return { w, kum, langd: kum[kum.length - 1]! }
}

/** Punkten s meter in på linjen, och vilken delsträcka den ligger på. */
function punktVid(l: Linje, s: number): { p: Punkt; k: number } {
  if (s <= 0) return { p: l.w[0]!, k: 0 }
  if (s >= l.langd) return { p: l.w[l.w.length - 1]!, k: l.w.length - 2 }
  let k = 0
  while (k < l.w.length - 2 && l.kum[k + 1]! <= s) k++
  const a = l.w[k]!, b = l.w[k + 1]!
  const d = l.kum[k + 1]! - l.kum[k]!
  const t = d > 0 ? (s - l.kum[k]!) / d : 0
  return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], k }
}

/** Kör f på en provpunkt var 5:e meter, utom närmast ändpunkterna. */
function forVarjeProv(l: Linje, f: (s: number, lat: number, lng: number) => void): void {
  for (let k = 0; k < l.w.length - 1; k++) {
    const a = l.w[k]!, b = l.w[k + 1]!
    const d = l.kum[k + 1]! - l.kum[k]!
    const n = Math.max(1, Math.ceil(d / STEG_M))
    for (let i = 0; i < n; i++) {
      const s = l.kum[k]! + (d * i) / n
      if (s < ANDPUNKT_M || s > l.langd - ANDPUNKT_M) continue
      f(s, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)
    }
  }
}

type Strackor = { s0: number; s1: number; a: Punkt; b: Punkt }
type Matning = { strackor: Strackor[]; landprov: number; prov: number }

/** Alla landsträckor på en linje, enligt OpenStreetMaps vattenytor. */
function mat(l: Linje): Matning {
  const strackor: Strackor[] = []
  let landprov = 0, prov = 0
  let pagar: Strackor | null = null
  forVarjeProv(l, (s, lat, lng) => {
    prov++
    if (iVatten(lat, lng)) { pagar = null; return }
    landprov++
    // Proven ligger högst 5 m isär. Ett större hopp betyder att ett vattenprov
    // eller en ändpunktszon ligger emellan, och då börjar en ny sträcka.
    if (pagar && s - pagar.s1 <= STEG_M + 0.01) { pagar.s1 = s; pagar.b = [lat, lng] }
    else { pagar = { s0: s, s1: s, a: [lat, lng], b: [lat, lng] }; strackor.push(pagar) }
  })
  return { strackor, landprov, prov }
}
const meter = (x: Strackor): number => Math.round(x.s1 - x.s0 + STEG_M)
const fel = (m: Matning): Strackor[] => m.strackor.filter(x => meter(x) >= MIN_M)
const visa = (p: Punkt): string => `[${p[0].toFixed(5)}, ${p[1].toFixed(5)}]`

// ── Trånga passager ─────────────────────────────────────────────────────────
//
// Passagerna i farbara-passager.json är smalare än en rastercell och är
// öppnade i rastret längs en mittlinje som någon har lagt för hand. Ligger
// mittlinjen fel ligger varje rutt genom passagen fel, och då hjälper ingen
// rastersökning: den går genom samma öppnade celler. De landsträckorna
// redovisas därför för sig och rättas inte här. De rättas i passagens
// mittlinje och i rastret (scripts/oppna-passager-i-raster.mjs).

const PASSAGER = (passagedata as { passager: Array<{ namn: string; mittlinje: number[][] }> }).passager
const PASSAGEZON_M = 150

/** Avstånd i meter från p till delsträckan a-b (plan räkning, duger på den här skalan). */
function avstTillDelstracka(p: Punkt, a: number[], b: number[]): number {
  const k = Math.cos(rad(p[0])) * 111320
  const ax = (a[1]! - p[1]) * k, ay = (a[0]! - p[0]) * 111320
  const dx = (b[1]! - a[1]!) * k, dy = (b[0]! - a[0]!) * 111320
  const l2 = dx * dx + dy * dy
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2))
  return Math.hypot(ax + t * dx, ay + t * dy)
}

/** Namnet på passagen som landsträckan ligger i, eller null. */
function passageFor(x: Strackor): string | null {
  const mitt: Punkt = [(x.a[0] + x.b[0]) / 2, (x.a[1] + x.b[1]) / 2]
  for (const pas of PASSAGER) {
    for (let i = 0; i < pas.mittlinje.length - 1; i++) {
      for (const p of [x.a, mitt, x.b]) {
        if (avstTillDelstracka(p, pas.mittlinje[i]!, pas.mittlinje[i + 1]!) < PASSAGEZON_M) return pas.namn
      }
    }
  }
  return null
}

// ── Känt land: där håller alla rutter avstånd ───────────────────────────────
//
// En rutt som skär 200 m över en udde är ett säkert fel. En annan rutt som
// snuddar samma udde med 10 m, eller stryker förbi den på fyra meters håll
// utan att röra den, är samma fel: linjen är dragen som om udden inte fanns.
// MÄTT 2026-12-24: när bara landsträckor från 25 m hade rättats låg 11 rutter
// kvar över samma kobbar med kortare sträckor, och ett femtiotal till strök
// förbi samma land utan att röra det, en av dem 4 m från en kobbe.
//
// Regeln är därför: inom SAMMA_LAND_M från en känd landsträcka får en rutt
// inte ha land inom NARA_M. En känd landsträcka är en landsträcka från --min
// meter utanför passagerna, i den här körningen eller i en tidigare. De
// tidigare står i KANDA_FIL. Utan den filen vore kontrollen tom efter en
// rättning, för då finns landsträckorna inte kvar att mäta från. Samma fil
// läses av testet i src/lib/precomputedRoutes.test.ts.

const SAMMA_LAND_M = 100
const NARA_M = 20
const KANDA_FIL = 'src/lib/data/kanda-landtraffar.json'
type Kand = [Punkt, Punkt, number] // första och sista provpunkten på land, och längden i meter
type KandaFil = { _meta: Record<string, string>; strackor: Kand[] }
const KANDA: Kand[] = existsSync(KANDA_FIL) ? (JSON.parse(readFileSync(KANDA_FIL, 'utf8')) as KandaFil).strackor : []
const SAKRA: Array<[Punkt, Punkt]> = KANDA.map(([a, b]) => [a, b])

/** Har punkten land inom NARA_M enligt kartan? Provar åt 16 håll på 5, 10, 15 och 20 m. */
function forNaraLand(lat: number, lng: number): boolean {
  if (!iVatten(lat, lng)) return true
  const k = Math.cos(rad(lat)) * 111320
  for (let r = STEG_M; r <= NARA_M; r += STEG_M) {
    for (let i = 0; i < 16; i++) {
      const v = (Math.PI * i) / 8
      if (!iVatten(lat + (r * Math.cos(v)) / 111320, lng + (r * Math.sin(v)) / k)) return true
    }
  }
  return false
}

const vidKantLand = (p: Punkt): boolean => SAKRA.some(([a, b]) =>
  Math.abs(p[0] - a[0]) < 0.004 && Math.abs(p[1] - a[1]) < 0.008 && avstTillDelstracka(p, a, b) < SAMMA_LAND_M)

/** Sträckor där linjen har land inom NARA_M (eller går över land) vid känt land. */
function forNara(l: Linje): Strackor[] {
  const ut: Strackor[] = []
  if (SAKRA.length === 0) return ut
  let pagar: Strackor | null = null
  forVarjeProv(l, (s, lat, lng) => {
    const p: Punkt = [lat, lng]
    if (!vidKantLand(p) || !forNaraLand(lat, lng)) { pagar = null; return }
    if (pagar && s - pagar.s1 <= STEG_M + 0.01) { pagar.s1 = s; pagar.b = p }
    else { pagar = { s0: s, s1: s, a: p, b: p }; ut.push(pagar) }
  })
  return ut
}

/**
 * Det som --ratta tar hand om, i ordning längs linjen: landsträckor från --min
 * meter och sträckor för nära känt land, allt utanför passagerna. Sträckor som
 * går i varandra slås ihop.
 */
function rattbara(l: Linje, m: Matning): Strackor[] {
  const alla = [...fel(m), ...forNara(l)].filter(x => passageFor(x) === null).sort((x, y) => x.s0 - y.s0)
  const ut: Strackor[] = []
  for (const x of alla) {
    const sist = ut[ut.length - 1]
    if (sist && x.s0 <= sist.s1 + STEG_M + 0.01) {
      if (x.s1 > sist.s1) { sist.s1 = x.s1; sist.b = x.b }
    } else ut.push({ ...x })
  }
  return ut
}

// ── Rättning ────────────────────────────────────────────────────────────────
//
// Biten runt en landsträcka byts mot den kortaste vattenvägen som håller ett
// visst avstånd till land. Land är här allt som rastret ELLER kartan kallar
// land: rastret saknar kobbar som kartan har, och tvärtom. Sökningen går på
// ett eget 10 m-rutnät runt platsen. Produktionens rastersökning
// (findRasterPath) duger inte till det här: den ser inte land som rastret
// saknar, och den lägger linjen kloss intill stranden. PROVAT 2026-12-24: den
// gav rätt väg men hackig linje runt Kapellön.

const RUTA_M = 10
const M_PER_LAT = 111320
const M_PER_LNG = 111320 * Math.cos(rad(59.5)) // samma tal överallt, så rutnätet är ett enda
const radNr = (lat: number): number => Math.floor(((lat - 58) * M_PER_LAT) / RUTA_M)
const kolNr = (lng: number): number => Math.floor(((lng - 16) * M_PER_LNG) / RUTA_M)
const radLat = (r: number): number => 58 + ((r + 0.5) * RUTA_M) / M_PER_LAT
const kolLng = (c: number): number => 16 + ((c + 0.5) * RUTA_M) / M_PER_LNG
const avrunda = (v: number): number => Math.round(v * 1e5) / 1e5

const landminne = new Map<number, boolean>()
/** Är 10 m-rutan land enligt rastret eller kartan? Fem prov per ruta mot kartan. */
function rutaLand(r: number, c: number): boolean {
  const nyckel = r * 1_000_000 + c
  let land = landminne.get(nyckel)
  if (land === undefined) {
    const lat = radLat(r), lng = kolLng(c)
    const dLat = RUTA_M / 4 / M_PER_LAT, dLng = RUTA_M / 4 / M_PER_LNG
    land = pointOnLand(lat, lng) || !iVatten(lat, lng)
      || !iVatten(lat + dLat, lng + dLng) || !iVatten(lat + dLat, lng - dLng)
      || !iVatten(lat - dLat, lng + dLng) || !iVatten(lat - dLat, lng - dLng)
    landminne.set(nyckel, land)
  }
  return land
}

/** Ligger hela linjen i vatten, både enligt kartan och enligt rastret? */
function friVag(w: Punkt[]): boolean {
  for (let k = 0; k < w.length - 1; k++) {
    const a = w[k]!, b = w[k + 1]!
    const n = Math.max(1, Math.ceil(avstM(a, b) / STEG_M))
    for (let i = 0; i <= n; i++) {
      const lat = a[0] + ((b[0] - a[0]) * i) / n, lng = a[1] + ((b[1] - a[1]) * i) / n
      if (pointOnLand(lat, lng) || !iVatten(lat, lng)) return false
    }
  }
  return true
}

// Vad som provas, i tur och ordning. Tanken är att röra den gamla linjen så
// lite som möjligt: den nya biten ska helst ligga nära den gamla (200 m) och
// hålla god marginal till land. Går inte det får den gå längre ut (400 m), och
// först därefter minskas marginalen till 25 m. Ett sund som är för trångt för
// 50 m på var sida rundas alltså hellre än det passeras, om det går på 400 m.
// Sista raderna lägger om en längre bit: då går den gamla linjen genom grund
// som ingen kort omväg tar sig förbi.
type Forsok = {
  marginal: number  // meter till land
  narmast: number   // så nära landsträckan får bytet som närmast börja och sluta
  langst: number    // och så långt bort som längst
  avvikelse: number // så långt från den gamla linjen får den nya som mest gå
}
const FORSOK: Forsok[] = [
  { marginal: 75, narmast: 100, langst: 1200, avvikelse: 200 },
  { marginal: 50, narmast: 100, langst: 1200, avvikelse: 200 },
  { marginal: 75, narmast: 100, langst: 1200, avvikelse: 400 },
  { marginal: 50, narmast: 100, langst: 1200, avvikelse: 400 },
  { marginal: 25, narmast: 100, langst: 1200, avvikelse: 200 },
  { marginal: 25, narmast: 100, langst: 1200, avvikelse: 400 },
  { marginal: 50, narmast: 600, langst: 3000, avvikelse: 1500 },
  { marginal: 25, narmast: 600, langst: 3000, avvikelse: 1500 },
]

// Där den nya biten lämnar och möter den gamla linjen blir det en sväng. Den
// ska vara flack: högst 30 grader mitt på ett ben. I en gammal brytpunkt fanns
// det redan en sväng, där tillåts 50. Är svängen tvärare börjar bytet tidigare.
const SKARV_GRADER = 30
const SKARV_GRADER_I_BRYTPUNKT = 50

type Nat = { r0: number; c0: number; H: number; B: number; land: Uint8Array; sparr: Map<number, Uint8Array> }

/** Rutnätet runt den bit av linjen som kan bytas, plus 600 m runt om. */
function natRunt(l: Linje, x: Strackor, langst: number): Nat {
  const sMin = Math.max(0, x.s0 - langst), sMax = Math.min(l.langd, x.s1 + langst)
  const pa: Punkt[] = [punktVid(l, sMin).p, punktVid(l, sMax).p]
  for (let k = 0; k < l.w.length; k++) if (l.kum[k]! > sMin && l.kum[k]! < sMax) pa.push(l.w[k]!)
  const kant = Math.ceil(600 / RUTA_M)
  const r0 = Math.min(...pa.map(p => radNr(p[0]))) - kant, r1 = Math.max(...pa.map(p => radNr(p[0]))) + kant
  const c0 = Math.min(...pa.map(p => kolNr(p[1]))) - kant, c1 = Math.max(...pa.map(p => kolNr(p[1]))) + kant
  const H = r1 - r0 + 1, B = c1 - c0 + 1
  const land = new Uint8Array(H * B)
  for (let r = 0; r < H; r++) for (let c = 0; c < B; c++) if (rutaLand(r0 + r, c0 + c)) land[r * B + c] = 1
  return { r0, c0, H, B, land, sparr: new Map() }
}

/** Spärrat: land, och allt vatten närmare land än marginalen. */
function sparrFor(nat: Nat, marginal: number): Uint8Array {
  let sparr = nat.sparr.get(marginal)
  if (sparr) return sparr
  const { H, B, land } = nat
  sparr = Uint8Array.from(land)
  const n = Math.ceil(marginal / RUTA_M)
  for (let r = 0; r < H; r++) for (let c = 0; c < B; c++) {
    if (!land[r * B + c]) continue
    const inne = r > 0 && r < H - 1 && c > 0 && c < B - 1
      && land[(r - 1) * B + c] && land[(r + 1) * B + c] && land[r * B + c - 1] && land[r * B + c + 1]
    if (inne) continue // bara strandrutor behöver breddas
    for (let dr = -n; dr <= n; dr++) for (let dc = -n; dc <= n; dc++) {
      const rr = r + dr, cc = c + dc
      if (dr * dr + dc * dc <= n * n && rr >= 0 && rr < H && cc >= 0 && cc < B) sparr[rr * B + cc] = 1
    }
  }
  nat.sparr.set(marginal, sparr)
  return sparr
}

type Horn = [number, number] // rad och kolumn i rutnätet, med decimaler (heltal = rutans mitt)

/** Fri sikt mellan två lägen i rutnätet? Provas var femte meter. */
function siktFri(B: number, sparr: Uint8Array, a: Horn, b: Horn): boolean {
  const steg = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2)
  for (let i = 0; i <= steg; i++) {
    const t = steg === 0 ? 0 : i / steg
    if (sparr[Math.round(a[0] + (b[0] - a[0]) * t) * B + Math.round(a[1] + (b[1] - a[1]) * t)]) return false
  }
  return true
}

/**
 * Kortaste väg mellan två rutor som inte är spärrade, som en lista av hörn
 * med fri sikt mellan sig (Lazy Theta*). En vanlig rutnätssökning ger en väg i
 * trappsteg, och när den förenklas hamnar hörnen där trappan råkade gå, ofta
 * mitt ute på öppet vatten. Här ärver varje ruta sin förälders förälder så
 * länge sikten är fri, så hörnen hamnar där något faktiskt står i vägen.
 */
function kortasteVag(H: number, B: number, sparr: Uint8Array, start: number, mal: number): number[] | null {
  const rc = (id: number): Horn => [Math.floor(id / B), id % B]
  const avst = (a: number, b: number): number => Math.hypot(Math.floor(a / B) - Math.floor(b / B), (a % B) - (b % B))
  const g = new Float64Array(H * B).fill(Infinity)
  const fran = new Int32Array(H * B).fill(-1)
  const klar = new Uint8Array(H * B)
  // Binär hög över [f, ruta], minsta f överst.
  const hog: Array<[number, number]> = []
  const in_ = (f: number, id: number): void => {
    let i = hog.length
    hog.push([f, id])
    while (i > 0) {
      const upp = (i - 1) >> 1
      if (hog[upp]![0] <= hog[i]![0]) break
      const t = hog[upp]!; hog[upp] = hog[i]!; hog[i] = t
      i = upp
    }
  }
  const ut = (): number => {
    const topp = hog[0]![1]
    const sist = hog.pop()!
    if (hog.length > 0) {
      hog[0] = sist
      for (let i = 0; ;) {
        const v = 2 * i + 1, hoger = v + 1
        let minst = i
        if (v < hog.length && hog[v]![0] < hog[minst]![0]) minst = v
        if (hoger < hog.length && hog[hoger]![0] < hog[minst]![0]) minst = hoger
        if (minst === i) break
        const t = hog[minst]!; hog[minst] = hog[i]!; hog[i] = t
        i = minst
      }
    }
    return topp
  }
  // Grannar: åtta håll, och ett hörn genas inte förbi en spärrad ruta.
  const grannar = (id: number, f: (granne: number, steg: number) => void): void => {
    const r = Math.floor(id / B), c = id % B
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue
      const rr = r + dr, cc = c + dc
      if (rr < 0 || rr >= H || cc < 0 || cc >= B || sparr[rr * B + cc]) continue
      if (dr !== 0 && dc !== 0 && (sparr[rr * B + c] || sparr[r * B + cc])) continue
      f(rr * B + cc, dr !== 0 && dc !== 0 ? Math.SQRT2 : 1)
    }
  }
  g[start] = 0
  fran[start] = start
  in_(avst(start, mal), start)
  while (hog.length > 0) {
    const id = ut()
    if (klar[id]) continue
    // Rutan antogs synas från sin förälder. Stämmer inte det får den bästa
    // färdiga grannen bli förälder i stället.
    if (id !== start && !siktFri(B, sparr, rc(fran[id]!), rc(id))) {
      let bast = Infinity, vem = -1
      grannar(id, (granne, steg) => { if (klar[granne] && g[granne]! + steg < bast) { bast = g[granne]! + steg; vem = granne } })
      if (vem < 0) continue
      g[id] = bast
      fran[id] = vem
    }
    klar[id] = 1
    if (id === mal) {
      const horn = [mal]
      for (let c = mal; c !== start;) { c = fran[c]!; horn.push(c) }
      return horn.reverse()
    }
    const foralder = fran[id]!
    grannar(id, granne => {
      if (klar[granne]) return
      const ng = g[foralder]! + avst(foralder, granne)
      if (ng < g[granne]!) { g[granne] = ng; fran[granne] = foralder; in_(ng + avst(granne, mal), granne) }
    })
  }
  return null
}

/**
 * Gör hörnlistan från p till q stram. Först tas alla hörn bort som inte
 * behövs för sikten (girigt, åt båda håll). Sedan dras linjen åt som ett
 * gummiband: varje hörn flyttas mot linjen mellan sina grannar så långt sikten
 * tillåter, och tas bort när grannarna ser varandra.
 */
function stram(B: number, sparr: Uint8Array, celler: number[], p: Horn, q: Horn): Horn[] {
  const ettHall = (in_: Horn[]): Horn[] => {
    const ut = [in_[0]!]
    for (let i = 0; i < in_.length - 1;) {
      let j = in_.length - 1
      while (j > i + 1 && !siktFri(B, sparr, in_[i]!, in_[j]!)) j--
      ut.push(in_[j]!)
      i = j
    }
    return ut
  }
  const h = ettHall(ettHall([p, ...celler.map((id): Horn => [Math.floor(id / B), id % B]), q]).reverse()).reverse()
  for (let varv = 0; varv < 200; varv++) {
    let rort = false
    for (let i = 1; i < h.length - 1; i++) {
      const a = h[i - 1]!, c = h[i]!, b = h[i + 1]!
      if (siktFri(B, sparr, a, b)) { h.splice(i, 1); i--; rort = true; continue }
      // Två hörn tätt intill varandra blir ett, om sikten håller.
      if (i + 2 < h.length && Math.hypot(b[0] - c[0], b[1] - c[1]) < 3) {
        const mitt: Horn = [(c[0] + b[0]) / 2, (c[1] + b[1]) / 2]
        if (siktFri(B, sparr, a, mitt) && siktFri(B, sparr, mitt, h[i + 2]!)) { h.splice(i, 2, mitt); i--; rort = true; continue }
      }
      // Hörnet flyttas mot närmaste punkt på linjen mellan grannarna.
      const dr = b[0] - a[0], dc = b[1] - a[1]
      const t0 = Math.max(0, Math.min(1, ((c[0] - a[0]) * dr + (c[1] - a[1]) * dc) / (dr * dr + dc * dc)))
      const m: Horn = [a[0] + dr * t0, a[1] + dc * t0]
      let lo = 0, hi = 1
      for (let k = 0; k < 8; k++) {
        const t = (lo + hi) / 2
        const ny: Horn = [c[0] + (m[0] - c[0]) * t, c[1] + (m[1] - c[1]) * t]
        if (siktFri(B, sparr, a, ny) && siktFri(B, sparr, ny, b)) lo = t
        else hi = t
      }
      if (lo * Math.hypot(m[0] - c[0], m[1] - c[1]) > 0.1) {
        h[i] = [c[0] + (m[0] - c[0]) * lo, c[1] + (m[1] - c[1]) * lo]
        rort = true
      }
    }
    if (!rort) break
  }
  return h
}

const svangGrader = (a: Punkt, b: Punkt, c: Punkt): number => {
  const k = Math.cos(rad(b[0]))
  const ux = (b[1] - a[1]) * k, uy = b[0] - a[0], vx = (c[1] - b[1]) * k, vy = c[0] - b[0]
  const n = Math.hypot(ux, uy) * Math.hypot(vx, vy)
  return n === 0 ? 0 : (Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / n))) * 180) / Math.PI
}

/**
 * Första hacket i linjen, eller null. Ett hack är en sväng över 60 grader,
 * eller en sväng över 30 grader med ett ben kortare än 40 m intill. Det är
 * inget fel i sak, linjen ligger i vatten, men det ser slarvigt ut. En gammal
 * brytpunkt med samma sväng som förut räknas inte: den fanns redan, och att
 * bytet börjar intill den gör den inte ny. `forut` är svängen i varje gammal
 * brytpunkt.
 */
function hackVid(w: Punkt[], forut: Map<string, number>): Punkt | null {
  for (let k = 1; k < w.length - 1; k++) {
    const sv = svangGrader(w[k - 1]!, w[k]!, w[k + 1]!)
    const gammal = forut.get(`${w[k]![0]},${w[k]![1]}`)
    if (gammal !== undefined && Math.abs(sv - gammal) < 1) continue
    if (sv > 60 || (sv > 30 && Math.min(avstM(w[k - 1]!, w[k]!), avstM(w[k]!, w[k + 1]!)) < 40)) return w[k]!
  }
  return null
}

type Forslag = { w: Punkt[]; mjuk: boolean; namn: string }

/**
 * Nya dragningar runt en landsträcka, den bästa först. P och Q ligger på den
 * gamla linjen, före och efter landsträckan. Mellan dem läggs den kortaste
 * vägen som håller marginalen till land. P och Q flyttas bakåt tills svängen
 * i skarven är flack. Varje förslag är hela den nya punktlistan; `mjuk` säger
 * om båda skarvarna blev flacka.
 */
function* omvagar(l: Linje, x: Strackor): Generator<Forslag> {
  const nat = new Map<number, Nat>()
  const gamlaBrytpunkter = new Set(l.w.map(p => `${avrunda(p[0])},${avrunda(p[1])}`))
  for (const f of FORSOK) {
    if (!nat.has(f.langst)) nat.set(f.langst, natRunt(l, x, f.langst))
    const { r0, c0, H, B } = nat.get(f.langst)!
    const sparr = sparrFor(nat.get(f.langst)!, f.marginal)
    const ruta = (p: Punkt): number => (radNr(p[0]) - r0) * B + (kolNr(p[1]) - c0)
    const iNat = (p: Punkt): Horn => [((p[0] - 58) * M_PER_LAT) / RUTA_M - 0.5 - r0, ((p[1] - 16) * M_PER_LNG) / RUTA_M - 0.5 - c0]
    const namn = `marginal ${f.marginal} m, högst ${f.avvikelse} m från linjen, längst ${f.langst} m`

    // Ett läge för P eller Q: minst `fran` meter från landsträckan, med fritt
    // vatten omkring sig de senaste 150 metrarna (annars ligger läget i kanten
    // av det spärrade). Ligger en gammal brytpunkt strax bortom börjar bytet
    // där i stället, och är den spärrad letar vi vidare bortom den: annars
    // blir det två svängar med några meter emellan.
    const fri = (s: number): boolean => !sparr[ruta(punktVid(l, s).p)]
    const lage = (hall: 1 | -1, fran: number): { s: number; d: number } | null => {
      const kant = hall === 1 ? x.s1 : x.s0
      let friSedan = -1
      for (let d = f.narmast; d <= f.langst; d += 25) {
        const s = Math.min(l.langd, Math.max(0, kant + hall * d))
        const vidAnde = s === 0 || s === l.langd
        if (!fri(s)) friSedan = -1
        else {
          if (friSedan < 0) friSedan = d
          if ((d >= fran && d - friSedan >= 150) || vidAnde) {
            const har = punktVid(l, s)
            const brytS = hall === 1 ? l.kum[har.k + 1]! : l.kum[har.k]!
            if (vidAnde || Math.abs(brytS - s) >= 100) return { s, d }
            if (!sparr[ruta(hall === 1 ? l.w[har.k + 1]! : l.w[har.k]!)]) return { s: brytS, d: Math.abs(brytS - kant) }
            // Brytpunkten är spärrad: fortsätt bortom den med en ny fri sträcka.
            d = Math.abs(brytS - kant)
            friSedan = -1
          }
        }
        if (vidAnde) break
      }
      return null
    }

    let franP = f.narmast, franQ = f.narmast
    let reserv: Forslag | null = null, reservOver = Infinity
    for (let varv = 0; varv < 40; varv++) {
      const lP = lage(-1, franP), lQ = lage(1, franQ)
      if (!lP || !lQ) { felsok(`${namn}: inget fritt läge på linjen ${!lP ? 'före' : 'efter'} landsträckan`); break }
      const sP = lP.s, sQ = lQ.s
      const P = punktVid(l, sP), Q = punktVid(l, sQ)

      const funnen = kortasteVag(H, B, sparr, ruta(P.p), ruta(Q.p))
      if (!funnen) { felsok(`${namn}: ingen väg mellan P och Q`); break }
      // Första och sista punkten är P och Q själva, inte mitten av deras rutor:
      // då ligger de exakt på den gamla linjen och skarven blir en enda sväng.
      const horn = stram(B, sparr, funnen, iNat(P.p), iNat(Q.p))
      const vag: Punkt[] = [
        [avrunda(P.p[0]), avrunda(P.p[1])],
        ...horn.slice(1, -1).map((h): Punkt => [avrunda(radLat(r0 + h[0])), avrunda(kolLng(c0 + h[1]))]),
        [avrunda(Q.p[0]), avrunda(Q.p[1])],
      ]

      // Omvägen ska inte vara mycket längre än biten den ersätter, inte gå
      // långt från den gamla linjen, och ligga i vatten hela vägen.
      const nyLangd = linje(vag).langd
      if (nyLangd > (sQ - sP) * 1.5 + 200) { felsok(`${namn}: för lång omväg, ${Math.round(nyLangd)} m mot ${Math.round(sQ - sP)} m`); break }
      if (!friVag(vag)) { felsok(`${namn}: den nya biten ligger inte i vatten hela vägen`); break }
      const gammal: Punkt[] = [P.p, ...l.w.filter((_p, k) => l.kum[k]! > sP && l.kum[k]! < sQ), Q.p]
      const langtBort = vag.some(p => Math.min(...gammal.slice(1).map((b, i) => avstTillDelstracka(p, gammal[i]!, b))) > f.avvikelse)
      if (langtBort) { felsok(`${namn}: mer än ${f.avvikelse} m från den gamla linjen`); break }

      // Allt före P och efter Q är orört. En ny punkt som hamnar inom fem meter
      // från en annan punkt är samma punkt, och då gäller den som redan fanns:
      // annars blir det två brytpunkter med ett par meter emellan.
      const fore = sP <= 0 ? [l.w[0]!] : l.w.slice(0, P.k + 1)
      const efter = sQ >= l.langd ? [l.w[l.w.length - 1]!] : l.w.slice(Q.k + 1)
      const w: Punkt[] = []
      let iP = 0, iQ = 0
      const delar: Array<[Punkt[], 'fore' | 'vag' | 'efter']> = [[fore, 'fore'], [vag, 'vag'], [efter, 'efter']]
      for (const [del, vad] of delar) for (let i = 0; i < del.length; i++) {
        const p = del[i]!
        const sist = w[w.length - 1]
        if (!sist) w.push(p)
        else if (vad === 'efter' && i === 0 && avstM(sist, p) < 5) w[w.length - 1] = p
        else if (avstM(sist, p) >= (vad === 'vag' ? 5 : 1)) w.push(p)
        if (vad === 'vag' && i === 0) iP = w.length - 1
        if (vad === 'vag' && i === del.length - 1) iQ = w.length - 1
      }

      // Svängen i skarvarna. För tvär: börja tidigare på den sidan och prova igen.
      const over = (i: number): number => {
        if (i <= 0 || i >= w.length - 1) return 0
        const grans = gamlaBrytpunkter.has(`${avrunda(w[i]![0])},${avrunda(w[i]![1])}`) ? SKARV_GRADER_I_BRYTPUNKT : SKARV_GRADER
        return Math.max(0, svangGrader(w[i - 1]!, w[i]!, w[i + 1]!) - grans)
      }
      const overP = over(iP), overQ = over(iQ)
      const text = `${Math.round(sQ - sP)} m byts mot ${Math.round(nyLangd)} m, bytet börjar ${Math.round(x.s0 - sP)} m före och slutar ${Math.round(sQ - x.s1)} m efter`
      if (overP === 0 && overQ === 0) {
        felsok(`${namn}: ${text}`)
        reserv = null
        yield { w, mjuk: true, namn }
        break
      }
      if (Math.max(overP, overQ) < reservOver) { reservOver = Math.max(overP, overQ); reserv = { w, mjuk: false, namn } }
      let flyttad = false
      if (overP > 0 && sP > 0 && lP.d + 100 <= f.langst) { franP = lP.d + 100; flyttad = true }
      if (overQ > 0 && sQ < l.langd && lQ.d + 100 <= f.langst) { franQ = lQ.d + 100; flyttad = true }
      if (!flyttad) { felsok(`${namn}: ${text}, men skarven är ${Math.round(reservOver)} grader för tvär`); break }
    }
    if (reserv) yield reserv
  }
}

type Rattad = { w: Punkt[]; bytta: number; anm: string[]; matt: string[] } | { w: null; orsak: string }

function ratta(start: Punkt[]): Rattad {
  let w = start
  const fore = mat(linje(w))
  let bytta = 0
  const anm: string[] = [], matt: string[] = []
  for (let varv = 0; varv < 20; varv++) {
    const l = linje(w)
    const kvar = rattbara(l, mat(l))
    if (kvar.length === 0) break
    const x = kvar[0]!
    // Landsträckor tätt efter varandra hör till samma udde och rundas i ett svep.
    let grupp: Strackor = x
    for (const y of kvar.slice(1)) {
      if (y.s0 - grupp.s1 > 400) break
      grupp = { s0: grupp.s0, s1: y.s1, a: grupp.a, b: y.b }
    }
    // Bästa förslaget som tar bort landsträckan utan att skapa en ny. Helst ett
    // med flacka skarvar och utan hack, annars ett utan hack, annars det första.
    const forut = new Map<string, number>()
    l.w.forEach((p, k) => forut.set(`${p[0]},${p[1]}`, k > 0 && k < l.w.length - 1 ? svangGrader(l.w[k - 1]!, p, l.w[k + 1]!) : 0))
    let basta: Punkt[] | null = null, rang = 3, bastaNamn = '', bastaHack: Punkt | null = null
    prov: for (const bit of grupp === x ? [x] : [grupp, x]) {
      for (const forslag of omvagar(l, bit)) {
        const lf = linje(forslag.w)
        if (rattbara(lf, mat(lf)).length >= kvar.length) { felsok(`${forslag.namn}: tog inte bort sträckan`); continue }
        const hack = hackVid(forslag.w, forut)
        const r = hack ? 2 : forslag.mjuk ? 0 : 1
        if (r > 0) felsok(`${forslag.namn}: ${hack ? `hack i linjen vid ${visa(hack)}` : 'tvär skarv'}`)
        if (r < rang) { rang = r; basta = forslag.w; bastaNamn = forslag.namn; bastaHack = hack }
        if (r === 0) break prov
      }
    }
    if (!basta) return { w: null, orsak: `ingen omväg runt ${meter(x)} m vid ${visa(x.a)}` }
    if (rang > 0) anm.push(bastaHack ? `hack i linjen vid ${visa(bastaHack)}` : `tvär skarv i bytet runt ${visa(x.a)}`)
    w = basta
    matt.push(bastaNamn)
    bytta++
  }
  const le = linje(w)
  const efter = mat(le)
  if (rattbara(le, efter).length > 0) return { w: null, orsak: 'sträckor kvar efter 20 byten' }
  if (fel(efter).length > fel(fore).length) return { w: null, orsak: 'fler landsträckor i passager än förut' }
  if (efter.landprov > fore.landprov) return { w: null, orsak: `mer land än förut (${fore.landprov} → ${efter.landprov} prov)` }
  const v = validatePathLand(w)
  if (!v.ok) return { w: null, orsak: `produktionens landkontroll underkänner vid ${v.crossesAt}` }
  return { w, bytta, anm, matt }
}

// ── Körning ─────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const data = JSON.parse(readFileSync(FIL, 'utf8')) as { routes: Route[]; _meta?: unknown }
  const rutter = data.routes.filter(r => r.waypoints && r.waypoints.length >= 2 && (!BARA || r.id === BARA))

  // Vilka poster lämnas ut? Uppslaget i produktionen (lookupPrecomputed) tar
  // den första posten vars ändpunkter stämmer, åt endera hållet. En post för
  // samma sträcka åt andra hållet, längre ner i filen, lämnas därför aldrig ut.
  const stammer = (a: Route['from'], b: Route['from']): boolean =>
    Math.abs(a.lat - b.lat) < UPPSLAG_TOLERANS && Math.abs(a.lng - b.lng) < UPPSLAG_TOLERANS
  const medVag = data.routes.filter(r => r.waypoints)
  const lamnasUt = new Set<string>()
  for (const q of medVag) {
    const vinnare = medVag.find(r =>
      (stammer(r.from, q.from) && stammer(r.to, q.to)) || (stammer(r.from, q.to) && stammer(r.to, q.from)))
    if (vinnare) lamnasUt.add(vinnare.id)
  }
  const ut = (ids: Iterable<string>): number => [...ids].filter(id => lamnasUt.has(id)).length

  // Rutorna som proven ligger i. Närhetsprovet tittar upp till NARA_M åt sidan,
  // så ligger ett prov intill en rutkant behövs grannrutorna också.
  const behov = new Set<string>()
  const kant = 110 // drygt 30 m, i rutans egna enheter (4096 per ruta, som är drygt 1,2 km bred här)
  for (const r of rutter) {
    forVarjeProv(linje(r.waypoints as Punkt[]), (_s, lat, lng) => {
      const { tx, ty, px, py } = rutlage(lat, lng)
      behov.add(`${tx}_${ty}`)
      if (px < kant || px > 4096 - kant || py < kant || py > 4096 - kant) {
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) behov.add(`${tx + dx}_${ty + dy}`)
      }
    })
  }
  await hamtaRutor(behov)

  const matningar = rutter.map(r => { const l = linje(r.waypoints as Punkt[]); return { r, l, m: mat(l) } })
  let prov = 0, landprov = 0, korta = 0
  const iPassage = new Map<string, { rutter: Set<string>; langst: number }>()
  const kandaForut = KANDA.length
  for (const { r, m } of matningar) {
    prov += m.prov
    landprov += m.landprov
    korta += m.strackor.length - fel(m).length
    for (const x of fel(m)) {
      const namn = passageFor(x)
      if (!namn) {
        const k: Kand = [[avrunda(x.a[0]), avrunda(x.a[1])], [avrunda(x.b[0]), avrunda(x.b[1])], meter(x)]
        if (!KANDA.some(g => g[0][0] === k[0][0] && g[0][1] === k[0][1] && g[1][0] === k[1][0] && g[1][1] === k[1][1])) {
          KANDA.push(k)
          SAKRA.push([k[0], k[1]])
        }
        continue
      }
      const p = iPassage.get(namn) ?? { rutter: new Set<string>(), langst: 0 }
      p.rutter.add(r.id)
      p.langst = Math.max(p.langst, meter(x))
      iPassage.set(namn, p)
    }
  }
  // Först nu, när alla kända landsträckor är samlade, går det att säga vad som ska rättas.
  const medFel = matningar.filter(({ m }) => fel(m).length > 0)
  const utanfor = matningar.map(x => ({ ...x, att: rattbara(x.l, x.m) })).filter(x => x.att.length > 0)
  const sakra = matningar.filter(({ m }) => fel(m).some(x => passageFor(x) === null)).map(({ r }) => r.id)
  const medSaker = sakra.length
  const passageIds = new Set([...iPassage.values()].flatMap(p => [...p.rutter]))
  const iNagonPassage = passageIds.size
  console.log(`rutter: ${rutter.length} | prov var ${STEG_M}:e meter: ${prov} | på land enligt OpenStreetMap: ${landprov}`)
  console.log(`  lämnas ut: ${ut(rutter.map(r => r.id))} | lämnas aldrig ut: ${rutter.length - ut(rutter.map(r => r.id))} (samma sträcka åt andra hållet står före i filen)`)
  console.log(`landsträckor under ${MIN_M} m (räknas inte som fel): ${korta}`)
  console.log(`rutter med landsträcka från ${MIN_M} m: ${medFel.length} (${ut(medFel.map(({ r }) => r.id))} av dem lämnas ut)`)
  console.log(`  utanför passagerna: ${medSaker} (${ut(sakra)})`)
  console.log(`  i en trång passage (rättas i passagens mittlinje, inte här): ${iNagonPassage} (${ut(passageIds)})`)
  for (const [namn, p] of iPassage) console.log(`    ${namn}: ${p.rutter.size} rutter (${ut(p.rutter)}), längst ${p.langst} m`)
  console.log(`kända landsträckor utanför passagerna: ${KANDA.length} (${kandaForut} ur ${KANDA_FIL}, ${KANDA.length - kandaForut} nya)`)
  console.log(`rutter med land inom ${NARA_M} m, inom ${SAMMA_LAND_M} m från en känd landsträcka, utan egen landsträcka från ${MIN_M} m: ${utanfor.length - medSaker}`)
  console.log(`rättas med --ratta: ${utanfor.length} rutter (${ut(utanfor.map(({ r }) => r.id))} av dem lämnas ut)`)
  for (const { r, m, att } of utanfor) {
    for (const x of att) {
      const land = fel(m).some(f => f.s0 >= x.s0 - 0.01 && f.s1 <= x.s1 + 0.01)
      console.log(`    ${r.id.padEnd(34)} ${String(meter(x)).padStart(4)} m ${land ? 'över land   ' : 'för nära land'}  ${visa(x.a)} till ${visa(x.b)}`)
    }
  }
  if (LISTA) {
    writeFileSync(LISTA, JSON.stringify(medFel.map(({ r, m }) => ({
      id: r.id, strackor: fel(m).map(x => ({ m: meter(x), a: x.a, b: x.b, passage: passageFor(x) })),
    }))))
  }
  if (iNagonPassage > 0 && !STRIKT) {
    console.log(`OBS: ${iNagonPassage} rutter har land i en trång passage och fäller inte körningen. De rättas`)
    console.log('     i farbara-passager.json (mittlinjen) och i rastret, scripts/oppna-passager-i-raster.mjs.')
    console.log('     Kör med --strikt för att få felkod även för dem.')
  }
  if (!RATTA) process.exit(utanfor.length > 0 || (STRIKT && medFel.length > 0) ? 1 : 0)

  // Omvägen söks upp till 3,6 km från landsträckan, så kartrutorna runt den
  // behövs också (en ruta är drygt 1,2 km bred här).
  const runt = new Set<string>()
  for (const { att } of utanfor) {
    for (const x of att) {
      const { tx, ty } = rutlage((x.a[0] + x.b[0]) / 2, (x.a[1] + x.b[1]) / 2)
      for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) runt.add(`${tx + dx}_${ty + dy}`)
    }
  }
  await hamtaRutor(runt)

  const nya = new Map<string, Route>()
  const misslyckade: string[] = []
  const perMatt = new Map<string, number>()
  for (const { r } of utanfor) {
    const svar = ratta(r.waypoints as Punkt[])
    if (!svar.w) { misslyckade.push(`  ${r.id}: ${svar.orsak}`); continue }
    const km = Math.round(calculatePathDistanceKm(svar.w) * 10) / 10
    for (const m of svar.matt) perMatt.set(m, (perMatt.get(m) ?? 0) + 1)
    console.log(`  RÄTTAD ${r.id.padEnd(34)} ${String(r.distanceKm).padStart(6)} → ${String(km).padStart(6)} km, ${svar.bytta} bit(ar) bytta (${svar.matt.map(m => m.split(',')[0]).join(', ')})${svar.anm.length ? `, TITTA PÅ KARTAN: ${svar.anm.join('; ')}` : ''}`)
    nya.set(r.id, {
      ...r,
      distanceKm: km,
      waypoints: svar.w,
      omraknad: [r.omraknad, `kustlinje ${I_DAG}`].filter(Boolean).join(', '),
    })
  }
  if (misslyckade.length > 0) {
    console.error(`AVBRYTER: ${misslyckade.length} rutter gick inte att rätta, inget skrivet.\n${misslyckade.join('\n')}`)
    process.exit(1)
  }
  console.log('byten per mått:')
  for (const [m, n] of [...perMatt].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(3)}  ${m}`)
  if (TORR) { console.log(`TORRKÖRNING: ${nya.size} rutter skulle rättas, inget skrivet.`); return }
  writeFileSync(FIL, JSON.stringify({ ...data, routes: data.routes.map(r => nya.get(r.id) ?? r) }))
  console.log(`skrivet: ${FIL} (${nya.size} rutter rättade)`)
  if (KANDA.length > kandaForut && !BARA) {
    const fil: KandaFil = {
      _meta: {
        vad: `Landsträckor från ${MIN_M} m som en färdigräknad rutt har haft utanför de trånga passagerna. Varje rad: första och sista provpunkten på land, och längden i meter.`,
        varfor: `Inom ${SAMMA_LAND_M} m från de här sträckorna får ingen rutt ha land inom ${NARA_M} m. Utan listan går det inte att kontrollera i efterhand. Testet i src/lib/precomputedRoutes.test.ts läser samma lista.`,
        kalla: 'OpenStreetMaps vattenytor, lästa ur OpenFreeMaps vektorrutor. Kartans datum står i skriptets utskrift.',
        skrivs_av: 'scripts/kontrollera-rutter-mot-kustlinje.ts --ratta. Lägg inte till rader för hand.',
        senast: I_DAG,
      },
      strackor: KANDA,
    }
    writeFileSync(KANDA_FIL, `{\n"_meta": ${JSON.stringify(fil._meta, null, 2)},\n"strackor": [\n${fil.strackor.map(k => JSON.stringify(k)).join(',\n')}\n]\n}\n`)
    console.log(`skrivet: ${KANDA_FIL} (${KANDA.length} kända landsträckor, ${KANDA.length - kandaForut} nya)`)
  }
}

main().catch(e => { console.error(e); process.exit(1) })
