/**
 * Handkontroll av rutterna över en skarv mellan två kuststräckor (2026-12-31).
 * Körs efter scripts/bygg-skarv.ts och scripts/bygg-skarvben.ts, och innan en
 * ny sträcka tas i drift:
 *
 *   npx tsx scripts/kontrollera-skarv.ts
 *
 * VARFÖR ETT SKRIPT OCH INTE ETT TEST. Kontrollen söker varje rutt med alla
 * portar prövade och utan de färdiga benen, som facit. Det tar flera minuter,
 * och testerna körs i varje bygge. Testerna (src/lib/skarv.test.ts,
 * skarvben.test.ts) håller det som går fort.
 *
 * VAD SOM PRÖVAS, per rutt från en hamn i den ena sträckan till en punkt i
 * den andra:
 *   1. Med de färdiga benen blir vägen punkt för punkt samma som när varje
 *      port söks på nytt.
 *   2. Samma väg åt andra hållet.
 *   3. Varje delsträcka håller mot land (vagIRastervatten och
 *      validatePathLand) i en karta som täcker den, och ingen punkt ligger i
 *      ett område med tillträdesförbud.
 *   4. Porten är ingen krok: för varje punkt på vägen som ligger på snittet
 *      (inom 30 m) söks biten mellan dess två grannar om, i varje karta som
 *      täcker båda. Går sökningen mer än en meter kortare förbi punkten är
 *      punkten en krok som fogen har lämnat kvar, och det fäller. Svängen i
 *      punkten skrivs ut.
 *   5. Det ritade strecket: kartan ritar rakt mellan punkterna i sin egen
 *      projektion. Det strecket ska ligga inom tre meter från linjen som är
 *      kontrollerad, och får inte gå över land. Inget ben är längre än en mil.
 *   6. Produktionens vanliga anrop (med tidsgränsen) ger samma väg, och tiden
 *      skrivs ut.
 * Dessutom: en hamn i överlappet börjar sin rutt vid bryggan också när
 * rutten söks i den andra sträckans karta, och ett mål i avskilt vatten ger
 * ingen rutt, fort.
 *
 * Skriptet slutar med kod 1 om något fäller.
 */
import { kuststrackor, medStrackor, tacker, validatePathLand, vagIRastervatten, STOCKHOLMS_KUST, LANDSORT_VASTERVIK } from '../src/lib/kuststrackor'
import { findSeaPathWithQuality, sokSkarvben } from '../src/lib/seaPathfinder'
import { LANGSTA_BEN_M, meter, vagMeter, type Punkt } from '../src/lib/skarv'
import { DEPARTURES } from '../src/lib/planner-client'
import skarvdata from '../src/lib/data/strackor/skarvar.json'

const ALLA = [STOCKHOLMS_KUST, LANDSORT_VASTERVIK]
const hamn = (id: string): Punkt => { const d = DEPARTURES.find(x => x.id === id); if (!d) throw new Error(`okänd hamn ${id}`); return [d.lat, d.lng] }

// Punkter i öppet vatten i den södra sträckan, tills sträckan har egna hamnar.
const MAL: Record<string, Punkt> = { 'Västervik': [57.756, 16.66], 'Bråviken': [58.6, 16.85], 'Slätbaken': [58.44, 16.62] }
const RUTTER: Array<[string, string]> = [
  ['sandhamn', 'Västervik'], ['dalaroe', 'Västervik'], ['dalaroe', 'Bråviken'], ['dalaroe', 'Slätbaken'], ['uto', 'Västervik'],
  ['stromkajen', 'Västervik'], ['grisslehamn', 'Västervik'], ['huvudskar', 'Västervik'], ['svenska-hogarna', 'Bråviken'],
]
/** Stockholms hamnar i överlappet: mot ett mål i söder söks de i den södra kartan. */
const I_OVERLAPPET = ['landsort', 'nynashamn', 'trosa', 'ankarudden', 'nattaro']

