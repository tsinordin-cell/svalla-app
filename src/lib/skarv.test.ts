/**
 * Skarven mellan två kuststräckor: portarna, valet av port och fogen
 * (2026-12-31). De sista testerna går genom de riktiga kartorna.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import skarvdata from './data/strackor/skarvar.json'
import { skapaLandmask } from './landMask'
import { LANDSORT_VASTERVIK, STOCKHOLMS_KUST, medStrackor, nyStracka, tacker, type Kuststracka } from './kuststrackor'
import { FONSTER_M, fogaIhop, meter, overgangFor, sokOverSkarv, vagMeter, type Overgang, type Punkt } from './skarv'
import { findSeaPathWithQuality } from './seaPathfinder'
import { provkarta } from './provkarta'

const BADA = [STOCKHOLMS_KUST, LANDSORT_VASTERVIK]
const post = skarvdata.skarvar[0]!
const PORTAR: Punkt[] = post.portar.map(p => [p.lat, p.lng])

describe('skarvar.json', () => {
  it('är räknad på de raster som finns nu', () => {
    const avtryck = (fil: string): string => createHash('sha256').update(readFileSync(join(process.cwd(), fil))).digest('hex').slice(0, 16)
    expect(post.raster.a).toBe(avtryck('src/lib/data/land-raster.json'))
    expect(post.raster.b).toBe(avtryck('src/lib/data/strackor/landsort-vastervik/land-raster.json'))
  })

  it('varje port är fritt vatten i båda kartorna, i överlappet och utanför skyddsområdena', () => {
    expect(PORTAR.length).toBeGreaterThanOrEqual(8)
    for (const [lat, lng] of PORTAR) {
      for (const s of BADA) {
        expect(tacker(s, lat, lng)).toBe(true)
        expect(s.karta.pointOnLand(lat, lng)).toBe(false)
        expect(s.karta.iTilltradesforbud(lat, lng)).toBe(false)
        expect(s.karta.landavstandRutor(lat, lng)).toBeGreaterThanOrEqual(1)
      }
    }
  })

  it('portarna ligger längs snittet, minst en kilometer isär', () => {
    const [p, q] = post.snitt as [Punkt, Punkt]
    for (const x of PORTAR) {
      // Avståndet från punkten till linjen, i meter.
      const t = ((x[0] - p[0]) * (q[0] - p[0]) + (x[1] - p[1]) * (q[1] - p[1])) / ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2)
      expect(meter(x, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])).toBeLessThan(15)
    }
    for (let i = 0; i < PORTAR.length; i++) for (let j = i + 1; j < PORTAR.length; j++) expect(meter(PORTAR[i]!, PORTAR[j]!)).toBeGreaterThanOrEqual(1000)
    expect(FONSTER_M).toBeGreaterThan(skarvdata._meta.portNaraM)
  })
})

describe('overgangFor', () => {
  it('ingen övergång med bara Stockholm i listan', () => {
    expect(overgangFor(59.13, 18.4, 57.757, 16.648)).toBeNull()
  })

  it('ingen övergång när en sträcka täcker båda punkterna', () => {
    medStrackor(BADA, () => {
      expect(overgangFor(59.13, 18.4, 59.3, 18.9)).toBeNull() // båda i Stockholm
      expect(overgangFor(58.45, 17.1, 57.75, 17.0)).toBeNull() // båda i söder
      expect(overgangFor(58.9, 17.95, 57.75, 17.0)).toBeNull() // Nynäshamn ligger i överlappet: söderns karta täcker båda
      expect(overgangFor(58.9, 17.95, 59.3, 18.9)).toBeNull() // och Stockholms täcker de här
    })
  })

  it('en punkt i var sträcka ger skarven, med rätt sida först', () => {
    medStrackor(BADA, () => {
      const fram = overgangFor(59.13, 18.4, 57.757, 16.648)!
      expect(fram.id).toBe('stockholm--landsort-vastervik')
      expect(fram.a.id).toBe('stockholm')
      expect(fram.b.id).toBe('landsort-vastervik')
      expect(fram.borjarI).toBe('a')
      expect(fram.portar).toEqual(PORTAR)
      const bak = overgangFor(57.757, 16.648, 59.13, 18.4)!
      expect(bak.a.id).toBe('stockholm')
      expect(bak.borjarI).toBe('b')
    })
  })

  it('en punkt utanför alla sträckor ger ingen övergång', () => {
    medStrackor(BADA, () => {
      expect(overgangFor(59.13, 18.4, 57.0, 16.5)).toBeNull()
      expect(overgangFor(61.0, 17.5, 57.757, 16.648)).toBeNull()
    })
  })
})

// ─── Valet av port och fogen, med påhittade ben ──────────────────────────────

const M = 111_320
/** Två sträckor som överlappar i ett band, och tre portar i bandet. Punkterna anges i meter från (60 N, 20 O). */
const S0 = 60, W0 = 20
const pkt = (nordM: number, ostM: number): Punkt => [Number((S0 + nordM / M).toFixed(6)), Number((W0 + ostM / (M * Math.cos((S0 * Math.PI) / 180))).toFixed(6))]
const hav = (): boolean => false
// a: 20 till 50 km norrut. b: 0 till 30 km. Överlapp 20 till 30 km. 400 rutor = 10 km bred.
const A = nyStracka('prov-a', 'Prov A', skapaLandmask(provkarta(pkt(20_000, 0)[0], W0, 1200, 400, hav)))
const B = nyStracka('prov-b', 'Prov B', skapaLandmask(provkarta(S0, W0, 1200, 400, hav)))
const P1 = pkt(25_000, 2000), P2 = pkt(25_000, 5000), P3 = pkt(25_000, 8000)
const overgang = (borjarI: 'a' | 'b' = 'a'): Overgang => ({ id: 'prov', a: A, b: B, portar: [P1, P2, P3], borjarI })
const START = pkt(45_000, 5000), MAL = pkt(5000, 5000)
/** Ett ben som går rakt, eller över en omväg om benet slutar eller börjar i en port med omväg. */
const rakt = (omvag: Map<Punkt, number> = new Map()) => vi.fn((_s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => {
  const port = [P1, P2, P3].find(p => (p[0] === fran[0] && p[1] === fran[1]) || (p[0] === till[0] && p[1] === till[1]))
  const extra = port ? omvag.get(port) : undefined
  if (extra === undefined) return [fran, till]
  if (extra === Infinity) return null
  // Omvägen: en punkt vid sidan av mitten, så långt ut att benet blir `extra` meter längre.
  const mitt: Punkt = [(fran[0] + till[0]) / 2, (fran[1] + till[1]) / 2]
  const halv = meter(fran, till) / 2, ut = Math.sqrt((halv + extra / 2) ** 2 - halv ** 2)
  return [fran, [mitt[0], Number((mitt[1] + ut / (M * Math.cos((S0 * Math.PI) / 180))).toFixed(6))], till]
})

describe('sokOverSkarv väljer port', () => {
  it('den port som ger kortast väg vinner', () => {
    const sok = rakt()
    const vag = sokOverSkarv(overgang(), START, MAL, sok)!
    // Rakt söderut genom mittporten: fogen söker om biten kring porten och den faller bort ur linjen eller ligger på den.
    expect(vagMeter(vag)).toBeCloseTo(40_000, -1)
    expect(vag[0]).toEqual(START)
    expect(vag[vag.length - 1]).toEqual(MAL)
  })

  it('en port vars ben är en omväg förlorar mot en port längre från fågelvägen', () => {
    const sok = rakt(new Map([[P2, 4000]]))
    const vag = sokOverSkarv(overgang(), START, MAL, sok)!
    const genom = (p: Punkt): boolean => vag.some(x => x[0] === p[0] && x[1] === p[1])
    expect(genom(P2)).toBe(false)
    expect(vagMeter(vag)).toBeLessThan(40_000 + 2 * 4000)
    expect(vagMeter(vag)).toBeGreaterThan(40_000)
  })

  it('en port utan väg hoppas över, och ingen port med väg ger null', () => {
    expect(sokOverSkarv(overgang(), START, MAL, rakt(new Map([[P2, Infinity]])))).not.toBeNull()
    expect(sokOverSkarv(overgang(), START, MAL, rakt(new Map([[P1, Infinity], [P2, Infinity], [P3, Infinity]])))).toBeNull()
  })

  it('en port vars fågelväg är längre än den bästa vägen prövas inte', () => {
    const langtBort = pkt(25_000, 9900)
    const o: Overgang = { ...overgang(), portar: [P2, langtBort] }
    const nara = pkt(27_000, 5000), naraMal = pkt(23_000, 5000)
    const sok = rakt()
    sokOverSkarv(o, nara, naraMal, sok)
    expect(sok.mock.calls.some(c => c[2] === langtBort || c[1] === langtBort)).toBe(false)
  })

  it('samma väg åt båda håll', () => {
    const fram = sokOverSkarv(overgang('a'), START, MAL, rakt(new Map([[P2, 4000]])))!
    const bak = sokOverSkarv(overgang('b'), MAL, START, rakt(new Map([[P2, 4000]])))!
    expect(bak.slice().reverse()).toEqual(fram)
  })

  it('uppskattningen avgör ordningen men inte vinnaren', () => {
    const ordning: Punkt[] = []
    const sok = vi.fn((s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => {
      if (s === A && [P1, P2, P3].includes(till)) ordning.push(till)
      return [fran, till]
    })
    // Uppskattningen säger att P3 är bäst. Den prövas först, men mittporten ger kortast väg och vinner.
    const vag = sokOverSkarv(overgang(), START, MAL, sok, { uppskatta: (_sida, _punkt, port) => (port === P3 ? 0 : null) })!
    expect(ordning[0]).toBe(P3)
    expect(vagMeter(vag)).toBeCloseTo(40_000, -1)
  })

  it('när tiden är slut prövas inga fler portar, men den första prövas alltid klart', () => {
    const sok = rakt(new Map([[P2, 4000]]))
    const vag = sokOverSkarv(overgang(), START, MAL, sok, { slutMs: Date.now() - 1 })!
    // Bara mittporten (närmast fågelvägen) hann prövas, fast den är en omväg.
    expect(vagMeter(vag)).toBeGreaterThan(40_000 + 3000)
    expect(sok.mock.calls.filter(c => c[0] === A && [P1, P3].includes(c[2])).length).toBe(0)
  })

  it('ett ben som inte slutar i porten räknas inte', () => {
    const snett = vi.fn((_s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => [fran, [till[0] + 0.001, till[1]]])
    expect(sokOverSkarv(overgang(), START, MAL, snett)).toBeNull()
  })
})

describe('fogen', () => {
  it('biten kring porten söks om mellan brytpunkterna, och porten blir ingen krok', () => {
    // Benen möts i P1, två kilometer vid sidan av den raka linjen mellan brytpunkterna.
    const fore = pkt(27_000, 5000), efter = pkt(23_000, 5000)
    const benA: Punkt[] = [START, fore, P1], benB: Punkt[] = [P1, efter, MAL]
    const sok = vi.fn((_s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => [fran, till])
    const vag = fogaIhop(overgang(), benA, benB, sok)
    expect(vag.some(p => p[0] === P1[0] && p[1] === P1[1])).toBe(false)
    expect(vagMeter(vag)).toBeCloseTo(40_000, -1)
    // Första omsökningen går i b:s karta, den andra i a:s.
    expect(sok.mock.calls[0]![0]).toBe(B)
    expect(sok.mock.calls[1]![0]).toBe(A)
  })

  it('en omsökt bit som inte är kortare, eller inte når fram, tas inte', () => {
    const fore = pkt(27_000, 5000), efter = pkt(23_000, 5000)
    const benA: Punkt[] = [START, fore, P2], benB: Punkt[] = [P2, efter, MAL]
    const rak = [...benA, ...benB.slice(1)]
    expect(fogaIhop(overgang(), benA, benB, () => null)).toEqual(rak)
    expect(fogaIhop(overgang(), benA, benB, (_s, fran, till) => [fran, pkt(25_000, 9000), till])).toEqual(rak)
    expect(fogaIhop(overgang(), benA, benB, (_s, fran) => [fran, pkt(25_000, 5000)])).toEqual(rak)
  })

  it('ett ben som kommer utifrån den andra kartan får en punkt på linjen att söka om från', () => {
    // Brytpunkten före porten ligger norr om b:s karta (b når 30 km norrut).
    const utanfor = pkt(40_000, 5000), efter = pkt(23_000, 6000)
    const benA: Punkt[] = [START, utanfor, P2], benB: Punkt[] = [P2, efter, MAL]
    const sok = vi.fn((_s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => [fran, till])
    const vag = fogaIhop(overgang(), benA, benB, sok)
    const [, fran] = sok.mock.calls[0]!
    expect(tacker(B, fran[0], fran[1])).toBe(true)
    // Punkten ligger på linjen mellan brytpunkten och porten.
    expect(meter(utanfor, fran) + meter(fran, P2)).toBeCloseTo(meter(utanfor, P2), 0)
    expect(vagMeter(vag)).toBeLessThanOrEqual(vagMeter([...benA, ...benB.slice(1)]))
  })
})

// ─── Genom de riktiga kartorna ───────────────────────────────────────────────

describe('en rutt från Stockholms skärgård till den södra sträckan', () => {
  const DALARO: Punkt = [59.12937, 18.40514], BRAVIKEN: Punkt = [58.6, 16.85]
  const iNagonKarta = (p: Punkt, q: Punkt): boolean => BADA.some(s =>
    tacker(s, p[0], p[1]) && tacker(s, q[0], q[1]) && s.karta.vagIRastervatten([p, q]).ok && s.karta.validatePathLand([p, q]).ok)

  it('får en väg genom skarven, i vatten hela vägen, samma åt båda håll', () => {
    medStrackor(BADA, () => {
      // Dalarö ligger vid en hamn; Bråvikens punkt är öppet vatten nära farleden.
      const fram = findSeaPathWithQuality(DALARO[0], DALARO[1], BRAVIKEN[0], BRAVIKEN[1], { utanFardiga: true, skarvSlutMs: Infinity })
      expect(fram.quality).toBe('grid')
      const vag = fram.path!
      expect(vagMeter(vag) / 1000).toBeGreaterThan(105)
      expect(vagMeter(vag) / 1000).toBeLessThan(125)
      for (let i = 0; i + 1 < vag.length; i++) expect(iNagonKarta(vag[i]!, vag[i + 1]!), `sträckan från ${vag[i]} till ${vag[i + 1]}`).toBe(true)
      for (const s of BADA) expect(vag.filter(p => s.karta.iTilltradesforbud(p[0], p[1]))).toEqual([])
      const bak = findSeaPathWithQuality(BRAVIKEN[0], BRAVIKEN[1], DALARO[0], DALARO[1], { utanFardiga: true, skarvSlutMs: Infinity })
      expect(bak.path!.slice().reverse()).toEqual(vag)
    })
  }, 240_000)

  it('utan den södra sträckan i listan är svaret som förut: ingen rutt', () => {
    expect(findSeaPathWithQuality(DALARO[0], DALARO[1], BRAVIKEN[0], BRAVIKEN[1], { utanFardiga: true }).path).toBeNull()
  })
})
