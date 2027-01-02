import { describe, expect, it } from 'vitest'
import { solTider } from '@/lib/solTider'
import { ljusUte, sol, valtLjus } from './ljus'

const VAXHOLM: [number, number] = [59.4, 18.35], VRANGO: [number, number] = [57.57, 11.77]
describe('ljuset på kartan', () => {
  it('stämmer med sajtens uträkning av solens upp- och nedgång, året om', () => {
    for (const [m, d] of [[1, 15], [3, 20], [6, 21], [9, 22], [12, 21]] as const) for (const plats of [VAXHOLM, VRANGO]) {
      const t = solTider(2027, m, d, ...plats)!
      expect(Math.abs(sol(t.ner, ...plats).hojd + 0.833), `${m} ner`).toBeLessThan(0.3)
      expect(Math.abs(sol(t.upp, ...plats).hojd + 0.833), `${m} upp`).toBeLessThan(0.3)
      expect(sol(t.upp, ...plats).riktning).toBeLessThan(180)
      expect(sol(t.ner, ...plats).riktning).toBeGreaterThan(180)
    }
  })
  it('är dag mitt på dagen, även mitt i vintern, och kväll när det är mörkt', () => {
    const vid = (s: string) => ljusUte(new Date(s), ...VAXHOLM)
    expect(vid('2027-07-01T13:00:00+02:00')).toBe('dag')
    expect(vid('2026-12-30T12:00:00+01:00')).toBe('dag')
    expect(vid('2027-01-02T14:12:00+01:00')).toBe('dag')
    expect(vid('2026-12-30T15:00:00+01:00')).toBe('dag')
    expect(vid('2027-07-01T22:00:00+02:00')).toBe('dag')
    expect(vid('2026-12-30T18:00:00+01:00')).toBe('kvall')
    expect(vid('2027-08-15T23:30:00+02:00')).toBe('kvall')
  })
  it('går att välja i länken', () => {
    expect([valtLjus('?l=vrango&ljus=kvall'), valtLjus('?ljus=x'), valtLjus('')]).toEqual(['kvall', null, null])
  })
})
