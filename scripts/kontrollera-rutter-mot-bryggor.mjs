#!/usr/bin/env node
/**
 * Går någon färdigräknad rutt tvärs över en brygga?
 *
 * VARFÖR
 *
 * En brygga eller pir (man_made=pier i OpenStreetMap) ligger över vatten i
 * kartan: vattenytan går obruten under den. scripts/kontrollera-rutter-mot-
 * kustlinje.ts prövar rutterna mot vattenytan och ser därför inte en brygga.
 * MÄTT 2026-12-27, innan bryggorna lades in i maskerna: 1 122 av 1 789
 * färdigräknade rutter korsade en brygga på 85 platser, bland annat
 * Hamnpiren i Nynäshamns gästhamn.
 *
 * VAD SOM PRÖVAS
 *
 * Varje sträcka i varje rutt mot kartans egen geometri, utan rutnät och utan
 * vägsökningens masker: skär sträckan en brygglinje eller kanten på en
 * bryggyta, eller ligger ett prov var femte meter inne i en bryggyta, är det
 * ett fel. Kontrollen delar ingen kod med maskerna utom läsningen av
 * kartrutorna (scripts/lib/kartvatten.mjs, bryggorIRutor).
 *
 * Kartan har ingen bredd för en brygga som är ritad som en linje. Kontrollen
 * säger alltså att rutten inte korsar bryggans mittlinje, inte hur nära den går.
 *
 * VAD SOM INTE PRÖVAS
 *
 * I grundutförandet bara kartans bryggor (class pier), också de med brotagg.
 * Maskerna räknar dessutom en väg eller gångyta över vatten utan brotagg som
 * byggd, för att fånga vågbrytare med en gångväg på (se VÄGAR ÖVER VATTEN i
 * scripts/lib/kartvatten.mjs). Den regeln har två undantag som kräver
 * rutnätet. Med --vagar prövas rutterna mot alla sådana vägar utan
 * undantagen. En vågbrytare utan väg på finns inte i kartrutorna alls.
 *
 * Kontrollen körs för hand, som kustlinjekontrollen: den behöver kartan.
 * Inget bygge och inget test kör den. Kör den efter varje omräkning av
 * rutterna och varje flyttad hamn.
 *
 * KÖR
 *   node scripts/kontrollera-rutter-mot-bryggor.mjs --cache=<mapp>
 *   Tillval: --fil=<ruttfil.json>  --lista=<ut.json>
 *            --vagar  prövar också mot varje väg utan brotagg, utan undantagen
 *                     vid land och brofästen. Grovt: en väg längs en kaj kan ge
 *                     falskt larm. Ger den 0 korsar ingen rutt någon sådan väg.
 * Felkod 1 om någon rutt korsar en brygga.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { bryggorIRutor, kartrutaFor, FORVALD_CACHE } from './lib/kartvatten.mjs'

const flagga = namn => process.argv.find(a => a.startsWith(`--${namn}=`))?.slice(namn.length + 3)
const FIL = flagga('fil') ?? 'src/lib/data/precomputed-routes.json'
const CACHE = flagga('cache') ?? FORVALD_CACHE
const LISTA = flagga('lista')
const PROV_M = 5

const rutter = JSON.parse(readFileSync(FIL, 'utf8')).routes.filter(r => Array.isArray(r.waypoints) && r.waypoints.length >= 2)
const meter = (a, b) => Math.hypot((a[0] - b[0]) * 111_320, (a[1] - b[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180))

// Kartrutorna längs rutterna, med grannarna: en sträcka kan snudda ett hörn mellan två prov.
const behov = new Set()
for (const r of rutter) {
  const w = r.waypoints
  for (let i = 0; i + 1 < w.length; i++) {
    const n = Math.max(1, Math.ceil(meter(w[i], w[i + 1]) / 50))
    for (let k = 0; k <= n; k++) {
      const [x, y] = kartrutaFor(w[i][0] + ((w[i + 1][0] - w[i][0]) * k) / n, w[i][1] + ((w[i + 1][1] - w[i][1]) * k) / n).split('_').map(Number)
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) behov.add(`${x + dx}_${y + dy}`)
    }
  }
}
const { karta, bryggor } = await bryggorIRutor([...behov], CACHE, { vagar: process.argv.includes('--vagar') })

// Rutnät för uppslag, 0,002 grader per fack.
const FACK = 0.002
const kanter = new Map(), ytor = new Map()
const lagg = (karta_, la0, la1, ln0, ln1, sak) => {
  for (let r = Math.floor(la0 / FACK); r <= Math.floor(la1 / FACK); r++)
    for (let k = Math.floor(ln0 / FACK); k <= Math.floor(ln1 / FACK); k++) {
      const n = `${r}_${k}`
      if (!karta_.has(n)) karta_.set(n, [])
      karta_.get(n).push(sak)
    }
}
let antalKanter = 0
for (const b of bryggor) {
  for (const del of b.delar)
    for (let i = 0; i + 1 < del.length; i++) {
      const p = del[i], q = del[i + 1]
      if (p[0] === q[0] && p[1] === q[1]) continue
      antalKanter++
      lagg(kanter, Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1]), [p[0], p[1], q[0], q[1]])
    }
  if (b.typ === 3) {
    let la0 = Infinity, la1 = -Infinity, ln0 = Infinity, ln1 = -Infinity
    for (const ring of b.delar) for (const p of ring) { la0 = Math.min(la0, p[0]); la1 = Math.max(la1, p[0]); ln0 = Math.min(ln0, p[1]); ln1 = Math.max(ln1, p[1]) }
    lagg(ytor, la0, la1, ln0, ln1, b.delar)
  }
}
const sida = (ax, ay, bx, by, cx, cy) => (cy - ay) * (bx - ax) - (by - ay) * (cx - ax)
/** Ligger c inom den ruta som a och b spänner upp? Används bara när c ligger på linjen genom a och b. */
const inom = (a, b, c) => Math.min(a[0], b[0]) <= c[0] && c[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= c[1] && c[1] <= Math.max(a[1], b[1])
/**
 * Skär eller nuddar sträckan a–b kanten s? Att nudda räknas som att korsa:
 * en rutt rakt genom ett hörn på en brygga, eller längs en bryggkant, är
 * lika fel som en som går tvärs över. (Förut räknades bara äkta korsningar,
 * och en rutt exakt genom en hörnpunkt gick fri. Hittat av en oberoende
 * granskning 2026-12-27.)
 */
const skar = (a, b, s) => {
  const p = [s[0], s[1]], q = [s[2], s[3]]
  const d1 = sida(a[1], a[0], b[1], b[0], p[1], p[0]), d2 = sida(a[1], a[0], b[1], b[0], q[1], q[0])
  const d3 = sida(p[1], p[0], q[1], q[0], a[1], a[0]), d4 = sida(p[1], p[0], q[1], q[0], b[1], b[0])
  if (d1 * d2 < 0 && d3 * d4 < 0) return true
  return (d1 === 0 && inom(a, b, p)) || (d2 === 0 && inom(a, b, q)) || (d3 === 0 && inom(p, q, a)) || (d4 === 0 && inom(p, q, b))
}
/** Jämn-udda över ytans alla ringar. */
const iYta = (ringar, lat, lng) => {
  let inne = false
  for (const ring of ringar)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      if ((ring[i][0] > lat) === (ring[j][0] > lat)) continue
      if (lng < ring[j][1] + ((lat - ring[j][0]) * (ring[i][1] - ring[j][1])) / (ring[i][0] - ring[j][0])) inne = !inne
    }
  return inne
}

