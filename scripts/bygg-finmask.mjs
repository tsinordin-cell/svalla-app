#!/usr/bin/env node
/**
 * Bygger src/lib/data/land-finmask.json: var kartan har land inne i rutor som
 * land-raster.json kallar vatten.
 *
 * VARFÖR
 *
 * land-raster.json byggs ur OpenStreetMaps kustlinje i 25 m-rutor. Kartan som
 * Svalla visar ritas ur OpenFreeMaps vattenytor. De två stämmer inte överens
 * överallt. MÄTT 2026-12-26 över hela rastret: 46 722 av 17,2 miljoner
 * vattenrutor (0,27 %) har land enligt kartan, oftast en strandkant på några
 * meter. En rutt som går genom en sådan ruta kan ritas över land på kartan.
 *
 * Att stänga rutorna helt är för grovt. Provat samma dag: då tappar 58 hamnpar
 * sin rutt, 57 av dem till Smådalarö, vars inlopp är 40 till 60 m brett och
 * farbart men har strandkant i nästan varje ruta.
 *
 * Därför delas varje sådan ruta i 5 × 5 delrutor på 5 m. En delruta är spärrad
 * om kartan har land i den eller inom MARGINAL_M meter från den, eller en
 * brygga i den eller inom BRYGGA_MARGINAL_M meter (se scripts/lib/kartvatten.mjs:
 * en brygga får inte korsas, men en båt ska kunna ligga intill den). Vägsökningen
 * (src/lib/landMask.ts) drar aldrig en linje genom en spärrad delruta, och en
 * ruta vars mitt är spärrad räknas som land.
 *
 * VAD SOM RÄKNAS
 *
 * Bara land som ligger i rutor som filen kallar vatten. Land i filens
 * landrutor håller vägsökningen redan en halv ruta ifrån. I rutorna i
 * passagezonerna (passagezoner.json) räknas inte stranden: där är filen satt
 * efter kartan av scripts/oppna-passager-i-raster.mjs och rutten följer en
 * mittlinje. Bryggorna räknas däremot också där, sedan 2026-12-27. Zonerna
 * är satta efter kartans vattenyta, och den går obruten under en brygga.
 * MÄTT den dagen på 1 758 vägar från slumpade startpunkter: två gick över
 * ledverket i Danvikskanalens södra mynning, på väg in till mittlinjen.
 *
 * ORDNING: build-land-raster.mjs, sedan oppna-passager-i-raster.mjs, sedan
 * det här skriptet. Filens huvud bär ett fingeravtryck av rastret och av
 * zonernas rutor (_meta.raster och _meta.zoner). Testet i
 * src/lib/finmask.test.ts räknar om dem och faller om rastret eller zonerna
 * har ändrats utan att det här skriptet har körts om. Utan fingeravtrycket
 * syntes bara den ena riktningen: en ruta som blivit land. En ruta som blivit
 * vatten, till exempel när en passage öppnas, stod då utan mask och ingen
 * märkte det (hittat av en oberoende granskning 2026-12-26).
 *
 * KÖR
 *   node scripts/bygg-finmask.mjs --cache=<mapp>     skriver filen
 *   node scripts/bygg-finmask.mjs --torr             räknar, skriver inget
 *   node scripts/bygg-finmask.mjs --stracka=<id>     en annan kuststräcka än Stockholm
 * Kartrutorna hämtas från tiles.openfreemap.org och sparas i cachemappen.
 * Hela rastret är cirka 16 800 kartrutor. Med fylld cache tar körningen ett
 * par minuter på fyra kärnor.
 */
import { readFileSync, writeFileSync, appendFileSync, mkdtempSync, rmSync } from 'node:fs'
import { fork } from 'node:child_process'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { vattenraster, maskfonster, FORVALD_CACHE, BRYGGA_MARGINAL_M, MASKFONSTER_RUTOR } from './lib/kartvatten.mjs'
import { strackansFiler } from './lib/stracka.mjs'

const ROT = fileURLToPath(new URL('..', import.meta.url))
// Stockholms filer, eller en annan kuststräckas med --stracka=<id> (scripts/lib/stracka.mjs).
const FILER = strackansFiler(ROT)
const UT = FILER.fil('land-finmask.json')
/** Så nära land enligt kartan får en linje gå, i meter. En koordinat med fem decimaler är cirka 1 m grov. */
const MARGINAL_M = 5
const DEL = 5 // delrutor per sida
const FONSTER = MASKFONSTER_RUTOR // samma fönster som strandmasken, se kartvatten.mjs
const PROCESSER = 4

const flagga = namn => process.argv.find(a => a.startsWith(`--${namn}=`))?.slice(namn.length + 3)
const cache = flagga('cache') ?? FORVALD_CACHE
const TORR = process.argv.includes('--torr')

const R = FILER.las('land-raster.json')
const BITS = Buffer.from(R.bits, 'base64')
const land = i => (BITS[i >> 3] & (1 << (i & 7))) !== 0
// En ny sträcka har inga passagezoner förrän en passage har öppnats i den.
const zon = FILER.las('passagezoner.json', { land: [], vatten: [] })
const ZON = new Set([...zon.land, ...zon.vatten])
const { s: S, w: W } = R.bbox

