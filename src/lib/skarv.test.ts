/**
 * Skarven mellan två kuststräckor: portarna, valet av port och fogen
 * (2026-12-31). Först med påhittade ben och kartor, sedan hela vägen genom
 * vägsökningen i påhittade kartor, och sist en rutt i de riktiga kartorna.
 * Den tunga kontrollen mot facit körs för hand: scripts/kontrollera-skarv.ts.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import skarvdata from './data/strackor/skarvar.json'
import { skapaLandmask } from './landMask'
import { LANDSORT_VASTERVIK, STOCKHOLMS_KUST, lastStracka, medStangt, medStrackor, nyStracka, tacker, validatePathLand, vagIRastervatten, type Kuststracka } from './kuststrackor'
import { FONSTER_M, FONSTER_TAK_M, LANGSTA_BEN_M, andarnasStrackor, fagelvag, fogaIhop, fortata, meter, overgangFor, sokOverSkarv, vagMeter, vidRuttensAndar, type Overgang, type Punkt } from './skarv'
import { findSeaPathWithQuality } from './seaPathfinder'
import { provkarta } from './provkarta'

const BADA = [STOCKHOLMS_KUST, LANDSORT_VASTERVIK]
const post = skarvdata.skarvar[0]!
const PORTAR: Punkt[] = post.portar.map(p => [p.lat, p.lng])
const SNITT = post.snitt as Punkt[]
const likaPunkt = (p: Punkt, q: Punkt): boolean => p[0] === q[0] && p[1] === q[1]

afterEach(() => { vi.restoreAllMocks() })

describe('skarvar.json', () => {
  it('är räknad på kartorna som finns nu', () => {
    // Faller testet: kör scripts/bygg-skarv.ts och sedan scripts/bygg-skarvben.ts.
    expect(post.kartor.a).toBe(STOCKHOLMS_KUST.karta.tillstandsavtryck())
    expect(post.kartor.b).toBe(LANDSORT_VASTERVIK.karta.tillstandsavtryck())
  })

  it('snittet går från överlappets ena hörn till det motsatta', () => {
    // Då korsar varje väg mellan sträckorna snittet, se SNITTET i scripts/bygg-skarv.ts.
    const a = STOCKHOLMS_KUST.omfang, b = LANDSORT_VASTERVIK.omfang
    const o = { s: Math.max(a.s, b.s), w: Math.max(a.w, b.w), n: Math.min(a.n, b.n), e: Math.min(a.e, b.e) }
    expect(SNITT.length).toBe(2)
    // Nordvästra hörnet och sydöstra, båda strax utanför överlappet.
    expect(SNITT[0]![0]).toBeGreaterThanOrEqual(o.n)
    expect(SNITT[0]![1]).toBeLessThanOrEqual(o.w)
    expect(SNITT[1]![0]).toBeLessThanOrEqual(o.s)
    expect(SNITT[1]![1]).toBeGreaterThanOrEqual(o.e)
    expect(meter(SNITT[0]!, [o.n, o.w])).toBeLessThan(100)
    expect(meter(SNITT[1]!, [o.s, o.e])).toBeLessThan(100)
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
    const [p, q] = SNITT as [Punkt, Punkt]
    for (const x of PORTAR) {
      const t = ((x[0] - p[0]) * (q[0] - p[0]) + (x[1] - p[1]) * (q[1] - p[1])) / ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2)
      expect(meter(x, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])).toBeLessThan(15)
    }
    for (let i = 0; i < PORTAR.length; i++) for (let j = i + 1; j < PORTAR.length; j++) expect(meter(PORTAR[i]!, PORTAR[j]!)).toBeGreaterThanOrEqual(1000)
    expect(FONSTER_M).toBeGreaterThan(skarvdata._meta.portNaraM)
  })
})

describe('meter och fagelvag', () => {
  const a: Punkt = [58.97059, 18.32525], b: Punkt = [58.6, 16.85]

  it('ett ben mäter lika åt båda håll och lika hur det än är delat', () => {
    expect(meter(a, b)).toBe(meter(b, a))
    // En nautisk mil per bågminut längs en meridian.
    expect(meter([58, 17], [59, 17]) / 1852).toBeCloseTo(60, 0)
    const pa = (t: number): Punkt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    expect(vagMeter([a, pa(0.5), b])).toBeCloseTo(meter(a, b), 6)
    expect(vagMeter([a, pa(0.1), pa(0.35), pa(0.9), b])).toBeCloseTo(meter(a, b), 6)
    // Också ett ben på 300 km.
    const langt: Punkt = [57.0, 14.0]
    expect(vagMeter([a, [(a[0] + langt[0]) / 2, (a[1] + langt[1]) / 2], langt])).toBeCloseTo(meter(a, langt), 4)
  })

  it('fågelvägen är aldrig längre än benet, och skiljer någon meter på tio mil', () => {
    expect(fagelvag(a, b)).toBe(fagelvag(b, a))
    expect(meter(a, b) - fagelvag(a, b)).toBeGreaterThan(0)
    expect(meter(a, b) - fagelvag(a, b)).toBeLessThan(5)
    // Längs en meridian är benet en storcirkel.
    expect(meter([58, 17], [59, 17])).toBeCloseTo(fagelvag([58, 17], [59, 17]), 6)
  })
})

describe('fortata', () => {
  it('delar ben längre än en mil i lika delar på benets egen linje, och rör inte de korta', () => {
    const a: Punkt = [58.97059, 18.32525], b: Punkt = [58.6, 16.85], c: Punkt = [58.61, 16.84]
    const ut = fortata([a, b, c])
    expect(ut[0]).toEqual(a)
    expect(ut[ut.length - 1]).toEqual(c)
    expect(ut[ut.length - 2]).toEqual(b)
    // 94 km: tio delar. Det korta benet är orört.
    expect(ut.length).toBe(1 + 10 + 1)
    for (let i = 0; i + 1 < ut.length; i++) expect(meter(ut[i]!, ut[i + 1]!)).toBeLessThanOrEqual(LANGSTA_BEN_M)
    // Punkterna ligger på linjen: vägen är lika lång som förut, på decimetern (sex decimaler i punkterna).
    expect(vagMeter(ut)).toBeCloseTo(vagMeter([a, b, c]), 0)
    for (const p of ut.slice(1, 10)) expect((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])).toBeCloseTo(0, 6)
    expect(fortata([a])).toEqual([a])
    expect(fortata([])).toEqual([])
    expect(fortata([b, c])).toEqual([b, c])
  })

  it('ger samma punkter åt båda håll', () => {
    const v: Punkt[] = [[58.97059, 18.32525], [58.6, 16.85], [58.6, 17.4], [59.1, 17.4], [57.9, 16.9]]
    expect(fortata(v.slice().reverse()).reverse()).toEqual(fortata(v))
  })

  it('det ritade strecket ligger inom tre meter från den kontrollerade linjen när benen är högst en mil', () => {
    // Kartan ritar rakt i sin projektion (y = ln tan(45° + lat/2)). Störst skillnad mitt på benet.
    const y = (lat: number): number => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
    const latAv = (yy: number): number => ((2 * Math.atan(Math.exp(yy)) - Math.PI / 2) * 180) / Math.PI
    const storst = (v: Punkt[]): number => {
      let m = 0
      for (let i = 0; i + 1 < v.length; i++) {
        const p = v[i]!, q = v[i + 1]!
        const ritad = latAv((y(p[0]) + y(q[0])) / 2), kontrollerad = (p[0] + q[0]) / 2
        m = Math.max(m, Math.abs(ritad - kontrollerad) * 111_320)
      }
      return m
    }
    const v: Punkt[] = [[59.3, 19.0], [58.0, 17.0]]
    expect(storst(v)).toBeGreaterThan(200)
    expect(storst(fortata(v))).toBeLessThan(3)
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
      expect(fram.snitt).toEqual(SNITT)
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
// a: 20 till 110 km norrut. b: 0 till 30 km. Överlapp 20 till 30 km. 400 rutor = 10 km bred.
const A = nyStracka('prov-a', 'Prov A', skapaLandmask(provkarta(pkt(20_000, 0)[0], W0, 3600, 400, hav)))
const B = nyStracka('prov-b', 'Prov B', skapaLandmask(provkarta(S0, W0, 1200, 400, hav)))
const P1 = pkt(25_000, 2000), P2 = pkt(25_000, 5000), P3 = pkt(25_000, 8000)
const PROVSNITT: Punkt[] = [pkt(25_000, -100), pkt(25_000, 10_100)]
const overgang = (borjarI: 'a' | 'b' = 'a'): Overgang => ({ id: 'prov', a: A, b: B, snitt: PROVSNITT, portar: [P1, P2, P3], borjarI })
const START = pkt(45_000, 5000), MAL = pkt(5000, 5000)
/**
 * Ett ben som går rakt, eller över en omväg om det börjar eller slutar inom
 * 500 m från en port med omväg (som om en ö låg där). Infinity: ingen väg.
 */
