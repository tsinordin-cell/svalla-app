/**
 * Kända grund (2026-12-28, Tom: "vi ska kunna garantera vart man kan åka och
 * inte åka"). Ingen rutt får dras över ett grund som en läst källa visar.
 *
 * Underlaget har inget djup. När Stora Nassa lades till som hamn MÄTTE en
 * oberoende granskning att 56 av hamnens 75 rutter gick inom 50 m från en
 * grundmarkering i reservatets beslutskarta, och att en gick rakt över en.
 *
 * Grunden står på två sätt i filen: listan grund, läst med ögat längs
 * rutterna, och fältet rutor, läst maskinellt över hela kartbilden. Handläsningen
 * ensam blev en jakt: en spärrad rutt flyttade till nästa grund som ingen läst.
 *
 * Sex saker hålls här:
 *   1. Varje post har en läst källa, ett läge i rastret och en rimlig radie.
 *   2. Motorn spärrar rutorna, och filen ingår i de färdiga rutternas
 *      fingeravtryck.
 *   3. Ingen hamn och ingen ruttände ligger i en spärrad ruta.
 *   4. Ingen färdigräknad rutt går närmare ett känt grund än spärren lovar.
 *   5. Fältet rutor hör till rastret, och motorn spärrar varje ruta i det.
 *   6. Ingen färdigräknad rutt går genom en spärrad ruta.
 *
 * Filen är inte ett djupunderlag: vatten utan post är inte mätt som djupt.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MARGINAL_GOLV_M } from '../../scripts/lib/tilltradesforbud.mjs'
import { iGrundsparr, kandaGrundLage, pointOnLand } from './landMask'
import { UNDERLAGSFILER } from '../../scripts/ruttunderlag'
import { DEPARTURES } from './planner-client'

type Grund = { id: string; typ: string; lat: number; lng: number; radie_m: number; vid: string; kalla: string }
const DATA = join(process.cwd(), 'src/lib/data')
const fil = JSON.parse(readFileSync(join(DATA, 'kanda-grund.json'), 'utf8')) as { _meta: { kallor: Record<string, string>; rutor: string }; grund: Grund[]; rutor: { rows: number; cols: number; antal: number; data: string } }
const R = JSON.parse(readFileSync(join(DATA, 'land-raster.json'), 'utf8')) as { bbox: { s: number; w: number; n: number; e: number }; cellLat: number; cellLng: number; rows: number; cols: number }
const grund = fil.grund

/** Avståndet i meter från punkten p till sträckan a–b. */
function tillStracka(p: [number, number], a: [number, number], b: [number, number]): number {
  const k = 111320 * Math.cos((p[0] * Math.PI) / 180)
  const ax = (a[1] - p[1]) * k, ay = (a[0] - p[0]) * 111320, bx = (b[1] - p[1]) * k, by = (b[0] - p[0]) * 111320
  const dx = bx - ax, dy = by - ay
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(ax + t * dx, ay + t * dy)
}

