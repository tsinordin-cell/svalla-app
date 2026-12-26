/**
 * kartvatten.mjs: kartans vattenytor som ett rutnät med en meter per ruta.
 *
 * Delas av scripts/mittlinje-ur-kartan.mjs och scripts/oppna-passager-i-raster.mjs.
 *
 * Källan är samma kartrutor som Svallas karta ritas av: OpenStreetMaps
 * vattenytor via OpenFreeMap, zoom 14, lagret "water". En ruta som inte
 * ligger i någon vattenyta är land. Kartan säger var det är land och vatten.
 * Den säger ingenting om djup, grund eller farled.
 *
 * Kartrutorna sparas per kartdatum i cachemappen (förvalt
 * node_modules/.cache/kustlinje, samma som kontrollera-rutter-mot-kustlinje.ts).
 * `pbf` och `@mapbox/vector-tile` följer med maplibre-gl.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import Pbf from 'pbf'
import { VectorTile } from '@mapbox/vector-tile'

const TILEJSON = 'https://tiles.openfreemap.org/planet'
const KLIENT = 'route-land-check/1.0'
const Z = 14
const N = 2 ** Z
export const FORVALD_CACHE = 'node_modules/.cache/kustlinje'

const rutaX = lng => ((lng + 180) / 360) * N
const rutaY = lat => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * N
const lngAv = fx => (fx / N) * 360 - 180
const latAv = fy => (Math.atan(Math.sinh(Math.PI * (1 - (2 * fy) / N))) * 180) / Math.PI

let rutmall = ''
/** Hämtar de kartrutor som saknas i cachen. Svarar med mappen och kartans datum. */
async function hamtaRutor(behov, cache) {
  if (!rutmall) {
    const svar = await fetch(TILEJSON, { headers: { 'User-Agent': KLIENT } })
    if (!svar.ok) throw new Error(`kunde inte läsa ${TILEJSON}: HTTP ${svar.status}`)
    rutmall = (await svar.json()).tiles[0]
  }
  // Mallen bär kartans datum (…/planet/20261220_080001_pt/{z}/{x}/{y}.pbf).
  const karta = rutmall.split('/').find(d => /^\d{8}_/.test(d)) ?? 'okand'
  const mapp = join(cache, karta)
  mkdirSync(mapp, { recursive: true })
  for (const k of behov) {
    const fil = join(mapp, `${Z}_${k}.pbf`)
    if (existsSync(fil)) continue
    const [x, y] = k.split('_')
    const url = rutmall.replace('{z}', String(Z)).replace('{x}', x).replace('{y}', y)
    const r = await fetch(url, { headers: { 'User-Agent': KLIENT } })
    if (!r.ok) throw new Error(`kartrutan ${url} gav HTTP ${r.status}`)
    writeFileSync(fil, new Uint8Array(await r.arrayBuffer()))
  }
  return { mapp, karta }
}

/**
 * Vattenytorna inom en ruta på kartan, som rutnät med en meter per ruta.
 *
 * Svaret: { B, H, vatten, karta, tillRuta(lat, lng), tillLatLng(k, r) }.
 * vatten[r * B + k] är 1 för vatten. Rad 0 är längst i norr. tillRuta ger
 * läget i rutnätet som decimaltal: rutan är Math.floor av dem.
 */