/** Ett fönsters rutor med land enligt kartan: [[ruta, mask], …] och kartans datum. */
async function fonster(r0, c0) {
  const { r1, c1, utsnitt } = maskfonster(R, r0, c0)
  let vatten = false
  for (let r = r0; r < r1 && !vatten; r++) for (let c = c0; c < c1; c++) if (!land(r * R.cols + c)) { vatten = true; break }
  if (!vatten) return { rader: [], karta: null }
  const m = await vattenraster(utsnitt, cache)
  const { B, H } = m
  // Vilken rutkolumn och rutrad hör varje meterruta till?
  const kol = new Int32Array(B), rad = new Int32Array(H)
  for (let k = 0; k < B; k++) kol[k] = Math.floor((m.tillLatLng(k + 0.5, 0)[1] - W) / R.cellLng)
  for (let y = 0; y < H; y++) rad[y] = Math.floor((m.tillLatLng(0, y + 0.5)[0] - S) / R.cellLat)
  // Summatabeller över "land enligt kartan i en ruta som filen kallar vatten",
  // en för strand och en för bryggor: de har olika marginal (se kartvatten.mjs).
  const sum = new Int32Array((B + 1) * (H + 1)), sumB = new Int32Array((B + 1) * (H + 1))
  for (let y = 0; y < H; y++) {
    const r = rad[y], inomR = r >= 0 && r < R.rows
    let radsumma = 0, radsummaB = 0
    for (let k = 0; k < B; k++) {
      const c = kol[k]
      // vatten är kartans vattenyta, också under en brygga. Bryggorna står i ett eget rutnät.
      if ((!m.vatten[y * B + k] || m.brygga[y * B + k]) && inomR && c >= 0 && c < R.cols && !land(r * R.cols + c)) {
        if (m.brygga[y * B + k]) radsummaB++
        else radsumma++
      }
      sum[(y + 1) * (B + 1) + k + 1] = sum[y * (B + 1) + k + 1] + radsumma
      sumB[(y + 1) * (B + 1) + k + 1] = sumB[y * (B + 1) + k + 1] + radsummaB
    }
  }
  const antalI = (tab, ka, ya, kb, yb) => { // antal i [ka, kb) × [ya, yb)
    ka = Math.max(0, ka); ya = Math.max(0, ya); kb = Math.min(B, kb); yb = Math.min(H, yb)
    if (ka >= kb || ya >= yb) return 0
    return tab[yb * (B + 1) + kb] - tab[ya * (B + 1) + kb] - tab[yb * (B + 1) + ka] + tab[ya * (B + 1) + ka]
  }
  const strandI = (ka, ya, kb, yb) => antalI(sum, ka, ya, kb, yb)
  const bryggaI = (ka, ya, kb, yb) => antalI(sumB, ka, ya, kb, yb)
  /** Land eller brygga i rutan eller inom respektive marginal från den. */
  const hinderI = (medStrand, ka, ya, kb, yb, m5 = 0, m2 = 0) =>
    (medStrand ? strandI(ka - m5, ya - m5, kb + m5, yb + m5) : 0) + bryggaI(ka - m2, ya - m2, kb + m2, yb + m2)
  // Första och sista meterruta för varje rutkolumn och rutrad i fönstret.
  const kFran = new Map(), kTill = new Map(), yFran = new Map(), yTill = new Map()
  for (let k = 0; k < B; k++) { if (!kFran.has(kol[k])) kFran.set(kol[k], k); kTill.set(kol[k], k + 1) }
  for (let y = 0; y < H; y++) { if (!yFran.has(rad[y])) yFran.set(rad[y], y); yTill.set(rad[y], y + 1) }
  const rader = []
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
    const i = r * R.cols + c
    if (land(i)) continue
    // I en passagezon räknas bara bryggorna, se VAD SOM RÄKNAS i filhuvudet.
    const iZon = ZON.has(i)
    const landI = (...a) => hinderI(!iZon, ...a)
    const ka = kFran.get(c), kb = kTill.get(c), ya = yFran.get(r), yb = yTill.get(r)
    if (ka === undefined || ya === undefined) throw new Error(`rutan ${i} saknas i kartfönstret`)
    if (landI(ka, ya, kb, yb, MARGINAL_M, BRYGGA_MARGINAL_M) === 0) continue
    let mask = 0
    for (let dr = 0; dr < DEL; dr++) for (let dk = 0; dk < DEL; dk++) {
      // Delruta dr räknas från söder, och rad 0 i kartfönstret är längst i norr.
      const xa = Math.floor(ka + (dk * (kb - ka)) / DEL), xb = Math.ceil(ka + ((dk + 1) * (kb - ka)) / DEL)
      const ja = Math.floor(yb - ((dr + 1) * (yb - ya)) / DEL), jb = Math.ceil(yb - (dr * (yb - ya)) / DEL)
      if (landI(xa, ja, xb, jb, MARGINAL_M, BRYGGA_MARGINAL_M) > 0) mask |= 1 << (dr * DEL + dk)
    }
    if (mask) rader.push([i, mask, landI(ka, ya, kb, yb) > 0 ? 1 : 0, bryggaI(ka, ya, kb, yb) > 0 ? 1 : 0, iZon ? 1 : 0])
  }
  return { rader, karta: m.karta }
}

