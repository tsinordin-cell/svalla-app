import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DOLT_MAX_M, DOLT_MIN_M, arKortad, doljStartOchMal } from './doljStartMal'

const HEM = { lat: 59.35, lng: 18.4 }
const vid = (norrM: number, osterM: number) => ({
  lat: HEM.lat + norrM / 111_320, lng: HEM.lng + osterM / (111_320 * Math.cos((HEM.lat * Math.PI) / 180)),
})
const avst = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.hypot((b.lat - a.lat) * 111_320, (b.lng - a.lng) * 111_320 * Math.cos((a.lat * Math.PI) / 180))
const rak = (m: number, steg: number) => Array.from({ length: Math.floor(m / steg) + 1 }, (_, i) => vid(0, i * steg))

describe('doljStartOchMal', () => {
  it('ingen kvarvarande punkt nära start eller mål, oavsett hur tätt spåret är', () => {
    for (const steg of [5, 100, 1000]) for (const s of [0, 0.5, 0.999]) {
      const rutt = rak(4000, steg)
      const ut = doljStartOchMal(rutt, () => s)!
      for (const p of ut) {
        expect(avst(rutt[0]!, p)).toBeGreaterThanOrEqual(DOLT_MIN_M - 1)
        expect(avst(rutt.at(-1)!, p)).toBeGreaterThanOrEqual(DOLT_MIN_M - 1)
      }
      expect(avst(rutt[0]!, ut[0]!)).toBeLessThanOrEqual(DOLT_MAX_M + 1)
    }
  })
  it('rundtur med samma start och mål döljer båda', () => {
    const rutt = [vid(0, 0), vid(0, 1000), vid(1000, 1000), vid(1000, 0), vid(0, 0)]
    for (const p of doljStartOchMal(rutt, () => 0)!) expect(avst(HEM, p)).toBeGreaterThanOrEqual(DOLT_MIN_M - 1)
  })
  it('kort tur ger ingen karta', () => {
    expect(doljStartOchMal(rak(200, 10))).toBeNull()
    expect(doljStartOchMal(rak(850, 10), () => 0)).toBeNull()
    expect(doljStartOchMal([HEM, HEM])).toBeNull()
    expect(doljStartOchMal(null)).toBeNull()
  })
  it('mitten av turen är orörd, och originalet ändras inte', () => {
    const rutt = rak(4000, 100), kopia = structuredClone(rutt)
    const ut = doljStartOchMal(rutt)!
    expect(ut).toEqual(expect.arrayContaining(rutt.slice(6, -6)))
    expect(ut[1]!.lng).toBeGreaterThan(ut[0]!.lng)
    expect(rutt).toEqual(kopia)
  })
  it('arKortad säger bara ja när det stämmer', () => {
    const rutt = rak(4000, 100)
    expect(arKortad(rutt, doljStartOchMal(rutt))).toBe(true)
    expect(arKortad(rutt, null)).toBe(true)
    expect(arKortad(rutt, rutt)).toBe(false)
    expect(arKortad([], rutt)).toBe(false) // besökare har inga råpunkter
  })
  it('avståndet slumpas', () => {
    expect(new Set(Array.from({ length: 8 }, () => doljStartOchMal(rak(4000, 10))![0]!.lng)).size).toBeGreaterThan(1)
  })
  it('alla ställen som sparar route_points kortar rutten', () => {
    for (const fil of ['src/app/spara/page.tsx', 'src/app/importera/page.tsx', 'src/app/api/backfill-routes/route.ts']) {
      expect(readFileSync(fil, 'utf8'), fil).toMatch(/routePoints = doljStartOchMal\(/)
    }
  })
})