describe('kända grund', () => {
  it('varje post har en läst källa, ett läge i rastret och en rimlig radie', () => {
    expect(grund.length).toBeGreaterThan(0)
    expect(new Set(grund.map(g => g.id)).size).toBe(grund.length)
    for (const g of grund) {
      expect(fil._meta.kallor[g.kalla], `${g.id}: källan ${g.kalla} saknas i _meta.kallor`).toMatch(/LÄST \d{4}-\d{2}-\d{2}/)
      expect(['grundmarkering', 'sluten djupkurva', 'grundklack'], g.id).toContain(g.typ)
      expect(g.vid.length, g.id).toBeGreaterThan(5)
      expect(g.lat > R.bbox.s && g.lat < R.bbox.n && g.lng > R.bbox.w && g.lng < R.bbox.e, `${g.id} ligger utanför rastret`).toBe(true)
      // Under 25 m täcker inte felet i läget, över 300 m stänger en hel fjärd.
      // Störst 2026-12-28: 255 m, klacken med åtta grundmarkeringar vid Käringharorna.
      expect(g.radie_m, g.id).toBeGreaterThanOrEqual(25)
      expect(g.radie_m, g.id).toBeLessThanOrEqual(300)
    }
  })

  it('läses av motorn, och ingår i de färdiga rutternas fingeravtryck', () => {
    const lage = kandaGrundLage()
    // MÄTT 2026-12-28 i Stora Nassa naturreservat. Med de 56 posterna ensamma: 4 088 rutor, varav 3 537
    // var farbara före spärren. Med fältet rutor: 16 011 rutor, varav 8 356 var farbara.
    expect(lage.rutor).toBeGreaterThan(grund.length * 9)
    expect(lage.vatten).toBeGreaterThan(0)
    for (const g of grund) {
      expect(iGrundsparr(g.lat, g.lng), `${g.id} är inte spärrat`).toBe(true)
      expect(pointOnLand(g.lat, g.lng), `${g.id} är inte land för motorn`).toBe(true)
    }
    expect(UNDERLAGSFILER).toContain('kanda-grund.json')
  })

  it('ingen hamn och ingen ruttände ligger i en spärrad ruta', () => {
    const hamnlagen = (JSON.parse(readFileSync(join(DATA, 'hamnlagen.json'), 'utf8')) as { hamnar: Record<string, { lage: [number, number] }> }).hamnar
    const hamnar = DEPARTURES.filter(d => iGrundsparr(d.lat, d.lng)).map(d => d.id)
    const andar = Object.entries(hamnlagen).filter(([, h]) => iGrundsparr(h.lage[0], h.lage[1])).map(([id]) => id)
    expect(Object.keys(hamnlagen).length).toBeGreaterThan(90)
    expect([hamnar, andar]).toEqual([[], []])
  })

  it('ingen färdigräknad rutt går närmare ett känt grund än radien och en ruta', () => {
    // En fri ruta ligger inte inom radien och är inte granne med en ruta som
    // gör det. En punkt i en fri ruta ligger därför längre från grundet än
    // radien plus rutans smalaste mått, 24,3 m längst i norr (MARGINAL_GOLV_M).
    // MÄTT 2026-12-28 före spärren, av en oberoende granskning: 56 av 75
    // rutter till Stora Nassa inom 50 m från en grundmarkering, en på 0 m.
    const rutter = (JSON.parse(readFileSync(join(DATA, 'precomputed-routes.json'), 'utf8')) as { routes: { id: string; waypoints?: [number, number][] }[] }).routes
    const forNara: string[] = []
    let medVag = 0
    let narmast = Infinity
    for (const r of rutter) {
      const w = r.waypoints
      if (!w || w.length < 2) continue
      medVag++
      // Ramen kring rutten, med 300 m påslag: de flesta rutter når inget känt grund.
      let s = 90, n = -90, v = 180, o = -180
      for (const [la, ln] of w) { if (la < s) s = la; if (la > n) n = la; if (ln < v) v = ln; if (ln > o) o = ln }
      const nara = grund.filter(g => g.lat > s - 0.003 && g.lat < n + 0.003 && g.lng > v - 0.006 && g.lng < o + 0.006)
      for (const g of nara) {
        let minst = Infinity
        for (let i = 0; i + 1 < w.length; i++) minst = Math.min(minst, tillStracka([g.lat, g.lng], w[i]!, w[i + 1]!))
        if (minst < narmast) narmast = minst
        if (minst < g.radie_m + MARGINAL_GOLV_M) forNara.push(`${r.id}: ${minst.toFixed(0)} m från ${g.id} (${g.vid})`)
      }
    }
    expect(medVag).toBeGreaterThan(2900)
    expect(forNara).toEqual([])
    expect(narmast).toBeGreaterThanOrEqual(64)
  }, 60_000)

  /** Rutorna i fältet rutor, som nummer (rad * kolumner + kolumn). */
  function maskrutor(): number[] {
    const b = Buffer.from(fil.rutor.data, 'base64')
    const ut: number[] = []
    for (let o = 0; o + 8 <= b.length; o += 8) {
      const start = b.readUInt32LE(o), antal = b.readUInt32LE(o + 4)
      for (let i = start; i < start + antal; i++) ut.push(i)
    }
    return ut
  }

  it('fältet rutor hör till rastret, och motorn spärrar varje ruta i det', () => {
    expect([fil.rutor.rows, fil.rutor.cols]).toEqual([R.rows, R.cols])
    expect(fil._meta.rutor).toMatch(/LÄST MASKINELLT \d{4}-\d{2}-\d{2}/)
    const rutor = maskrutor()
    // MÄTT 2026-12-28: 6 799 rutor ur beslutskartan för Stora Nassa.
    expect(rutor.length).toBe(fil.rutor.antal)
    expect(rutor.length).toBeGreaterThan(1000)
    expect(new Set(rutor).size).toBe(rutor.length)
    const fria: number[] = []
    for (const i of rutor) {
      const r = Math.floor(i / R.cols), c = i % R.cols
      const lat = R.bbox.s + (r + 0.5) * R.cellLat, lng = R.bbox.w + (c + 0.5) * R.cellLng
      if (!iGrundsparr(lat, lng) || !pointOnLand(lat, lng)) fria.push(i)
    }
    expect(fria).toEqual([])
  })

  it('ingen färdigräknad rutt går genom en spärrad ruta', () => {
    // Varje rutt som når fram till de spärrade rutornas ram provas var femte
    // meter. Ruttens egna ändar räknas inte: de provas i testet om hamnarna.
    const rutter = (JSON.parse(readFileSync(join(DATA, 'precomputed-routes.json'), 'utf8')) as { routes: { id: string; waypoints?: [number, number][] }[] }).routes
    let s = 90, n = -90, v = 180, o = -180
    const med = (lat: number, lng: number): void => { if (lat < s) s = lat; if (lat > n) n = lat; if (lng < v) v = lng; if (lng > o) o = lng }
    for (const i of maskrutor()) med(R.bbox.s + (Math.floor(i / R.cols) + 0.5) * R.cellLat, R.bbox.w + ((i % R.cols) + 0.5) * R.cellLng)
    for (const g of grund) med(g.lat, g.lng)
    s -= 0.005; n += 0.005; v -= 0.01; o += 0.01
    const genom: string[] = []
    let provade = 0
    for (const r of rutter) {
      const w = r.waypoints
      if (!w || w.length < 2 || !w.some(([la, ln]) => la > s && la < n && ln > v && ln < o)) continue
      provade++
      let traff = ''
      for (let i = 0; i + 1 < w.length && !traff; i++) {
        const [a, b] = [w[i]!, w[i + 1]!]
        const m = Math.hypot((b[0] - a[0]) * 111320, (b[1] - a[1]) * 111320 * Math.cos((a[0] * Math.PI) / 180))
        const steg = Math.max(1, Math.ceil(m / 5))
        for (let k = 0; k <= steg; k++) {
          const lat = a[0] + ((b[0] - a[0]) * k) / steg, lng = a[1] + ((b[1] - a[1]) * k) / steg
          if (iGrundsparr(lat, lng)) { traff = `${r.id}: ${lat.toFixed(5)}, ${lng.toFixed(5)}`; break }
        }
      }
      if (traff) genom.push(traff)
    }
    // MÄTT 2026-12-28: 215 rutter når fram till ramen kring Stora Nassa.
    expect(provade).toBeGreaterThan(100)
    expect(genom).toEqual([])
  }, 60_000)
})