const SNITT = skarvdata.skarvar[0]!.snitt as Punkt[]
/** Avståndet i meter från en punkt till snittets linje. */
function tillSnittet(x: Punkt): number {
  const [p, q] = SNITT as [Punkt, Punkt], k = Math.cos((x[0] * Math.PI) / 180)
  const t = Math.max(0, Math.min(1, ((x[0] - p[0]) * (q[0] - p[0]) + (x[1] - p[1]) * (q[1] - p[1]) * k * k) / ((q[0] - p[0]) ** 2 + ((q[1] - p[1]) * k) ** 2)))
  return meter(x, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
}
const fel: string[] = []
const lika = (a: Punkt[] | null, b: Punkt[] | null): boolean => !!a && !!b && a.length === b.length && a.every((p, i) => p[0] === b[i]![0] && p[1] === b[i]![1])
/** Svängen i vägens punkt i, i grader: 0 är rakt fram. */
function svang(v: Punkt[], i: number): number {
  const k = Math.cos((v[i]![0] * Math.PI) / 180)
  const a = [v[i]![0] - v[i - 1]![0], (v[i]![1] - v[i - 1]![1]) * k], b = [v[i + 1]![0] - v[i]![0], (v[i + 1]![1] - v[i]![1]) * k]
  const cos = (a[0]! * b[0]! + a[1]! * b[1]!) / (Math.hypot(a[0]!, a[1]!) * Math.hypot(b[0]!, b[1]!))
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI
}
const mercY = (lat: number): number => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
const mercLat = (y: number): number => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI
/** Det ritade strecket för en väg: största avståndet i meter (nord-syd) till den kontrollerade linjen, antal prov på land, och längsta benet. */
function ritat(v: Punkt[]): { avvikM: number; paLand: number; langstM: number } {
  let avvikM = 0, paLand = 0, langstM = 0
  for (let i = 0; i + 1 < v.length; i++) {
    const p = v[i]!, q = v[i + 1]!, m = meter(p, q)
    langstM = Math.max(langstM, m)
    const n = Math.max(2, Math.ceil(m / 25))
    for (let k = 1; k < n; k++) {
      const t = k / n, lng = p[1] + (q[1] - p[1]) * t
      const lat = mercLat(mercY(p[0]) + (mercY(q[0]) - mercY(p[0])) * t)
      avvikM = Math.max(avvikM, Math.abs(lat - (p[0] + (q[0] - p[0]) * t)) * 111_320)
      const tackande = ALLA.filter(s => tacker(s, lat, lng))
      if (tackande.length === 0 || tackande.every(s => s.karta.pointOnLand(lat, lng))) paLand++
    }
  }
  return { avvikM, paLand, langstM }
}
const tid = <T>(gor: () => T): [T, number] => { const s = Date.now(); const svar = gor(); return [svar, Date.now() - s] }

medStrackor(ALLA, () => {
  if (kuststrackor().length !== 2) throw new Error('listan gäller inte')
  for (const [fran, till] of RUTTER) {
    const a = hamn(fran), b = MAL[till]!
    const namn = `${fran} till ${till}`
    const [med, msMed] = tid(() => findSeaPathWithQuality(a[0], a[1], b[0], b[1], { skarvSlutMs: Infinity }))
    const [utan, msUtan] = tid(() => findSeaPathWithQuality(a[0], a[1], b[0], b[1], { utanFardiga: true, skarvSlutMs: Infinity }))
    const [bak] = tid(() => findSeaPathWithQuality(b[0], b[1], a[0], a[1], { skarvSlutMs: Infinity }))
    const [std, msStd] = tid(() => findSeaPathWithQuality(a[0], a[1], b[0], b[1]))
    const v = med.path
    if (!v || med.quality !== 'grid') { fel.push(`${namn}: ingen väg (${med.quality})`); continue }
    if (!lika(v, utan.path)) fel.push(`${namn}: med färdiga ben ${(vagMeter(v) / 1000).toFixed(2)} km, med alla portar sökta ${utan.path ? (vagMeter(utan.path) / 1000).toFixed(2) + ' km' : 'ingen väg'}`)
    if (!lika(v, bak.path ? bak.path.slice().reverse() : null)) fel.push(`${namn}: inte samma väg åt andra hållet`)
    if (!lika(v, std.path)) fel.push(`${namn}: produktionens anrop gav en annan väg (${std.path ? (vagMeter(std.path) / 1000).toFixed(2) + ' km' : 'ingen'})`)
    const land = validatePathLand(v), vatten = vagIRastervatten(v)
    if (!land.ok || land.coverage !== 'full') fel.push(`${namn}: landkontrollen ${JSON.stringify(land)}`)
    if (!vatten.ok) fel.push(`${namn}: rastervatten ${JSON.stringify(vatten)}`)
    const iForbud = v.filter(p => ALLA.some(s => tacker(s, p[0], p[1]) && s.karta.iTilltradesforbud(p[0], p[1])))
    if (iForbud.length > 0) fel.push(`${namn}: ${iForbud.length} punkter i tillträdesförbud`)
    const vidSnittet: string[] = []
    for (let i = 1; i + 1 < v.length; i++) {
      if (tillSnittet(v[i]!) > 30) continue
      const nu = vagMeter(v, i - 1, i + 1)
      let forbi = Infinity
      for (const s of ALLA) {
        if (!tacker(s, v[i - 1]![0], v[i - 1]![1]) || !tacker(s, v[i + 1]![0], v[i + 1]![1])) continue
        const ny = sokSkarvben(s, v[i - 1]!, v[i + 1]!)
        if (ny) forbi = Math.min(forbi, vagMeter(ny))
      }
      vidSnittet.push(`sväng ${svang(v, i).toFixed(2)} grader, förbi punkten ${forbi === Infinity ? 'ingen väg' : (nu - forbi).toFixed(1) + ' m kortare'}`)
      if (forbi < nu - 1) fel.push(`${namn}: punkten ${v[i]} vid snittet är en krok, sökningen går ${(nu - forbi).toFixed(1)} m kortare förbi den`)
    }
    const streck = ritat(v)
    if (streck.paLand > 0) fel.push(`${namn}: det ritade strecket går över land (${streck.paLand} prov)`)
    if (streck.avvikM > 3) fel.push(`${namn}: det ritade strecket ligger ${streck.avvikM.toFixed(1)} m från den kontrollerade linjen`)
    if (streck.langstM > LANGSTA_BEN_M) fel.push(`${namn}: ett ben är ${Math.round(streck.langstM)} m`)
    console.log(`${namn}: ${(vagMeter(v) / 1000).toFixed(2)} km, ${v.length} punkter, punkter på snittet: ${vidSnittet.length ? vidSnittet.join('; ') : 'ingen'}, ritat streck högst ${streck.avvikM.toFixed(2)} m från linjen | med ben ${msMed} ms, alla portar sökta ${msUtan} ms, produktionens anrop ${msStd} ms`)
  }

  console.log('hamnar i överlappet, mot Västervik (söks i den södra kartan):')
  for (const id of I_OVERLAPPET) {
    const a = hamn(id), b = MAL['Västervik']!
    const [r, ms] = tid(() => findSeaPathWithQuality(a[0], a[1], b[0], b[1], { utanFardiga: true }))
    // Samma hamn mot ett mål i Stockholm, som jämförelse: där börjar rutten i hamnens läge.
    const sthlm = findSeaPathWithQuality(a[0], a[1], 58.97059, 18.32525, { utanFardiga: true })
    if (!r.path) { fel.push(`${id} till Västervik: ingen väg (${r.quality})`); continue }
    const d = meter(a, r.path[0]!), dSthlm = sthlm.path ? meter(a, sthlm.path[0]!) : NaN
    if (d > Math.max(1, dSthlm) + 25) fel.push(`${id}: rutten börjar ${d.toFixed(0)} m från hamnens läge i den södra kartan, ${dSthlm.toFixed(0)} m i Stockholms`)
    const land = validatePathLand(r.path), vatten = vagIRastervatten(r.path)
    if (!land.ok || !vatten.ok) fel.push(`${id} till Västervik: ${JSON.stringify(land)} ${JSON.stringify(vatten)}`)
    console.log(`  ${id}: ${(vagMeter(r.path) / 1000).toFixed(2)} km, börjar ${d.toFixed(0)} m från läget (Stockholms karta: ${dSthlm.toFixed(0)} m), ${ms} ms`)
  }

  console.log('spärrar:')
  const a = hamn('dalaroe')
  const [gamleby, msG] = tid(() => findSeaPathWithQuality(a[0], a[1], 57.8311, 16.516))
  if (gamleby.path) fel.push('Dalarö till Gamlebyviken: fick en väg, viken är avskild från havet i kartan')
  if (msG > 20_000) fel.push(`Dalarö till Gamlebyviken: svaret tog ${msG} ms`)
  console.log(`  Dalarö till Gamlebyviken (avskilt vatten): ${gamleby.quality}, ${msG} ms`)
  const [inland, msI] = tid(() => findSeaPathWithQuality(a[0], a[1], 58.4, 16.2))
  if (inland.path) fel.push('Dalarö till en punkt i inlandet: fick en väg')
  console.log(`  Dalarö till en punkt i inlandet: ${inland.quality}, ${msI} ms`)
})

console.log(`minne ${Math.round(process.memoryUsage().rss / 1048576)} MB`)
if (fel.length > 0) { console.error(`\n${fel.length} FEL:\n` + fel.map(f => '  ' + f).join('\n')); process.exit(1) }
console.log('\nALLT HÅLLER')
