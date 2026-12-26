import { describe, expect, it } from 'vitest'
import { fran, svenskDag } from './datumbyte'

describe('svenskDag', () => {
  it('räknar dagen i svensk tid, inte UTC', () => {
    // 23:30 UTC 31 december = 00:30 1 januari i Stockholm (vintertid, UTC+1)
    expect(svenskDag(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01')
    expect(svenskDag(new Date('2026-12-31T22:59:00Z'))).toBe('2026-12-31')
    // sommartid, UTC+2
    expect(svenskDag(new Date('2027-06-30T22:30:00Z'))).toBe('2027-07-01')
  })
})

describe('fran', () => {
  const fore = 'Parken har öppet.'
  const efter = 'Parken hade öppet.'

  it('visar framtidsformen före bytesdagen', () => {
    expect(fran('2027-01-07', fore, efter, new Date('2027-01-06T22:59:00Z'))).toBe(fore)
  })

  it('visar dåtidsformen från midnatt svensk tid på bytesdagen', () => {
    expect(fran('2027-01-07', fore, efter, new Date('2027-01-06T23:00:00Z'))).toBe(efter)
    expect(fran('2027-01-07', fore, efter, new Date('2027-01-07T12:00:00Z'))).toBe(efter)
    expect(fran('2027-01-07', fore, efter, new Date('2027-03-01T12:00:00Z'))).toBe(efter)
  })

  it('stoppar ett felskrivet datum i stället för att gissa', () => {
    expect(() => fran('7 januari', fore, efter)).toThrow()
  })
})
