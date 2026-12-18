import { describe, it, expect } from 'vitest'
import { avstandKm, narmasteStationer, obsUrl, MAX_STATIONSAVSTAND_KM } from './smhiObs'

describe('avstandKm', () => {
  it('Skarpö A till Observatoriekullen är ungefär 39 km', () => {
    const km = avstandKm(59.3446, 18.7404, 59.3417, 18.0549)
    expect(km).toBeGreaterThan(38)
    expect(km).toBeLessThan(40)
  })
})

describe('narmasteStationer', () => {
  const st = [
    { id: 1, name: 'Nära', latitude: 59.30, longitude: 18.70, active: true },
    { id: 2, name: 'Nedlagd', latitude: 59.30, longitude: 18.71, active: false },
    { id: 3, name: 'Mellan', latitude: 59.40, longitude: 18.80, active: true },
    { id: 4, name: 'Långt bort', latitude: 62, longitude: 17, active: true },
  ]
  it('tar bara aktiva stationer inom gränsen, närmast först', () => {
    const r = narmasteStationer(st, 59.31, 18.70)
    expect(r.map(x => x.station.id)).toEqual([1, 3])
    expect(r.every(x => x.km <= MAX_STATIONSAVSTAND_KM)).toBe(true)
  })
  it('ger tom lista när ingen station är nära', () => {
    expect(narmasteStationer(st, 55, 13)).toEqual([])
  })
})

describe('obsUrl', () => {
  it('bygger metobs-adressen', () => {
    expect(obsUrl(4, 98160, 'latest-months')).toBe(
      'https://opendata-download-metobs.smhi.se/api/version/1.0/parameter/4/station/98160/period/latest-months/data.json',
    )
  })
})
