/**
 * Tillträdesförbud (2026-12-28, Tom: "vi ska kunna garantera vart man kan åka
 * och inte åka"). Ingen rutt får gå genom ett fågel- eller sälskyddsområde.
 *
 * Fyra saker hålls här:
 *   1. Rutfilen som motorn läser är byggd ur områdesfilen, med samma regel.
 *   2. Motorn spärrar rutorna, också nära en hamn där strandmasken annars
 *      öppnar landrutor.
 *   3. Ingen färdigräknad rutt och ingen hamn ligger i ett område, mätt mot
 *      områdenas gränser och inte mot rutorna.
 *   4. Marginalen: rutorna intill ett område är också spärrade, och ingen
 *      färdigräknad rutt går närmare en gräns än marginalen lovar.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { iOmrade, rutorFor, tillFoljder, swerefTillLatLng, medMarginal, MARGINAL_RUTOR, MARGINAL_GOLV_M } from '../../scripts/lib/tilltradesforbud.mjs'
import { iTilltradesforbud, tilltradesforbudLage, pointOnLand } from './landMask'
import { UNDERLAGSFILER } from '../../scripts/ruttunderlag'
import { DEPARTURES } from './planner-client'
import { skyddsomradenLangsRutt } from './skyddsomraden'

type Omrade = { id: string; nvrId: string; namn: string; skydd: string; fran: string; till: string; ram: number[]; ringar: number[][][] }
const DATA = join(process.cwd(), 'src/lib/data')
const omradesfil = JSON.parse(readFileSync(join(DATA, 'tilltradesforbud.json'), 'utf8')) as { _meta: Record<string, string | number>; omraden: Omrade[] }
const rutfil = JSON.parse(readFileSync(join(DATA, 'tilltradesforbud-rutor.json'), 'utf8')) as { _meta: Record<string, string | number>; rows: number; cols: number; data: string }
const R = JSON.parse(readFileSync(join(DATA, 'land-raster.json'), 'utf8')) as { bbox: { s: number; w: number; n: number; e: number }; cellLat: number; cellLng: number; rows: number; cols: number }
const omraden = omradesfil.omraden

/** Områdena i ett grovt rutnät, så att en punkt bara ställs mot dem som ligger nära. */
const NAT = 0.02
const nat = new Map<number, Omrade[]>()
for (const o of omraden) {
  const [s, w, n, e] = o.ram as [number, number, number, number]
  for (let a = Math.floor(s / NAT); a <= Math.floor(n / NAT); a++) {
    for (let b = Math.floor(w / NAT); b <= Math.floor(e / NAT); b++) {
      const k = a * 100000 + b
      if (!nat.has(k)) nat.set(k, [])
      nat.get(k)!.push(o)
    }
  }
}
function omradeVid(lat: number, lng: number): Omrade | null {
  for (const o of nat.get(Math.floor(lat / NAT) * 100000 + Math.floor(lng / NAT)) ?? []) if (iOmrade(lat, lng, o)) return o
  return null
}

describe('källan', () => {
  it('är Naturvårdsverkets register, med licens och datum', () => {
    expect(String(omradesfil._meta.kalla)).toContain('Naturvårdsverket')
    expect(String(omradesfil._meta.kalla)).toContain('CC0')
    expect(String(omradesfil._meta.hamtad)).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(rutfil._meta.hamtad).toBe(omradesfil._meta.hamtad)
  })

  it('har områdena inom ruttunderlaget, alla med namn och tid', () => {
    // MÄTT 2026-12-28: 140 gällande områden rör minst en ruta. Talet ändras när
    // Naturvårdsverket ändrar registret: läs då vad som kommit till eller fallit bort.
    expect(omraden.length).toBe(140)
    expect(omradesfil._meta.antal).toBe(140)
    for (const o of omraden) {
      expect(o.namn, o.id).not.toBe('')
      expect(o.fran, o.id).toMatch(/^\d{1,2}\/\d{1,2}$/)
      expect(o.till, o.id).toMatch(/^\d{1,2}\/\d{1,2}$/)
      expect(o.ringar.length, o.id).toBeGreaterThan(0)
    }
  })

  it('räknas om rätt från SWEREF 99 TM (Lantmäteriets kontrollpunkter)', () => {
    const [la1, ln1] = swerefTillLatLng(6548757.206, 758410.519)
    expect(la1).toBeCloseTo(59, 6)
    expect(ln1).toBeCloseTo(19.5, 6)
    const [la2, ln2] = swerefTillLatLng(6097106.672, 356083.438)
    expect(la2).toBeCloseTo(55, 6)
    expect(ln2).toBeCloseTo(12.75, 6)
  })
})

