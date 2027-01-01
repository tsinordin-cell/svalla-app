/**
 * Bygger src/lib/data/broar-i-kartan.json: varje bro i kartan som ligger över
 * vatten där en rutt kan gå, med brodelarna knutna till broregistret.
 *
 * VARFÖR: planeraren ska aldrig tiga om en bro. MÄTT 2026-12-29: 1 062 av
 * 3 063 färdigräknade rutter går under minst en bro, på 14 ställen, och på
 * tio av dem sa planeraren ingenting. src/lib/broar.ts korsar ruttens linje
 * med brodelarna i den här filen. En del som är knuten till en bro i
 * src/lib/data/broregister.json ger brons namn och höjd, en del som inte är
 * det ger raden "bro som saknas i vårt register". Så syns också en bro som
 * ingen har lagt in.
 *
 * KÄLLAN är samma kartrutor som kustlinjekontrollen läser (OpenFreeMap,
 * zoom 14, lagret transportation). En brodel är en väg, ett spår eller en
 * gångväg med brunnel=bridge, eller en broyta (class=bridge).
 *
 * VILKA RUTOR: alla kartrutor där rastret har vatten och där rutan själv
 * eller en granne har land. En bro går från land till land, och en rutt går
 * bara i rastrets vatten. En passagezon räknas som vatten även där rastret
 * har land. MÄTT 2026-12-29: se talet kartrutor i filen.
 *
 * VILKA DELAR SPARAS: de som någonstans ligger högst en rasterruta (25 m)
 * från rastrets vatten eller i en passagezon. Broar över land och över
 * motorvägar faller bort. Provet görs var femte meter längs delen.
 *
 * KNYTNINGEN: varje bro i registret har vid-punkter, en på varje brodel som
 * hör till bron. En del knyts till den bro vars vid-punkt ligger närmast, om
 * den ligger inom VID_M. Sedan följs bron vidare: en del som ligger inom
 * INTILL_M från en knuten del hör till samma bro, så länge den ligger inom
 * LANGST_M från brons vid-punkter. Kartrutorna klipper broar i bitar, och en
 * bro har körbana, gångbana och broyta var för sig. MÄTT 2026-12-29: utan
 * det steget låg 19 delar av Västerbron, Nockebybron, Lidingöbroarna och
 * Essingeleden oknutna, och en rutt under bron på ett annat ställe än de
 * färdigräknade hade fått raden om en bro som saknas i registret.
 *
 * Följden är att en bro som ligger tätt intill en bro i registret får den
 * brons namn. Planeraren säger då rätt sak om stället (en bro, och vad vi vet
 * om höjden), men namnet kan vara grannens.
 *
 * EN FIL PER KUSTSTRÄCKA (2026-12-31). Utan --stracka gäller Stockholms
 * karta, register och fil, som förut. Med --stracka=<id> gäller sträckans
 * karta (KANDA_STRACKOR i src/lib/kuststrackor.ts) och filerna med samma namn
 * under src/lib/data/strackor/<id>/. I överlappet mellan två sträckor står en
 * brodel i bådas filer. En bro där står i den första sträckans register.
 *
 *   npx tsx scripts/bygg-broar-ur-kartan.ts                     skriver Stockholms fil
 *   npx tsx scripts/bygg-broar-ur-kartan.ts --stracka=<id>      skriver sträckans fil
 *   npx tsx scripts/bygg-broar-ur-kartan.ts [--stracka=<id>] --kontroll   jämför med filen som finns
 *
 * Kräver nätet första gången (kartrutorna sparas i node_modules/.cache/kustlinje).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import Pbf from 'pbf'
import { VectorTile } from '@mapbox/vector-tile'
import { KANDA_STRACKOR } from '../src/lib/kuststrackor'
import { hamtaRutor } from './lib/kartvatten.mjs'
import { strackansFiler } from './lib/stracka.mjs'

const FILER = strackansFiler(process.cwd())
const STRACKA = KANDA_STRACKOR.find(s => s.id === (FILER.id ?? 'stockholm'))
if (!STRACKA) { console.error(`okänd sträcka: ${FILER.id}. Kända: ${KANDA_STRACKOR.map(s => s.id).join(', ')}`); process.exit(1) }
const { pointOnLand, inMaskCoverage, iPassagezon } = STRACKA.karta
const register = FILER.las('broregister.json') as { broar: Array<{ namn: string; vid: number[][] }> }
const UT = FILER.id ? `src/lib/data/strackor/${FILER.id}/broar-i-kartan.json` : 'src/lib/data/broar-i-kartan.json'
const Z = 14, N = 2 ** Z
/** Så långt från en vid-punkt får en brodel ligga för att knytas till bron, i meter. */
const VID_M = 15
/** Så nära en knuten del ska en del ligga för att höra till samma bro, i meter. */
const INTILL_M = 25
/** Så långt från brons vid-punkter följs bron som mest, i meter. Lilla Lidingöbron är 795 m i kartan. */
const LANGST_M = 900
/** Prov per kartruta åt varje håll när rutorna med vatten och land letas upp. */
const PROV = 64
/**
 * Sträckans yta, med marginal. Rutor utanför rastret faller bort i provet.
 * Stockholms ruta står kvar som den var, så att filen blir densamma.
 */
