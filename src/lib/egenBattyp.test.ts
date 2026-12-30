import { describe, it, expect } from 'vitest'
import { tolkaBattyp } from './egenBattyp'

describe('tolkaBattyp', () => {
  it('ger den sparade båttypen när den är en av de tre', () => {
    expect(tolkaBattyp('segel')).toBe('segel')
    expect(tolkaBattyp('motor')).toBe('motor')
    expect(tolkaBattyp('kajak')).toBe('kajak')
  })

  it('ger segelbåt för allt annat, också när inget är sparat', () => {
    expect(tolkaBattyp(null)).toBe('segel')
    expect(tolkaBattyp('')).toBe('segel')
    expect(tolkaBattyp('Motor')).toBe('segel')
    expect(tolkaBattyp('{"profil":"motor"}')).toBe('segel')
  })
})
