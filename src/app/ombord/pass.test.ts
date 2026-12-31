import { describe, expect, it } from 'vitest'
import { STAMPEL } from './fler'
import { LINJER } from './linjer'
import { passet, platserPa } from './pass'

const alla = LINJER.flatMap(l => platserPa(l).map(k => k.id))

describe('skärgårdspasset', () => {
  it('har en egen stämpel för varje plats, och ingen plats två gånger', () => {
    expect(new Set(alla).size).toBe(alla.length)
    expect(alla.filter(id => !(id in STAMPEL))).toEqual([])
  })
  it('börjar tomt och räknar inte sådant som inte är en plats', () => {
    expect(passet([], LINJER).grad).toBe(0)
    expect(passet(['hej', 'finns-inte'], LINJER).har).toBe(0)
  })
  it('ger en titel redan på första turen', () => {
    for (const l of LINJER) expect(passet(platserPa(l).slice(0, 2).map(k => k.id), LINJER).grad).toBeGreaterThan(0)
  })
  it('når den sista titeln bara med alla stämplar', () => {
    expect(passet(alla.slice(1), LINJER).grad).toBe(4)
    expect(passet(alla.slice(1), LINJER).kvar).toBe(1)
    const p = passet(alla, LINJER)
    expect(p.grad).toBe(5)
    expect(p.kvar).toBe(0)
    expect(p.nasta).toBeNull()
  })
  it('säger alltid rätt antal till nästa titel', () => {
    for (let n = 0; n < alla.length; n++) {
      const p = passet(alla.slice(0, n), LINJER)
      expect(passet(alla.slice(0, n + p.kvar), LINJER).grad).toBeGreaterThan(p.grad)
      expect(passet(alla.slice(0, n + p.kvar - 1), LINJER).grad).toBe(p.grad)
    }
  })
  it('föreslår turen man har börjat på', () => {
    expect(passet(['aspero'], LINJER).nasta!.id).toBe('vrango')
  })
})
