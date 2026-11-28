import { describe, it, expect } from 'vitest'
import { metaBeskrivning, META_MAX } from './metaBeskrivning'

describe('metaBeskrivning', () => {
  it('lämnar korta texter orörda', () => {
    expect(metaBeskrivning('Guide till Sandhamn.')).toBe('Guide till Sandhamn.')
  })

  it('släpper igenom null och undefined', () => {
    expect(metaBeskrivning(null)).toBeUndefined()
    expect(metaBeskrivning(undefined)).toBeUndefined()
  })

  it('kortar långa texter vid helt ord och sätter …', () => {
    const lang = 'Sandhamn är målet om du vill känna den riktiga ytterskärgården. '.repeat(5)
    const ut = metaBeskrivning(lang)
    expect(ut.length).toBeLessThanOrEqual(META_MAX)
    expect(ut.endsWith('…')).toBe(true)
    expect(lang.startsWith(ut.slice(0, -1))).toBe(true)
    expect(ut.slice(0, -1).endsWith(' ')).toBe(false)
  })

  it('slår ihop radbrytningar och dubbla mellanslag', () => {
    expect(metaBeskrivning('Rad ett\n\n  rad två')).toBe('Rad ett rad två')
  })
})
