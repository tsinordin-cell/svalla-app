import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import raster from './data/land-raster.json'
import finmask from './data/land-finmask.json'
import zoner from './data/passagezoner.json'
import fardiga from './data/precomputed-routes.json'
import { findRasterPath, finmaskLage, ruttensAndpunkt, vagIRastervatten } from './landMask'
import { findSeaPathWithQuality } from './seaPathfinder'
import { DEPARTURES } from './planner-client'

/**
 * FINMASKEN: land enligt kartan inne i rutor som rasterfilen kallar vatten.
 * Se src/lib/landMask.ts och scripts/bygg-finmask.mjs.
 *
 * Testerna läser land-finmask.json själva och provar vägarna meter för meter.
 * De använder inte vägsökningens egen kontroll, så ett fel i den syns här.
 */

const R = raster as { bbox: { s: number; w: number }; cellLat: number; cellLng: number; rows: number; cols: number; bits: string }
const F = finmask as { _meta: { marginalM: number; rutor: number; rutorMedSparradMitt: number; raster: string; zoner: string }; rows: number; cols: number; data: string }
const BITS = Buffer.from(R.bits, 'base64')
const filLand = (i: number): boolean => (BITS[i >> 3]! & (1 << (i & 7))) !== 0
const MASK = new Map<number, number>()
{
  const b = Buffer.from(F.data, 'base64')
  for (let o = 0; o + 8 <= b.length; o += 8) MASK.set(b.readUInt32LE(o), b.readUInt32LE(o + 4))
}
const MITT = 1 << 12

/** Ligger punkten i en spärrad delruta, eller i en ruta som finmasken gör till land? */
function sparrad(lat: number, lng: number): boolean {
  const y = (lat - R.bbox.s) / R.cellLat, x = (lng - R.bbox.w) / R.cellLng
  const r = Math.floor(y), c = Math.floor(x)
  const mask = MASK.get(r * R.cols + c)
  if (mask === undefined) return false
  if (mask & MITT) return true
  const dr = Math.min(4, Math.floor((y - r) * 5)), dk = Math.min(4, Math.floor((x - c) * 5))
  return (mask & (1 << (dr * 5 + dk))) !== 0
}

/** Antal prov längs vägen, ett per meter om inget annat sägs, som ligger i en spärrad delruta. */
function sparradeProv(vag: Array<[number, number]>, mellanM = 1): number {
  let n = 0
  for (let i = 0; i + 1 < vag.length; i++) {
    const [a1, o1] = vag[i]!, [a2, o2] = vag[i + 1]!
    const m = Math.hypot((a2 - a1) * 111_320, (o2 - o1) * 111_320 * Math.cos((a1 * Math.PI) / 180))
    const steg = Math.max(1, Math.ceil(m / mellanM))
    for (let j = 0; j <= steg; j++) if (sparrad(a1 + ((a2 - a1) * j) / steg, o1 + ((o2 - o1) * j) / steg)) n++
  }
  return n
}

describe('land-finmask.json hör ihop med land-raster.json', () => {
  it('har samma rutnät', () => {
    expect([F.rows, F.cols]).toEqual([R.rows, R.cols])
  })

  it('pekar bara på rutor som filen kallar vatten', () => {
    // Faller det här har rastret byggts om utan att scripts/bygg-finmask.mjs körts efteråt.
    let land = 0
    for (const i of MASK.keys()) if (filLand(i)) land++
    expect(land).toBe(0)
  })

  it('har inga rutor i passagezonerna', () => {
    const zon = new Set<number>([...(zoner as { land: number[]; vatten: number[] }).land, ...(zoner as { land: number[]; vatten: number[] }).vatten])
    let n = 0
    for (const i of MASK.keys()) if (zon.has(i)) n++
    expect(n).toBe(0)
  })

  it('stämmer med sitt eget huvud och med det vägsökningen läst in', () => {
    let mitt = 0
    for (const m of MASK.values()) if (m & MITT) mitt++
    expect(MASK.size).toBe(F._meta.rutor)
    expect(mitt).toBe(F._meta.rutorMedSparradMitt)
    expect(finmaskLage()).toEqual({ rutor: MASK.size - mitt, stangda: mitt })
    // MÄTT 2026-12-26 mot kartan 20261220: 52 713 rutor, 3 230 med spärrad mitt.
    expect(MASK.size).toBeGreaterThan(40_000)
    expect(F._meta.marginalM).toBe(5)
  })

  it('är byggd på det raster och de zoner som ligger i repot', () => {
    // Fingeravtrycken skrivs av scripts/bygg-finmask.mjs. Faller det här har
    // rastret eller zonerna ändrats (en passage har öppnats, en ruta har bytt
    // sida) utan att finmasken byggts om. Då kan en ruta som blivit vatten stå
    // utan mask. Kör: node scripts/bygg-finmask.mjs
    const zon = zoner as { land: number[]; vatten: number[] }
    const rutor = [...new Set([...zon.land, ...zon.vatten])].sort((a, b) => a - b)
    const avtryck = (s: string): string => createHash('sha256').update(s).digest('hex').slice(0, 16)
    expect(F._meta.raster).toBe(avtryck(R.bits))
    expect(F._meta.zoner).toBe(avtryck(rutor.join(',')))
  })
})

