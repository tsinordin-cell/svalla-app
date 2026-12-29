import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import raster from './data/land-raster.json'
import finmask from './data/land-finmask.json'
import strandmask from './data/land-strandmask.json'
import zoner from './data/passagezoner.json'
import fardiga from './data/precomputed-routes.json'
import { findRasterPath, finmaskLage, iGrundsparr, iTilltradesforbud, pointOnLand, ruttensAndpunkt, vagIRastervatten } from './landMask'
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
const F = finmask as { _meta: { marginalM: number; bryggaMarginalM: number; rutorMedBrygga: number; rutorIPassagezoner: number; rutorIPassagezonerMedSparradMitt: number; rutor: number; rutorMedSparradMitt: number; raster: string; zoner: string }; rows: number; cols: number; data: string }
const BITS = Buffer.from(R.bits, 'base64')
const filLand = (i: number): boolean => (BITS[i >> 3]! & (1 << (i & 7))) !== 0
const MASK = new Map<number, number>()
{
  const b = Buffer.from(F.data, 'base64')
  for (let o = 0; o + 8 <= b.length; o += 8) MASK.set(b.readUInt32LE(o), b.readUInt32LE(o + 4))
}
const MITT = 1 << 12
/** Strandmasken, läst ur filen: delrutorna i land nära hamnarna. Se strandmask.test.ts. */
const STRAND = new Map<number, number>()
{
  const b = Buffer.from((strandmask as { data: string }).data, 'base64')
  for (let o = 0; o + 8 <= b.length; o += 8) STRAND.set(b.readUInt32LE(o), b.readUInt32LE(o + 4))
}
/** Så långt från ruttens ände får den gå i en ruta som räknas som land, samma gräns som i strandmask.test.ts. */
const NARA_ANDEN_M = 175
const meterMellan = (a: readonly [number, number], b: readonly [number, number]): number =>
  Math.hypot((b[0] - a[0]) * 111_320, (b[1] - a[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180))

/**
 * Ligger punkten i en spärrad delruta? En ruta med spärrad mitt räknas som
 * land i vägsökningen. Där får en väg bara gå nära sin egen ände, intill
 * hamnens brygga, och bara i en delruta som både finmasken och strandmasken
 * har fri. MÄTT 2026-12-27, sedan bryggorna lades in som hinder: 7 194 rutor
 * har spärrad mitt mot 3 227 förut, och hamnarna ligger intill bryggor, så en
 * rutt börjar ofta i en sådan ruta. Förut räknades hela rutan som spärrad här.
 */
function sparrad(lat: number, lng: number, naraAnden: boolean): boolean {
  const y = (lat - R.bbox.s) / R.cellLat, x = (lng - R.bbox.w) / R.cellLng
  const r = Math.floor(y), c = Math.floor(x)
  const mask = MASK.get(r * R.cols + c)
  if (mask === undefined) return false
  const dr = Math.min(4, Math.floor((y - r) * 5)), dk = Math.min(4, Math.floor((x - c) * 5))
  const bit = 1 << (dr * 5 + dk)
  if ((mask & bit) !== 0) return true
  if ((mask & MITT) === 0) return false
  const strand = STRAND.get(r * R.cols + c)
  return !(naraAnden && strand !== undefined && (strand & bit) === 0)
}

/** Antal prov längs vägen, ett per meter om inget annat sägs, som ligger i en spärrad delruta. */
function sparradeProv(vag: Array<[number, number]>, mellanM = 1): number {
  let n = 0
  const start = vag[0]!, slut = vag[vag.length - 1]!
  for (let i = 0; i + 1 < vag.length; i++) {
    const [a1, o1] = vag[i]!, [a2, o2] = vag[i + 1]!
    const m = meterMellan(vag[i]!, vag[i + 1]!)
    const steg = Math.max(1, Math.ceil(m / mellanM))
    for (let j = 0; j <= steg; j++) {
      const p: [number, number] = [a1 + ((a2 - a1) * j) / steg, o1 + ((o2 - o1) * j) / steg]
      if (sparrad(p[0], p[1], Math.min(meterMellan(p, start), meterMellan(p, slut)) <= NARA_ANDEN_M)) n++
    }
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

  it('har bara bryggor i passagezonerna, inte strand', () => {
    // I zonerna är filen satt efter kartan ruta för ruta och rutten följer en
    // mittlinje, så stranden räknas inte där. Bryggorna räknas sedan
    // 2026-12-27: zonerna är satta efter kartans vattenyta, som går obruten
    // under en brygga. MÄTT den dagen: 105 rutor i zonerna har en brygga i
    // sig eller inom 2 m, och 32 av dem har spärrad mitt. Att det är bryggor
    // och inte strand går inte att se utan kartan. Här hålls antalet mot
    // filens huvud, som scripts/bygg-finmask.mjs skriver.
    const zon = new Set<number>([...(zoner as { land: number[]; vatten: number[] }).land, ...(zoner as { land: number[]; vatten: number[] }).vatten])
    let n = 0, mitt = 0
    for (const [i, mask] of MASK) if (zon.has(i)) { n++; if (mask & MITT) mitt++ }
    expect(n).toBe(F._meta.rutorIPassagezoner)
    expect(mitt).toBe(F._meta.rutorIPassagezonerMedSparradMitt)
    expect(n).toBeGreaterThan(50)
    expect(n).toBeLessThan(300)
  })

  it('stämmer med sitt eget huvud och med det vägsökningen läst in', () => {
    let mitt = 0
    for (const m of MASK.values()) if (m & MITT) mitt++
    expect(MASK.size).toBe(F._meta.rutor)
    expect(mitt).toBe(F._meta.rutorMedSparradMitt)
    // Rutor med tillträdesförbud eller känt grund är land i sin helhet innan
    // finmasken läses (2026-12-28, se landMask.ts), så de räknas inte i det
    // vägsökningen läst in.
    let forbud = 0, forbudMitt = 0
    for (const [i, m] of MASK) {
      const lat = R.bbox.s + (Math.floor(i / R.cols) + 0.5) * R.cellLat, lng = R.bbox.w + ((i % R.cols) + 0.5) * R.cellLng
      if (!iTilltradesforbud(lat, lng) && !iGrundsparr(lat, lng)) continue
      if (m & MITT) forbudMitt++
      else forbud++
    }
    // MÄTT 2026-12-28: 1 588 av finmaskens rutor ligger i ett förbud, 135 av dem med spärrad mitt.
    expect(forbud + forbudMitt).toBeGreaterThan(1000)
    expect(finmaskLage()).toEqual({ rutor: MASK.size - mitt - forbud, stangda: mitt - forbudMitt })
    // MÄTT 2026-12-26 mot kartan 20261220: 52 713 rutor, 3 230 med spärrad mitt.
    // 2026-12-27, med bryggorna som hinder: 64 979 rutor, 7 194 med spärrad mitt,
    // 12 377 med en brygga i sig. 105 av rutorna ligger i passagezonerna.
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
  it('två punkter nära varandra med lång sjöväg får en väg: andra försöket söker 12 km', () => {
    // Grisslehamns östra och västra hamn. MÄTT 2026-12-28: 840 m fågelvägen,
    // 15,1 km sjövägen runt udden, och vägen når 5,4 km norr om hamnarna.
    // Med en minsta marginal på 4 km i båda försöken blev svaret "ingen väg".
    const A: [number, number] = [60.09977, 18.81166], B: [number, number] = [60.10269, 18.80015]
    const vag = findRasterPath(A[0], A[1], B[0], B[1], undefined, { exaktaAndar: true })
    expect(vag).not.toBeNull()
    expect(vagIRastervatten(vag!).ok).toBe(true)
    let km = 0
    for (let i = 1; i < vag!.length; i++) {
      km += Math.hypot((vag![i]![0] - vag![i - 1]![0]) * 111.32, (vag![i]![1] - vag![i - 1]![1]) * 111.32 * Math.cos((vag![i]![0] * Math.PI) / 180))
    }
    expect(km).toBeGreaterThan(14)
    expect(km).toBeLessThan(17)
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

describe('bryggor är hinder', () => {
  // MÄTT 2026-12-27 på svalla.se: 1 122 av 1 789 färdigräknade rutter gick
  // tvärs över en brygga i kartan, på 85 platser. Underlaget läste bara
  // kartans vattenyta, och en brygga på pålar ligger över vatten. Nu är
  // bryggorna ett eget lager i scripts/lib/kartvatten.mjs, och en delruta
  // inom 2 m från en brygga är spärrad. Hela ruttfilen prövas mot kartans
  // brygggeometri av scripts/kontrollera-rutter-mot-bryggor.mjs, som behöver
  // kartan. Här hålls det som går att räkna utan den.
  it('finmasken är byggd med bryggorna', () => {
    expect(F._meta.bryggaMarginalM).toBe(2)
    // MÄTT samma dag: 12 377 rutor har en brygga i sig.
    expect(F._meta.rutorMedBrygga).toBeGreaterThan(10_000)
  })

  // Fyra sträckor tvärs över var sin brygga. Båda ändarna ligger i öppet
  // vatten, så det är bryggan mellan dem som fäller sträckan.
  const TVARS: Array<[string, [number, number], [number, number]]> = [
    ['Hamnpiren i Nynäshamns gästhamn', [58.9015, 17.9556], [58.9022, 17.957]],
    ['vågbrytaren vid Nacka strand', [59.31925, 18.1612], [59.31862, 18.1612]],
    ['bryggnocken vid Stäket', [59.4901, 17.79548], [59.4898, 17.79556]],
    // I en passagezon. MÄTT 2026-12-27: två av 1 758 vägar från slumpade
    // startpunkter gick här, rakt in mot Danvikskanalens mittlinje.
    ['ledverket i Danvikskanalens södra mynning', [59.3085, 18.10107], [59.3093, 18.10107]],
  ]
  for (const [namn, a, b] of TVARS) {
    it(`en sträcka tvärs över ${namn} är inte farbar`, () => {
      expect(pointOnLand(a[0], a[1])).toBe(false)
      expect(pointOnLand(b[0], b[1])).toBe(false)
      expect(vagIRastervatten([a, b]).ok).toBe(false)
      expect(vagIRastervatten([b, a]).ok).toBe(false)
    })
  }
})
