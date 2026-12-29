import { describe, it, expect } from 'vitest'
import { DEPARTURES } from './planner-client'
import { calculatePathDistance, findSeaPathWithQuality } from './seaPathfinder'
import { findRasterPath, vagIRastervatten, sparadForeVagsokningen, VAGSOKNING_FRAN } from './landMask'

/**
 * SAMMA STRÄCKA, SAMMA VÄG, OCH DEN KORTASTE.
 *
 * Före 2026-12-26 tog sökningen inte alltid den billigaste vägen (vikt 1,3 på
 * avståndet till målet), och samma sträcka blev olika åt de två hållen. MÄTT
 * över de 1 354 hamnpar som räknas fram: 388 par skilde mer än 1 km mellan dit
 * och hem, som mest 10,2 km (Nåttarö till Grisslehamn 162,8 km, åter 173,1).
 *
 * Nu: vikt 1,0, en riktning per sträcka, och linjen dras åt (draAt i
 * landMask.ts). Längderna nedan är mätta samma dag. Gränsen ligger cirka en
 * halv procent över den nya längden och under båda de gamla (för Smådalarö,
 * där hållen skilde 40 m, strax över).
 */
/**
 * Hamnparen nedan ligger färdigräknade i precomputed-routes.json sedan
 * 2026-12-27. Utan utanFardiga hade testet läst filen och inte prövat
 * räkningen: dit och hem är då samma linje för att filen vänds, inte för att
 * sökningen ger samma väg.
 */
const RAKNA = { utanFardiga: true } as const

const hamn = (id: string): [number, number] => {
  const d = DEPARTURES.find(x => x.id === id)
  if (!d) throw new Error(`hamnen ${id} finns inte i planner-client.ts`)
  return [d.lat, d.lng]
}

// [från, till, gräns i km]. Gamla längder, dit och hem: 65,4 och 60,3. 42,5 och 39,0. 34,0 och 33,7. 5,56 och 5,52.
const PAR: Array<[string, string, number]> = [
  // 2026-12-27: hamnarna flyttade till sina bryggor (data/hamnlagen.json), och
  // gränserna är satta om efter de nya längderna, cirka en halv procent över.
  // Förut, med hamnarna på sina gamla lägen: 59,25, 38,45, 30,51 och 5,52.
  ['ingmarso', 'orno', 53.9],     // ny 53,57
  ['finnhamn', 'namdo', 36.9],    // ny 36,65
  ['loka', 'namdo', 29.55],       // ny 29,36
  ['smadalaroe', 'dalaroe', 6.3], // ny 6,19
]

describe('samma sträcka ger samma väg åt båda håll', () => {
  for (const [fran, till, maxKm] of PAR) {
    it(`${fran} och ${till}: vägen hem är vägen dit, baklänges`, () => {
      const a = hamn(fran), b = hamn(till)
      const dit = findSeaPathWithQuality(a[0], a[1], b[0], b[1], RAKNA)
      const hem = findSeaPathWithQuality(b[0], b[1], a[0], a[1], RAKNA)
      expect(dit.path).not.toBeNull()
      expect(hem.path).toEqual([...dit.path!].reverse())
      expect(hem.quality).toBe(dit.quality)
      expect(vagIRastervatten(dit.path!).ok).toBe(true)
      expect(calculatePathDistance(dit.path!)).toBeLessThan(maxKm)
    }, 30_000)
  }

  it('gäller också sökningen själv, utan hamnarnas egna punkter', () => {
    const a = hamn('grinda'), b = hamn('husaro')
    const dit = findRasterPath(a[0], a[1], b[0], b[1])
    const hem = findRasterPath(b[0], b[1], a[0], a[1])
    expect(dit).not.toBeNull()
    expect(hem).toEqual([...dit!].reverse())
  }, 30_000)
})

