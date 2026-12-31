#!/usr/bin/env node
/**
 * Bygger landrastret för en ny kuststräcka: src/lib/data/strackor/<id>/land-raster.json
 * (2026-12-31).
 *
 * VARFÖR
 *
 * Svalla ska täcka hela Sveriges kust. Varje kuststräcka har sin egen karta
 * (skapaLandmask i src/lib/landMask.ts) med rutor som är 25 m åt båda håll på
 * sträckans egen breddgrad. Stockholms raster byggdes ur OpenStreetMaps
 * kustlinje och rättades sedan mot kartan i flera steg. En ny sträcka byggs
 * direkt ur kartan som Svalla visar, så att rastret och kartan är överens
 * från början.
 *
 * REGELN
 *
 * En ruta är vatten bara om varje meter av den, och en meter runt om, är hav
 * i kartan. Allt annat är land: strand, ö, kobbe, insjö, å och hamnbassäng.
 * Det är samma regel som Stockholms raster (en ruta är land om någon del av
 * den är land) och samma som scripts/utoka-raster-osterut.mjs använde.
 *
 * Bara hav, inte insjöar: annars kan en punkt nära kusten flyttas till en
 * insjö innanför. Stockholms raster har av samma skäl bara Saltsjön och
 * Mälaren. Ett sund som är smalare än två rutor blir land med den här regeln.
 * Det är avsikten: ett sådant sund öppnas för sig, med mittlinje och belägg
 * (docs/ARBETSREGLER.md, "Ny hamn, rutt eller passage").
 *
 * EFTERÅT, i den här ordningen, med samma --id:
 *   node scripts/bygg-finmask.mjs --stracka=<id>          bryggor och strand inom 5 m
 *   node scripts/bygg-tilltradesforbud.mjs --stracka=<id> fågel- och sälskydd
 *   node scripts/bygg-strandmask.mjs --stracka=<id>       när hamnarnas lägen finns
 *
 * KÖR
 *   node scripts/bygg-stracka-raster.mjs --id=<id> --s= --w= --n= --e= [--cache=<mapp>] [--ut=<mapp>] [--torr]
 * --ut skriver filen i en annan mapp, för provkörningar.
 * Kartrutorna hämtas från tiles.openfreemap.org och sparas i cachemappen.
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { vattenraster, FORVALD_CACHE } from './lib/kartvatten.mjs'

const ROT = fileURLToPath(new URL('..', import.meta.url))
const RUTA_M = 25
const KANT_M = 1
/** Blockens storlek i rutor. 88 x 440 rutor är 2,2 x 11 km, cirka 24 miljoner meterrutor i minnet. */
const BLOCK_R = 88, BLOCK_K = 440
const PROCESSER = 3

const flagga = namn => process.argv.find(a => a.startsWith(`--${namn}=`))?.slice(namn.length + 3)

