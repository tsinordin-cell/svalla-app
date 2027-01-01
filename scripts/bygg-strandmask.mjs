#!/usr/bin/env node
/**
 * Bygger src/lib/data/land-strandmask.json: var kartan har vatten inne i
 * rutor som land-raster.json kallar land, i hamnarnas närområde.
 *
 * VARFÖR
 *
 * land-raster.json är grovt med flit: en ruta på 25 m är land så fort
 * kustlinjen rör den. Vid en kaj betyder det att rutorna längs kajen är land
 * fast större delen av dem är vatten. En rutt som börjar vid en brygga fick
 * därför först kliva ut en ruta från kajen, via rutornas mittpunkter, innan
 * den fick gå rakt. MÄTT 2026-12-27 (Toms skärmbild, Saltsjöqvarn till
 * Kapellskär): 617 av 3 572 ruttändar i 19 hamnar började med två korta ben
 * på 13 och 20 m och två svängar. Ingen kör så.
 *
 * Den här filen delar landrutorna runt varje hamn i 5 × 5 delrutor på 5 m,
 * med samma regel som land-finmask.json: en delruta är spärrad om kartan har
 * land i den eller inom MARGINAL_M meter från den. Vägsökningen
 * (src/lib/landMask.ts, se UTFARTEN) får dra ruttens första och sista ben
 * genom de fria delrutorna.
 *
 * VAD SOM RÄKNAS
 *
 * Landrutor inom RADIE_RUTOR rutor från en hamns läge i hamnlagen.json, som
 * har minst en fri delruta. Hit räknas också vattenrutor vars mittersta
 * delruta är spärrad: dem gör finmasken till land. En landruta som inte står
 * i filen är spärrad i sin helhet: saknas en ruta är svaret alltid "land".
 * Rutorna i passagezonerna räknas också: flera hamnar ligger intill ett sund
 * (Saltsjöqvarn vid Danvikskanalen). Genom själva sundet bär mittlinjen
 * rutten ändå, för utfarten hoppar aldrig över mittlinjens punkter.
 *
 * Till skillnad från finmasken räknas allt land enligt kartan, i vilken ruta
 * det än ligger. Bryggor räknas som i finmasken: en delruta är spärrad om en
 * brygga ligger i den eller inom BRYGGA_MARGINAL_M meter (scripts/lib/kartvatten.mjs).
 *
 * FINMASKEN OCH STRANDMASKEN I SAMMA RUTA. I en vattenruta med spärrad mitt
 * läser vägsökningen bara den här filen. Finmaskens spärrade delrutor läggs
 * till i de rutorna: det som finmasken spärrar är spärrat också här.
 * MÄTT av en oberoende granskning 2026-12-27, då maskerna räknades i var sitt
 * meternät: i 60 av 324 sådana rutor var 75 delrutor spärrade i finmasken men
 * fria här. Sedan 2026-12-28 räknas båda i samma fasta fönster (se
 * MASKFONSTER_RUTOR i lib/kartvatten.mjs), och tillägget är 0 delrutor.
 * Skriptet skriver ut talet vid varje körning. Tillägget står kvar som spärr.
 *
 * ORDNING: build-land-raster.mjs, oppna-passager-i-raster.mjs,
 * bygg-finmask.mjs, sedan det här skriptet. Filens huvud bär fingeravtryck av
 * rastret och hamnarnas lägen. Testet i src/lib/strandmask.test.ts
 * räknar om dem och faller om något har ändrats utan att skriptet körts om.
 *
 * KÖR
 *   node scripts/bygg-strandmask.mjs --cache=<mapp>     skriver filen
 *   node scripts/bygg-strandmask.mjs --torr             räknar, skriver inget
 */
import { writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { vattenraster, maskfonster, maskfonsterFor, FORVALD_CACHE, BRYGGA_MARGINAL_M } from './lib/kartvatten.mjs'
import { strackansFiler } from './lib/stracka.mjs'

const ROT = fileURLToPath(new URL('..', import.meta.url))
/** Samma marginal som finmasken: så nära land enligt kartan får en delruta ligga och ändå vara fri, i meter. */
const MARGINAL_M = 5
const DEL = 5
/** Så långt från hamnens läge räknas landrutorna, i rutor (200 m). Utfarten prövas 150 m ut, se UTFART_RUTOR i landMask.ts. */
const RADIE_RUTOR = 8
const ALLA = (1 << (DEL * DEL)) - 1
const MITT = 1 << (2 * DEL + 2)

const flagga = namn => process.argv.find(a => a.startsWith(`--${namn}=`))?.slice(namn.length + 3)
const cache = flagga('cache') ?? FORVALD_CACHE
const TORR = process.argv.includes('--torr')

// Stockholms filer, eller en annan kuststräckas med --stracka=<id> (scripts/lib/stracka.mjs).
const FILER = strackansFiler(ROT)
const R = FILER.las('land-raster.json')
const BITS = Buffer.from(R.bits, 'base64')
const land = i => (BITS[i >> 3] & (1 << (i & 7))) !== 0
// Varje hamn inom sträckans yta, också de som står i en annan sträckas hamnlagen.json (hamnarInom i scripts/lib/stracka.mjs).
const hamnar = FILER.hamnarInom(R.bbox)
// Finmasken, för vattenrutorna med spärrad mitt: se FINMASKEN OCH STRANDMASKEN I SAMMA RUTA i filhuvudet.
const finfil = FILER.las('land-finmask.json')
const UT = FILER.fil('land-strandmask.json')
const FIN = new Map()
{
  const b = Buffer.from(finfil.data, 'base64')
  for (let o = 0; o + 8 <= b.length; o += 8) FIN.set(b.readUInt32LE(o), b.readUInt32LE(o + 4))
}
const { s: S, w: W } = R.bbox

/** Hamnarnas lägen som en text, för fingeravtrycket. Samma uträkning står i src/lib/strandmask.test.ts. */
const lagen = Object.keys(hamnar).sort().map(id => `${id}:${hamnar[id].lage[0]},${hamnar[id].lage[1]}`).join('|')

const masker = new Map()
let medFinmask = 0, tillagda = 0
const bitar = n => { let a = 0; for (; n; n &= n - 1) a++; return a }
const kartor = new Set()
// Vilka rutor som ska räknas, per fönster. Fönstren är fasta (se MASKFONSTER_RUTOR
// i kartvatten.mjs) och samma som finmaskens, så att en rutas svar inte beror på
// var hamnen ligger eller på vilka andra hamnar som finns. MÄTT 2026-12-28, då
// fönstret ännu lades kring varje hamns eget läge: Svenska Högarnas läge var en
// fri delruta när masken byggdes kring en punkt 30 m bort och spärrad när den
// byggdes kring läget självt. Meternätet låg en bråkdels meter annorlunda.
const behov = new Map()
for (const id of Object.keys(hamnar).sort()) {
  const [lat, lng] = hamnar[id].lage
  const rad0 = Math.floor((lat - S) / R.cellLat), kol0 = Math.floor((lng - W) / R.cellLng)
  const r0 = Math.max(0, rad0 - RADIE_RUTOR), r1 = Math.min(R.rows, rad0 + RADIE_RUTOR + 1)
  const c0 = Math.max(0, kol0 - RADIE_RUTOR), c1 = Math.min(R.cols, kol0 + RADIE_RUTOR + 1)
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
    const [fr, fc] = maskfonsterFor(r, c)
    const nyckel = fr * R.cols + fc
    if (!behov.has(nyckel)) behov.set(nyckel, { fr, fc, rutor: new Set() })
    behov.get(nyckel).rutor.add(r * R.cols + c)
  }
}
for (const { fr, fc, rutor } of [...behov.values()].sort((a, b) => a.fr - b.fr || a.fc - b.fc)) {
  const m = await vattenraster(maskfonster(R, fr, fc).utsnitt, cache)
  kartor.add(m.karta)
  const { B, H } = m
  const kol = new Int32Array(B), rad = new Int32Array(H)
  for (let k = 0; k < B; k++) kol[k] = Math.floor((m.tillLatLng(k + 0.5, 0)[1] - W) / R.cellLng)
  for (let y = 0; y < H; y++) rad[y] = Math.floor((m.tillLatLng(0, y + 0.5)[0] - S) / R.cellLat)
  // Summatabeller över land enligt kartan, en för strand och en för bryggor:
  // de har olika marginal (se kartvatten.mjs). Allt räknas, i vilken ruta det än ligger.
  const sum = new Int32Array((B + 1) * (H + 1)), sumB = new Int32Array((B + 1) * (H + 1))
  for (let y = 0; y < H; y++) {
    let radsumma = 0, radsummaB = 0
    for (let k = 0; k < B; k++) {
      if (m.brygga[y * B + k]) radsummaB++
      else if (!m.vatten[y * B + k]) radsumma++
      sum[(y + 1) * (B + 1) + k + 1] = sum[y * (B + 1) + k + 1] + radsumma
      sumB[(y + 1) * (B + 1) + k + 1] = sumB[y * (B + 1) + k + 1] + radsummaB
    }
  }
  const antalI = (tab, ka, ya, kb, yb) => { // antal i [ka, kb) × [ya, yb)
    ka = Math.max(0, ka); ya = Math.max(0, ya); kb = Math.min(B, kb); yb = Math.min(H, yb)
    if (ka >= kb || ya >= yb) return 0
    return tab[yb * (B + 1) + kb] - tab[ya * (B + 1) + kb] - tab[yb * (B + 1) + ka] + tab[ya * (B + 1) + ka]
  }
  /** Strand inom MARGINAL_M från rutan, eller brygga inom BRYGGA_MARGINAL_M. */
  const sparrad = (ka, ya, kb, yb) =>
    antalI(sum, ka - MARGINAL_M, ya - MARGINAL_M, kb + MARGINAL_M, yb + MARGINAL_M) > 0
    || antalI(sumB, ka - BRYGGA_MARGINAL_M, ya - BRYGGA_MARGINAL_M, kb + BRYGGA_MARGINAL_M, yb + BRYGGA_MARGINAL_M) > 0
  const kFran = new Map(), kTill = new Map(), yFran = new Map(), yTill = new Map()
  for (let k = 0; k < B; k++) { if (!kFran.has(kol[k])) kFran.set(kol[k], k); kTill.set(kol[k], k + 1) }
  for (let y = 0; y < H; y++) { if (!yFran.has(rad[y])) yFran.set(rad[y], y); yTill.set(rad[y], y + 1) }
  for (const i of [...rutor].sort((a, b) => a - b)) {
    const r = Math.floor(i / R.cols), c = i % R.cols
    const ka = kFran.get(c), kb = kTill.get(c), ya = yFran.get(r), yb = yTill.get(r)
    if (ka === undefined || ya === undefined) throw new Error(`rutan ${i} saknas i kartfönstret`)
    let mask = 0
    for (let dr = 0; dr < DEL; dr++) for (let dk = 0; dk < DEL; dk++) {
      // Delruta dr räknas från söder, och rad 0 i kartfönstret är längst i norr.
      const xa = Math.floor(ka + (dk * (kb - ka)) / DEL), xb = Math.ceil(ka + ((dk + 1) * (kb - ka)) / DEL)
      const ja = Math.floor(yb - ((dr + 1) * (yb - ya)) / DEL), jb = Math.ceil(yb - (dr * (yb - ya)) / DEL)
      if (sparrad(xa, ja, xb, jb)) mask |= 1 << (dr * DEL + dk)
    }
    // Landrutor, och vattenrutor vars mitt är spärrad: dem gör finmasken till land (regel 1 där).
    // I en sådan vattenruta läggs finmaskens spärrade delrutor till, så att de två maskerna aldrig säger emot varandra.
    const fin = land(i) ? 0 : FIN.get(i) ?? 0
    if ((fin & MITT) !== 0) { tillagda += bitar(fin & ~mask); mask |= fin; medFinmask++ }
    if (land(i) || (mask & MITT) !== 0) masker.set(i, mask)
  }
}
if (kartor.size !== 1) throw new Error(`kartrutorna kommer från ${kartor.size} olika kartdatum: ${[...kartor].join(', ')}`)

