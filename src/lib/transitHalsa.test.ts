import { describe, it, expect } from 'vitest'
import { bedom, larmBeskrivning } from '../../scripts/transit-halsa.mjs'

describe('hälsovakten för avgångsrutorna', () => {
  it('svar med fel räknas som trasigt', () => {
    expect(bedom(200, { fel: 'api_fel', trips: [] }).ok).toBe(false)
  })
  it('kvot räknas som trasigt och syns i skalet', () => {
    expect(bedom(200, { fel: 'kvot', trips: [] })).toEqual({ ok: false, skal: 'fel: kvot' })
  })
  it('svar med error räknas som trasigt', () => {
    expect(bedom(200, { error: 'missing_dest' }).ok).toBe(false)
  })
  it('HTTP-fel räknas som trasigt', () => {
    expect(bedom(500, null).ok).toBe(false)
  })
  it('svar utan fel räknas som fungerande, även med noll turer', () => {
    expect(bedom(200, { trips: [] }).ok).toBe(true)
    expect(bedom(200, { trips: [{}, {}] }).skal).toBe('2 turer')
  })
})

describe('larmtext på /team', () => {
  const kvot = [
    { slug: 'sandhamn', ok: false, skal: 'fel: kvot' },
    { slug: 'vaxholm', ok: false, skal: 'fel: kvot' },
    { slug: 'styrso', ok: false, skal: 'fel: kvot' },
  ]
  const nyckel = [
    { slug: 'sandhamn', ok: false, skal: 'fel: api_fel' },
    { slug: 'vaxholm', ok: false, skal: 'fel: api_fel' },
    { slug: 'styrso', ok: false, skal: 'fel: api_fel' },
  ]

  it('kvot säger att ResRobot-kvoten är slut och pekar inte på trasig nyckel', () => {
    const text = larmBeskrivning(kvot, '2026-12-23 02:00', 'sandhamn: FEL (fel: kvot)')
    expect(text).toMatch(/ResRobot-kvot är slut/)
    expect(text).not.toMatch(/TRAFIKLAB_RESROBOT_KEY/)
    expect(text).not.toMatch(/[–—]/)
  })

  it('api_fel ger fortfarande nyckelvägledning', () => {
    const text = larmBeskrivning(nyckel, '2026-12-23 02:00', 'sandhamn: FEL (fel: api_fel)')
    expect(text).toMatch(/TRAFIKLAB_RESROBOT_KEY/)
    expect(text).toMatch(/401 eller 403/)
    expect(text).not.toMatch(/kvot är slut/)
  })
})
