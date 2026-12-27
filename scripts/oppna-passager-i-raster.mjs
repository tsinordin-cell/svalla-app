/**
 * oppna-passager-i-raster.mjs: gör de trånga sunden i farbara-passager.json
 * farbara för ruttmotorn, utan att bygga om rastret.
 *
 * NAMNET är kvar från när skriptet öppnade ett band av rutor längs varje
 * sund (CLAUDE.md p35 pekar hit). Sedan 2026-12-26 gör det tre saker:
 *
 *   1. Provar varje passages mittlinje mot kartans vattenytor, var halv
 *      meter. En linje som går över land, eller närmare land än FRITT_MIN_M,
 *      stoppar allt.
 *   2. Sätter rutorna i passagezonen (inom ZON_M från en mittlinje) efter
 *      kartan: land om någon del av rutan är land, annars vatten. Rutor som
 *      var vatten trots land STÄNGS. Rutor som var land fast hela rutan är
 *      vatten öppnas, för de spärrar annars vattnet intill sundet.
 *   3. Skriver facit till src/lib/data/passagezoner.json: kartans datum,
 *      varje mittlinjes fingeravtryck och mått, och zonens rutor. Testet
 *      src/lib/passagezoner.test.ts håller rastret och mittlinjerna mot
 *      facit i varje bygge.
 *
 * VARFÖR (2026-12-26, Tom: ingen rutt får gå över land). Förut öppnades ett
 * band av rutor längs mittlinjen, breddM brett. Rutorna är 25 m och sunden
 * runt 20, så bandet målade vatten över stränderna, och ruttmotorn gick i de
 * rutorna som i öppet vatten. MÄTT samma dag: 139 färdigräknade rutter (110
 * som lämnas ut) hade landsträckor på upp till 222 m i fyra passager. I
 * Baggensstäket och Stäketsundet låg dessutom själva mittlinjen på land, 200
 * och 120 m i rad, så bandet öppnades över fast mark. I Skurusundet låg
 * linjen rätt, men bandet tog med en udde och sju rutter gick över den.
 *
 * SÅ FUNGERAR DET NU. Rastret säger vatten bara där hela rutan är vatten.
 * Genom ett sund som är trängre än så följer rutten sundets mittlinje punkt
 * för punkt, och bara den: se RÄLSEN i src/lib/landMask.ts. Mittlinjen är
 * alltså det enda som bär en rutt genom sundet, och det är därför den provas
 * här mot kartan.
 *
 * EN NY PASSAGE
 *   1. Någon som känner vattnen bekräftar den. Källan står i kalla-fältet.
 *   2. Mittlinjen räknas med scripts/mittlinje-ur-kartan.mjs och läggs i
 *      farbara-passager.json. Ändarna ska ligga i öppet vatten.
 *   3. Kör det här skriptet, sedan testerna.
 *
 * Kartan säger var det är land och vatten. Den säger ingenting om djup,
 * grund eller farled. Se scripts/lib/kartvatten.mjs.
 *
 * IDEMPOTENT. Andra körningen ändrar noll rutor och skriver samma facit.
 *
 * KÖR
 *   node scripts/oppna-passager-i-raster.mjs           # skriver
 *   node scripts/oppna-passager-i-raster.mjs --torr    # visar bara, skriver inte
 *   Tillval: --cache=<mapp>
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { vattenraster, avstandTillLand, avstandVid, matLinje, FORVALD_CACHE } from './lib/kartvatten.mjs'

const TORR = process.argv.includes('--torr')
const CACHE = process.argv.find(a => a.startsWith('--cache='))?.slice(8) ?? FORVALD_CACHE
const RASTER = 'src/lib/data/land-raster.json'
const PASSAGER = 'src/lib/data/farbara-passager.json'
const FACIT = 'src/lib/data/passagezoner.json'

/** Passagezonen: rutor med någon del inom så här många meter från en mittlinje. */
const ZON_M = 200
/** Så nära land får en mittlinje gå enligt kartan. landMask.ts räknar en punkt inom 2 m från linjen som vatten. */
const FRITT_MIN_M = 5
/** Så många meter runt rutan som räknas med när kartan frågas om land. */
const KANT_M = 1

const raster = JSON.parse(fs.readFileSync(RASTER, 'utf8'))
const { bbox: BB, rows: ROWS, cols: COLS, cellLat: CELL_LAT, cellLng: CELL_LNG } = raster
const bits = Buffer.from(raster.bits, 'base64')
const arLand = i => (bits[i >> 3] & (1 << (i & 7))) !== 0

const passager = JSON.parse(fs.readFileSync(PASSAGER, 'utf8')).passager

/** Fingeravtrycket som testet räknar om: samma text, samma ordning. */
const avtryck = mittlinje => createHash('sha256').update(JSON.stringify(mittlinje)).digest('hex').slice(0, 16)