const rakt = (omvag: Map<Punkt, number> = new Map()) => vi.fn((_s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => {
  const port = [P1, P2, P3].find(p => meter(p, fran) < 500 || meter(p, till) < 500)
  const extra = port ? omvag.get(port) : undefined
  if (extra === undefined) return [fran, till]
  if (extra === Infinity) return null
  // Omvägen: en punkt vid sidan av mitten, så långt ut att benet blir `extra` meter längre.
  const mitt: Punkt = [(fran[0] + till[0]) / 2, (fran[1] + till[1]) / 2]
  const halv = meter(fran, till) / 2, ut = Math.sqrt((halv + extra / 2) ** 2 - halv ** 2)
  return [fran, [mitt[0], Number((mitt[1] + ut / (M * Math.cos((S0 * Math.PI) / 180))).toFixed(6))], till]
})
const genom = (vag: Punkt[], p: Punkt, inomM = 1): boolean => vag.some(x => meter(x, p) < inomM)

describe('ruttens två sträckor (andarnasStrackor och vidRuttensAndar)', () => {
  // API-lagret frågar kartan om ruttens ändar. Svaret ska komma ur samma
  // karta som sökningen använder för den änden.
  const id = (lat1: number, lng1: number, lat2: number, lng2: number) => andarnasStrackor(lat1, lng1, lat2, lng2).map(s => s.id)
  const last = (lat1: number, lng1: number, lat2: number, lng2: number) => vidRuttensAndar(lat1, lng1, lat2, lng2, () => lastStracka()?.id)

  it('med bara Stockholm är det Stockholm för båda ändar, också utanför kartan', () => {
    expect(id(59.13, 18.4, 59.3, 18.9)).toEqual(['stockholm', 'stockholm'])
    expect(id(59.13, 18.4, 57.757, 16.648)).toEqual(['stockholm', 'stockholm'])
    expect(last(59.13, 18.4, 57.757, 16.648)).toEqual(['stockholm', 'stockholm'])
  })

  it('över skarven har varje ände sin sträcka, åt båda håll', () => {
    medStrackor(BADA, () => {
      expect(id(59.13, 18.4, 57.757, 16.648)).toEqual(['stockholm', 'landsort-vastervik'])
      expect(id(57.757, 16.648, 59.13, 18.4)).toEqual(['landsort-vastervik', 'stockholm'])
      expect(last(59.13, 18.4, 57.757, 16.648)).toEqual(['stockholm', 'landsort-vastervik'])
      expect(last(57.757, 16.648, 59.13, 18.4)).toEqual(['landsort-vastervik', 'stockholm'])
    })
  })

  it('en rutt i en sträcka har den sträckan för båda ändar, som sökningen', () => {
    medStrackor(BADA, () => {
      expect(id(59.13, 18.4, 59.3, 18.9)).toEqual(['stockholm', 'stockholm'])
      expect(id(58.45, 17.1, 57.75, 17.0)).toEqual(['landsort-vastervik', 'landsort-vastervik'])
      // Nynäshamn ligger i överlappet: en rutt söderut söks i den södra kartan, en norrut i Stockholms.
      expect(id(58.9, 17.95, 57.75, 17.0)).toEqual(['landsort-vastervik', 'landsort-vastervik'])
      expect(id(58.9, 17.95, 59.3, 18.9)).toEqual(['stockholm', 'stockholm'])
    })
  })

  it('frågan ställs med ändens egna koordinater, och låset släpps efteråt', () => {
    medStrackor(BADA, () => {
      expect(vidRuttensAndar(59.13, 18.4, 57.757, 16.648, (lat, lng) => [lat, lng])).toEqual([[59.13, 18.4], [57.757, 16.648]])
      expect(lastStracka()).toBeNull()
    })
  })
})

describe('sokOverSkarv väljer port', () => {
  it('den port som ger kortast väg vinner', () => {
    const vag = sokOverSkarv(overgang(), START, MAL, rakt())!
    expect(vagMeter(vag)).toBeLessThan(meter(START, MAL) + 1)
    expect(vag[0]).toEqual(START)
    expect(vag[vag.length - 1]).toEqual(MAL)
  })

  it('en port vars ben är en omväg förlorar mot en port längre från fågelvägen', () => {
    const vag = sokOverSkarv(overgang(), START, MAL, rakt(new Map([[P2, 4000]])))!
    expect(genom(vag, P2, 500)).toBe(false)
    expect(vagMeter(vag)).toBeLessThan(meter(START, MAL) + 2 * 4000)
    expect(vagMeter(vag)).toBeGreaterThan(meter(START, MAL) + 100)
  })

  it('en port utan väg hoppas över, och ingen port med väg ger null', () => {
    expect(sokOverSkarv(overgang(), START, MAL, rakt(new Map([[P2, Infinity]])))).not.toBeNull()
    expect(sokOverSkarv(overgang(), START, MAL, rakt(new Map([[P1, Infinity], [P2, Infinity], [P3, Infinity]])))).toBeNull()
    expect(sokOverSkarv({ ...overgang(), portar: [] }, START, MAL, rakt())).toBeNull()
  })

  it('en port vars fågelväg är längre än den bästa vägen prövas inte', () => {
    const langtBort = pkt(25_000, 9900)
    const o: Overgang = { ...overgang(), portar: [P2, langtBort] }
    const sok = rakt()
    sokOverSkarv(o, pkt(27_000, 5000), pkt(23_000, 5000), sok)
    expect(sok.mock.calls.some(c => likaPunkt(c[1], langtBort) || likaPunkt(c[2], langtBort))).toBe(false)
  })

  it('en port vars första ben redan gör vägen längre än den bästa prövas inte vidare', () => {
    // Via P1 blir det första benet en omväg. Med fågelvägen (fagelvag) från P1 till målet är summan redan längre än vägen via P2.
    const sok = rakt(new Map([[P2, 1000], [P1, 6000]]))
    sokOverSkarv({ ...overgang(), portar: [P2, P1] }, START, MAL, sok)
    expect(sok.mock.calls.some(c => c[0] === A && likaPunkt(c[2], P1))).toBe(true)
    expect(sok.mock.calls.some(c => c[0] === B && likaPunkt(c[1], P1))).toBe(false)
  })

  it('samma väg åt båda håll', () => {
    const fram = sokOverSkarv(overgang('a'), START, MAL, rakt(new Map([[P2, 4000]])))!
    const bak = sokOverSkarv(overgang('b'), MAL, START, rakt(new Map([[P2, 4000]])))!
    expect(bak.slice().reverse()).toEqual(fram)
  })

  it('uppskattningen avgör ordningen men inte vinnaren', () => {
    const ordning: Punkt[] = []
    const sok = vi.fn((s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => {
      if (s === A && [P1, P2, P3].includes(till) && likaPunkt(fran, START)) ordning.push(till)
      return [fran, till]
    })
    // Uppskattningen säger att P3 är bäst. Den prövas först, men mittporten ger kortast väg och vinner.
    const vag = sokOverSkarv(overgang(), START, MAL, sok, { uppskatta: (_sida, _punkt, port) => (port === P3 ? 0 : null) })!
    expect(ordning[0]).toBe(P3)
    expect(ordning).toContain(P2)
    expect(vagMeter(vag)).toBeLessThan(meter(START, MAL) + 1)
  })

  it('efter slutMs prövas inga fler portar, men den första prövas alltid klart', () => {
    const forsta: Punkt[] = []
    const sok = vi.fn((s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => {
      if (s === A && likaPunkt(fran, START) && [P1, P2, P3].includes(till)) forsta.push(till)
      return [fran, till]
    })
    expect(sokOverSkarv(overgang(), START, MAL, sok, { slutMs: Date.now() - 1 })).not.toBeNull()
    // Bara mittporten (närmast fågelvägen) hann prövas.
    expect(forsta).toEqual([P2])
  })

  it('efter sistaMs prövas ingen port alls, och svaret är null', () => {
    const sok = rakt()
    expect(sokOverSkarv(overgang(), START, MAL, sok, { sistaMs: Date.now() - 1 })).toBeNull()
    expect(sok).not.toHaveBeenCalled()
  })

  it('ett ben som inte slutar i porten räknas inte', () => {
    const snett = vi.fn((_s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => [fran, [till[0] + 0.001, till[1]]])
    expect(sokOverSkarv(overgang(), START, MAL, snett)).toBeNull()
  })
})

describe('fogen', () => {
  const rak = (_s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] => [fran, till]

  it('porten flyttas dit rutten själv korsar snittet: i öppet vatten blir vägen rak', () => {
    // Benen möts i P1, tre kilometer vid sidan av den raka linjen från start till mål.
    const sok = vi.fn(rak)
    const vag = fogaIhop(overgang(), [START, P1], [P1, MAL], sok)
    expect(genom(vag, P1)).toBe(false)
    expect(vagMeter(vag)).toBeLessThan(meter(START, MAL) + 1)
    // Benet till den nya porten söks i kartan för sidan a, benet från den i kartan för sidan b.
    expect(sok.mock.calls[0]![0]).toBe(A)
    expect(sok.mock.calls[1]![0]).toBe(B)
    // Den nya porten ligger på snittet, mitt emellan start och mål.
    expect(meter(sok.mock.calls[0]![2], P2)).toBeLessThan(2)
  })

  it('den egna porten tas inte när den ligger på land i någon av kartorna', () => {
    // En ö i kartan för sidan b, just där den raka linjen korsar snittet.
    const medO = nyStracka('prov-b', 'Prov B med ö', skapaLandmask(provkarta(S0, W0, 1200, 400, (r, k) => r >= 990 && r < 1010 && k >= 190 && k < 210)))
    const o: Overgang = { ...overgang(), b: medO }
    const sok = vi.fn((_s: Kuststracka, _fran: Punkt, _till: Punkt): Punkt[] | null => null)
    const vag = fogaIhop(o, [START, P1], [P1, MAL], sok)
    expect(vag).toEqual([START, P1, MAL])
    // Ingen sökning mot en punkt på ön.
    expect(sok.mock.calls.some(c => meter(c[2], P2) < 200 || meter(c[1], P2) < 200)).toBe(false)
  })

  it('biten kring porten söks om mellan brytpunkterna när den egna porten inte går', () => {
    // Samma ö. Brytpunkterna före och efter porten ligger på var sin sida om den.
    const medO = nyStracka('prov-b', 'Prov B med ö', skapaLandmask(provkarta(S0, W0, 1200, 400, (r, k) => r >= 990 && r < 1010 && k >= 190 && k < 210)))
    const o: Overgang = { ...overgang(), b: medO }
    const fore = pkt(28_500, 3000), efter = pkt(21_500, 3000)
    const sok = vi.fn(rak)
    const vag = fogaIhop(o, [START, fore, P1], [P1, efter, MAL], sok)
    // P1 ligger 1 km väster om linjen mellan brytpunkterna: den biten blir rak.
    expect(genom(vag, P1)).toBe(false)
    expect(vagMeter(vag)).toBeLessThan(vagMeter([START, fore, P1, efter, MAL]) - 200)
    expect(vag[0]).toEqual(START)
    expect(vag[vag.length - 1]).toEqual(MAL)
  })

  it('en omsökt bit som inte är kortare, eller inte når fram, tas inte', () => {
    const fore = pkt(27_000, 5000), efter = pkt(23_000, 5000)
    const benA: Punkt[] = [START, fore, P2], benB: Punkt[] = [P2, efter, MAL]
    const hel = [...benA, ...benB.slice(1)]
    expect(fogaIhop(overgang(), benA, benB, () => null)).toEqual(hel)
    expect(fogaIhop(overgang(), benA, benB, (_s, fran, till) => [fran, pkt(25_000, 9000), till])).toEqual(hel)
    expect(fogaIhop(overgang(), benA, benB, (_s, fran) => [fran, pkt(25_000, 5000)])).toEqual(hel)
  })

  it('når omsökningen inte fram till en brytpunkt flyttas änden in längs vägen', () => {
    // Brytpunkten före porten går inte att börja i (som när den är land i den andra kartan).
    const medO = nyStracka('prov-b', 'Prov B med ö', skapaLandmask(provkarta(S0, W0, 1200, 400, (r, k) => r >= 990 && r < 1010 && k >= 190 && k < 210)))
    const o: Overgang = { ...overgang(), b: medO }
    const fore = pkt(28_500, 3000), efter = pkt(21_500, 3000)
    const sok = vi.fn((s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => (s === A || likaPunkt(fran, fore) ? null : [fran, till]))
    const vag = fogaIhop(o, [START, fore, P1], [P1, efter, MAL], sok)
    expect(genom(vag, P1)).toBe(false)
    // Brytpunkten ligger kvar, och den omsökta biten börjar 250 m innanför den, på vägens egen linje.
    const i = vag.findIndex(p => likaPunkt(p, fore))
    expect(i).toBeGreaterThan(0)
    expect(meter(vag[i]!, vag[i + 1]!)).toBeCloseTo(250, -1)
    expect(meter(fore, vag[i + 1]!) + meter(vag[i + 1]!, P1)).toBeCloseTo(meter(fore, P1), 0)
  })

  it('en fogpunkt som sökningen går kortare förbi tas bort, och en som behövs ligger kvar', () => {
    // Inget av de andra stegen ger något här: bara biten mellan portens två grannar går att söka om.
    const fore = pkt(25_500, 2600), efter = pkt(24_500, 2600)
    const benA: Punkt[] = [START, fore, P1], benB: Punkt[] = [P1, efter, MAL]
    const baraGrannarna = vi.fn((_s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => (likaPunkt(fran, fore) && likaPunkt(till, efter) ? [fran, till] : null))
    expect(fogaIhop(overgang(), benA, benB, baraGrannarna)).toEqual([START, fore, efter, MAL])
    // Söks i en karta som täcker båda grannarna.
    for (const c of baraGrannarna.mock.calls.filter(c => likaPunkt(c[1], fore) && likaPunkt(c[2], efter))) {
      expect(tacker(c[0], fore[0], fore[1]) && tacker(c[0], efter[0], efter[1])).toBe(true)
    }
    // Går sökningen inte kortare förbi punkten är den en sväng som vägen behöver.
    const runt = (_s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => (likaPunkt(fran, fore) && likaPunkt(till, efter) ? [fran, pkt(25_000, 1900), till] : null)
    expect(fogaIhop(overgang(), benA, benB, runt)).toEqual([START, fore, P1, efter, MAL])
  })

  it('fönstret är begränsat: en brytpunkt längre bort än FONSTER_TAK_M byts mot en punkt på linjen', () => {
    // Start 80 km norr om porten: i kartan för sidan a, men längre bort än taket.
    const langtStart = pkt(25_000 + FONSTER_TAK_M * 2, 2000), efter = pkt(21_500, 3000)
    // En ö där linjen från start till brytpunkten efter porten korsar snittet, så att ruttens egen port inte går.
    const medO = nyStracka('prov-b', 'Prov B med ö', skapaLandmask(provkarta(S0, W0, 1200, 400, (r, k) => r >= 990 && r < 1010 && k >= 110 && k < 126)))
    const o: Overgang = { ...overgang(), b: medO }
    const sok = vi.fn((s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => (s === A ? [fran, till] : null))
    fogaIhop(o, [langtStart, P1], [P1, efter, MAL], sok)
    const anrop = sok.mock.calls.filter(c => c[0] === A)
    expect(anrop.length).toBeGreaterThan(0)
    // Fönstrets bakre ände ligger FONSTER_M från porten, på linjen mot start, inte i starten.
    for (const c of anrop) {
      expect(meter(c[1], P1)).toBeGreaterThanOrEqual(FONSTER_M - 1)
      expect(meter(c[1], P1)).toBeLessThanOrEqual(FONSTER_M + 51)
      expect(meter(langtStart, c[1]) + meter(c[1], P1)).toBeLessThan(meter(langtStart, P1) + 1)
    }
  })

  it('ett ben som kommer utifrån den andra kartan får en punkt på linjen att söka om från', () => {
    const medO = nyStracka('prov-b', 'Prov B med ö', skapaLandmask(provkarta(S0, W0, 1200, 400, (r, k) => r >= 990 && r < 1010 && k >= 190 && k < 210)))
    const o: Overgang = { ...overgang(), b: medO }
    // Brytpunkten före porten ligger norr om b:s karta (b når 30 km norrut).
    const utanfor = pkt(40_000, 3000), efter = pkt(21_500, 3000)
    const iB: Array<[Punkt, Punkt]> = []
    const sok = vi.fn((s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null => { if (s === medO) iB.push([fran, till]); return [fran, till] })
    const benA: Punkt[] = [START, utanfor, P1], benB: Punkt[] = [P1, efter, MAL]
    const vag = fogaIhop(o, benA, benB, sok)
    expect(iB.length).toBeGreaterThan(0)
    for (const [fran, till] of iB) { expect(tacker(medO, fran[0], fran[1])).toBe(true); expect(tacker(medO, till[0], till[1])).toBe(true) }
    // Punkten ligger på vägens egen linje från brytpunkten mot porten (som ruttens egen port flyttade till 3 km öst).
    const [fran] = iB[0]!, port = pkt(25_000, 3000)
    expect(meter(utanfor, fran) + meter(fran, port)).toBeLessThan(meter(utanfor, port) + 1)
    expect(vagMeter(vag)).toBeLessThan(vagMeter([...benA, ...benB.slice(1)]))
  })
})

// ─── Hela vägen genom vägsökningen, i påhittade kartor på de riktiga platserna ───
// Kartorna heter som de riktiga sträckorna, så att skarven och dess portar
// gäller, men är små: ett stycke hav kring Nynäshamn och Landsort, med
// överlappet mellan 58,76 och 58,85. Allt är hav utom det testet lägger dit.
// De portar som ligger utanför de små kartorna ger ingen väg och faller bort.

const cellLat = 25 / M
type Land = (lat: number, lng: number) => boolean
function provstracka(id: string, s: number, n: number, w: number, e: number, land: Land): Kuststracka {
  const rader = Math.round((n - s) / cellLat), kolumner = Math.round((e - w) / (25 / (M * Math.cos((((s + n) / 2) * Math.PI) / 180))))
  const data = provkarta(s, w, rader, kolumner, () => false)
  const R = data.raster
  const bitar = new Uint8Array(Math.ceil((R.rows * R.cols) / 8))
  for (let r = 0; r < R.rows; r++) for (let k = 0; k < R.cols; k++) {
    if (land(R.bbox.s + (r + 0.5) * R.cellLat, R.bbox.w + (k + 0.5) * R.cellLng)) { const i = r * R.cols + k; bitar[i >> 3] = bitar[i >> 3]! | (1 << (i & 7)) }
  }
  return nyStracka(id, id, skapaLandmask({ ...data, raster: { ...R, bits: Buffer.from(bitar).toString('base64') } }))
}
const HAV: Land = () => false
const provpar = (landNorr: Land = HAV, landSyd: Land = HAV): Kuststracka[] => [
  provstracka('stockholm', 58.76, 58.93, 17.75, 18.15, landNorr),
  provstracka('landsort-vastervik', 58.68, 58.85, 17.75, 18.15, landSyd),
]
// Start strax utanför Nynäshamn (bara i den norra kartan), mål öster om Landsorts sydspets (bara i den södra).
const NORR: Punkt = [58.905, 17.965], SYD: Punkt = [58.735, 17.9]
const UT = { utanFardiga: true } as const
const rutt = (fran: Punkt, till: Punkt) => findSeaPathWithQuality(fran[0], fran[1], till[0], till[1], UT)

describe('en rutt över skarven genom vägsökningen (påhittade kartor)', () => {
  it('i öppet hav blir vägen en rak linje från start till mål, samma åt båda håll', () => {
    medStrackor(provpar(), () => {
      const fram = rutt(NORR, SYD)
      expect(fram.quality).toBe('grid')
      const vag = fram.path!
      expect(vag[0]).toEqual(NORR)
      expect(vag[vag.length - 1]).toEqual(SYD)
      // Ingen krok vid porten: vägen är en rak linje, högst en meter längre än storcirkeln på 19 km.
      expect(vagMeter(vag)).toBeLessThan(meter(NORR, SYD) + 1)
      expect(rutt(SYD, NORR).path!.slice().reverse()).toEqual(vag)
      // Hela vägen håller i kontrollen för en väg i två sträckor.
      expect(validatePathLand(vag)).toEqual({ ok: true, coverage: 'full' })
      expect(vagIRastervatten(vag).ok).toBe(true)
    })
  })

  it('en ö i den södra kartan rundas, och vägen håller mot land i båda kartorna', () => {
    // En ö tvärs över fågelvägen, söder om överlappet: 3 km bred i öst-väst.
    const o: Land = (lat, lng) => lat > 58.745 && lat < 58.752 && lng > 17.9 && lng < 17.95
    const par = provpar(HAV, o)
    medStrackor(par, () => {
      const vag = rutt(NORR, SYD).path!
      expect(vagMeter(vag)).toBeGreaterThan(meter(NORR, SYD) + 10)
      expect(vagMeter(vag)).toBeLessThan(meter(NORR, SYD) + 1500)
      expect(validatePathLand(vag).ok).toBe(true)
      for (let i = 0; i + 1 < vag.length; i++) {
        const tackande = par.filter(s => tacker(s, vag[i]![0], vag[i]![1]) && tacker(s, vag[i + 1]![0], vag[i + 1]![1]))
        expect(tackande.some(s => s.karta.vagIRastervatten([vag[i]!, vag[i + 1]!]).ok), `delsträcka ${i}`).toBe(true)
      }
      expect(rutt(SYD, NORR).path!.slice().reverse()).toEqual(vag)
    })
  })

  it('ett mål i avskilt vatten ger ingen rutt', () => {
    // En sjö i en ö: vatten, men inte en del av havet.
    const o: Land = (lat, lng) => lat > 58.71 && lat < 58.755 && lng > 17.86 && lng < 17.94 && !(lat > 58.73 && lat < 58.74 && lng > 17.89 && lng < 17.91)
    medStrackor(provpar(HAV, o), () => {
      expect(rutt(NORR, SYD)).toEqual({ path: null, quality: 'unavailable' })
      expect(rutt(SYD, NORR)).toEqual({ path: null, quality: 'unavailable' })
    })
  })

  it('en stängd bro stängs i den karta benet söks i, på båda sidor om skarven', () => {
    // Två näs tvärs över kartorna med var sitt sund: ett norr om överlappet, ett söder om det.
    const nas = (latS: number, latN: number): Land => (lat, lng) => lat > latS && lat < latN && !(lng > 17.93 && lng < 17.96)
    const par = provpar(nas(58.872, 58.878), nas(58.742, 58.748))
    const bro = (lat: number): Punkt[] => Array.from({ length: 120 }, (_, i) => [lat, 17.925 + i * (0.04 / 119)] as Punkt)
    medStrackor(par, () => {
      const oppet = rutt(NORR, SYD)
      expect(oppet.quality).toBe('grid')
      const fore = par.map(s => s.karta.tillstandsavtryck())
      for (const lat of [58.875, 58.745]) {
        // Sundet är enda vägen genom näset: med bron stängd finns ingen väg.
        expect(medStangt(bro(lat), () => rutt(NORR, SYD)).path, `bro vid ${lat}`).toBeNull()
        expect(par.map(s => s.karta.tillstandsavtryck())).toEqual(fore)
      }
      expect(rutt(NORR, SYD).path).toEqual(oppet.path)
    })
  })

  it('sökrutans marginal räknas om per ben, så att den blir lika många rutor som för hela rutten', () => {
    // Höjdsökningen ger marginalen som en andel av ruttens avstånd i rutor (sokIStorreRuta i hojdsokning.ts).
    const par = provpar()
    const rutor = (p: Punkt, q: Punkt): number => Math.max(1, (Math.abs(p[0] - q[0]) * M) / 25, (Math.abs(p[1] - q[1]) * M * Math.cos((p[0] * Math.PI) / 180)) / 25)
    medStrackor(par, () => {
      const spioner = par.map(s => vi.spyOn(s.karta, 'findRasterPath'))
      expect(findSeaPathWithQuality(NORR[0], NORR[1], SYD[0], SYD[1], { ...UT, marginal: 0.5 }).quality).toBe('grid')
      const anrop = spioner.flatMap(sp => sp.mock.calls)
      expect(anrop.length).toBeGreaterThan(2)
      for (const c of anrop) {
        expect(c[4]! * rutor([c[0], c[1]], [c[2], c[3]])).toBeCloseTo(0.5 * rutor(NORR, SYD), 6)
      }
      // Utan marginal från anroparen skickas ingen vidare.
      for (const sp of spioner) sp.mockClear()
      rutt(NORR, SYD)
      for (const c of spioner.flatMap(sp => sp.mock.calls)) expect(c[4]).toBeUndefined()
    })
  })

  it('tidsgränsen: efter den sista gränsen ges ingen rutt, och med gott om tid är svaret det vanliga', () => {
    medStrackor(provpar(), () => {
      const vanlig = rutt(NORR, SYD).path
      expect(findSeaPathWithQuality(NORR[0], NORR[1], SYD[0], SYD[1], { ...UT, skarvSlutMs: Infinity }).path).toEqual(vanlig)
      // En gräns som passerades för länge sedan: ingen port prövas.
      expect(findSeaPathWithQuality(NORR[0], NORR[1], SYD[0], SYD[1], { ...UT, skarvSlutMs: Date.now() - 60_000 })).toEqual({ path: null, quality: 'unavailable' })
    })
  })

})

// ─── De riktiga kartorna ─────────────────────────────────────────────────────

const UTO: Punkt = [58.97059, 18.32525], BRAVIKEN: Punkt = [58.6, 16.85]

describe('en rutt från Stockholms skärgård till den södra sträckan (riktiga kartor)', () => {
  it('får en väg genom skarven, i vatten hela vägen, samma åt båda håll', () => {
    medStrackor(BADA, () => {
      // Utö är en hamn med färdiga ben till portarna. Bråvikens punkt är öppet vatten nära farleden.
      const fram = findSeaPathWithQuality(UTO[0], UTO[1], BRAVIKEN[0], BRAVIKEN[1], { skarvSlutMs: Infinity })
      expect(fram.quality).toBe('grid')
      const vag = fram.path!
      expect(vagMeter(vag) / 1000).toBeGreaterThan(95)
      expect(vagMeter(vag) / 1000).toBeLessThan(115)
      expect(validatePathLand(vag)).toEqual({ ok: true, coverage: 'full' })
      expect(vagIRastervatten(vag).ok).toBe(true)
      for (const s of BADA) expect(vag.filter(p => tacker(s, p[0], p[1]) && s.karta.iTilltradesforbud(p[0], p[1]))).toEqual([])
      const bak = findSeaPathWithQuality(BRAVIKEN[0], BRAVIKEN[1], UTO[0], UTO[1], { skarvSlutMs: Infinity })
      expect(bak.path!.slice().reverse()).toEqual(vag)
    })
  }, 240_000)

  it('en punkt till havs långt från varje hamn och farled: varje sträcka svarar efter sin egen regel', () => {
    // Till 2026-12-31 fick punkten söderut ingen rutt: spärren mätte 5 km till närmaste nod i ledgrafen i båda
    // sträckorna, och den är gles söderut. Nu svarar söderns karta, som bara har hav (andenVidHavet i
    // seaPathfinder.ts). Stockholms karta har sjöar som vatten, så där gäller 5 km-regeln kvar.
    medStrackor(BADA, () => {
      // Öppet hav 40 km sydost om Landsort, bara i den södra sträckan.
      expect(tacker(STOCKHOLMS_KUST, 58.45, 18.2)).toBe(false)
      expect(LANDSORT_VASTERVIK.karta.pointOnLand(58.45, 18.2)).toBe(false)
      const soderut = findSeaPathWithQuality(UTO[0], UTO[1], 58.45, 18.2, { utanFardiga: true })
      expect(soderut.quality).toBe('grid')
      expect(soderut.path![soderut.path!.length - 1]).toEqual([58.45, 18.2])
      expect(validatePathLand(soderut.path!).ok).toBe(true)
      // Öppet hav 65 km öster om Utö, bara i Stockholms sträcka: ingen hamn, ankarplats eller färjelinje inom 5 km.
      expect(tacker(LANDSORT_VASTERVIK, 59.0, 19.45)).toBe(false)
      expect(STOCKHOLMS_KUST.karta.pointOnLand(59.0, 19.45)).toBe(false)
      expect(findSeaPathWithQuality(UTO[0], UTO[1], 59.0, 19.45, { utanFardiga: true })).toEqual({ path: null, quality: 'unavailable' })
    })
  }, 60_000)

  it('utan den södra sträckan i listan är svaret som förut: ingen rutt', () => {
    expect(findSeaPathWithQuality(UTO[0], UTO[1], BRAVIKEN[0], BRAVIKEN[1], { utanFardiga: true }).path).toBeNull()
  })
})
