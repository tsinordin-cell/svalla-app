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
 * om kartan har land i den eller inom MARGINAL_M meter från den. Vägsökningen
 * (src/lib/landMask.ts) drar aldrig en linje genom en spärrad delruta, och en
 * ruta vars mitt är spärrad räknas som land.
 *
 * VAD SOM RÄKNAS
 *
 * Bara land som ligger i rutor som filen kallar vatten. Land i filens
 * landrutor håller vägsökningen redan en halv ruta ifrån. Rutorna i
 * passagezonerna (passagezoner.json) hoppas över: där är filen satt efter
 * kartan av scripts/oppna-passager-i-raster.mjs och rutten följer en mittlinje.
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
import { vattenraster, FORVALD_CACHE } from './lib/kartvatten.mjs'

const ROT = fileURLToPath(new URL('..', import.meta.url))
const UT = join(ROT, 'src/lib/data/land-finmask.json')
/** Så nära land enligt kartan får en linje gå, i meter. En koordinat med fem decimaler är cirka 1 m grov. */
const MARGINAL_M = 5
const DEL = 5 // delrutor per sida
const FONSTER = 88 // rutor per sida i ett fönster, cirka 2,2 km
const PROCESSER = 4

const flagga = namn => process.argv.find(a => a.startsWith(`--${namn}=`))?.slice(namn.length + 3)
const cache = flagga('cache') ?? FORVALD_CACHE
const TORR = process.argv.includes('--torr')

const R = JSON.parse(readFileSync(join(ROT, 'src/lib/data/land-raster.json'), 'utf8'))
const BITS = Buffer.from(R.bits, 'base64')
const land = i => (BITS[i >> 3] & (1 << (i & 7))) !== 0
const zon = JSON.parse(readFileSync(join(ROT, 'src/lib/data/passagezoner.json'), 'utf8'))
const ZON = new Set([...zon.land, ...zon.vatten])
const { s: S, w: W } = R.bbox