const medLand = new Set()   // zonens rutor som har land enligt kartan
const helVatten = new Set() // zonens rutor som är vatten i sin helhet enligt kartan
const stangs = new Set()    // rutor med land som är vatten i rastret
const oppnas = new Set()    // rutor som är helt vatten men land i rastret
const facitPassager = []
let karta = ''
let fel = 0

for (const p of passager) {
  // Rutan runt mittlinjen, med zonen och en rastercell till.
  const lat = p.mittlinje.map(q => q[0]), lng = p.mittlinje.map(q => q[1])
  const dLat = (ZON_M + 40) / 111_320
  const dLng = (ZON_M + 40) / (111_320 * Math.cos((lat[0] * Math.PI) / 180))
  const nat = await vattenraster({
    s: Math.min(...lat) - dLat, n: Math.max(...lat) + dLat,
    w: Math.min(...lng) - dLng, e: Math.max(...lng) + dLng,
  }, CACHE)
  if (karta && karta !== nat.karta) throw new Error('kartan bytte datum under körningen, kör om')
  karta = nat.karta
  const d = avstandTillLand(nat)

  // 1. Mittlinjen mot kartan.
  const linje = p.mittlinje.map(([la, ln]) => nat.tillRuta(la, ln))
  const m = matLinje(nat, d, linje)
  const andar = [linje[0], linje[linje.length - 1]].map(q => avstandVid(nat, d, q[0], q[1]))
  const ok = m.land === 0 && m.frittM >= FRITT_MIN_M
  console.log(`${p.namn}: ${Math.round(m.langdM)} m, trängst ${m.frittM.toFixed(1)} m till land, ändarna ${andar.map(a => a.toFixed(1)).join(' och ')} m` +
    (ok ? '' : `  FEL: ${m.land} prov på land, längst ${m.langstLandM} m i rad, vid [${m.frittVid.map(v => v.toFixed(5)).join(', ')}]`))
  if (!ok) fel++
  facitPassager.push({
    namn: p.namn, avtryck: avtryck(p.mittlinje),
    langdM: Math.round(m.langdM), frittM: Number(m.frittM.toFixed(1)),
  })

  // 2. Zonens rutor. Avståndet från linjen till varje ruta i kartans rutnät
  //    räknas med samma avståndsräkning som mot land, fast från linjen.
  const franLinje = avstandTillLand({ B: nat.B, H: nat.H, vatten: linjemask(nat, linje) })
  const r0 = Math.floor((Math.min(...lat) - dLat - BB.s) / CELL_LAT), r1 = Math.floor((Math.max(...lat) + dLat - BB.s) / CELL_LAT)
  const c0 = Math.floor((Math.min(...lng) - dLng - BB.w) / CELL_LNG), c1 = Math.floor((Math.max(...lng) + dLng - BB.w) / CELL_LNG)
  let iZon = 0, land = 0, stangda = 0, oppnade = 0
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) continue
    // Rutans hörn i kartans rutnät. Rad 0 är i norr, så norra kanten har lägst rad.
    const [ka, rb] = nat.tillRuta(BB.s + r * CELL_LAT, BB.w + c * CELL_LNG)
    const [kb, ra] = nat.tillRuta(BB.s + (r + 1) * CELL_LAT, BB.w + (c + 1) * CELL_LNG)
    // Rutan räknas med KANT_M meter runt om. Kartans rutnät är en meter grovt,
    // och en strand som ligger precis i rutans kant får inte hamna utanför.
    // Felet går då åt landhållet: en ruta kan bli land i onödan, aldrig vatten.
    const x0 = Math.floor(ka) - KANT_M, x1 = Math.ceil(kb) - 1 + KANT_M, y0 = Math.floor(ra) - KANT_M, y1 = Math.ceil(rb) - 1 + KANT_M
    if (x0 < 0 || y0 < 0 || x1 >= nat.B || y1 >= nat.H) continue // rutan ligger inte helt i kartans rutnät
    let nara = false, harLand = false
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const j = y * nat.B + x
      if (franLinje[j] <= ZON_M) nara = true
      if (!nat.vatten[j]) harLand = true
    }
    if (!nara) continue
    iZon++
    const i = r * COLS + c
    if (harLand) {
      land++
      medLand.add(i)
      if (!arLand(i)) { stangs.add(i); stangda++ }
    } else {
      helVatten.add(i)
      if (arLand(i)) { oppnas.add(i); oppnade++ }
    }
  }
  console.log(`  zonen: ${iZon} rutor, ${land} med land enligt kartan. ${stangda} var vatten i rastret och stängs, ${oppnade} var land fast hela rutan är vatten och öppnas`)
}
// En ruta i två zoner bedöms i båda mot samma karta. Zonerna ritas i var sitt
// enmetersnät, så svaren kan skilja sig för en ruta precis på gränsen. Gör de
// det avbryts skriptet här, innan något skrivs.
for (const i of medLand) if (helVatten.has(i)) throw new Error(`ruta ${i} är både land och vatten: två zoner säger emot varandra`)

