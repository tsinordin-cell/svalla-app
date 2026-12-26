/**
 * lagg-om-rutter-genom-sunden.ts: lägger om de färdigräknade rutternas väg
 * genom de trånga sunden med ruttmotorn, så att de följer sundens mittlinjer.
 *
 * VARFÖR (2026-12-26, Tom: ingen rutt får gå över land). Rutterna i
 * precomputed-routes.json räknades när sunden var öppnade som band av rutor i
 * rastret. Banden täckte stränderna, och rutterna gick över dem. MÄTT samma
 * dag mot kartans vattenytor: 139 rutter hade landsträckor på 25 m eller mer,
 * som längst 222 m, alla i fyra sund. Nu är rastret satt efter kartan i
 * sundens zoner och motorn följer mittlinjen där (RÄLSEN i src/lib/landMask.ts).
 * 165 rutter gick då över en landruta i en zon och läggs om här.
 *
 * VAD SKRIPTET GÖR med varje rutt som inte klarar kontrollen i zonerna
 * (vagIRastervatten med baraSunden):
 *   1. Letar upp bitarna av rutten som ligger i en passagezon.
 *   2. Kapar rutten UTANFOR_M meter före och efter varje sådan bit och låter
 *      motorn (findRasterPath, samma sökning som i drift) räkna vägen emellan.
 *      Resten av rutten rörs inte.
 *   3. Kräver att den nya biten går i vattenrutor hela vägen, att hela rutten
 *      klarar kontrollen i zonerna och att den klarar validatePathLand.
 *      Faller en enda rutt skrivs INGENTING.
 *
 * En rutt som börjar eller slutar i en zon får sin ände där motorn sätter den:
 * hamnens punkt om den ligger i vatten och går att nå i vatten, annars närmaste
 * farbara vatten. Samma regel som för en nyräknad rutt (findPathViaGrid).
 *
 * EFTERÅT ska rutterna provas mot kartan, för det är kartan som är facit:
 *   npx tsx scripts/kontrollera-rutter-mot-kustlinje.ts --strikt
 * Testet src/lib/passagezoner.test.ts håller dem mot zonerna i varje bygge.
 *
 * KÖR
 *   npx tsx scripts/lagg-om-rutter-genom-sunden.ts --torr          bara rapport
 *   npx tsx scripts/lagg-om-rutter-genom-sunden.ts                 skriver filen
 *   npx tsx scripts/lagg-om-rutter-genom-sunden.ts --bara=<id>     en rutt
 *   npx tsx scripts/lagg-om-rutter-genom-sunden.ts --ut=<fil>      gamla och nya vägar som JSON
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { findRasterPath, iPassagezon, pointOnLand, validatePathLand, vagIRastervatten } from '../src/lib/landMask'
import { calculatePathDistanceKm } from '../src/lib/seaPathfinder'

type Punkt = [number, number]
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
const BARA = process.argv.find(a => a.startsWith('--bara='))?.slice(7)
const UT = process.argv.find(a => a.startsWith('--ut='))?.slice(5)
const DATUM = new Date().toISOString().slice(0, 10)

/** Så tätt provas rutten när zonbitarna letas upp. */
const STEG_M = 10
/** Så långt utanför zonen kapas den gamla rutten, så att skarven hamnar i öppet vatten. */
const UTANFOR_M = 150
/** Skarven flyttas så här långt i taget om den hamnar på land eller inte går att nå i vatten. */
const FLYTT_M = 50
/** Ligger två kapade bitar närmare varandra än så läggs de om i ett stycke. */
const SAMMAN_M = 300
/** Ett gammalt hörn närmare en skarv än så tas inte med. */
const TATT_M = 5
/**
 * En skarv är ren när linjen inte tar ett sidsteg i den och inte vänder där.
 * Ett sidsteg är två svängar åt var sitt håll, var och en större än
 * SIDSTEG_GRADER, med mindre än SIDSTEG_BEN_M emellan. Det händer när skarven
 * hamnar så nära land att den nya biten först måste ut från land innan den
 * kan fortsätta. MÄTT 2026-12-26 norr om Stäket: 46 och 49 grader med 40 m
 * emellan. Då flyttas skarven utåt, högst SKARV_FORSOK gånger.
 *
 * En ensam sväng räknas inte. Där rutten viker in i ett sund svänger den, och
 * det ska den göra.
 */
const SIDSTEG_GRADER = 25, SIDSTEG_BEN_M = 60, VANDER_GRADER = 100, SKARV_FORSOK = 12
/** En omlagd rutt som blir så här mycket längre än den gamla stoppar skrivningen: då har motorn valt en annan väg. */
const LANGRE_KVOT = 1.15, LANGRE_KM = 0.5