const rader = [...masker].filter(([, mask]) => mask !== ALLA).sort((a, b) => a[0] - b[0])
const data = new Uint32Array(rader.length * 2)
rader.forEach(([i, mask], n) => { data[n * 2] = i; data[n * 2 + 1] = mask })
const fil = {
  _meta: {
    vad: 'Delrutor (5 × 5 per ruta, 5 m) i landrutor nära en hamn, där kartan har vatten. Byggs av scripts/bygg-strandmask.mjs. Redigera inte för hand.',
    format: 'data är base64 av 32-bitars tal, lägsta byten först, i par: rutans nummer (rad * kolumner + kolumn) och en mask. Bit dr * 5 + dk i masken är delrutan i rad dr räknat från söder och kolumn dk räknat från väster. En satt bit betyder att kartan har land i delrutan eller inom marginalM meter från den, eller en brygga i den eller inom bryggaMarginalM meter. En landruta som inte står här är spärrad i sin helhet.',
    karta: [...kartor][0],
    raster: createHash('sha256').update(R.bits).digest('hex').slice(0, 16),
    hamnar: createHash('sha256').update(lagen).digest('hex').slice(0, 16),
    marginalM: MARGINAL_M,
    bryggaMarginalM: BRYGGA_MARGINAL_M,
    finmask: finfil._meta.rutor + ':' + finfil._meta.rutorMedSparradMitt,
    vattenrutorMedFinmaskensDelrutor: medFinmask,
    radieRutor: RADIE_RUTOR,
    landrutorProvade: masker.size,
    rutor: rader.length,
  },
  rows: R.rows,
  cols: R.cols,
  data: Buffer.from(data.buffer).toString('base64'),
}
console.log(`karta ${fil._meta.karta}: ${Object.keys(hamnar).length} hamnar, ${masker.size} rutor provade, ${rader.length} har minst en fri delruta`)
console.log(`vattenrutor med spärrad mitt: ${medFinmask}, delrutor som bara finmasken spärrar: ${tillagda}`)
if (TORR) console.log('TORRKÖRNING: ingenting skrivet.')
else { writeFileSync(UT, JSON.stringify(fil) + '\n'); console.log(`skrev ${UT}`) }
