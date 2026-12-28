import { describe, it, expect } from 'vitest'
import { DEPARTURES, requiresLock, slussMellanHamnar, waterOf } from './planner-client'
import { findSeaPathWithQuality } from './seaPathfinder'

/**
 * Två hamnar med en sluss emellan får sitt besked utan sökning. Det får bara
 * gälla där sökningen ändå hade slutat utan väg.
 */
describe('slussMellanHamnar', () => {
  const par: Array<[typeof DEPARTURES[number], typeof DEPARTURES[number]]> = []
  for (let i = 0; i < DEPARTURES.length; i++) for (let j = i + 1; j < DEPARTURES.length; j++) par.push([DEPARTURES[i]!, DEPARTURES[j]!])

  it('är sann för varje hamnpar i skilda vattensystem, åt båda håll', () => {
    const sluss = par.filter(([a, b]) => requiresLock(a, b))
    // MÄTT 2026-12-26: 20 hamnar i Mälaren och 58 i Saltsjön ger 1 160 par.
    expect(sluss.length).toBeGreaterThan(1000)
    for (const [a, b] of sluss) {
      expect(slussMellanHamnar(a.lat, a.lng, b.lat, b.lng), `${a.id} till ${b.id}`).toBe(true)
      expect(slussMellanHamnar(b.lat, b.lng, a.lat, a.lng), `${b.id} till ${a.id}`).toBe(true)
    }
  })

  it('är falsk för hamnar i samma vatten och för insjöhamnar', () => {
    for (const [a, b] of par) {
      if (requiresLock(a, b)) continue
      expect(slussMellanHamnar(a.lat, a.lng, b.lat, b.lng), `${a.id} till ${b.id}`).toBe(false)
    }
    const insjo = DEPARTURES.filter(d => waterOf(d) === 'insjo')
    expect(insjo.length).toBeGreaterThan(0)
    const hav = DEPARTURES.find(d => d.id === 'vaxholm')!
    for (const d of insjo) expect(slussMellanHamnar(d.lat, d.lng, hav.lat, hav.lng), d.id).toBe(false)
  })

  it('är falsk när en punkt inte är en hamn ur listan: då avgör sökningen', () => {
    const a = DEPARTURES.find(d => d.id === 'riddarholmen')!, b = DEPARTURES.find(d => d.id === 'vaxholm')!
    expect(slussMellanHamnar(a.lat, a.lng, b.lat, b.lng)).toBe(true)
    // 0,002° är cirka 220 m i latitud, utanför de 80 m som räknas som hamnen.
    expect(slussMellanHamnar(a.lat + 0.002, a.lng, b.lat, b.lng)).toBe(false)
    expect(slussMellanHamnar(a.lat, a.lng, b.lat + 0.002, b.lng)).toBe(false)
  })

  it('genvägen ändrar inget svar: sökningen hittar ingen väg mellan vattensystemen', () => {
    // Tre par från Mälarsidan, där sökningen ger upp på under en sekund.
    // Alla 1 160 par är mätta 2026-12-26 med samma utfall.
    for (const [fran, till] of [['riddarholmen', 'stromkajen'], ['riddarholmen', 'frihamnen'], ['stadshuskajen', 'vaxholm']] as const) {
      const a = DEPARTURES.find(d => d.id === fran)!, b = DEPARTURES.find(d => d.id === till)!
      expect(requiresLock(a, b), `${fran} till ${till}`).toBe(true)
      expect(findSeaPathWithQuality(a.lat, a.lng, b.lat, b.lng), `${fran} till ${till}`).toEqual({ path: null, quality: 'unavailable' })
    }
  }, 60_000)
})
