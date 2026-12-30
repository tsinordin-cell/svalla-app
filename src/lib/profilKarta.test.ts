import { expect, it } from 'vitest'
import { ISLAND_COORD_MAP } from './islandCoords'
import { profilOmrade } from './profilKarta'

it('kartan läggs runt den första kända platsen, annars över skärgården', () => {
  const uto = ISLAND_COORD_MAP['uto']!
  const [a, b] = profilOmrade([null, 'Okänd vik', 'Utö, Stockholms län, Sverige', 'Sandhamn'])
  expect((a!.lat + b!.lat) / 2).toBeCloseTo(uto.lat, 5)
  expect((a!.lng + b!.lng) / 2).toBeCloseTo(uto.lng, 5)
  expect(profilOmrade([undefined, ''])).toEqual(profilOmrade([]))
})
