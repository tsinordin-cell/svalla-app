import { describe, it, expect } from 'vitest'
import { solTider, klockslag, svensktDatum } from './solTider'

describe('solTider', () => {
  it('ger vintertider för Stockholm', () => {
    const t = solTider(2026, 12, 10, 59.3293, 18.0686)!
    expect(klockslag(t.upp)).toBe('08:32')
    expect(klockslag(t.ner)).toBe('14:48')
  })
  it('ger sommartider i svensk sommartid', () => {
    const t = solTider(2026, 6, 21, 59.3293, 18.0686)!
    expect(klockslag(t.ner)).toBe('22:08')
  })
  it('ger null vid polarnatt', () => {
    expect(solTider(2026, 12, 21, 68.35, 18.83)).toBeNull()
  })
  it('läser datumet i svensk tid', () => {
    // 23:30 UTC 31 dec är redan 1 jan i Sverige.
    expect(svensktDatum(new Date(Date.UTC(2026, 11, 31, 23, 30)))).toEqual({ y: 2027, m: 1, d: 1 })
  })
})