const fel = []
let prov = 0
for (const r of rutter) {
  const w = r.waypoints
  const sedda = new Set()
  for (let i = 0; i + 1 < w.length; i++) {
    const a = w[i], b = w[i + 1]
    for (let rr = Math.floor(Math.min(a[0], b[0]) / FACK); rr <= Math.floor(Math.max(a[0], b[0]) / FACK); rr++)
      for (let k = Math.floor(Math.min(a[1], b[1]) / FACK); k <= Math.floor(Math.max(a[1], b[1]) / FACK); k++)
        for (const s of kanter.get(`${rr}_${k}`) ?? []) {
          if (!skar(a, b, s)) continue
          const vid = [Number(((s[0] + s[2]) / 2).toFixed(5)), Number(((s[1] + s[3]) / 2).toFixed(5))]
          const nyckel = vid.map(x => x.toFixed(4)).join(',')
          if (sedda.has(nyckel)) continue
          sedda.add(nyckel)
          fel.push({ id: r.id, vad: 'korsar', vid, franStartM: Math.round(meter(w[0], vid)), franSlutM: Math.round(meter(w[w.length - 1], vid)) })
        }
    const n = Math.max(1, Math.ceil(meter(a, b) / PROV_M))
    for (let k = 0; k <= n; k++) {
      const lat = a[0] + ((b[0] - a[0]) * k) / n, lng = a[1] + ((b[1] - a[1]) * k) / n
      prov++
      for (const ringar of ytor.get(`${Math.floor(lat / FACK)}_${Math.floor(lng / FACK)}`) ?? []) {
        if (!iYta(ringar, lat, lng)) continue
        const vid = [Number(lat.toFixed(5)), Number(lng.toFixed(5))]
        const nyckel = `yta ${vid.map(x => x.toFixed(3)).join(',')}`
        if (sedda.has(nyckel)) break
        sedda.add(nyckel)
        fel.push({ id: r.id, vad: 'i en bryggyta', vid, franStartM: Math.round(meter(w[0], vid)), franSlutM: Math.round(meter(w[w.length - 1], vid)) })
        break
      }
    }
  }
}
const medFel = new Set(fel.map(f => f.id))
const platser = new Map()
for (const f of fel) {
  const n = f.vid.map(x => x.toFixed(3)).join(',')
  if (!platser.has(n)) platser.set(n, { vid: f.vid, rutter: new Set() })
  platser.get(n).rutter.add(f.id)
}
console.log(`karta ${karta}: ${behov.size} kartrutor, ${bryggor.length} bryggor, ${antalKanter} kanter`)
console.log(`rutter: ${rutter.length} | prov var ${PROV_M}:e meter: ${prov} | rutter som korsar en brygga: ${medFel.size} | platser: ${platser.size}`)
for (const p of [...platser.values()].sort((a, b) => b.rutter.size - a.rutter.size).slice(0, 30))
  console.log(`  ${p.vid.join(',')}: ${p.rutter.size} rutter, till exempel ${[...p.rutter][0]}`)
if (LISTA) writeFileSync(LISTA, JSON.stringify({ karta, fel }, null, 1))
process.exit(medFel.size > 0 ? 1 : 0)
