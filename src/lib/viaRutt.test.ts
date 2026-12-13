import { describe, it, expect } from 'vitest'
import { beraknaViaRutt, type Punkt, type Sjovag } from './viaRutt'

// Rak väg mellan två punkter, med en mittpunkt.
const rak = (a: Punkt, b: Punkt): Sjovag => ({
  path: [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b],
  quality: 'grid',
})
const aldrigLand = () => false

describe('beraknaViaRutt (2026-12-12)', () => {
  const start: Punkt = [59.33, 18.07]
  const stopp: Punkt = [59.33, 18.17]
  const mal: Punkt = [59.40, 18.40]

  it('sätter ihop sträckorna utan dubbla skarvpunkter', () => {
    const r = beraknaViaRutt([start, stopp, mal], rak, aldrigLand)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.path).toHaveLength(5)
    expect(r.path[0]).toEqual(start)
    expect(r.path[2]).toEqual(stopp)
    expect(r.path[4]).toEqual(mal)
  })

  it('ger den sämsta kvaliteten av sträckorna', () => {
    const blandad = (a: Punkt, b: Punkt): Sjovag => ({ ...rak(a, b), quality: b === mal ? 'waypoint' : 'precomputed' })
    const r = beraknaViaRutt([start, stopp, mal], blandad, aldrigLand)
    expect(r.ok && r.quality).toBe('waypoint')
  })

  it('hoppar över ett stopp i samma hamn och räknar vidare från förra punkten', () => {
    const granne: Punkt = [59.3305, 18.172] // ~0,2 km från stoppet
    const anrop: string[] = []
    const berakna = (a: Punkt, b: Punkt): Sjovag => {
      anrop.push(`${a}>${b}`)
      return b === granne ? { path: null, quality: 'unavailable' } : rak(a, b)
    }
    const r = beraknaViaRutt([start, stopp, granne, mal], berakna, aldrigLand)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.hoppade).toEqual([2])
    // Sista sträckan räknas från stoppet, inte från grannen.
    expect(anrop[anrop.length - 1]).toBe(`${stopp}>${mal}`)
  })

  it('misslyckas och pekar ut punkten när en lång sträcka inte går', () => {
    const berakna = (a: Punkt, b: Punkt): Sjovag => (b === stopp ? { path: null, quality: 'unavailable' } : rak(a, b))
    const r = beraknaViaRutt([start, stopp, mal], berakna, aldrigLand)
    expect(r).toEqual({ ok: false, ejNadd: 1 })
  })

  it('godtar inte en väg som korsar land', () => {
    const r = beraknaViaRutt([start, stopp, mal], rak, p => p[p.length - 1] === stopp)
    expect(r).toEqual({ ok: false, ejNadd: 1 })
  })
})