const OMRADE = FILER.id
  ? { s: STRACKA.omfang.s - 0.1, n: STRACKA.omfang.n + 0.1, w: STRACKA.omfang.w - 0.2, e: STRACKA.omfang.e + 0.2 }
  : { s: 57, n: 61.5, w: 15.5, e: 20.5 }

const rutaX = (lng: number) => Math.floor(((lng + 180) / 360) * N)
const rutaY = (lat: number) => Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * N)
const lngAv = (x: number) => (x / N) * 360 - 180
const latAv = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / N))) * 180) / Math.PI
const meter = (a: number[], b: number[]) =>
  Math.hypot((b[0]! - a[0]!) * 111_320, (b[1]! - a[1]!) * 111_320 * Math.cos((a[0]! * Math.PI) / 180))

/** Kartrutor med vatten i rastret och land i rutan eller hos en granne. */
function rutorMedBroar(): string[] {
  const vatten = new Set<string>(), land = new Set<string>()
  for (let x = rutaX(OMRADE.w); x <= rutaX(OMRADE.e); x++) {
    for (let y = rutaY(OMRADE.n); y <= rutaY(OMRADE.s); y++) {
      // 64 prov åt varje håll är ett prov var 19:e meter, tätare än rastrets
      // rutor på 25 m. Med 16 prov (var 78:e meter) kunde en smal kanal falla
      // mellan proven, och kartrutan med dess broar hade aldrig lästs.
      let v = false, l = false
      for (let i = 0; i < PROV && !(v && l); i++) {
        for (let j = 0; j < PROV && !(v && l); j++) {
          const lat = latAv(y + (i + 0.5) / PROV), lng = lngAv(x + (j + 0.5) / PROV)
          if (!inMaskCoverage(lat, lng)) continue
          if (iPassagezon(lat, lng)) v = true
          if (pointOnLand(lat, lng)) l = true
          else v = true
        }
      }
      if (v) vatten.add(`${x}_${y}`)
      if (l) land.add(`${x}_${y}`)
    }
  }
  const ut: string[] = []
  for (const k of vatten) {
    const [x, y] = k.split('_').map(Number) as [number, number]
    let harLand = false
    for (let dx = -1; dx <= 1 && !harLand; dx++) {
      for (let dy = -1; dy <= 1; dy++) if (land.has(`${x + dx}_${y + dy}`)) { harLand = true; break }
    }
    if (harLand) ut.push(k)
  }
  return ut.sort()
}