describe('linjen dras åt över öppet vatten', () => {
  /**
   * MÄTT 2026-12-26: utan åtdragningen gick Möja till Grisslehamn 13,7 km rakt
   * norrut över öppet hav och svängde sedan 45 grader mot målet, 88,56 km. Det
   * var rutnätets åtta riktningar som syntes. Åtdragen är linjen 86,25 km.
   */
  it('Möja till Grisslehamn går inte i rutnätets riktningar över havet', () => {
    const a = hamn('möja'), b = hamn('grisslehamn')
    const r = findSeaPathWithQuality(a[0], a[1], b[0], b[1], RAKNA)
    expect(r.path).not.toBeNull()
    expect(vagIRastervatten(r.path!).ok).toBe(true)
    expect(calculatePathDistance(r.path!)).toBeLessThan(86.7)
  }, 60_000)
})

describe('sökningen räknar på två sätt och tar den kortaste linjen', () => {
  /**
   * Rutnätets åtta riktningar mäter en sned led upp till 8 procent för långt,
   * och då kunde sökningen gå på fel sida om en ö. Sedan 2026-12-29 söker den
   * också med långa steg i öppet vatten (32 riktningar) och lämnar ut den
   * kortaste av de två linjerna, se kortasteVag i landMask.ts.
   *
   * MÄTT 2026-12-29 på alla 3 063 färdigräknade rutter: 1 647 blev mer än
   * 50 m kortare, 237 mer än 1 km, och ingen blev längre. Gränserna nedan
   * ligger cirka en halv procent över den nya längden och under den gamla.
   */
  // [från, till, gräns i km]. Med åtta riktningar: 59,28 och 60,59 km. Nu 56,70 och 58,69.
  const KORTARE: Array<[string, string, number]> = [
    ['stavsnäs', 'tjocko', 57.0],
    ['sandhamn', 'soderarm', 59.0],
  ]
  for (const [fran, till, maxKm] of KORTARE) {
    it(`${fran} till ${till}: de långa stegen ger den kortare vägen`, () => {
      const a = hamn(fran), b = hamn(till)
      const r = findSeaPathWithQuality(a[0], a[1], b[0], b[1], RAKNA)
      expect(r.path).not.toBeNull()
      expect(vagIRastervatten(r.path!).ok).toBe(true)
      expect(calculatePathDistance(r.path!)).toBeLessThan(maxKm)
    }, 120_000)
  }

  /**
   * Med bara de långa stegen väger påslaget för rutor intill land tyngre än
   * förut, och Saltsjöbaden till Blidö lämnade då Baggensstäket för en väg
   * utanför Värmdö: 71,44 km mot 68,28. Vägen med åtta riktningar är kortare
   * och ska väljas.
   */
  it('saltsjobaden till blido: vägen med åtta riktningar är kortare och väljs', () => {
    const a = hamn('saltsjobaden'), b = hamn('blido')
    const r = findSeaPathWithQuality(a[0], a[1], b[0], b[1], RAKNA)
    expect(r.path).not.toBeNull()
    expect(vagIRastervatten(r.path!).ok).toBe(true)
    expect(calculatePathDistance(r.path!)).toBeLessThan(68.7)
  }, 120_000)
})

describe('sparade vägar från före dagens vägsökning räknas om', () => {
  it('en väg sparad före brytpunkten är inaktuell, en senare är det inte', () => {
    const fran = Date.parse(VAGSOKNING_FRAN)
    expect(sparadForeVagsokningen(new Date(fran - 1000).toISOString())).toBe(true)
    expect(sparadForeVagsokningen('2026-08-21T10:00:00+00:00')).toBe(true)
    expect(sparadForeVagsokningen(new Date(fran).toISOString())).toBe(false)
    expect(sparadForeVagsokningen(new Date(fran + 1000).toISOString())).toBe(false)
  })
  it('utan tidpunkt, eller med en som inte går att läsa, döms vägen inte ut', () => {
    expect(sparadForeVagsokningen(null)).toBe(false)
    expect(sparadForeVagsokningen(undefined)).toBe(false)
    expect(sparadForeVagsokningen('')).toBe(false)
    expect(sparadForeVagsokningen('inget datum')).toBe(false)
  })
})
