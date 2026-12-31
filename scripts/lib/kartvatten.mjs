/**
 * kartvatten.mjs: kartans vattenytor som ett rutnät med en meter per ruta.
 *
 * Delas av scripts/mittlinje-ur-kartan.mjs, scripts/oppna-passager-i-raster.mjs
 * och scripts/utoka-raster-osterut.mjs, som läser vattenytan (vatten), och av
 * scripts/bygg-finmask.mjs, scripts/bygg-strandmask.mjs och
 * scripts/kontrollera-rutter-mot-bryggor.mjs, som också läser bryggorna.
 *
 * Källan är samma kartrutor som Svallas karta ritas av: OpenStreetMaps
 * vattenytor via OpenFreeMap, zoom 14, lagret "water". En ruta som inte
 * ligger i någon vattenyta är land. Kartan säger var det är land och vatten.
 * Den säger ingenting om djup, grund eller farled.
 *
 * BRYGGOR (2026-12-27). En brygga eller pir (man_made=pier, lagret
 * "transportation" med class "pier") ligger över vatten i kartan: vattenytan
 * går obruten under den. Fram till den dagen lästes bara vattenytan, och en
 * brygga var vatten här. MÄTT samma dag: 1 122 av 1 789 färdigräknade rutter
 * korsade en brygga på 85 platser, bland annat Hamnpiren i Nynäshamns
 * gästhamn. Nu står bryggorna i ett eget rutnät (brygga): en yta fylls, och
 * en linje får bredden BRYGGA_BREDD_M. Kartan har ingen bredd för en brygga som är ritad
 * som en linje, och 3 m är en vanlig flytbrygga.
 *
 * Bryggans rutor står dessutom i ett eget rutnät (brygga). En båt ska inte
 * köra över en brygga, men den ska kunna ligga intill den, så maskerna
 * håller en mindre marginal till en brygga (BRYGGA_MARGINAL_M) än till
 * strand. Provat samma dag med strandens 5 m också mot bryggor: då fick sex
 * hamnar ingen startpunkt alls, för de ligger bland sina egna bryggor.
 *
 * VÄGAR ÖVER VATTEN. Vågbrytare (man_made=breakwater) finns inte i
 * kartrutorna. MÄTT samma dag vid Nacka strand: vågbrytaren kring gästhamnen
 * saknas helt, men gångvägen ovanpå den finns. En gång- eller körväg som
 * ligger över kartans vattenyta utan att vara bro eller tunnel ligger på
 * något byggt, och räknas därför som en brygga. MÄTT kring de 80 hamnarna:
 * 131 km brygga och 5,4 km sådan väg över vatten. En vågbrytare eller pir
 * utan väg på syns fortfarande inte här.
 *
 * Detsamma gäller en gångyta (en väg ritad som yta) över vatten utan brotagg.
 * Hittat av en oberoende granskning samma dag: en 70 m lång brygga vid
 * 59.3812, 18.7058 är ritad så och var helt öppen. Ett brodäck som är ritat
 * som gångyta utan brotagg blir då också ett hinder. Det är det säkra felet.
 *
 * En brygga med brotagg (en landgång) är en brygga, ingen bro: den prövas
 * före brotaggen och ger inga brofästen.
 *
 * Två undantag, för en väg är inte ritad lika noga som en strand:
 *   - Inom VAG_FRAN_LAND_M (5 m) från land räknas vägen inte. En väg längs
 *     en kaj ligger ofta någon meter ut över kartans vattenyta.
 *   - Inom BROFASTE_M (25 m) från änden på en bro räknas den inte heller.
 *     Vägen fram till en bro saknar brotagg ända till brofästet. En ände
 *     som ligger på kartrutans klippkant räknas inte: där fortsätter bron
 *     i grannrutan.
 * Undantagen är en försiktighet och gör liten skillnad. MÄTT samma dag,
 * innan bryggorna i passagezonerna räknades med: finmasken har 64 870 rutor
 * med spärrade delrutor med undantagen mot 64 877 utan, och 7 160 rutor med
 * spärrad mitt mot 7 161. De öppnade inte sundet
 * under Singöbron, som jag först trodde: det stängs av en brygga intill bron
 * (se BRYGGOR i src/lib/landMask.ts).
 * Bryggor (class pier) har inga undantag.
 *
 * HAV OCH INSJÖ (2026-12-31). Kartans vattenytor bär en klass: "ocean" för
 * havet innanför OpenStreetMaps kustlinje, "lake", "river", "dock" och
 * "pond" för annat vatten. vatten[] är alla klasser, som förut. Den som ber
 * om det (val.hav) får dessutom hav[], som bara är klassen "ocean". Till för
 * scripts/bygg-stracka-raster.mjs: en ny kuststräckas rutnät ska bara ha
 * havet som farbart vatten, inte insjöarna innanför kusten.
 *
 * Kartrutorna sparas per kartdatum i cachemappen (förvalt
 * node_modules/.cache/kustlinje, samma som kontrollera-rutter-mot-kustlinje.ts).
 * `pbf` och `@mapbox/vector-tile` följer med maplibre-gl.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import Pbf from 'pbf'
import { VectorTile } from '@mapbox/vector-tile'

const TILEJSON = 'https://tiles.openfreemap.org/planet'
const KLIENT = 'route-land-check/1.0'
const Z = 14
const N = 2 ** Z
export const FORVALD_CACHE = 'node_modules/.cache/kustlinje'
/** Bredden på en brygga som kartan har ritat som en linje, i meter. */
export const BRYGGA_BREDD_M = 3
/** Vattenytans klass för hav i kartrutorna, se HAV OCH INSJÖ. */
const HAVSKLASS = 'ocean'
/** Så nära en brygga får en linje gå, i meter. Mot strand gäller maskernas egen marginal (5 m). */
export const BRYGGA_MARGINAL_M = 2
/** Vägklasser i lagret "transportation" som räknas som byggda över vatten när de inte är bro eller tunnel. Färjor och spår räknas inte. */
const VAGAR = new Set(['path', 'track', 'service', 'minor', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway', 'raceway', 'busway'])
/** Är kartans objekt en brygga, eller en väg som ligger på något byggt? Avgörs här; att den ligger över vatten avgörs av rutnätet. */
const arPir = f => f.properties.class === 'pier' && (f.type === 2 || f.type === 3)
const arVagUtanBro = f => (f.type === 2 || f.type === 3) && VAGAR.has(f.properties.class) && f.properties.brunnel === undefined
const arBrygga = f => arPir(f) || arVagUtanBro(f)
/** Så nära land räknas en väg över vatten inte som byggd: vägen är inte ritad lika noga som stranden. */
export const VAG_FRAN_LAND_M = 5
/** Så nära änden på en bro räknas en väg över vatten inte som byggd: det är vägen fram till brofästet. */
export const BROFASTE_M = 25

/**
 * Maskernas fönster: rastret delas i fasta fönster på MASKFONSTER_RUTOR rutor
 * per sida, räknat från rastrets sydvästra hörn. Meternätet i vattenraster()
 * läggs ut från fönstrets mitt, så samma fönster ger alltid samma nät.
 * Finmasken och strandmasken räknas båda i de här fönstren. Då beror svaret
 * för en ruta bara på kartan och rastret, aldrig på vad som räknas runt om.
 */
export const MASKFONSTER_RUTOR = 88 // cirka 2,2 km
/** Fönstret som rutan (rad, kolumn) ligger i: dess första rad och kolumn. */
export const maskfonsterFor = (r, c) => [r - (r % MASKFONSTER_RUTOR), c - (c % MASKFONSTER_RUTOR)]
/** Fönstrets rutor [r0, r1) × [c0, c1) och kartutsnittet det räknas i: en ruta extra åt varje håll, för marginalen når in i grannrutorna. */
export function maskfonster(R, r0, c0) {
  const r1 = Math.min(R.rows, r0 + MASKFONSTER_RUTOR), c1 = Math.min(R.cols, c0 + MASKFONSTER_RUTOR)
  return {
    r1, c1,
    utsnitt: {
      s: R.bbox.s + (r0 - 1) * R.cellLat, n: R.bbox.s + (r1 + 1) * R.cellLat,
      w: R.bbox.w + (c0 - 1) * R.cellLng, e: R.bbox.w + (c1 + 1) * R.cellLng,
    },
  }
}

const rutaX = lng => ((lng + 180) / 360) * N
const rutaY = lat => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * N
const lngAv = fx => (fx / N) * 360 - 180
const latAv = fy => (Math.atan(Math.sinh(Math.PI * (1 - (2 * fy) / N))) * 180) / Math.PI

let rutmall = ''
/** Hämtar de kartrutor som saknas i cachen. Svarar med mappen och kartans datum. */
export async function hamtaRutor(behov, cache = FORVALD_CACHE) {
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
    // Skrivs under ett eget namn och byter sedan namn i ett steg. Byggskripten
    // kör flera processer mot samma cache, och en process som såg en halvskriven
    // ruta läste den som tom: allt i rutan blev land. MÄTT 2026-12-31: en
    // körning som hämtade 4 689 rutor med tre processer gav 68 612 spärrade
    // rutor i finmasken, mot 65 213 i två körningar med fylld cache.
    const tillfallig = `${fil}.${process.pid}.tmp`
    writeFileSync(tillfallig, new Uint8Array(await r.arrayBuffer()))
    renameSync(tillfallig, fil)
  }
  return { mapp, karta }
}

/**
 * Vattenytorna inom en ruta på kartan, som rutnät med en meter per ruta.
 *
 * Svaret: { B, H, vatten, brygga, karta, tillRuta(lat, lng), tillLatLng(k, r) }.
 * vatten[r * B + k] är 1 för kartans vattenyta, också under en brygga.
 * brygga[r * B + k] är 1 där en brygga ligger över vattenytan. Den som vill
 * ha bryggorna som hinder läser båda: fritt vatten är vatten utan brygga.
 * Rad 0 är längst i norr. tillRuta ger
 * läget i rutnätet som decimaltal: rutan är Math.floor av dem.
 */
export async function vattenraster({ s, w, n, e }, cache = FORVALD_CACHE, { hav: medHav = false } = {}) {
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
  // Bara på begäran (se HAV OCH INSJÖ ovan): 1 där vattenytan är hav.
  const hav = medHav ? new Uint8Array(B * H) : null
  const fyllt = new Uint8Array(B)
  /** Bryggor i rutnätets koordinater: [typ, delar, vag], där delar är [xs, ys] per ring eller linje och vag säger att det är en väg över vatten och ingen brygga. Läggs på sist, över alla kartrutors vatten. */
  const bryggor = []
  /** Broarnas ändar i rutnätets koordinater, se BROFASTE_M. */
  const brofasten = []
  for (const nyckel of behov) {
    const [tx, ty] = nyckel.split('_').map(Number)
    const kartruta = new VectorTile(new Pbf(readFileSync(join(mapp, `${Z}_${nyckel}.pbf`))))
    const vagar = kartruta.layers['transportation']
    for (let i = 0; vagar && i < vagar.length; i++) {
      const f = vagar.feature(i)
      // En brygga är alltid ett hinder, också när den bär en brotagg (en landgång).
      const bro = !arPir(f) && f.type === 2 && f.properties.brunnel === 'bridge'
      if (!bro && !arBrygga(f)) continue
      const delar = []
      for (const ring of f.loadGeometry()) {
        const xs = [], ys = []
        for (const p of ring) {
          xs.push(kol((lngAv(tx + p.x / f.extent) - LNG0) * KX))
          ys.push(rad((latAv(ty + p.y / f.extent) - LAT0) * KY))
        }
        if (!bro) { delar.push([xs, ys]); continue }
        // Brons ändar. En ände på kartrutans klippkant är ingen ände: bron fortsätter i grannrutan.
        for (const [q, p] of [[0, ring[0]], [xs.length - 1, ring[ring.length - 1]]])
          if (p && p.x > 0 && p.x < f.extent && p.y > 0 && p.y < f.extent) brofasten.push(xs[q], ys[q])
      }
      if (!bro) bryggor.push([f.type, delar, !arPir(f)])
    }
    const lager = kartruta.layers['water']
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
      const arHav = hav !== null && f.properties.class === HAVSKLASS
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
        for (let k = k0; k <= k1; k++) if (fyllt[k]) { vatten[r * B + k] = 1; if (arHav) hav[r * B + k] = 1 }
      }
    }
  }
  // Bryggorna, sist: en brygga i en kartrutas kant når in i grannrutan, och
  // grannens vattenyta ska inte fylla igen den.
  let bryggrutor = 0
  const brygga = new Uint8Array(B * H)
  const HALV = BRYGGA_BREDD_M / 2
  // Kartans vattenyta lämnas orörd i svaret. kvar är vattnet som ännu inte har något byggt över sig.
  const vatten0 = vatten
  const kvar = Uint8Array.from(vatten)
  const vagMinne = new Map()
  /** Räknas vägen som byggd i den här punkten på sin mittlinje? Se VAG_FRAN_LAND_M och BROFASTE_M. */
  const vagByggd = (cx, cy) => {
    const nyckel = Math.round(cy) * 100_003 + Math.round(cx)
    let svar = vagMinne.get(nyckel)
    if (svar !== undefined) return svar
    svar = true
    for (let q = 0; svar && q < brofasten.length; q += 2) {
      const ex = brofasten[q] - cx, ey = brofasten[q + 1] - cy
      if (ex * ex + ey * ey <= BROFASTE_M * BROFASTE_M) svar = false
    }
    const R0 = VAG_FRAN_LAND_M
    for (let r = Math.floor(cy - R0); svar && r <= Math.ceil(cy + R0); r++)
      for (let k = Math.floor(cx - R0); k <= Math.ceil(cx + R0); k++) {
        if (r < 0 || r >= H || k < 0 || k >= B || vatten0[r * B + k]) continue
        const ex = k + 0.5 - cx, ey = r + 0.5 - cy
        if (ex * ex + ey * ey <= R0 * R0) { svar = false; break }
      }
    vagMinne.set(nyckel, svar)
    return svar
  }
  for (const [typ, delar, vag] of bryggor) {
    if (typ === 3) {
      // En yta: jämn-udda över ytans alla ringar, provat i rutans mitt.
      let minR = Infinity, maxR = -Infinity
      for (const [, ys] of delar) for (const y of ys) { if (y < minR) minR = y; if (y > maxR) maxR = y }
      for (let r = Math.max(0, Math.floor(minR)); r <= Math.min(H - 1, Math.ceil(maxR)); r++) {
        const yc = r + 0.5
        const skar = []
        for (const [xs, ys] of delar)
          for (let a = 0, b = xs.length - 1; a < xs.length; b = a++) {
            if ((ys[b] > yc) === (ys[a] > yc)) continue
            skar.push(xs[b] + ((yc - ys[b]) * (xs[a] - xs[b])) / (ys[a] - ys[b]))
          }
        skar.sort((p, q) => p - q)
        for (let q = 0; q + 1 < skar.length; q += 2) {
          const ka = Math.max(0, Math.ceil(skar[q] - 0.5)), kb = Math.min(B - 1, Math.ceil(skar[q + 1] - 0.5) - 1)
          for (let k = ka; k <= kb; k++) {
            if (!kvar[r * B + k]) continue
            if (vag && !vagByggd(k + 0.5, r + 0.5)) continue
            kvar[r * B + k] = 0; brygga[r * B + k] = 1; bryggrutor++
          }
        }
      }
    }
    // En linje, och en ytas kant: varje ruta vars mitt ligger inom halva bredden från sträckan.
    // Kanten tas med så att en yta som är smalare än en ruta inte faller mellan rutornas mittpunkter.
    for (const [xs, ys] of delar)
      for (let a = 0; a + 1 < xs.length; a++) {
        const x0 = xs[a], y0 = ys[a], x1 = xs[a + 1], y1 = ys[a + 1]
        const h = typ === 3 ? 0.5 : HALV
        const ka = Math.max(0, Math.floor(Math.min(x0, x1) - h)), kb = Math.min(B - 1, Math.ceil(Math.max(x0, x1) + h))
        const ra = Math.max(0, Math.floor(Math.min(y0, y1) - h)), rb = Math.min(H - 1, Math.ceil(Math.max(y0, y1) + h))
        const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy
        for (let r = ra; r <= rb; r++)
          for (let k = ka; k <= kb; k++) {
            if (!kvar[r * B + k]) continue
            const px = k + 0.5 - x0, py = r + 0.5 - y0
            const u = l2 === 0 ? 0 : Math.max(0, Math.min(1, (px * dx + py * dy) / l2))
            const ex = px - u * dx, ey = py - u * dy
            if (ex * ex + ey * ey > h * h) continue
            if (vag && !vagByggd(x0 + u * dx, y0 + u * dy)) continue
            kvar[r * B + k] = 0; brygga[r * B + k] = 1; bryggrutor++
          }
      }
  }
  return { B, H, vatten, brygga, karta, tillRuta, tillLatLng, bryggrutor, ...(hav ? { hav } : {}) }
}

