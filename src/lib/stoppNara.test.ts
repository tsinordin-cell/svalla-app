import { describe, it, expect } from 'vitest'
import { naraLeden, MAX_STOPP_KM, bortDolda } from './stoppNara'

describe('naraLeden', () => {
  it('släpper bara stopp inom 2 km från leden (Värtahamnen → Ingarö 2026-12-13)', () => {
    const stopp = [
      { name: 'Dalenbadet', distance_from_line_km: 0.8 },
      { name: 'Fårnabben', distance_from_line_km: 1.3 },
      { name: 'Rindö Hamn', distance_from_line_km: 2 },
      { name: 'Dyviken', distance_from_line_km: 4.1 },
      { name: 'Grills havsbad', distance_from_line_km: 6.4 },
    ]
    expect(MAX_STOPP_KM).toBe(2)
    expect(naraLeden(stopp).map(s => s.name)).toEqual(['Dalenbadet', 'Fårnabben', 'Rindö Hamn'])
  })
  it('behåller stopp utan avstånd', () => {
    expect(naraLeden([{ name: 'x', distance_from_line_km: undefined }])).toHaveLength(1)
  })
})

describe('bortDolda', () => {
  it('tar bort stopp som dolts sedan rutten sparades', () => {
    const stopp = [{ id: 'a' }, { id: 'farnabben' }, { id: 'c' }]
    expect(bortDolda(stopp, ['a', 'c']).map(s => s.id)).toEqual(['a', 'c'])
  })
  it('behåller allt när frågan misslyckades', () => {
    expect(bortDolda([{ id: 'a' }], null)).toHaveLength(1)
  })
})
