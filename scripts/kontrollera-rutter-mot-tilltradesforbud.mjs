/**
 * kontrollera-rutter-mot-tilltradesforbud.mjs: går varje färdigräknad rutt mot
 * områdenas exakta gränser, var femte meter. En enda punkt i ett område med
 * tillträdesförbud ger felkod 1.
 *
 * Det här är facit för spärren i src/lib/landMask.ts. Motorn spärrar rutor på
 * 25 m, och den här kontrollen läser gränserna i src/lib/data/tilltradesforbud.json
 * direkt, utan rutor. Stämmer de två inte överens syns det här.
 *
 *   node scripts/kontrollera-rutter-mot-tilltradesforbud.mjs [--fil=<ruttfil>] [--visa=20] [--stracka=<id>]
 *
 * Hamnarnas egna lägen kontrolleras också: en hamn i ett område kan aldrig få
 * en rutt som håller.
 *
 * MARGINALEN (2026-12-28): motorn spärrar också rutan intill varje område, så
 * en väg ligger minst en ruta från närmaste gräns. Här mäts avståndet exakt,
 * sträcka mot sträcka, för varje rutt. En rutt närmare än MARGINAL_GOLV_M ger
 * felkod 1.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { iOmrade, MARGINAL_GOLV_M } from './lib/tilltradesforbud.mjs'
import { strackansFiler } from './lib/stracka.mjs'

const ROT = join(fileURLToPath(import.meta.url), '..', '..')
const flagga = namn => process.argv.find(a => a.startsWith(`--${namn}=`))?.slice(namn.length + 3)
const FIL = flagga('fil') ?? join(ROT, 'src/lib/data/precomputed-routes.json')
const VISA = Number(flagga('visa') ?? 20)
const STEG_M = 5

// Stockholms filer, eller en annan kuststräckas med --stracka=<id> (scripts/lib/stracka.mjs).
const FILER = strackansFiler(ROT)
const { omraden } = FILER.las('tilltradesforbud.json')
const rutter = JSON.parse(readFileSync(FIL, 'utf8')).routes
const hamnar = FILER.las('hamnlagen.json', { hamnar: {} }).hamnar

// Områdena i ett grovt rutnät, så att varje provpunkt bara ställs mot dem som ligger nära.
const NAT = 0.02
const nat = new Map()
for (const o of omraden) {
  const [s, w, n, e] = o.ram
  for (let a = Math.floor(s / NAT); a <= Math.floor(n / NAT); a++) {
    for (let b = Math.floor(w / NAT); b <= Math.floor(e / NAT); b++) {
      const k = a * 100000 + b
      if (!nat.has(k)) nat.set(k, [])
      nat.get(k).push(o)
    }
  }
}
const omradeVid = (lat, lng) => {
  for (const o of nat.get(Math.floor(lat / NAT) * 100000 + Math.floor(lng / NAT)) ?? []) if (iOmrade(lat, lng, o)) return o
  return null
}

let prov = 0, medVag = 0
const traffar = new Map() // ruttens id → { omrade, punkter }
const perOmrade = new Map()
for (const r of rutter) {
  const w = r.waypoints
  if (!w || w.length < 2) continue
  medVag++
  for (let i = 0; i + 1 < w.length; i++) {
    const [la1, ln1] = w[i], [la2, ln2] = w[i + 1]
    const m = Math.hypot((la2 - la1) * 111320, (ln2 - ln1) * 111320 * Math.cos((la1 * Math.PI) / 180))
    const steg = Math.max(1, Math.ceil(m / STEG_M))
    for (let k = i === 0 ? 0 : 1; k <= steg; k++) {
      const t = k / steg
      prov++
      const o = omradeVid(la1 + (la2 - la1) * t, ln1 + (ln2 - ln1) * t)
      if (!o) continue
      const rad = traffar.get(r.id) ?? { omrade: o, punkter: 0 }
      rad.punkter++
      traffar.set(r.id, rad)
      if (!perOmrade.has(o.id)) perOmrade.set(o.id, { o, rutter: new Set() })
      perOmrade.get(o.id).rutter.add(r.id)
    }
  }
}

// ── Avståndet till närmaste gräns, exakt ────────────────────────────────────
// Två sträckor som inte korsar varandra är närmast vid en ände av någon av dem.
const M = 111320
const tillStracka = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}
const sida = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
const korsar = (a, b, c, d) => sida(a, b, c) !== sida(a, b, d) && sida(c, d, a) !== sida(c, d, b)
const mellan = (a, b, c, d) => korsar(a, b, c, d) ? 0 : Math.min(
  tillStracka(a[0], a[1], c[0], c[1], d[0], d[1]), tillStracka(b[0], b[1], c[0], c[1], d[0], d[1]),
  tillStracka(c[0], c[1], a[0], a[1], b[0], b[1]), tillStracka(d[0], d[1], a[0], a[1], b[0], b[1]))
const SOK_M = 150 // längre bort än så mäts inte: frågan är vilka som ligger nära
const narmast = [] // [ruttens id, meter, områdets namn]
for (const r of rutter) {
  const w = r.waypoints
  if (!w || w.length < 2) continue
  let bast = Infinity, vem = ''
  for (const o of omraden) {
    const [os, ow, on, oe] = o.ram
    const k = M * Math.cos((((os + on) / 2) * Math.PI) / 180)
    const dLa = SOK_M / M, dLn = SOK_M / k
    const P = ([la, ln]) => [(ln - ow) * k, (la - os) * M]
    for (let i = 0; i + 1 < w.length; i++) {
      const [la1, ln1] = w[i], [la2, ln2] = w[i + 1]
      if (Math.max(la1, la2) < os - dLa || Math.min(la1, la2) > on + dLa || Math.max(ln1, ln2) < ow - dLn || Math.min(ln1, ln2) > oe + dLn) continue
      const a = P(w[i]), b = P(w[i + 1])
      for (const ring of o.ringar) {
        for (let j = 0; j + 1 < ring.length; j++) {
          const d = mellan(a, b, P(ring[j]), P(ring[j + 1]))
          if (d < bast) { bast = d; vem = o.namn }
        }
      }
    }
  }
  if (bast < SOK_M) narmast.push([r.id, bast, vem])
}
narmast.sort((a, b) => a[1] - b[1])
const under = g => narmast.filter(x => x[1] < g).length
const forNara = narmast.filter(x => x[1] < MARGINAL_GOLV_M)

const hamnarI = []
for (const [id, h] of Object.entries(hamnar)) {
  const o = omradeVid(h.lage[0], h.lage[1])
  if (o) hamnarI.push(`${id} (${o.namn}, ${o.fran} till ${o.till})`)
}

console.log(`områden: ${omraden.length} | rutter med väg: ${medVag} | prov var ${STEG_M}:e meter: ${prov}`)
console.log(`rutter genom ett område med tillträdesförbud: ${traffar.size} | områden som berörs: ${perOmrade.size} | hamnar i ett område: ${hamnarI.length}`)
for (const { o, rutter: rs } of [...perOmrade.values()].sort((a, b) => b.rutter.size - a.rutter.size).slice(0, VISA)) {
  console.log(`  ${String(rs.size).padStart(4)} rutter  ${o.namn} (${o.skydd}, ${o.fran} till ${o.till}), till exempel ${[...rs][0]}`)
}
for (const h of hamnarI) console.log(`  HAMN I OMRÅDE: ${h}`)
console.log(`avstånd till närmaste gräns: under ${MARGINAL_GOLV_M} m: ${forNara.length} rutter | under 50 m: ${under(50)} | under 100 m: ${under(100)}`
  + (narmast.length ? ` | närmast ${narmast[0][1].toFixed(1)} m (${narmast[0][0]}, ${narmast[0][2]})` : ''))
for (const [id, m, namn] of forNara.slice(0, VISA)) console.log(`  FÖR NÄRA: ${id} ${m.toFixed(1)} m från ${namn}`)
process.exit(traffar.size > 0 || hamnarI.length > 0 || forNara.length > 0 ? 1 : 0)
