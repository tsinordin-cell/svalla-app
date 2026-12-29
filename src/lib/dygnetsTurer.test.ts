import { describe, it, expect } from 'vitest'
import { arGryningstur, arNattur, svenskTimme } from './dygnetsTurer'

describe('klockan i Sverige', () => {
  it('sommar är UTC+2 och vinter UTC+1', () => {
    expect(svenskTimme('2026-07-01T06:30:00Z')).toBe(8)
    expect(svenskTimme('2026-12-01T06:30:00Z')).toBe(7)
    expect(svenskTimme('2026-07-01T22:10:00Z')).toBe(0)
    expect(svenskTimme('inte ett datum')).toBeNull()
  })
  it('gryning är före 07 svensk tid', () => {
    expect(arGryningstur('2026-07-01T04:59:00Z')).toBe(true)
    expect(arGryningstur('2026-07-01T05:00:00Z')).toBe(false)
    expect(arGryningstur(null)).toBe(false)
  })
  it('natt är efter 22, och fram till 04 efter midnatt', () => {
    expect(arNattur('2026-07-01T19:59:00Z')).toBe(false)
    expect(arNattur('2026-07-01T20:00:00Z')).toBe(true)
    expect(arNattur('2026-07-01T23:30:00Z')).toBe(true)
    expect(arNattur('2026-07-02T02:00:00Z')).toBe(false)
  })
})
