import { describe, it, expect } from 'vitest'
import { kortPlats, narmasteMarke, turFakta, RAKNADE_MARKEN } from './profilVisning'
import { ACHIEVEMENTS, type TripForAch } from './achievements'

const nu = new Date('2026-12-30T12:00:00Z')
const tur = (o: Partial<TripForAch> = {}): TripForAch => ({ created_at: '2026-10-01T10:00:00Z', distance: 0, ...o })

describe('kortPlats', () => {
  it('tar bort län och land, men rör inte andra namn', () => {
    expect(kortPlats('Sandhamn, Stockholms län, Sverige')).toBe('Sandhamn')
    expect(kortPlats('Käringön, Sverige')).toBe('Käringön')
    expect(kortPlats('Norrpada, Vidinge')).toBe('Norrpada, Vidinge')
    expect(kortPlats(null)).toBe('')
  })
})

describe('turFakta', () => {
  it('visar bara det som är mätt', () => {
    expect(turFakta({ distance: 0, duration: 0 })).toEqual([])
    expect(turFakta({ distance: 3.48, duration: 36 })).toEqual(['3,5 NM', '36 min'])
    expect(turFakta({ distance: 12, duration: 120 })).toEqual(['12,0 NM', '2 h'])
    expect(turFakta({ duration: 135 })).toEqual(['2 h 15 min'])
  })
})

describe('narmasteMarke', () => {
  it('väljer det man är närmast, inte det första i listan', () => {
    const trips = Array.from({ length: 5 }, (_, i) => tur({ distance: 9, location_name: `Plats ${i % 4}` }))
    const n = narmasteMarke(trips, 0, nu)!
    expect(n.marke.id).toBe('dist50')
    expect(n.text).toBe('45 av 50 NM')
  })
  it('utan turer: första turen', () => {
    expect(narmasteMarke([], 0, nu)!.marke.id).toBe('first')
  })
  it('gränserna är desamma som märkenas egna', () => {
    for (const id of RAKNADE_MARKEN) {
      const a = ACHIEVEMENTS.find(x => x.id === id)!
      const mal = Number(id === 'first' ? 1 : id === 'boats' ? 3 : a.desc.match(/\d+/)![0])
      const bygg = (n: number): [TripForAch[], number, number] => {
        const trips = Array.from({ length: n }, (_, i) => tur({ location_name: `P${i}`, boat_type: `B${i}`, pinnar_rating: 3, distance: 1 }))
        return [trips, n, n]
      }
      expect(a.check(...bygg(mal)), id).toBe(true)
      expect(a.check(...bygg(mal - 1)), id).toBe(false)
      const [t, , s] = bygg(mal - 1)
      expect(narmasteMarke(t, s, nu)?.text, id).toContain(' av ')
    }
  })
})