// ── Barnprocess: räknar de block den får och svarar med landrutorna ──────────
if (process.send) {
  process.on('message', async ({ R, block, cache }) => {
    try {
      for (const [r0, c0] of block) {
        const r1 = Math.min(R.rows, r0 + BLOCK_R), c1 = Math.min(R.cols, c0 + BLOCK_K)
        const nat = await vattenraster({
          s: R.bbox.s + r0 * R.cellLat - 0.0005, n: R.bbox.s + r1 * R.cellLat + 0.0005,
          w: R.bbox.w + c0 * R.cellLng - 0.001, e: R.bbox.w + c1 * R.cellLng + 0.001,
        }, cache, { hav: true })
        const land = []
        let insjo = 0
        for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
          const [ka, rb] = nat.tillRuta(R.bbox.s + r * R.cellLat, R.bbox.w + c * R.cellLng)
          const [kb, ra] = nat.tillRuta(R.bbox.s + (r + 1) * R.cellLat, R.bbox.w + (c + 1) * R.cellLng)
          const x0 = Math.floor(ka) - KANT_M, x1 = Math.ceil(kb) - 1 + KANT_M, y0 = Math.floor(ra) - KANT_M, y1 = Math.ceil(rb) - 1 + KANT_M
          if (x0 < 0 || y0 < 0 || x1 >= nat.B || y1 >= nat.H) throw new Error(`blocket täcker inte rutan ${r},${c}`)
          // hav: varje meter är hav. vatten: varje meter är vatten av något slag (insjö, å, hamnbassäng eller hav).
          let hav = true, vatten = true
          for (let y = y0; y <= y1 && vatten; y++) for (let x = x0; x <= x1; x++) {
            if (!nat.hav[y * nat.B + x]) hav = false
            if (!nat.vatten[y * nat.B + x]) { vatten = false; break }
          }
          if (!hav) { land.push(r * R.cols + c); if (vatten) insjo++ }
        }
        process.send({ r0, c0, land, insjo, karta: nat.karta })
      }
      process.send({ klar: true })
    } catch (e) {
      process.send({ fel: String(e?.stack ?? e) })
    }
  })
} else {
  const id = flagga('id')
  const [s, w, n, e] = ['s', 'w', 'n', 'e'].map(k => Number(flagga(k)))
  if (!id || !/^[a-z0-9-]+$/.test(id) || ![s, w, n, e].every(Number.isFinite) || !(n > s) || !(e > w)) {
    console.error('kör: node scripts/bygg-stracka-raster.mjs --id=<id> --s= --w= --n= --e= [--cache=] [--torr]')
    process.exit(1)
  }
  const cache = flagga('cache') ?? FORVALD_CACHE
  const TORR = process.argv.includes('--torr')

  // Rutan är 25 m på sträckans mittbreddgrad. Norra och östra kanten rundas uppåt till hela rutor.
  const cellLat = RUTA_M / 111_320
  const mitt = (s + n) / 2
  const cellLng = RUTA_M / (111_320 * Math.cos((mitt * Math.PI) / 180))
  const rows = Math.ceil((n - s) / cellLat), cols = Math.ceil((e - w) / cellLng)
  const R = { bbox: { s, w, n: s + rows * cellLat, e: w + cols * cellLng }, cellLat, cellLng, rows, cols }
  const bredd = lat => cellLng * 111_320 * Math.cos((lat * Math.PI) / 180)
  console.log(`${id}: ${rows} x ${cols} rutor (${(rows * cols / 1e6).toFixed(1)} miljoner). Rutan är ${bredd(s).toFixed(2)} m bred i söder, ${bredd(R.bbox.n).toFixed(2)} m i norr.`)

  const block = []
  for (let r0 = 0; r0 < rows; r0 += BLOCK_R) for (let c0 = 0; c0 < cols; c0 += BLOCK_K) block.push([r0, c0])
  const bitar = new Uint8Array(Math.ceil((rows * cols) / 8))
  let land = 0, insjo = 0, gjorda = 0, karta = null
  const start = Date.now()

  await Promise.all(Array.from({ length: PROCESSER }, (_, p) => new Promise((klar, fel) => {
    const barn = fork(fileURLToPath(import.meta.url), [], { execArgv: ['--max-old-space-size=2048'] })
    barn.on('message', m => {
      if (m.fel) { fel(new Error(m.fel)); return }
      if (m.klar) { barn.disconnect(); klar(); return }
      if (karta && m.karta !== karta) { fel(new Error(`kartan bytte datum under körningen: ${karta} och ${m.karta}`)); return }
      karta = m.karta
      for (const i of m.land) bitar[i >> 3] |= 1 << (i & 7)
      land += m.land.length; insjo += m.insjo; gjorda++
      if (gjorda % 50 === 0) console.log(`  ${gjorda} av ${block.length} block, ${Math.round((Date.now() - start) / 1000)} s`)
    })
    barn.on('error', fel)
    // Också en process som dödas av en signal (kod null) ska fälla körningen. Efter `klar` gör felet ingenting.
    barn.on('exit', (kod, signal) => { if (kod !== 0) fel(new Error(`barnprocessen slutade med kod ${kod}${signal ? ` (${signal})` : ''}`)) })
    barn.send({ R, block: block.filter((_, i) => i % PROCESSER === p), cache })
  })))

  const antal = rows * cols
  console.log(`land ${land} (${(100 * land / antal).toFixed(1)} %), varav annat vatten än hav ${insjo}; hav ${antal - land} (karta ${karta})`)
  if (TORR) { console.log('TORRKÖRNING: ingenting skrivet.'); process.exit(0) }

  const mapp = flagga('ut') ?? join(ROT, 'src/lib/data/strackor', id)
  mkdirSync(mapp, { recursive: true })
  const ut = {
    _meta: {
      stracka: id,
      byggd: new Date().toISOString().slice(0, 10),
      karta: `OpenStreetMap via OpenFreeMap, kartversion ${karta}, zoom 14, lagret water`,
      regel: `En ruta är vatten bara om varje meter av den och ${KANT_M} m runt om är hav i kartan (klassen ocean). Allt annat är land, också insjöar, åar och hamnbassänger. Byggd av scripts/bygg-stracka-raster.mjs.`,
      rutor: { land, hav: antal - land, annatVattenSomLand: insjo },
    },
    format: 'land-raster-v1',
    bbox: R.bbox, cellLat, cellLng, rows, cols,
    bits: Buffer.from(bitar).toString('base64'),
  }
  writeFileSync(join(mapp, 'land-raster.json'), JSON.stringify(ut))
  console.log('skrivet:', join(mapp, 'land-raster.json'))
}