const meter = (a: Punkt, b: Punkt): number =>
  Math.hypot((b[0] - a[0]) * 111_320, (b[1] - a[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180))

/** Svängen i q, i grader, när linjen går p → q → r. Plus åt vänster, minus åt höger. */
function svang(p: Punkt, q: Punkt, r: Punkt): number {
  const k = Math.cos((q[0] * Math.PI) / 180)
  const ax = (q[1] - p[1]) * k, ay = q[0] - p[0], bx = (r[1] - q[1]) * k, by = r[0] - q[0]
  if (Math.hypot(ax, ay) === 0 || Math.hypot(bx, by) === 0) return 0
  return (Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180) / Math.PI
}

type Kanske = Punkt | undefined
/** Tar linjen ett sidsteg mellan q och r, när den går p → q → r → s? */
function sidsteg(p: Kanske, q: Kanske, r: Kanske, s: Kanske): boolean {
  if (!p || !q || !r || !s) return false
  const u = svang(p, q, r), v = svang(q, r, s)
  return Math.abs(u) > SIDSTEG_GRADER && Math.abs(v) > SIDSTEG_GRADER && u * v < 0 && meter(q, r) < SIDSTEG_BEN_M
}
const vander = (p: Kanske, q: Kanske, r: Kanske): boolean => !!p && !!q && !!r && Math.abs(svang(p, q, r)) > VANDER_GRADER

/** Sex decimaler, en dryg decimeter: samma som mittlinjernas punkter. */
const avrunda = (p: Punkt): Punkt => [Number(p[0].toFixed(6)), Number(p[1].toFixed(6))]

/** Punkten på vägen vid en viss sträcka från början, och numret på hörnet närmast före. */
function punktVid(w: Punkt[], kum: number[], s: number): { p: Punkt; fore: number } {
  if (s <= 0) return { p: w[0]!, fore: 0 }
  const L = kum[kum.length - 1]!
  if (s >= L) return { p: w[w.length - 1]!, fore: w.length - 1 }
  let i = 0
  while (kum[i + 1]! < s) i++
  const t = (s - kum[i]!) / (kum[i + 1]! - kum[i]!)
  const a = w[i]!, b = w[i + 1]!
  return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], fore: i }
}

/** Bitarna av vägen som ska läggas om, som sträckor från vägens början. */
function bitarIZon(w: Punkt[], kum: number[]): Array<[number, number]> {
  const L = kum[kum.length - 1]!
  const bitar: Array<[number, number]> = []
  let start: number | null = null
  for (let s = 0; ; s += STEG_M) {
    const klar = s >= L
    const inne = iPassagezon(...punktVid(w, kum, Math.min(s, L)).p)
    if (inne && start === null) start = Math.min(s, L)
    if (!inne && start !== null) { bitar.push([start, s]); start = null }
    if (klar) { if (start !== null) bitar.push([start, L]); break }
  }
  const vidgade = bitar.map(([a, b]) => [Math.max(0, a - UTANFOR_M), Math.min(L, b + UTANFOR_M)] as [number, number])
  const ihop: Array<[number, number]> = []
  for (const b of vidgade) {
    const sist = ihop[ihop.length - 1]
    if (sist && b[0] - sist[1] < SAMMAN_M) sist[1] = Math.max(sist[1], b[1])
    else ihop.push([b[0], b[1]])
  }
  return ihop
}

type Omlagd = { vag: Punkt[]; bitar: number; text: string; orena: number }