// Planerarens hamnar. Vägen mellan flera av paren gick före finmasken genom
// delrutor med land enligt kartan (MÄTT 2026-12-26: 91 av 1 396 beräknade
// vägar). Smådalarö är med för sitt trånga inlopp: stängs rutorna helt i
// stället för delrutorna finns ingen väg dit.
const PAR: Array<[string, string]> = [
  ['smadalaroe', 'dalaroe'],
  ['sandhamn', 'runmaro'],
  ['vaxholm', 'grinda'],
  ['finnhamn', 'ingmarso'],
  ['furusund', 'blido'],
  ['arholma', 'fejan'],
  ['trosa', 'morko'],
  ['sigtuna', 'ekero'],
]
const hamn = (id: string): [number, number] => {
  const h = DEPARTURES.find(d => d.id === id)
  if (!h) throw new Error(`hamnen ${id} finns inte i planeraren`)
  return [h.lat, h.lng]
}

describe('vägsökningens vägar går inte genom delrutor som kartan har land i', () => {
  for (const [fran, till] of PAR) {
    it(`${fran} och ${till}, åt båda håll`, () => {
      for (const [a, b] of [[hamn(fran), hamn(till)], [hamn(till), hamn(fran)]] as const) {
        const start = ruttensAndpunkt(a[0], a[1]), mal = ruttensAndpunkt(b[0], b[1])
        expect(start).not.toBeNull()
        expect(mal).not.toBeNull()
        const vag = findRasterPath(a[0], a[1], b[0], b[1], undefined, { exaktaAndar: true })
        expect(vag).not.toBeNull()
        expect(sparradeProv(vag!)).toBe(0)
        expect(vagIRastervatten(vag!).ok).toBe(true)
        // Änden ligger där ruttensAndpunkt säger, annars räknas en sparad väg om för evigt.
        expect(vag![0]).toEqual(start)
        expect(vag![vag!.length - 1]).toEqual(mal)
      }
    }, 60_000)
  }
})

describe('de färdigräknade rutterna går inte genom delrutor som kartan har land i', () => {
  it('ingen av dem har ett enda prov i en spärrad delruta', () => {
    // Prov varannan meter längs alla rutter, mot finmasken så som filen säger
    // den. MÄTT 2026-12-26 före omräkningen: 90 av 445 hamnpar med
    // färdigräknad rutt hade prov i en delruta med land, 973 m sammanlagt.
    const rutter = (fardiga as { routes: Array<{ id: string; waypoints?: number[][] }> }).routes
    const fel: string[] = []
    for (const r of rutter) {
      if (!r.waypoints || r.waypoints.length < 2) continue
      if (sparradeProv(r.waypoints as Array<[number, number]>, 2) > 0) fel.push(r.id)
    }
    expect(fel).toEqual([])
  }, 120_000)
})

