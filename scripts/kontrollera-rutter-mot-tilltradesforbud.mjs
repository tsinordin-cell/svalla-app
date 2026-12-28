/**
 * kontrollera-rutter-mot-tilltradesforbud.mjs: går varje färdigräknad rutt mot
 * områdenas exakta gränser, var femte meter. En enda punkt i ett område med
 * tillträdesförbud ger felkod 1.
 *
 * Det här är facit för spärren i src/lib/landMask.ts. Motorn spärrar rutor på
 * 25 m, och den här kontrollen läser gränserna i src/lib/data/tilltradesforbud.json
 * direkt, utan rutor. Stämmer de två inte överens syns det här.
 *
 *   node scripts/kontrollera-rutter-mot-tilltradesforbud.mjs [--fil=<ruttfil>] [--visa=20]
 *
 * Hamnarnas egna lägen kontrolleras också: en hamn i ett område kan aldrig få
 * en rutt som håller.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { iOmrade } from './lib/tilltradesforbud.mjs'

const ROT = join(fileURLToPath(import.meta.url), '..', '..')
const flagga = namn => process.argv.find(a => a.startsWith(`--${namn}=`))?.slice(namn.length + 3)
const FIL = flagga('fil') ?? join(ROT, 'src/lib/data/precomputed-routes.json')
const VISA = Number(flagga('visa') ?? 20)
const STEG_M = 5

const { omraden } = JSON.parse(readFileSync(join(ROT, 'src/lib/data/tilltradesforbud.json'), 'utf8'))
const rutter = JSON.parse(readFileSync(FIL, 'utf8')).routes
const hamnar = JSON.parse(readFileSync(join(ROT, 'src/lib/data/hamnlagen.json'), 'utf8')).hamnar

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
process.exit(traffar.size > 0 || hamnarI.length > 0 ? 1 : 0)