/** En mask där linjens rutor är "land" (0) och allt annat "vatten" (1), så att avstandTillLand ger avståndet till linjen. */
function linjemask(nat, linje) {
  const mask = new Uint8Array(nat.B * nat.H).fill(1)
  for (let i = 0; i + 1 < linje.length; i++) {
    const [k1, r1] = linje[i], [k2, r2] = linje[i + 1]
    const n = Math.max(1, Math.ceil(Math.hypot(k2 - k1, r2 - r1) * 2))
    for (let j = 0; j <= n; j++) {
      const k = Math.floor(k1 + ((k2 - k1) * j) / n), r = Math.floor(r1 + ((r2 - r1) * j) / n)
      if (k >= 0 && r >= 0 && k < nat.B && r < nat.H) mask[r * nat.B + k] = 0
    }
  }
  return mask
}

// 3. Varje mittlinje ska börja och sluta i en ruta som är vatten när stängningen
//    är gjord. Annars når rälsen inte ut i öppet vatten och sundet går inte att
//    komma in i eller ut ur.
for (const p of passager) {
  for (const [vilken, [la, ln]] of [['börjar', p.mittlinje[0]], ['slutar', p.mittlinje[p.mittlinje.length - 1]]]) {
    const i = Math.floor((la - BB.s) / CELL_LAT) * COLS + Math.floor((ln - BB.w) / CELL_LNG)
    if (medLand.has(i) || (arLand(i) && !oppnas.has(i))) {
      console.error(`${p.namn}: mittlinjen ${vilken} i en ruta som inte är helt vatten. Förläng den ut i öppet vatten.`)
      fel++
    }
  }
}

console.log(`\nkarta ${karta}: ${medLand.size + helVatten.size} rutor i zonerna, ${medLand.size} har land. ${stangs.size} stängs, ${oppnas.size} öppnas`)
if (fel) { console.error(`${fel} fel i mittlinjerna mot kartan. Ingenting skrivet.`); process.exit(1) }
if (stangs.size + oppnas.size > 5000) { console.error('AVBRYTER: orimligt många rutor att ändra för några sund.'); process.exit(1) }
if (TORR) { console.log('TORRKÖRNING: ingenting skrivet.'); process.exit(0) }

// Rastret bär en anteckning om att zonerna är hållna mot kartan, så att den som
// läser filen ser varifrån rutorna runt sunden kommer.
const anteckning = `Rutor inom ${ZON_M} m från en farbar passage är satta efter kartan ${karta} av scripts/oppna-passager-i-raster.mjs: land om någon del av rutan är land.`
if (stangs.size || oppnas.size || raster._meta?.passagezoner !== anteckning) {
  for (const i of stangs) bits[i >> 3] |= 1 << (i & 7)
  for (const i of oppnas) bits[i >> 3] &= ~(1 << (i & 7))
  fs.writeFileSync(RASTER, JSON.stringify({ ...raster, _meta: { ...raster._meta, passagezoner: anteckning }, bits: bits.toString('base64') }))
  console.log('skrivet:', RASTER)
}
const facit = {
  _kommentar: 'Facit för de trånga sunden, skrivet av scripts/oppna-passager-i-raster.mjs. Rätta aldrig för hand: kör skriptet. ' +
    'land och vatten är rutorna i passagezonerna (inom zonM meter från en mittlinje): land har land enligt kartan i rutan eller inom kantM meter från den, vatten har det inte. ' +
    'Så ska de också stå i land-raster.json. Rutans nummer är rad * kolumner + kolumn. ' +
    'avtryck är mittlinjens fingeravtryck när den provades mot kartan, frittM det minsta avståndet till land längs den. ' +
    'Testet src/lib/passagezoner.test.ts håller filerna mot varandra.',
  karta, zonM: ZON_M, frittMinM: FRITT_MIN_M, kantM: KANT_M,
  passager: facitPassager,
  land: [...medLand].sort((a, b) => a - b),
  vatten: [...helVatten].sort((a, b) => a - b),
}
const text = JSON.stringify(facit, null, 1).replace(/\n\s+(\d+,?)(?=\n)/g, ' $1').replace(/\[ (\d)/g, '[$1') + '\n'
if (!fs.existsSync(FACIT) || fs.readFileSync(FACIT, 'utf8') !== text) {
  fs.writeFileSync(FACIT, text)
  console.log('skrivet:', FACIT)
} else console.log('facit oförändrat:', FACIT)