function laggOm(w: Punkt[]): Omlagd | string {
  const kum = [0]
  for (let i = 1; i < w.length; i++) kum.push(kum[i - 1]! + meter(w[i - 1]!, w[i]!))
  const L = kum[kum.length - 1]!
  const bitar = bitarIZon(w, kum)
  if (bitar.length === 0) return 'ingen del av rutten ligger i en zon, men kontrollen föll'
  const ut: Punkt[] = []
  let orena = 0 // skarvar som inte gick att få rena
  let fran = 0 // sträckan där den orörda delen börjar
  const text: string[] = []
  for (const [a0, b0] of bitar) {
    let a = a0, b = b0
    let bit: Punkt[] | null = null
    // Den första biten som gick att foga, om ingen ren skarv hittas.
    let reserv: { bit: Punkt[]; a: number; b: number } | null = null
    let forsokA = 0, forsokB = 0
    // Flytta skarvarna utåt tills den nya biten går att foga i vatten. Högst 2 km åt vardera hållet.
    for (let varv = 0; varv < 80 && !bit; varv++) {
      // Skarvarna avrundas innan de prövas, så att det som prövas är det som skrivs.
      const A = avrunda(punktVid(w, kum, a).p), B = avrunda(punktVid(w, kum, b).p)
      // Med exaktaAndar börjar och slutar biten i skarvarna själva när de ligger i
      // farbart vatten, utan hack in till rutans mitt.
      const mitt = findRasterPath(A[0], A[1], B[0], B[1], undefined, { exaktaAndar: true })
      if (!mitt || mitt.length < 2) return `ingen väg i rastret mellan skarvarna vid ${Math.round(a)} m och ${Math.round(b)} m`
      // Den nya biten prövas ruta för ruta i hela rastret, inte bara i zonerna.
      const hel = vagIRastervatten(mitt)
      if (!hel.ok) return `motorns väg mellan skarvarna går över en landruta vid ${hel.landVid}`
      // Vid ruttens egen ände gäller motorns regel: hamnens punkt tas med om den
      // ligger i vatten och går att nå i vatten, annars börjar rutten i närmaste
      // farbara vatten. En skarv mitt på rutten måste däremot gå att foga.
      const fogaA = !pointOnLand(A[0], A[1]) && vagIRastervatten([A, mitt[0]!]).ok
      const fogaB = !pointOnLand(B[0], B[1]) && vagIRastervatten([mitt[mitt.length - 1]!, B]).ok
      if (!fogaA && a > 0) { a = Math.max(0, a - FLYTT_M); continue }
      if (!fogaB && b < L) { b = Math.min(L, b + FLYTT_M); continue }
      const prov: Punkt[] = []
      for (const q of [...(fogaA ? [A] : []), ...mitt, ...(fogaB ? [B] : [])]) {
        const sist = prov[prov.length - 1]
        if (!sist || meter(sist, q) > 0.5) prov.push(q)
      }
      if (!reserv) reserv = { bit: prov, a, b }
      // Är skarvarna rena? Punkten före skarven är den gamla ruttens hörn, eller slutet på biten före.
      let fore: Punkt | undefined = ut[ut.length - 1], efter: Punkt | undefined
      for (let i = 0; i < w.length; i++) if (kum[i]! >= fran && kum[i]! < a - TATT_M) fore = w[i]
      for (let i = w.length - 1; i >= 0; i--) if (kum[i]! > b + TATT_M) efter = w[i]
      const n = prov.length
      const smutsA = a > 0 && (vander(fore, prov[0], prov[1]) || vander(prov[0], prov[1], prov[2])
        || sidsteg(fore, prov[0], prov[1], prov[2]) || sidsteg(prov[0], prov[1], prov[2], prov[3]))
      const smutsB = b < L && (vander(prov[n - 2], prov[n - 1], efter) || vander(prov[n - 3], prov[n - 2], prov[n - 1])
        || sidsteg(prov[n - 3], prov[n - 2], prov[n - 1], efter) || sidsteg(prov[n - 4], prov[n - 3], prov[n - 2], prov[n - 1]))
      if (smutsA && forsokA < SKARV_FORSOK) { forsokA++; a = Math.max(0, a - FLYTT_M); continue }
      if (smutsB && forsokB < SKARV_FORSOK) { forsokB++; b = Math.min(L, b + FLYTT_M); continue }
      if (smutsA || smutsB) {
        // Ingen ren skarv inom räckhåll: ta den första som gick att foga, och säg det.
        bit = reserv.bit; a = reserv.a; b = reserv.b
        orena++
      } else bit = prov
    }
    if (!bit) return `skarvarna gick inte att foga i vatten vid ${Math.round(a0)} till ${Math.round(b0)} m`
    if (a < fran) return `två bitar går i varandra vid ${Math.round(a)} m`
    // Den orörda delen fram till skarven: hörnen som ligger före den. Ett hörn
    // närmare skarven än TATT_M tas inte med: skarven står i dess ställe, och
    // linjen slipper två punkter på några meters avstånd.
    for (let i = 0; i < w.length; i++) if (kum[i]! >= fran && kum[i]! < a - TATT_M) ut.push(w[i]!)
    for (const p of bit) {
      const sist = ut[ut.length - 1]
      if (!sist || meter(sist, p) > 0.5) ut.push(p)
    }
    text.push(`${Math.round(a)}–${Math.round(b)} m`)
    fran = b + TATT_M
  }
  for (let i = 0; i < w.length; i++) if (kum[i]! >= fran) {
    const sist = ut[ut.length - 1]
    if (!sist || meter(sist, w[i]!) > 0.5) ut.push(w[i]!)
  }
  return { vag: ut, bitar: bitar.length, text: text.join(', '), orena }
}