/**
 * Bryggorna i de angivna kartrutorna ("x_y" på zoom 14), med kartans egen
 * geometri i latitud och longitud och utan rutnät: [{ typ, delar }], där typ
 * är 2 för en linje och 3 för en yta och delar är linjer eller ringar av
 * [lat, lng]. Till för kontroller som ska vara oberoende av rutnätet ovan.
 * En brygga som når över en kartrutas kant kommer med en gång per kartruta.
 * Bara bryggor (class pier). Vägarna över vatten har undantag som kräver
 * rutnätet (se VÄGAR ÖVER VATTEN) och kommer bara med när vagar är satt.
 */
export async function bryggorIRutor(nycklar, cache = FORVALD_CACHE, { vagar = false } = {}) {
  const { mapp, karta } = await hamtaRutor(nycklar, cache)
  const bryggor = []
  for (const nyckel of nycklar) {
    const [tx, ty] = nyckel.split('_').map(Number)
    const lager = new VectorTile(new Pbf(readFileSync(join(mapp, `${Z}_${nyckel}.pbf`)))).layers['transportation']
    for (let i = 0; lager && i < lager.length; i++) {
      const f = lager.feature(i)
      if (!(vagar ? arBrygga(f) : arPir(f))) continue
      bryggor.push({
        typ: f.type,
        delar: f.loadGeometry().map(ring => ring.map(p => [latAv(ty + p.y / f.extent), lngAv(tx + p.x / f.extent)])),
      })
    }
  }
  return { karta, bryggor }
}
/** Kartrutan ("x_y" på zoom 14) som en punkt ligger i. */
export const kartrutaFor = (lat, lng) => `${Math.floor(rutaX(lng))}_${Math.floor(rutaY(lat))}`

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