const alla = []
for (let r0 = 0; r0 < R.rows; r0 += FONSTER) for (let c0 = 0; c0 < R.cols; c0 += FONSTER) alla.push([r0, c0])

if (process.env.FINMASK_BARN) {
  // Barnprocess: var fjärde fönster, en rad per fönster till en egen fil.
  const [nr, fil] = process.env.FINMASK_BARN.split('|')
  for (let q = Number(nr); q < alla.length; q += PROCESSER) {
    let svar
    for (let forsok = 0; ; forsok++) {
      try { svar = await fonster(...alla[q]); break } catch (e) {
        if (forsok >= 4) throw e
        await new Promise(f => setTimeout(f, 3000 * (forsok + 1)))
      }
    }
    appendFileSync(fil, JSON.stringify(svar) + '\n')
  }
  process.exit(0)
}

const mapp = mkdtempSync(join(tmpdir(), 'finmask-'))
try {
  await Promise.all(Array.from({ length: PROCESSER }, (_, nr) => new Promise((klar, fel) => {
    const barn = fork(fileURLToPath(import.meta.url), [`--cache=${cache}`, ...FILER.flagga], {
      env: { ...process.env, FINMASK_BARN: `${nr}|${join(mapp, `del-${nr}.jsonl`)}` },
    })
    barn.on('exit', kod => (kod === 0 ? klar() : fel(new Error(`delprocess ${nr} slutade med kod ${kod}`))))
  })))
  const rader = [], kartor = new Set()
  let fonsterKlara = 0
  for (let nr = 0; nr < PROCESSER; nr++) {
    for (const rad of readFileSync(join(mapp, `del-${nr}.jsonl`), 'utf8').split('\n')) {
      if (!rad) continue
      const d = JSON.parse(rad)
      fonsterKlara++
      if (d.karta) kartor.add(d.karta)
      rader.push(...d.rader)
    }
  }
  if (fonsterKlara !== alla.length) throw new Error(`bara ${fonsterKlara} av ${alla.length} fönster blev klara`)
  if (kartor.size !== 1) throw new Error(`kartrutorna kommer från ${kartor.size} olika kartdatum: ${[...kartor].join(', ')}`)
  rader.sort((a, b) => a[0] - b[0])
  const MITT = 1 << (2 * DEL + 2)
  const data = new Uint32Array(rader.length * 2)
  rader.forEach(([i, mask], n) => { data[n * 2] = i; data[n * 2 + 1] = mask })
  // medLand: rutor med land eller brygga i sig (namnet rutorMedLand är kvar sedan bryggorna kom till).
  const medLand = rader.filter(r => r[2]).length, medBrygga = rader.filter(r => r[3]).length, stangda = rader.filter(r => r[1] & MITT).length
  const iZoner = rader.filter(r => r[4]).length, stangdaIZoner = rader.filter(r => r[4] && r[1] & MITT).length
  const fil = {
    _meta: {
      vad: 'Delrutor (5 × 5 per ruta, 5 m) där kartan har land i eller nära en ruta som land-raster.json kallar vatten. Byggs av scripts/bygg-finmask.mjs. Redigera inte för hand.',
      format: 'data är base64 av 32-bitars tal, lägsta byten först, i par: rutans nummer (rad * kolumner + kolumn) och en mask. Bit dr * 5 + dk i masken är delrutan i rad dr räknat från söder och kolumn dk räknat från väster.',
      karta: [...kartor][0],
      raster: createHash('sha256').update(R.bits).digest('hex').slice(0, 16),
      zoner: createHash('sha256').update([...ZON].sort((a, b) => a - b).join(',')).digest('hex').slice(0, 16),
      marginalM: MARGINAL_M,
      bryggaMarginalM: BRYGGA_MARGINAL_M,
      rutor: rader.length,
      rutorMedLand: medLand,
      rutorMedBrygga: medBrygga,
      rutorMedSparradMitt: stangda,
      rutorIPassagezoner: iZoner,
      rutorIPassagezonerMedSparradMitt: stangdaIZoner,
    },
    rows: R.rows,
    cols: R.cols,
    data: Buffer.from(data.buffer).toString('base64'),
  }
  console.log(`karta ${fil._meta.karta}: ${rader.length} rutor har spärrade delrutor, ${medLand} av dem har land eller brygga i sig (${medBrygga} brygga), ${stangda} har spärrad mitt och räknas som land`)
  console.log(`i passagezonerna: ${iZoner} rutor har en brygga i sig eller inom ${BRYGGA_MARGINAL_M} m, ${stangdaIZoner} av dem har spärrad mitt`)
  if (TORR) console.log("TORRKÖRNING: ingenting skrivet.")
  else { writeFileSync(UT, JSON.stringify(fil) + '\n'); console.log(`skrev ${UT}`) }
} finally {
  rmSync(mapp, { recursive: true, force: true })
}