describe('vägsökningen är strängare än kontrollen', () => {
  // Slumpade punkter inom 200 m från rutor med land enligt kartan, där
  // strandkanterna ligger tätast. Samma frö ger samma punkter i varje körning.
  // En oberoende granskning 2026-12-26 hittade på det här sättet tre fel i
  // första versionen: 16 av 67 157 vägar föll kontrollen (ett snett steg som
  // nuddade en spärrad delruta i hörnet, och linjer som avrundningen flyttade
  // in i en), och 5 av 6 000 par tappade sin väg för att punkten snappade till
  // en ficka som sökningen inte tog sig ur.
  let fro = 20261226
  const slump = (): number => {
    fro |= 0; fro = fro + 0x6D2B79F5 | 0
    let v = Math.imul(fro ^ fro >>> 15, 1 | fro)
    v = v + Math.imul(v ^ v >>> 7, 61 | v) ^ v
    return ((v ^ v >>> 14) >>> 0) / 4294967296
  }
  const nycklar = [...MASK.keys()]
  const PAR: Array<[[number, number], [number, number]]> = []
  for (let n = 0; n < 1500; n++) {
    const i = nycklar[Math.floor(slump() * nycklar.length)]!
    const r = Math.floor(i / R.cols), c = i % R.cols
    const dec = slump() < 0.5 ? 6 : 5
    const punkt = (): [number, number] => [
      Number((R.bbox.s + (r + (slump() * 2 - 1) * 8) * R.cellLat).toFixed(dec)),
      Number((R.bbox.w + (c + (slump() * 2 - 1) * 8) * R.cellLng).toFixed(dec)),
    ]
    PAR.push([punkt(), punkt()])
  }

  it('varje beräknad väg klarar den fulla kontrollen, åt båda håll, och börjar och slutar där ruttensAndpunkt säger', () => {
    const fel: string[] = []
    let vagar = 0
    for (const [A, B] of PAR) {
      const svar = findSeaPathWithQuality(A[0], A[1], B[0], B[1])
      if (svar.quality !== 'grid' || !svar.path) continue
      vagar++
      const vag = svar.path
      const k = vagIRastervatten(vag)
      if (!k.ok) fel.push(`${JSON.stringify(A)} → ${JSON.stringify(B)}: ${k.landVid}`)
      else if (!vagIRastervatten([...vag].reverse()).ok) fel.push(`${JSON.stringify(A)} → ${JSON.stringify(B)}: faller bakvänd`)
      if (sparradeProv(vag) > 0) fel.push(`${JSON.stringify(A)} → ${JSON.stringify(B)}: prov i spärrad delruta`)
      const ea = ruttensAndpunkt(A[0], A[1]), eb = ruttensAndpunkt(B[0], B[1])
      if (!ea || !eb || ea[0] !== vag[0]![0] || ea[1] !== vag[0]![1] || eb[0] !== vag[vag.length - 1]![0] || eb[1] !== vag[vag.length - 1]![1]) {
        fel.push(`${JSON.stringify(A)} → ${JSON.stringify(B)}: änden är inte ruttensAndpunkt`)
      }
    }
    expect(fel).toEqual([])
    // MÄTT 2026-12-26: 1 133 av de 1 500 paren får en beräknad väg. De andra har en ände på land långt från vatten.
    expect(vagar).toBeGreaterThan(900)
  }, 120_000)

  it('en punkt snappar inte till en ficka som sökningen inte tar sig ur', () => {
    // Fem par som en oberoende granskning hittade 2026-12-26. Alla hade väg
    // utan finmasken och ingen med den, tills snappningen fick samma regel för
    // delrutor som sökningen. Två till, 250 till 450 m från varandra, ligger
    // på var sin sida om en ränna som finmasken stänger: vägen runt är cirka
    // 4 km och rymdes inte i sökningens minsta ruta.
    const PAR_UR_GRANSKNINGEN: Array<[[number, number], [number, number]]> = [
      [[59.415678, 18.974546], [59.415381, 18.978171]],
      [[59.588469, 19.073648], [59.587961, 19.075243]],
      [[59.733786, 19.337304], [59.732613, 19.338668]],
      [[59.205878, 18.776012], [59.205614, 18.773692]],
      [[59.76905, 19.186206], [59.767267, 19.185713]],
      [[59.15482, 18.731552], [59.154291, 18.728351]],
      [[59.104621, 18.285911], [59.106744, 18.282001]],
    ]
    for (const [A, B] of PAR_UR_GRANSKNINGEN) {
      const vag = findRasterPath(A[0], A[1], B[0], B[1], undefined, { exaktaAndar: true })
      expect(vag, `${JSON.stringify(A)} → ${JSON.stringify(B)}`).not.toBeNull()
      expect(vagIRastervatten(vag!).ok, `${JSON.stringify(A)} → ${JSON.stringify(B)}`).toBe(true)
    }
  })
})

describe('den fulla kontrollen ser land enligt kartan', () => {
  it('fäller en sträcka genom en spärrad delruta och släpper en som går fri i samma ruta', () => {
    // Leta upp en ruta där västra kanten är spärrad och resten av mittraden är fri.
    let hittad = false
    for (const [i, mask] of MASK) {
      if (mask & MITT) continue
      const rad2 = (mask >> 10) & 31 // delrutorna i mittraden, väster till öster
      if (rad2 !== 1) continue
      const r = Math.floor(i / R.cols), c = i % R.cols
      const lat = R.bbox.s + (r + 0.5) * R.cellLat
      const lng = (andel: number): number => R.bbox.w + (c + andel) * R.cellLng
      expect(vagIRastervatten([[lat, lng(0.5)], [lat, lng(0.9)]]).ok).toBe(true)
      expect(vagIRastervatten([[lat, lng(0.5)], [lat, lng(0.1)]]).ok).toBe(false)
      hittad = true
      break
    }
    expect(hittad).toBe(true)
  })
})