/** Ett fönsters rutor med land enligt kartan: [[ruta, mask], …] och kartans datum. */
async function fonster(r0, c0) {
  const r1 = Math.min(R.rows, r0 + FONSTER), c1 = Math.min(R.cols, c0 + FONSTER)
  let vatten = false
  for (let r = r0; r < r1 && !vatten; r++) for (let c = c0; c < c1; c++) if (!land(r * R.cols + c)) { vatten = true; break }
  if (!vatten) return { rader: [], karta: null }
  // En ruta extra åt varje håll: marginalen når in i grannrutorna.
  const m = await vattenraster({
    s: S + (r0 - 1) * R.cellLat, n: S + (r1 + 1) * R.cellLat,
    w: W + (c0 - 1) * R.cellLng, e: W + (c1 + 1) * R.cellLng,
  }, cache)
  const { B, H } = m
  // Vilken rutkolumn och rutrad hör varje meterruta till?
  const kol = new Int32Array(B), rad = new Int32Array(H)
  for (let k = 0; k < B; k++) kol[k] = Math.floor((m.tillLatLng(k + 0.5, 0)[1] - W) / R.cellLng)
  for (let y = 0; y < H; y++) rad[y] = Math.floor((m.tillLatLng(0, y + 0.5)[0] - S) / R.cellLat)
  // Summatabell över "land enligt kartan i en ruta som filen kallar vatten".
  const sum = new Int32Array((B + 1) * (H + 1))
  for (let y = 0; y < H; y++) {
    const r = rad[y], inomR = r >= 0 && r < R.rows
    let radsumma = 0
    for (let k = 0; k < B; k++) {
      const c = kol[k]
      if (!m.vatten[y * B + k] && inomR && c >= 0 && c < R.cols && !land(r * R.cols + c)) radsumma++
      sum[(y + 1) * (B + 1) + k + 1] = sum[y * (B + 1) + k + 1] + radsumma
    }
  }
  const landI = (ka, ya, kb, yb) => { // antal i [ka, kb) × [ya, yb)
    ka = Math.max(0, ka); ya = Math.max(0, ya); kb = Math.min(B, kb); yb = Math.min(H, yb)
    if (ka >= kb || ya >= yb) return 0
    return sum[yb * (B + 1) + kb] - sum[ya * (B + 1) + kb] - sum[yb * (B + 1) + ka] + sum[ya * (B + 1) + ka]
  }
  // Första och sista meterruta för varje rutkolumn och rutrad i fönstret.
  const kFran = new Map(), kTill = new Map(), yFran = new Map(), yTill = new Map()
  for (let k = 0; k < B; k++) { if (!kFran.has(kol[k])) kFran.set(kol[k], k); kTill.set(kol[k], k + 1) }
  for (let y = 0; y < H; y++) { if (!yFran.has(rad[y])) yFran.set(rad[y], y); yTill.set(rad[y], y + 1) }
  const rader = []
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
    const i = r * R.cols + c
    if (land(i) || ZON.has(i)) continue
    const ka = kFran.get(c), kb = kTill.get(c), ya = yFran.get(r), yb = yTill.get(r)
    if (ka === undefined || ya === undefined) throw new Error(`rutan ${i} saknas i kartfönstret`)
    if (landI(ka - MARGINAL_M, ya - MARGINAL_M, kb + MARGINAL_M, yb + MARGINAL_M) === 0) continue
    let mask = 0
    for (let dr = 0; dr < DEL; dr++) for (let dk = 0; dk < DEL; dk++) {
      // Delruta dr räknas från söder, och rad 0 i kartfönstret är längst i norr.
      const xa = Math.floor(ka + (dk * (kb - ka)) / DEL), xb = Math.ceil(ka + ((dk + 1) * (kb - ka)) / DEL)
      const ja = Math.floor(yb - ((dr + 1) * (yb - ya)) / DEL), jb = Math.ceil(yb - (dr * (yb - ya)) / DEL)
      if (landI(xa - MARGINAL_M, ja - MARGINAL_M, xb + MARGINAL_M, jb + MARGINAL_M) > 0) mask |= 1 << (dr * DEL + dk)
    }
    if (mask) rader.push([i, mask, landI(ka, ya, kb, yb) > 0 ? 1 : 0])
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
    const barn = fork(fileURLToPath(import.meta.url), [`--cache=${cache}`], {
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
  const medLand = rader.filter(r => r[2]).length, stangda = rader.filter(r => r[1] & MITT).length
  const fil = {
    _meta: {
      vad: 'Delrutor (5 × 5 per ruta, 5 m) där kartan har land i eller nära en ruta som land-raster.json kallar vatten. Byggs av scripts/bygg-finmask.mjs. Redigera inte för hand.',
      format: 'data är base64 av 32-bitars tal, lägsta byten först, i par: rutans nummer (rad * kolumner + kolumn) och en mask. Bit dr * 5 + dk i masken är delrutan i rad dr räknat från söder och kolumn dk räknat från väster.',
      karta: [...kartor][0],
      raster: createHash('sha256').update(R.bits).digest('hex').slice(0, 16),
      zoner: createHash('sha256').update([...ZON].sort((a, b) => a - b).join(',')).digest('hex').slice(0, 16),
      marginalM: MARGINAL_M,
      rutor: rader.length,
      rutorMedLand: medLand,
      rutorMedSparradMitt: stangda,
    },
    rows: R.rows,
    cols: R.cols,
    data: Buffer.from(data.buffer).toString('base64'),
  }
  console.log(`karta ${fil._meta.karta}: ${rader.length} rutor har spärrade delrutor, ${medLand} av dem har land i sig, ${stangda} har spärrad mitt och räknas som land`)
  if (TORR) console.log('TORRKÖRNING: ingenting skrivet.')
  else { writeFileSync(UT, JSON.stringify(fil) + '\n'); console.log(`skrev ${UT}`) }
} finally {
  rmSync(mapp, { recursive: true, force: true })
}
