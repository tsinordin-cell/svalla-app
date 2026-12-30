import { expect, it } from 'vitest'
import { ISLAND_COORD_MAP } from './islandCoords'
import { kartrutter, profilOmrade, RUTTER_PA_KARTAN } from './profilKarta'

it('kartan läggs runt den första kända platsen, annars över skärgården', () => {
  const uto = ISLAND_COORD_MAP['uto']!
  const [a, b] = profilOmrade([null, 'Okänd vik', 'Utö, Stockholms län, Sverige', 'Sandhamn'])
  expect((a!.lat + b!.lat) / 2).toBeCloseTo(uto.lat, 5)
  expect((a!.lng + b!.lng) / 2).toBeCloseTo(uto.lng, 5)
  expect(profilOmrade([undefined, ''])).toEqual(profilOmrade([]))
})

it('kartan visar farvattnet med flest rutter, den senaste där först', () => {
  const t = (id: string, lat: number, lng: number) => ({ id, route_points: [{ lat, lng }, { lat: lat + 0.02, lng: lng + 0.05 }] })
  const ut = kartrutter([t('väst', 58.3, 11.3), { id: 'utan', route_points: null }, t('ny', 59.3, 18.5), t('gammal', 59.4, 18.4)])
  expect(ut.tur?.id).toBe('ny')
  expect(ut.fler).toHaveLength(1)
  // Lika många i varje farvatten: den senaste turen avgör.
  expect(kartrutter([t('väst', 58.3, 11.3), t('ost', 59.3, 18.5)]).tur?.id).toBe('väst')
  expect(kartrutter([{ id: 'utan', route_points: null }])).toEqual({ tur: null, fler: [] })
})

it('många långa rutter blir inte tunga: högst 30, högst 40 punkter i de tunna', () => {
  const lang = Array.from({ length: 500 }, (_, i) => ({ lat: 59.3 + Math.sin(i / 9) * 0.03, lng: 18.3 + i * 0.001 }))
  const ut = kartrutter(Array.from({ length: 50 }, () => ({ route_points: lang })))
  expect(ut.fler).toHaveLength(RUTTER_PA_KARTAN - 1)
  expect(Math.max(...ut.fler.map(r => r.length))).toBeLessThanOrEqual(40)
  expect(ut.tur?.route_points).toBe(lang)
})