/** Ligger punkten i rastrets vatten, högst en ruta från det eller i en passagezon? */
function vidVatten(lat: number, lng: number): boolean {
  if (!inMaskCoverage(lat, lng)) return false
  if (iPassagezon(lat, lng)) return true
  const dLat = 25 / 111_320, dLng = 25 / (111_320 * Math.cos((lat * Math.PI) / 180))
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const a = lat + i * dLat, b = lng + j * dLng
      if (inMaskCoverage(a, b) && !pointOnLand(a, b)) return true
    }
  }
  return false
}

function overVatten(p: number[][]): boolean {
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, b = p[i + 1]!
    const steg = Math.max(1, Math.ceil(meter(a, b) / 5))
    for (let s = 0; s <= steg; s++) {
      if (vidVatten(a[0]! + ((b[0]! - a[0]!) * s) / steg, a[1]! + ((b[1]! - a[1]!) * s) / steg)) return true
    }
  }
  return false
}

/** Kortaste avstånd i meter från en punkt till en dels sträckor. */
function meterTillDel(q: number[], p: number[][]): number {
  const kx = 111_320 * Math.cos((q[0]! * Math.PI) / 180), ky = 111_320
  let bast = Infinity
  for (let i = 0; i + 1 < p.length; i++) {
    const ax = (p[i]![1]! - q[1]!) * kx, ay = (p[i]![0]! - q[0]!) * ky
    const bx = (p[i + 1]![1]! - q[1]!) * kx, by = (p[i + 1]![0]! - q[0]!) * ky
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy
    const t = l2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0
    bast = Math.min(bast, Math.hypot(ax + t * dx, ay + t * dy))
  }
  return bast
}

type Del = { k: string; s?: string; b?: number; p: number[][] }