const data = JSON.parse(readFileSync(FIL, 'utf8')) as { routes: Route[]; _meta?: unknown }

let omlagda = 0, fel = 0, kolla = 0, orenaSkarvar = 0
const rader: string[] = []
const nya: Route[] = []
const jfr: Array<{ id: string; fore: number[][]; efter: Punkt[] }> = []

for (const r of data.routes) {
  if (!r.waypoints || (BARA && r.id !== BARA)) { nya.push(r); continue }
  const w = r.waypoints.map(p => [p[0]!, p[1]!] as Punkt)
  if (vagIRastervatten(w, { baraSunden: true }).ok) { nya.push(r); continue }
  const svar = laggOm(w)
  if (typeof svar === 'string') { fel++; rader.push(`  FEL     ${r.id}: ${svar}`); nya.push(r); continue }
  const zon = vagIRastervatten(svar.vag, { baraSunden: true })
  const djup = validatePathLand(svar.vag)
  const fore = validatePathLand(w)
  if (!zon.ok) { fel++; rader.push(`  FEL     ${r.id}: den nya vägen går över en landruta i en zon vid ${zon.landVid}`); nya.push(r); continue }
  if (!djup.ok || djup.coverage !== fore.coverage) { fel++; rader.push(`  FEL     ${r.id}: den nya vägen faller landkontrollen (${djup.crossesAt ?? 'täckning ' + djup.coverage})`); nya.push(r); continue }
  const km = Math.round(calculatePathDistanceKm(svar.vag) * 10) / 10
  const gammalKm = Math.round(calculatePathDistanceKm(w) * 10) / 10
  const langre = km > gammalKm * LANGRE_KVOT && km - gammalKm > LANGRE_KM
  if (langre) kolla++
  omlagda++
  orenaSkarvar += svar.orena
  rader.push(`  ${langre ? 'LÄNGRE ' : 'OMLAGD '} ${r.id.padEnd(40)} ${String(gammalKm).padStart(6)} → ${String(km).padStart(6)} km (angiven ${r.distanceKm})  ${w.length} → ${svar.vag.length} punkter  ${svar.text}${svar.orena ? `  OREN SKARV: ${svar.orena}` : ''}`)
  // Samma skrivsätt som de andra skripten: omraknad är en lista över vad som gjorts och när.
  const marke = `sunden ${DATUM}`
  nya.push({ ...r, distanceKm: km, waypoints: svar.vag, omraknad: r.omraknad ? `${r.omraknad}, ${marke}` : marke })
  jfr.push({ id: r.id, fore: r.waypoints, efter: svar.vag })
}

console.log(rader.join('\n'))
console.log(`\nrutter med väg: ${data.routes.filter(r => r.waypoints).length}  omlagda: ${omlagda}  fel: ${fel}  mer än ${Math.round((LANGRE_KVOT - 1) * 100)} % längre: ${kolla}  skarvar med sidsteg: ${orenaSkarvar}`)
if (UT) { writeFileSync(UT, JSON.stringify(jfr)); console.log('gamla och nya vägar:', UT) }

if (fel > 0) { console.error('AVBRYTER: minst en rutt gick inte att lägga om. Ingenting skrivet.'); process.exit(1) }
if (kolla > 0) { console.error('AVBRYTER: minst en rutt blev mycket längre. Motorn har valt en annan väg: titta på den först. Ingenting skrivet.'); process.exit(1) }
if (TORR) { console.log('TORRKÖRNING: ingenting skrivet.'); process.exit(0) }

// Sista spärren före skrivning: varje rutt i filen ska klara zonerna och landkontrollen.
let underkanda = 0
for (const r of nya) {
  if (!r.waypoints || r.waypoints.length < 2) continue
  const w = r.waypoints as Punkt[]
  if (BARA && r.id !== BARA) continue
  const z = vagIRastervatten(w, { baraSunden: true })
  const v = validatePathLand(w)
  if (!z.ok || !v.ok) { underkanda++; console.error(`  UNDERKÄND vid skrivning: ${r.id} ${z.landVid ?? v.crossesAt}`) }
}
if (underkanda) { console.error(`AVBRYTER: ${underkanda} rutter underkända. Ingenting skrivet.`); process.exit(1) }

writeFileSync(FIL, JSON.stringify({ ...data, routes: nya }))
console.log('skrivet:', FIL)