describe('rutorna som motorn spärrar', () => {
  it('är byggda ur områdesfilen: varje ruta som något område rör och rutorna intill dem, och inga andra', () => {
    expect([rutfil.rows, rutfil.cols]).toEqual([R.rows, R.cols])
    const iOmraden = new Set<number>()
    for (const o of omraden) for (const i of rutorFor(o, R)) iOmraden.add(i)
    const alla = medMarginal(iOmraden, R) as Set<number>
    const foljder = Uint32Array.from(tillFoljder([...alla].sort((a, b) => a - b)))
    expect(Buffer.from(foljder.buffer).toString('base64')).toBe(rutfil.data)
    expect(alla.size).toBe(rutfil._meta.rutor)
    expect(iOmraden.size).toBe(rutfil._meta.varav_i_omraden)
    expect(rutfil._meta.marginal_rutor).toBe(MARGINAL_RUTOR)
    // MÄTT 2026-12-28: 177 080 rutor som ett område rör, 23 993 till i marginalen.
    expect(alla.size - iOmraden.size).toBeGreaterThan(20_000)
    // Egen tidsgräns: 2026-12-28 tog testet 3 s för sig självt och föll på
    // standardgränsen 5 s i ett produktionsbygge. Räkningen går nu rad för
    // rad (rutorFor) och tar under en tiondels sekund.
  }, 60_000)

  it('läses av motorn, och ingår i de färdiga rutternas fingeravtryck', () => {
    const lage = tilltradesforbudLage()
    expect(lage.rutor).toBe(rutfil._meta.rutor)
    expect(lage.vatten).toBe(rutfil._meta.varav_vatten_i_rastret)
    // MÄTT 2026-12-28: 177 080 rutor, varav 109 863 var vatten i rasterfilen.
    // Med marginalen samma dag: 201 073 rutor, varav 127 864 vatten.
    expect(lage.vatten).toBeGreaterThan(100_000)
    expect(UNDERLAGSFILER).toContain('tilltradesforbud-rutor.json')
  })

  it('spärrar vattnet kring Skrubban vid Svenska Högarna, också inom hamnens fönster', () => {
    // LÄST i Länsstyrelsens beslut för Svenska Högarna (dnr 511-20689-2016, bilaga 1B):
    // område B kring Skrubban, tillträdesförbud för fågel 1 april till 31 juli.
    const skrubban = omraden.filter(o => o.namn === 'Svenska Högarna' && iOmrade(59.44494, 19.51171, o))
    expect(skrubban.map(o => `${o.skydd} ${o.fran} till ${o.till}`)).toEqual(['Fågel 1/4 till 31/7'])
    expect(iTilltradesforbud(59.44494, 19.51171)).toBe(true)
    // Hamnens ruttände ligger utanför, 81 m från gränsen.
    const hamn = DEPARTURES.find(d => d.id === 'svenska-hogarna')!
    expect(iTilltradesforbud(hamn.lat, hamn.lng)).toBe(false)
    // Strandmasken gör landrutor nära en hamn farbara där kartan har vatten. Den får
    // inte öppna en spärrad ruta. MÄTT 2026-12-28: 16 spärrade rutor ligger i hamnens
    // fönster, alla land i rasterfilen, och alla har delrutor som kartan kallar vatten.
    // Punkten här är en sådan delruta, 78 m från ruttänden. Utan undantaget i
    // landMask.ts (STRAND) räknas punkten som vatten, provat samma dag.
    const iSparradRuta = [59.445396, 19.510023] as [number, number]
    expect(iTilltradesforbud(iSparradRuta[0], iSparradRuta[1])).toBe(true)
    expect(pointOnLand(iSparradRuta[0], iSparradRuta[1])).toBe(true)
    // Och en punkt mitt i området, i vattnet väster om ön.
    expect(omradeVid(59.4452, 19.51125)?.namn ?? omradeVid(59.44494, 19.51171)?.namn).toBe('Svenska Högarna')
  })

  it('spärrar också rutan intill ett område, och rutan därefter är fri', () => {
    // Rakt österut från en ruta som ett område rör: första rutan utanför är
    // marginalen, andra är fri om inget annat område ligger där. Provat på
    // varje ruta som har två rutor utan område öster om sig.
    const iOmraden = new Set<number>()
    for (const o of omraden) for (const i of rutorFor(o, R)) iOmraden.add(i)
    const alla = medMarginal(iOmraden, R) as Set<number>
    const mitt = (i: number): [number, number] => [R.bbox.s + (Math.floor(i / R.cols) + 0.5) * R.cellLat, R.bbox.w + ((i % R.cols) + 0.5) * R.cellLng]
    let provade = 0
    for (const i of iOmraden) {
      if (i % R.cols > R.cols - 3 || iOmraden.has(i + 1)) continue
      provade++
      expect(iTilltradesforbud(...mitt(i + 1)), `marginalen öster om ruta ${i}`).toBe(true)
      expect(omradeVid(...mitt(i + 1)), `ruta ${i + 1} ligger i marginalen, inte i ett område`).toBeNull()
      if (!alla.has(i + 2)) expect(iTilltradesforbud(...mitt(i + 2)), `rutan efter marginalen, öster om ruta ${i}`).toBe(false)
    }
    expect(provade).toBeGreaterThan(5000)
  })
})

