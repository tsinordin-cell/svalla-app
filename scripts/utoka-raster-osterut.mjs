#!/usr/bin/env node
/**
 * Utökar land-raster.json österut, utan att bygga om resten.
 *
 * VARFÖR
 *
 * 2026-12-28: utökat en gång till, från 19,46 till 19,56° O (--till=19.56).
 * Svenska Högarnas hamn ligger på 19,51° O, 2,8 km utanför. Ön har en
 * egen sida på Svalla men kunde inte få en hamn i planeraren.
 *
 * Rastret slutade vid 19,40° O. Söderarms fyrplats (Torskär) ligger på
 * 19,406° O, 300 m utanför. Hamnen "Söderarm fyr" kunde därför aldrig få en
 * rutt till sin gästbrygga: MÄTT 2026-12-27 låg hamnens punkt på Tjockö,
 * 15,7 km från fyren.
 *
 * VAD SKRIPTET GÖR
 *
 * 1. Lägger till kolumner öster om den sista, upp till --till (förvalt 19,46).
 *    De gamla rutorna behåller sina värden, bit för bit.
 * 2. Sätter de nya rutorna efter kartan (OpenFreeMap, lagret "water", samma
 *    källa som passagezonerna och finmasken): en ruta är land om kartan har
 *    land i rutan eller inom KANT_M meter från den. Samma regel som
 *    scripts/oppna-passager-i-raster.mjs använder i zonerna.
 *
 * passagezoner.json och land-finmask.json bär rutnummer (rad * kolumner +
 * kolumn), som ändras när antalet kolumner ändras. De skrivs om av sina egna
 * skript, se nedan. Rutorna är desamma.
 *
 * EFTERÅT, I DEN HÄR ORDNINGEN
 *   node scripts/oppna-passager-i-raster.mjs          # skriver zonernas rutnummer på nytt
 *   node scripts/bygg-finmask.mjs                     # finmasken bär också rutnummer
 *   npx tsx scripts/regenerera-precompute-mot-raster.ts
 *
 * build-land-raster.mjs och build-land-mask.mjs har samma östgräns inskriven,
 * så en full ombyggnad ger samma täckning.
 *
 * KÖR
 *   node scripts/utoka-raster-osterut.mjs --torr          # räknar, skriver inget
 *   node scripts/utoka-raster-osterut.mjs [--till=19.56] [--cache=<mapp>]
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { vattenraster, FORVALD_CACHE } from './lib/kartvatten.mjs'

const arg = n => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3)
const TORR = process.argv.includes('--torr')
const CACHE = arg('cache') ?? FORVALD_CACHE
const TILL = Number(arg('till') ?? 19.56)
const RASTER = 'src/lib/data/land-raster.json'
const KANT_M = 1
const FONSTER = 88 // rader per fönster, cirka 2,2 km

const R = JSON.parse(readFileSync(RASTER, 'utf8'))
if (R.format !== 'land-raster-v1') { console.error('fel rasterformat'); process.exit(1) }
const { bbox: BB, cellLat: CLAT, cellLng: CLNG, rows: RADER, cols: KOL0 } = R
const KOL1 = Math.ceil((TILL - BB.w) / CLNG)
if (KOL1 <= KOL0) { console.log(`rastret når redan ${BB.e}° O (${KOL0} kolumner). Inget att göra.`); process.exit(0) }
console.log(`kolumner ${KOL0} → ${KOL1} (${KOL1 - KOL0} nya), östgräns ${BB.e} → ${TILL}`)

const gamla = new Uint8Array(Buffer.from(R.bits, 'base64'))
const nya = new Uint8Array(Math.ceil((RADER * KOL1) / 8))
for (let r = 0; r < RADER; r++) for (let c = 0; c < KOL0; c++) {
  const i = r * KOL0 + c
  if (gamla[i >> 3] & (1 << (i & 7))) { const j = r * KOL1 + c; nya[j >> 3] |= 1 << (j & 7) }
}

let land = 0, vatten = 0, karta = null
for (let r0 = 0; r0 < RADER; r0 += FONSTER) {
  const r1 = Math.min(RADER, r0 + FONSTER)
  const nat = await vattenraster({
    s: BB.s + r0 * CLAT - 0.0005, n: BB.s + r1 * CLAT + 0.0005,
    w: BB.w + KOL0 * CLNG - 0.001, e: BB.w + KOL1 * CLNG + 0.001,
  }, CACHE)
  karta = nat.karta
  for (let r = r0; r < r1; r++) for (let c = KOL0; c < KOL1; c++) {
    const [ka, rb] = nat.tillRuta(BB.s + r * CLAT, BB.w + c * CLNG)
    const [kb, ra] = nat.tillRuta(BB.s + (r + 1) * CLAT, BB.w + (c + 1) * CLNG)
    const x0 = Math.floor(ka) - KANT_M, x1 = Math.ceil(kb) - 1 + KANT_M, y0 = Math.floor(ra) - KANT_M, y1 = Math.ceil(rb) - 1 + KANT_M
    if (x0 < 0 || y0 < 0 || x1 >= nat.B || y1 >= nat.H) { console.error('fönstret täcker inte rutan', r, c); process.exit(1) }
    let harLand = false
    for (let y = y0; y <= y1 && !harLand; y++) for (let x = x0; x <= x1; x++) if (!nat.vatten[y * nat.B + x]) { harLand = true; break }
    if (harLand) { const j = r * KOL1 + c; nya[j >> 3] |= 1 << (j & 7); land++ } else vatten++
  }
  if ((r0 / FONSTER) % 10 === 0) console.log(`  rad ${r0} av ${RADER}: land ${land}, vatten ${vatten}`)
}
console.log(`nya rutor: ${land + vatten}, land ${land}, vatten ${vatten} (karta ${karta})`)

// Kontroll: varje gammal ruta har kvar sitt värde.
for (let r = 0; r < RADER; r += 7) for (let c = 0; c < KOL0; c += 3) {
  const i = r * KOL0 + c, j = r * KOL1 + c
  if (!!(gamla[i >> 3] & (1 << (i & 7))) !== !!(nya[j >> 3] & (1 << (j & 7)))) { console.error('gammal ruta ändrad', r, c); process.exit(1) }
}

if (TORR) { console.log('TORRKÖRNING: ingenting skrivet.'); process.exit(0) }

R.bbox = { ...BB, e: TILL }
R.cols = KOL1
R.bits = Buffer.from(nya).toString('base64')
// Varje utökning lägger sin rad sist, så att den förra står kvar.
const rad = `Kolumnerna ${KOL0} till ${KOL1 - 1} (öster om ${String(BB.e).replace('.', ',')}° O) är satta efter kartan ${karta} av scripts/utoka-raster-osterut.mjs: land om kartan har land i rutan eller inom ${KANT_M} m från den.`
R._meta = { ...R._meta, utokadOsterut: R._meta?.utokadOsterut ? `${R._meta.utokadOsterut} ${rad}` : rad }
writeFileSync(RASTER, JSON.stringify(R))
console.log('skrivet:', RASTER)
