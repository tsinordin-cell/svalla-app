import { describe, expect, it } from 'vitest'
import { SPRAK } from '../data'
import { LJUD } from '../linjer'
import { egenBerattelse, EGNA_PLATSER } from './berattelse'

const hort = (k: (typeof EGNA_PLATSER)[number], sida: 'h' | 'v', s: 'sv' | 'en' | 'de') => {
  const { rader, nyckel, hopp } = egenBerattelse(k, sida, s), tider = LJUD[nyckel]!.tider
  return rader.filter((_, i) => !hopp.some(([a, b]) => tider[i]! >= a && tider[i]! < b)).join(' ')
}

describe('i egen båt', () => {
  it('har Thorkels egen röst för varje plats, från båda sidor och på alla språk', () => {
    for (const k of EGNA_PLATSER) for (const [s] of SPRAK) for (const sida of ['h', 'v'] as const) expect(LJUD[egenBerattelse(k, sida, s).nyckel], `${k.id} ${sida} ${s}`).toBeDefined()
  })
  it('säger inget som bara stämmer på linjebåten', () => {
    for (const k of EGNA_PLATSER) for (const [s] of SPRAK) for (const sida of ['h', 'v'] as const)
      expect(hort(k, sida, s), k.id).not.toMatch(/gåta|riddle|Rätsel|rakt fram|straight ahead|geradeaus|säga det nu|tell you now|jetzt sagen|samma väg som du|same way as you|denselben Weg/i)
  })
  it('pekar åt den sida ön ligger', () => {
    for (const k of EGNA_PLATSER) {
      expect(hort(k, 'h', 'sv'), k.id).not.toMatch(/till vänster/i)
      expect(hort(k, 'v', 'sv'), k.id).not.toMatch(/till höger/i)
    }
  })
})
