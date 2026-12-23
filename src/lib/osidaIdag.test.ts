import { describe, it, expect } from 'vitest'
import { bryggnamn, minuterKvar } from './osidaIdag'

describe('ösidans svarsruta', () => {
  it('tar bort kommunen ur bryggnamnet och visar aldrig ett okänt namn', () => {
    expect(bryggnamn('Sandhamn brygga (Värmdö kn)')).toBe('Sandhamn brygga')
    expect(bryggnamn('?')).toBe('')
    expect(bryggnamn(undefined)).toBe('')
  })
  it('räknar i svensk tid, både vinter och sommar', () => {
    expect(minuterKvar('18:30', Date.parse('2026-12-23T17:00:00Z'))).toBe(30)
    expect(minuterKvar('18:30', Date.parse('2026-07-01T17:00:00Z'))).toBe(-30)
  })
  it('ger null för tider som inte går att läsa', () => {
    expect(minuterKvar('', Date.now())).toBeNull()
    expect(minuterKvar('kväll', Date.now())).toBeNull()
  })
})