describe('rutterna och hamnarna', () => {
  it('ingen hamn ligger i ett område med tillträdesförbud', () => {
    const i = DEPARTURES.filter(d => omradeVid(d.lat, d.lng)).map(d => d.id)
    expect(i).toEqual([])
  })

  it('ingen hamn och ingen ruttände ligger i en spärrad ruta, marginalen inräknad', () => {
    // En hamn i marginalen kan inte få en väg: rutan den ligger i är land för motorn.
    const hamnlagen = (JSON.parse(readFileSync(join(DATA, 'hamnlagen.json'), 'utf8')) as { hamnar: Record<string, { lage: [number, number] }> }).hamnar
    const hamnar = DEPARTURES.filter(d => iTilltradesforbud(d.lat, d.lng)).map(d => d.id)
    const andar = Object.entries(hamnlagen).filter(([, h]) => iTilltradesforbud(h.lage[0], h.lage[1])).map(([id]) => id)
    expect(Object.keys(hamnlagen).length).toBeGreaterThan(90)
    expect([hamnar, andar]).toEqual([[], []])
  })

  it('ingen färdigräknad rutt går genom ett område, mätt var tionde meter mot områdenas gränser', () => {
    const rutter = (JSON.parse(readFileSync(join(DATA, 'precomputed-routes.json'), 'utf8')) as { routes: { id: string; waypoints?: [number, number][] }[] }).routes
    const genom: string[] = []
    let prov = 0
    for (const r of rutter) {
      const w = r.waypoints
      if (!w || w.length < 2) continue
      let traff: Omrade | null = null
      for (let i = 0; i + 1 < w.length && !traff; i++) {
        const [la1, ln1] = w[i]!, [la2, ln2] = w[i + 1]!
        const m = Math.hypot((la2 - la1) * 111320, (ln2 - ln1) * 111320 * Math.cos((la1 * Math.PI) / 180))
        const steg = Math.max(1, Math.ceil(m / 10))
        // Bara områden vars ram benet når kan träffas. De flesta ben når inget.
        const s = Math.min(la1, la2), n = Math.max(la1, la2), v = Math.min(ln1, ln2), o = Math.max(ln1, ln2)
        const nara = omraden.filter(a => a.ram[0]! <= n && a.ram[2]! >= s && a.ram[1]! <= o && a.ram[3]! >= v)
        prov += steg + 1
        for (let k = 0; k <= steg && !traff && nara.length > 0; k++) {
          const la = la1 + ((la2 - la1) * k) / steg, ln = ln1 + ((ln2 - ln1) * k) / steg
          traff = nara.find(a => iOmrade(la, ln, a)) ?? null
        }
      }
      if (traff) genom.push(`${r.id}: ${traff.namn} (${traff.fran} till ${traff.till})`)
    }
    // MÄTT 2026-12-28 före spärren: 496 av 2 988 rutter gick genom ett område.
    expect(prov).toBeGreaterThan(10_000_000)
    expect(genom).toEqual([])
  }, 60_000)

  it('ingen färdigräknad rutt går närmare en gräns än marginalen, mätt mot områdenas gränser', () => {
    // Avståndet räknas exakt, sträcka mot sträcka, av samma funktion som
    // planeraren använder (skyddsomradenLangsRutt). Marginalen är en ruta, och
    // rutan är som smalast 24,3 m längst i norr (MARGINAL_GOLV_M).
    // MÄTT 2026-12-28: före marginalen gick 21 rutter närmare än 25 m, som
    // närmast 14,5 m (Löka till Svenska Högarna, vid Stora Nassa). Efter: närmast 45,7 m.
    expect(R.cellLat * 111320).toBeGreaterThanOrEqual(MARGINAL_GOLV_M)
    expect(R.cellLng * 111320 * Math.cos((R.bbox.n * Math.PI) / 180)).toBeGreaterThanOrEqual(MARGINAL_GOLV_M)
    const rutter = (JSON.parse(readFileSync(join(DATA, 'precomputed-routes.json'), 'utf8')) as { routes: { id: string; waypoints?: [number, number][] }[] }).routes
    const forNara: string[] = []
    let medVag = 0
    for (const r of rutter) {
      if (!r.waypoints || r.waypoints.length < 2) continue
      medVag++
      const nara = skyddsomradenLangsRutt(r.waypoints, MARGINAL_GOLV_M)
      if (nara.length > 0) forNara.push(`${r.id}: ${nara.map(o => o.namn).join(', ')}`)
    }
    expect(medVag).toBeGreaterThan(2900)
    expect(forNara).toEqual([])
  }, 60_000)
})