async function bygg(): Promise<{ karta: string; rutor: number; delar: Del[] }> {
  const behov = rutorMedBroar()
  const { mapp, karta } = (await hamtaRutor(behov)) as { mapp: string; karta: string }
  const sedda = new Set<string>()
  const delar: Del[] = []
  for (const nyckel of behov) {
    const [x, y] = nyckel.split('_').map(Number) as [number, number]
    const buf = readFileSync(join(mapp, `${Z}_${nyckel}.pbf`))
    if (buf.length === 0) continue
    const lager = new VectorTile(new Pbf(buf)).layers['transportation']
    if (!lager) continue
    for (let i = 0; i < lager.length; i++) {
      const f = lager.feature(i), e = f.properties as Record<string, unknown>
      if (e.brunnel !== 'bridge' && e.class !== 'bridge') continue
      const g = f.toGeoJSON(x, y, Z).geometry as { type: string; coordinates: unknown }
      const linjer = (g.type === 'LineString' ? [g.coordinates]
        : g.type === 'MultiLineString' || g.type === 'Polygon' ? g.coordinates
          : g.type === 'MultiPolygon' ? (g.coordinates as unknown[][]).flat() : []) as number[][][]
      for (const l of linjer) {
        const p = l.map(([lng, lat]) => [Number(lat!.toFixed(6)), Number(lng!.toFixed(6))])
        if (p.length < 2) continue
        const avtryck = `${e.class}|${p.join(';')}`
        if (sedda.has(avtryck)) continue
        sedda.add(avtryck)
        if (!overVatten(p)) continue
        const d: Del = { k: String(e.class), p }
        if (typeof e.subclass === 'string') d.s = e.subclass
        delar.push(d)
      }
    }
  }
  delar.sort((a, b) => a.p[0]![0]! - b.p[0]![0]! || a.p[0]![1]! - b.p[0]![1]! || a.k.localeCompare(b.k) || a.p.length - b.p.length)

  // Knyt delarna till broregistret.
  const broar = register.broar
  for (const d of delar) {
    let bast = VID_M, vem = -1
    broar.forEach((bro, i) => {
      for (const q of bro.vid) {
        const m = meterTillDel(q, d.p)
        if (m < bast) { bast = m; vem = i }
      }
    })
    if (vem >= 0) d.b = vem
  }
  const mellanDelar = (a: Del, b: Del): number => Math.min(
    ...a.p.map(q => meterTillDel(q, b.p)), ...b.p.map(q => meterTillDel(q, a.p)))
  // Grannar räknas en gång. Sedan knyts den oknutna del som ligger närmast
  // en bros vid-punkter först, till just den bron. VARFÖR (2026-12-29): med
  // första bästa granne följde Gröndalsbrons höjd med Essingeleden 375 m
  // norrut, förbi Essingebron, som har en annan höjd.
  const grannar: number[][] = delar.map(() => [])
  for (let i = 0; i < delar.length; i++) {
    for (let j = i + 1; j < delar.length; j++) {
      if (Math.abs(delar[i]!.p[0]![0]! - delar[j]!.p[0]![0]!) > 0.02) continue
      if (mellanDelar(delar[i]!, delar[j]!) < INTILL_M) { grannar[i]!.push(j); grannar[j]!.push(i) }
    }
  }
  const tillVid = (i: number, b: number): number => Math.min(...broar[b]!.vid.map(q => meterTillDel(q, delar[i]!.p)))
  for (;;) {
    let bast = LANGST_M, vilken = -1, vem = -1
    delar.forEach((d, i) => {
      if (d.b !== undefined) return
      for (const b of new Set(grannar[i]!.map(j => delar[j]!.b).filter((x): x is number => x !== undefined))) {
        const m = tillVid(i, b)
        if (m < bast || (m === bast && vilken >= 0 && b < vem)) { bast = m; vilken = i; vem = b }
      }
    })
    if (vilken < 0) break
    delar[vilken]!.b = vem
  }
  broar.forEach((bro, i) => {
    for (const q of bro.vid) {
      if (!delar.some(d => d.b === i && meterTillDel(q, d.p) < VID_M)) {
        throw new Error(`${bro.namn}: vid-punkten ${q.join(', ')} ligger inte på någon brodel i kartan`)
      }
    }
  })
  return { karta, rutor: behov.length, delar }
}

async function main(): Promise<void> {
  const svar = await bygg()
  const fil = {
    _kommentar: 'Kartans brodelar över vatten där en rutt kan gå, knutna till broregistret (b = index i broregister.json, saknas för broar som inte finns där). Byggd av scripts/bygg-broar-ur-kartan.ts, ändra inte för hand. k = slag i kartan, s = underslag, p = [lat, lng, lat, lng, ...].',
    karta: svar.karta,
    kartrutor: svar.rutor,
    delar: svar.delar.map(d => ({ k: d.k, ...(d.s ? { s: d.s } : {}), ...(d.b !== undefined ? { b: d.b } : {}), p: d.p.flat() })),
  }
  const text = `${JSON.stringify(fil).replace('"delar":[', '"delar":[\n').replace(/\},\{"k"/g, '},\n{"k"').replace(/\]\}\]\}$/, ']}\n]}')}\n`
  const knutna = svar.delar.filter(d => d.b !== undefined).length
  console.log(`karta ${svar.karta} | kartrutor ${svar.rutor} | brodelar över vatten ${svar.delar.length} | knutna till registret ${knutna}`)
  if (process.argv.includes('--kontroll')) {
    if (readFileSync(UT, 'utf8') !== text) { console.error(`${UT} stämmer inte med kartan och registret. Kör scripts/bygg-broar-ur-kartan.ts.`); process.exit(1) }
    console.log('filen stämmer')
  } else {
    writeFileSync(UT, text)
    console.log(`skrev ${UT} (${(text.length / 1024).toFixed(0)} kB)`)
  }
}

main().catch(e => { console.error(e instanceof Error ? e.message : e); process.exit(1) })