export async function vattenraster({ s, w, n, e }, cache = FORVALD_CACHE) {
  const LAT0 = (s + n) / 2, LNG0 = (w + e) / 2
  const KY = 111_320, KX = 111_320 * Math.cos((LAT0 * Math.PI) / 180)
  const MINX = Math.floor((w - LNG0) * KX), MAXX = Math.ceil((e - LNG0) * KX)
  const MINY = Math.floor((s - LAT0) * KY), MAXY = Math.ceil((n - LAT0) * KY)
  const B = MAXX - MINX, H = MAXY - MINY
  const kol = x => x - MINX, rad = y => MAXY - y
  const tillRuta = (lat, lng) => [kol((lng - LNG0) * KX), rad((lat - LAT0) * KY)]
  const tillLatLng = (k, r) => [LAT0 + (MAXY - r) / KY, LNG0 + (k + MINX) / KX]

  const behov = []
  for (let tx = Math.floor(rutaX(w)); tx <= Math.floor(rutaX(e)); tx++)
    for (let ty = Math.floor(rutaY(n)); ty <= Math.floor(rutaY(s)); ty++) behov.push(`${tx}_${ty}`)
  const { mapp, karta } = await hamtaRutor(behov, cache)

  const vatten = new Uint8Array(B * H)
  const fyllt = new Uint8Array(B)
  for (const nyckel of behov) {
    const [tx, ty] = nyckel.split('_').map(Number)
    const lager = new VectorTile(new Pbf(readFileSync(join(mapp, `${Z}_${nyckel}.pbf`)))).layers['water']
    if (!lager) continue // ingen vattenyta i kartrutan: allt är land
    // Bara kartrutans egen yta: ytorna är klippta en bit utanför rutan, och
    // det som ligger där hör till grannrutan.
    const k0 = Math.max(0, Math.ceil(kol((lngAv(tx) - LNG0) * KX) - 0.5))
    const k1 = Math.min(B - 1, Math.ceil(kol((lngAv(tx + 1) - LNG0) * KX) - 0.5) - 1)
    const r0 = Math.max(0, Math.ceil(rad((latAv(ty) - LAT0) * KY) - 0.5))
    const r1 = Math.min(H - 1, Math.ceil(rad((latAv(ty + 1) - LAT0) * KY) - 0.5) - 1)
    if (k0 > k1 || r0 > r1) continue
    for (let i = 0; i < lager.length; i++) {
      const f = lager.feature(i)
      if (f.type !== 3) continue
      const kanter = []
      let minR = Infinity, maxR = -Infinity
      for (const ring of f.loadGeometry()) {
        const xs = [], ys = []
        for (const p of ring) {
          xs.push(kol((lngAv(tx + p.x / f.extent) - LNG0) * KX))
          ys.push(rad((latAv(ty + p.y / f.extent) - LAT0) * KY))
        }
        for (let a = 0, b = xs.length - 1; a < xs.length; b = a++) {
          kanter.push(xs[b], ys[b], xs[a], ys[a])
          if (ys[a] < minR) minR = ys[a]
          if (ys[a] > maxR) maxR = ys[a]
        }
      }
      const ra = Math.max(r0, Math.floor(minR)), rb = Math.min(r1, Math.ceil(maxR))
      for (let r = ra; r <= rb; r++) {
        // Jämn-udda inom ytan, provat i rutans mitt. Sedan läggs ytan till rutnätet.
        const yc = r + 0.5
        const skar = []
        for (let q = 0; q < kanter.length; q += 4) {
          const y1 = kanter[q + 1], y2 = kanter[q + 3]
          if ((y1 > yc) === (y2 > yc)) continue
          skar.push(kanter[q] + ((yc - y1) * (kanter[q + 2] - kanter[q])) / (y2 - y1))
        }
        if (skar.length < 2) continue
        skar.sort((p, q) => p - q)
        fyllt.fill(0, k0, k1 + 1)
        for (let q = 0; q + 1 < skar.length; q += 2) {
          const ka = Math.max(k0, Math.ceil(skar[q] - 0.5)), kb = Math.min(k1, Math.ceil(skar[q + 1] - 0.5) - 1)
          for (let k = ka; k <= kb; k++) fyllt[k] = 1
        }
        for (let k = k0; k <= k1; k++) if (fyllt[k]) vatten[r * B + k] = 1
      }
    }
  }
  return { B, H, vatten, karta, tillRuta, tillLatLng }
}

/**
 * Avståndet i meter från varje vattenruta till närmaste land (Felzenszwalb och
 * Huttenlocher). 0 på land. Avståndet räknas mellan rutornas mittpunkter och
 * strandlinjen ligger en halv ruta närmare, så en halv meter dras av.
 */
