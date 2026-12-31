/**
 * Den sista spärren för en rutt mellan två kuststräckor (2026-12-31): hela
 * den hopfogade vägen kontrolleras mot land innan den lämnas ut
 * (sokMellanStrackor i seaPathfinder.ts). Varje bit är redan kontrollerad i
 * kartan den söktes i, så spärren ska aldrig slå till. Här byts
 * hopfogningen ut mot en som svarar med en väg över land, för att visa att
 * spärren finns och fäller.
 */
import { describe, expect, it, vi } from 'vitest'

const svar = vi.hoisted(() => ({ vag: null as Array<[number, number]> | null }))
vi.mock('./skarv', async original => ({
  ...(await original<typeof import('./skarv')>()),
  sokOverSkarv: () => svar.vag,
}))

import { skapaLandmask } from './landMask'
import { medStrackor, nyStracka, type Kuststracka } from './kuststrackor'
import { findSeaPathWithQuality } from './seaPathfinder'
import { provkarta } from './provkarta'
import { LANGSTA_BEN_M, fortata, meter } from './skarv'

// Två små kartor med de riktiga sträckornas namn kring Nynäshamn och Landsort,
// som i skarv.test.ts. Den södra har en ö mellan överlappet och målet.
const RADER = 757
const karta = (id: string, s: number, land: (r: number, k: number) => boolean): Kuststracka =>
  nyStracka(id, id, skapaLandmask(provkarta(s, 17.75, RADER, 925, land)))
const NORR = karta('stockholm', 58.76, () => false)
// Ön: rad 290 till 320 (58,745 till 58,752), kolumn 300 till 500.
const SYD = karta('landsort-vastervik', 58.68, (r, k) => r >= 290 && r < 320 && k >= 300 && k < 500)
const START: [number, number] = [58.905, 17.965], MAL: [number, number] = [58.735, 17.9]

describe('slutkontrollen av en väg över skarven', () => {
  it('en hopfogad väg i vatten lämnas ut', () => {
    // Väster om ön, med en punkt i överlappet.
    svar.vag = [START, [58.8, 17.8], [58.74, 17.8], MAL]
    medStrackor([NORR, SYD], () => {
      const r = findSeaPathWithQuality(...START, ...MAL, { utanFardiga: true })
      expect(r.quality).toBe('grid')
      // Samma väg, med de långa benen delade: inget ben som lämnas ut är längre än en mil.
      expect(r.path).toEqual(fortata(svar.vag!))
      expect(r.path!.length).toBeGreaterThan(svar.vag!.length)
      for (let i = 0; i + 1 < r.path!.length; i++) expect(meter(r.path![i]!, r.path![i + 1]!)).toBeLessThanOrEqual(LANGSTA_BEN_M)
    })
  })

  it('en hopfogad väg över land lämnas inte ut', () => {
    // Rakt genom ön i den södra kartan.
    svar.vag = [START, [58.8, 17.93], MAL]
    expect(SYD.karta.pointOnLand(58.7485, 17.906)).toBe(true)
    medStrackor([NORR, SYD], () => {
      expect(findSeaPathWithQuality(...START, ...MAL, { utanFardiga: true })).toEqual({ path: null, quality: 'unavailable' })
    })
  })

  it('en hopfogad väg med en delsträcka som ingen karta täcker lämnas inte ut', () => {
    svar.vag = [START, MAL]
    medStrackor([NORR, SYD], () => {
      expect(findSeaPathWithQuality(...START, ...MAL, { utanFardiga: true })).toEqual({ path: null, quality: 'unavailable' })
    })
  })
})
