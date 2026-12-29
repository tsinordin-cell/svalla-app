import { describe, expect, it } from 'vitest'
import { BRYGGOR, KLIPP, LANGD_KM, PLAN, RUTT } from './data'
import { klippHar, kmVid, meningar, minutVid, mjukKurs, mjukPlats, motLinjen, plats, sidaFor, skrift, tillPunkt, vartTitta } from './linje'

const klipp = (id: string) => KLIPP.find(k => k.id === id)!

describe('Thorkel ombord', () => {
  it('börjar vid Strömkajen och slutar i Vaxholm, åt båda hållen', () => {
    expect(kmVid(0, '55', 'ut')).toBe(0)
    expect(kmVid(55, '55', 'ut')).toBeCloseTo(LANGD_KM)
    expect(kmVid(0, '80', 'hem')).toBeCloseTo(LANGD_KM)
    expect(kmVid(80, '80', 'hem')).toBe(0)
  })
  it('räknar fram och tillbaka mellan tid och plats', () => {
    for (const m of [5, 20, 40]) expect(minutVid(kmVid(m, '55', 'ut'), '55', 'ut')).toBeCloseTo(m)
  })
  it('hittar linjen från en position på den', () => {
    const [lat, lng] = plats(10)
    const p = motLinjen(lat, lng)
    expect(p.km).toBeCloseTo(10, 1)
    expect(p.bortKm).toBeLessThan(0.01)
  })
  it('vänder höger och vänster på hemvägen', () => {
    const k = klipp('kastell')
    expect(vartTitta(k, 'sv', 'ut')).toBe('Till vänster')
    expect(vartTitta(k, 'sv', 'hem')).toBe('Till höger')
    expect(meningar(k, 'sv', 'hem')[0]).toBe('Till höger ser du Kastellholmen. Titta efter flaggan.')
  })
  it('har varje historia med i planen, i ordning', () => {
    for (const r of ['ut', 'hem'] as const) for (const t of ['55', '80'] as const) {
      expect(PLAN[r][t].map(p => p[0]).sort()).toEqual(KLIPP.map(k => k.id).sort())
      const tider = PLAN[r][t].map(p => p[1])
      expect(tider).toEqual([...tider].sort((a, b) => a - b))
    }
  })
  it('spelar en historia där planen säger det', () => {
    const start = PLAN.ut['55'].find(p => p[0] === 'fjader')![1]
    expect(klippHar(kmVid(start, '55', 'ut'), 'ut', klipp('fjader'))).toBe(true)
    expect(klippHar(1, 'ut', klipp('fjader'))).toBe(false)
  })
  it('skriver årtal med siffror i bild', () => {
    expect(skrift('Nittonhundratre köptes ön av en grosshandlare.', 'sv')).toBe('1903 köptes ön av en grosshandlare.')
    expect(skrift('In nineteen ninety two it opened.', 'en')).toBe('In 1992 it opened.')
  })
  it('har bryggorna på linjen', () => {
    expect(RUTT.length).toBeGreaterThan(10)
    for (const b of BRYGGOR) expect(b.km).toBeLessThanOrEqual(LANGD_KM + 0.01)
  })
  it('rundar hörnen utan att lämna linjen', () => {
    for (let km = 0; km <= LANGD_KM; km += 0.5) {
      const [lat, lng] = mjukPlats(km)
      expect(motLinjen(lat, lng).bortKm).toBeLessThan(0.15)
      expect(Number.isFinite(mjukKurs(km))).toBe(true)
    }
  })
  it('räknar höger och framåt längs kursen', () => {
    const [lng, lat] = tillPunkt(59.36, 18.2, 0, 0, 1000)
    expect(lat).toBeCloseTo(59.36 + 1 / 111.32, 4)
    expect(lng).toBeCloseTo(18.2, 6)
    expect(tillPunkt(59.36, 18.2, 0, 100, 0)[0]).toBeGreaterThan(18.2)
  })
  it('vet vilken sida ön ligger på', () => {
    expect(sidaFor(klipp('fjader'), 'ut')).toBe('v')
    expect(sidaFor(klipp('fjader'), 'hem')).toBe('h')
  })
})