export function avstandTillLand({ B, H, vatten }) {
  const STOR = 1e12
  const d2 = new Float64Array(B * H)
  for (let i = 0; i < B * H; i++) d2[i] = vatten[i] ? STOR : 0
  const n = Math.max(B, H)
  const f = new Float64Array(n), ut = new Float64Array(n), z = new Float64Array(n + 1)
  const v = new Int32Array(n)
  const endim = langd => {
    let k = 0
    v[0] = 0; z[0] = -Infinity; z[1] = Infinity
    for (let q = 1; q < langd; q++) {
      let s = 0
      for (;;) {
        const p = v[k]
        s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p)
        if (s <= z[k]) k--
        else break
      }
      k++
      v[k] = q; z[k] = s; z[k + 1] = Infinity
    }
    k = 0
    for (let q = 0; q < langd; q++) {
      while (z[k + 1] < q) k++
      const p = v[k]
      ut[q] = (q - p) * (q - p) + f[p]
    }
  }
  for (let k = 0; k < B; k++) {
    for (let r = 0; r < H; r++) f[r] = d2[r * B + k]
    endim(H)
    for (let r = 0; r < H; r++) d2[r * B + k] = ut[r]
  }
  for (let r = 0; r < H; r++) {
    for (let k = 0; k < B; k++) f[k] = d2[r * B + k]
    endim(B)
    for (let k = 0; k < B; k++) d2[r * B + k] = ut[k]
  }
  const d = new Float32Array(B * H)
  for (let i = 0; i < B * H; i++) d[i] = vatten[i] ? Math.max(0, Math.sqrt(d2[i]) - 0.5) : 0
  return d
}

/** Avståndet till land i en punkt i rutnätet (decimalt läge). Utanför rutnätet: 0. */
export function avstandVid(nat, d, k, r) {
  const kk = Math.floor(k), rr = Math.floor(r)
  if (kk < 0 || rr < 0 || kk >= nat.B || rr >= nat.H) return 0
  return d[rr * nat.B + kk]
}

/**
 * Mäter en linje mot rutnätet, provad var halv meter: längd, antal prov på
 * land, längsta sträcka i rad på land, och minsta avståndet till land med
 * platsen. linje är punkter i rutnätets mått ([k, r]).
 */
export function matLinje(nat, d, linje) {
  let langd = 0, prov = 0, land = 0, rad = 0, langstLand = 0
  let fritt = Infinity, frittK = 0, frittR = 0
  for (let i = 0; i + 1 < linje.length; i++) {
    const [k1, r1] = linje[i], [k2, r2] = linje[i + 1]
    const l = Math.hypot(k2 - k1, r2 - r1)
    langd += l
    const n = Math.max(1, Math.ceil(l / 0.5))
    for (let j = i === 0 ? 0 : 1; j <= n; j++) {
      const k = k1 + ((k2 - k1) * j) / n, r = r1 + ((r2 - r1) * j) / n
      const v = avstandVid(nat, d, k, r)
      prov++
      if (v <= 0) { land++; rad++; if (rad > langstLand) langstLand = rad } else rad = 0
      if (v < fritt) { fritt = v; frittK = k; frittR = r }
    }
  }
  return { langdM: langd, prov, land, langstLandM: langstLand * 0.5, frittM: fritt, frittVid: nat.tillLatLng(frittK, frittR) }
}

/** Skriver rutnätet som bild (PPM, två bildpunkter per meter) med linjer ovanpå. */
export function skrivBild(fil, nat, d, linjer) {
  const { B, H, vatten } = nat
  const S = 2
  const bild = Buffer.alloc(B * S * H * S * 3)
  const satt = (x, y, f) => {
    if (x < 0 || y < 0 || x >= B * S || y >= H * S) return
    const i = (y * B * S + x) * 3
    bild[i] = f[0]; bild[i + 1] = f[1]; bild[i + 2] = f[2]
  }
  for (let r = 0; r < H; r++) for (let k = 0; k < B; k++) {
    const f = vatten[r * B + k] ? (d[r * B + k] < 5 ? [140, 196, 214] : [170, 211, 223]) : [244, 239, 230]
    for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) satt(k * S + b, r * S + a, f)
  }
  for (const { punkter, farg, prickar } of linjer) {
    for (let i = 0; i + 1 < punkter.length; i++) {
      const [k1, r1] = punkter[i], [k2, r2] = punkter[i + 1]
      const n = Math.ceil(Math.hypot(k2 - k1, r2 - r1) * S * 2)
      for (let j = 0; j <= n; j++) {
        const x = Math.round((k1 + ((k2 - k1) * j) / n) * S), y = Math.round((r1 + ((r2 - r1) * j) / n) * S)
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) satt(x + b, y + a, farg)
      }
    }
    if (prickar) for (const [k, r] of punkter)
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) satt(Math.round(k * S) + b, Math.round(r * S) + a, [10, 40, 70])
  }
  writeFileSync(fil, Buffer.concat([Buffer.from(`P6\n${B * S} ${H * S}\n255\n`), bild]))
}
