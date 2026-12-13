import { describe, it, expect } from 'vitest'
import { kostnadUsd, manadNu, arKreditFel, GRANS_KR, KR_PER_USD } from './kostnadsvakt'

describe('kostnadsvakt', () => {
  it('räknar Sonnet-kostnad med cache (r4 i batteriet 2026-12-13 kostade ~0,21 USD)', () => {
    const usd = kostnadUsd('claude-sonnet-5-5', { input_tokens: 4000, output_tokens: 600, cache_read_input_tokens: 0, cache_creation_input_tokens: 74476 })
    expect(usd).toBeCloseTo(0.008 + 0.006 + 0.18619, 4)
  })

  it('okänd modell ger NaN, så att vakten hoppar över den', () => {
    expect(Number.isNaN(kostnadUsd('okänd', { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }))).toBe(true)
  })

  it('månaden räknas i svensk tid', () => {
    expect(manadNu(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01')
    expect(manadNu(new Date('2026-12-13T20:00:00Z'))).toBe('2026-12')
  })

  it('känner igen Anthropics kreditfel', () => {
    expect(arKreditFel('{"message":"Your credit balance is too low to access the Anthropic API."}')).toBe(true)
    expect(arKreditFel('overloaded')).toBe(false)
  })

  it('gränsen är 600 kr', () => {
    expect(GRANS_KR / KR_PER_USD).toBeCloseTo(58.65, 2)
  })
})
