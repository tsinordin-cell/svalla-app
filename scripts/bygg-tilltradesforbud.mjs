/**
 * bygg-tilltradesforbud.mjs: läser Naturvårdsverkets områden med
 * tillträdesförbud och spärrar dem i ruttunderlaget.
 *
 * VARFÖR (2026-12-28, Tom: "vi ska kunna garantera vart man kan åka och inte
 * åka"). I skärgården finns fågel- och sälskyddsområden där det under delar av
 * året är förbjudet att färdas eller vistas, också på vattnet intill öarna.
 * Ruttsökningen kände bara till land och vatten. MÄTT den dagen: 496 av 2 988
 * färdigräknade rutter gick genom ett sådant område.
 *
 * KÄLLAN är Naturvårdsverkets öppna data ur Naturvårdsregistret, lagret
 * Tillträdesförbud: "Områden (inom till exempel naturreservat, nationalparker,
 * djur- och växtskyddsområden m fl) med föreskrifter som inskränker rätten att
 * färdas eller vistas i området, permanent eller under en del av året."
 * (Naturvardsregistret_beskrivning_av_oppna_data.pdf, läst 2026-12-28.)
 * Licens CC0, "Källa: Naturvårdsverket".
 *
 *   https://geodata.naturvardsverket.se/nedladdning/naturvardsregistret/TILLTRADESFORBUD.zip
 *
 * SÅ KÖRS DET
 *   1. Ladda ner filen ovan och packa upp den i en egen mapp.
 *   2. node scripts/bygg-tilltradesforbud.mjs --kalla=<mappen> --hamtad=ÅÅÅÅ-MM-DD
 *   3. Räkna om de färdiga rutterna och kör
 *      node scripts/kontrollera-rutter-mot-tilltradesforbud.mjs
 *
 * Skriptet skriver två filer:
 *   src/lib/data/tilltradesforbud.json        områdena med namn, tid och gränser
 *   src/lib/data/tilltradesforbud-rutor.json  rutorna som ruttsökningen spärrar:
 *                                             områdenas rutor och en ruta marginal
 *
 * SPÄRREN GÄLLER ÅRET RUNT. Förbuden gäller delar av året (oftast 1 februari
 * till 15 augusti eller 1 april till 31 juli), men en färdigräknad rutt vet
 * inte vilket datum den används. Omvägen runt ett område är kort: de flesta
 * är en ö med hundra meter vatten omkring.
 *
 * Rutorna hör till ett visst raster. Byggs rastret om ska det här skriptet
 * köras igen: src/lib/landMask.ts vägrar läsa en fil för ett annat raster.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { swerefTillLatLng, ramFor, rutorFor, tillFoljder, medMarginal, MARGINAL_RUTOR } from './lib/tilltradesforbud.mjs'
import { strackansFiler } from './lib/stracka.mjs'

const ROT = join(fileURLToPath(import.meta.url), '..', '..')
const flagga = namn => process.argv.find(a => a.startsWith(`--${namn}=`))?.slice(namn.length + 3)
const KALLA = flagga('kalla'), HAMTAD = flagga('hamtad')
const TORR = process.argv.includes('--torr')
if (!KALLA || !/^\d{4}-\d{2}-\d{2}$/.test(HAMTAD ?? '')) {
  console.error('Använd: node scripts/bygg-tilltradesforbud.mjs --kalla=<mapp med Tilltradesforbud.shp> --hamtad=ÅÅÅÅ-MM-DD [--torr]')
  process.exit(2)
}

// Stockholms filer, eller en annan kuststräckas med --stracka=<id> (scripts/lib/stracka.mjs).
const FILER = strackansFiler(ROT)
const R = FILER.las('land-raster.json')

// ── Egenskaperna (dBase) ────────────────────────────────────────────────────
const dbf = readFileSync(join(KALLA, 'Tilltradesforbud.dbf'))
const antalPoster = dbf.readUInt32LE(4), huvud = dbf.readUInt16LE(8), postLangd = dbf.readUInt16LE(10)
const falt = []
for (let p = 32; dbf[p] !== 0x0d; p += 32) {
  const namn = dbf.subarray(p, p + 11).toString('latin1').replace(/\0.*$/, '')
  falt.push({ namn, langd: dbf[p + 16] })
}
const KRAVDA = ['OBJECTID', 'NVRID', 'BESLSTAT', 'FORESKRTYP', 'FORESKRIFT', 'FRANDATUM', 'TILLDATUM', 'OBJEKTNAMN']
for (const k of KRAVDA) {
  if (!falt.some(f => f.namn === k)) { console.error(`Fältet ${k} saknas i källan. Filen har ändrat form: läs den innan något byggs.`); process.exit(1) }
}
const post = i => {
  const ut = {}
  let q = huvud + i * postLangd + 1
  for (const f of falt) { ut[f.namn] = dbf.subarray(q, q + f.langd).toString('utf8').trim(); q += f.langd }
  return ut
}

// ── Gränserna (shapefile, SWEREF 99 TM) ─────────────────────────────────────
const prj = readFileSync(join(KALLA, 'Tilltradesforbud.prj'), 'utf8')
if (!prj.includes('SWEREF99_TM')) { console.error('Källan ligger inte i SWEREF 99 TM. Omräkningen här gäller bara det.'); process.exit(1) }
const shp = readFileSync(join(KALLA, 'Tilltradesforbud.shp'))
const omraden = []
let nr = 0, andraTyper = 0
for (let p = 100; p < shp.length; nr++) {
  const langd = shp.readInt32BE(p + 4) * 2
  const start = p + 8
  p = start + langd
  const typ = shp.readInt32LE(start)
  if (typ !== 5 && typ !== 15 && typ !== 25) { andraTyper++; continue }
  const [s, w] = swerefTillLatLng(shp.readDoubleLE(start + 12), shp.readDoubleLE(start + 4))
  const [n, e] = swerefTillLatLng(shp.readDoubleLE(start + 28), shp.readDoubleLE(start + 20))
  // Grovt urval på ramen, med en marginal för att ramens hörn inte är räta i latitud och longitud.
  if (n < R.bbox.s - 0.02 || s > R.bbox.n + 0.02 || e < R.bbox.w - 0.05 || w > R.bbox.e + 0.05) continue
  const delar = shp.readInt32LE(start + 36), punkter = shp.readInt32LE(start + 40)
  const borjan = []
  for (let k = 0; k < delar; k++) borjan.push(shp.readInt32LE(start + 44 + 4 * k))
  borjan.push(punkter)
  const q = start + 44 + 4 * delar
  const ringar = []
  for (let k = 0; k < delar; k++) {
    const ring = []
    for (let j = borjan[k]; j < borjan[k + 1]; j++) {
      const [la, ln] = swerefTillLatLng(shp.readDoubleLE(q + 16 * j + 8), shp.readDoubleLE(q + 16 * j))
      const punkt = [Math.round(la * 1e5) / 1e5, Math.round(ln * 1e5) / 1e5]
      const forra = ring[ring.length - 1]
      if (!forra || forra[0] !== punkt[0] || forra[1] !== punkt[1]) ring.push(punkt)
    }
    if (ring.length >= 4) ringar.push(ring)
  }
  const e0 = post(nr)
  if (e0.FORESKRTYP !== 'Tillträdesförbud' || e0.BESLSTAT !== 'Gällande') continue
  const omrade = {
    id: e0.OBJECTID, nvrId: e0.NVRID, namn: e0.OBJEKTNAMN, skydd: e0.FORESKRIFT,
    fran: e0.FRANDATUM, till: e0.TILLDATUM, ram: ramFor(ringar), ringar,
  }
  if (rutorFor(omrade, R).size > 0) omraden.push(omrade)
}
if (nr !== antalPoster) { console.error(`Gränsfilen har ${nr} poster och egenskapsfilen ${antalPoster}. De hör inte ihop.`); process.exit(1) }
omraden.sort((a, b) => Number(a.id) - Number(b.id))

// ── Rutorna ────────────────────────────────────────────────────────────────
// Rutorna som något område rör, och marginalen kring dem: en ruta åt alla håll.
// VARFÖR marginalen (2026-12-28): utan den fick en rutt gå i rutan intill
// gränsen. MÄTT den dagen på de 2 988 färdigräknade rutterna: 21 gick närmare
// en gräns än 25 m, som närmast 14,5 m (Stora Nassa). Gränsen syns inte på
// vattnet, och den som följer linjen med några meters fel på positionen ska
// inte hamna innanför. MÄTT med marginalen: närmast 45,7 m, inget hamnpar
// tappade sin väg, och rutterna blev i snitt 2 m längre.
const iOmraden = new Set()
for (const o of omraden) for (const i of rutorFor(o, R)) iOmraden.add(i)
const alla = medMarginal(iOmraden, R)
const sorterade = [...alla].sort((a, b) => a - b)
const foljder = Uint32Array.from(tillFoljder(sorterade))

// Hur mycket av det spärrade var vatten i rasterfilen?
const BITS = Buffer.from(R.bits, 'base64')
let vatten = 0
for (const i of sorterade) if ((BITS[i >> 3] & (1 << (i & 7))) === 0) vatten++

const meta = {
  kalla: 'Naturvårdsverket, Naturvårdsregistret, lagret Tillträdesförbud (TILLTRADESFORBUD.zip). Licens CC0. Källa: Naturvårdsverket.',
  hamtad: HAMTAD,
  definition: 'Områden (inom till exempel naturreservat, nationalparker, djur- och växtskyddsområden m fl) med föreskrifter som inskränker rätten att färdas eller vistas i området, permanent eller under en del av året.',
  urval: 'Gällande områden som rör minst en ruta i ruttunderlaget. Gränserna är omräknade från SWEREF 99 TM och avrundade till fem decimaler, cirka en meter.',
  byggd_med: 'scripts/bygg-tilltradesforbud.mjs',
}
const omradesfil = { _meta: { ...meta, antal: omraden.length }, omraden }
const rutfil = {
  _meta: {
    ...meta,
    format: 'data är base64 av 32-bitars tal, lägsta byten först, i par: första rutans nummer (rad * kolumner + kolumn) och hur många rutor i följd på samma rad eller vidare som är spärrade. Spärrade är rutorna som något område rör (varav_i_omraden) och rutorna intill dem åt alla åtta håll (marginal_rutor varv).',
    antal_omraden: omraden.length, rutor: sorterade.length, varav_i_omraden: iOmraden.size, marginal_rutor: MARGINAL_RUTOR, varav_vatten_i_rastret: vatten,
  },
  rows: R.rows, cols: R.cols,
  data: Buffer.from(foljder.buffer).toString('base64'),
}

console.log(`poster i källan: ${antalPoster} (andra typer än ytor: ${andraTyper})`)
console.log(`områden inom ruttunderlaget: ${omraden.length}`)
console.log(`spärrade rutor: ${sorterade.length}, varav ${iOmraden.size} som ett område rör och ${sorterade.length - iOmraden.size} i marginalen (${MARGINAL_RUTOR} ruta), vatten i rasterfilen: ${vatten}, följder: ${foljder.length / 2}`)
const UT1 = FILER.fil('tilltradesforbud.json'), UT2 = FILER.fil('tilltradesforbud-rutor.json')
if (TORR) console.log('--torr: inget skrivet')
else {
  // En ring per rad: filen går att läsa och en ändring syns som rader i en diff.
  const rader = omraden.map(o => {
    const { ringar, ...huvudet } = o
    return '    ' + JSON.stringify(huvudet).slice(0, -1) + ',"ringar":[\n' + ringar.map(r => '      ' + JSON.stringify(r)).join(',\n') + '\n    ]}'
  })
  writeFileSync(UT1, '{\n  "_meta": ' + JSON.stringify(omradesfil._meta) + ',\n  "omraden": [\n' + rader.join(',\n') + '\n  ]\n}\n')
  writeFileSync(UT2, JSON.stringify(rutfil) + '\n')
  console.log(`skrev ${UT1}\nskrev ${UT2}`)
}
