import { existsSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PLAN } from '../data'
import { LANGDER } from './langder'
import { delar, efterAvbrott, KLOCKA, rattaTill, SPAR } from './spar'

const D = delar(LANGDER)
const d = (id: string) => D.find(x => x.id === id)!

describe('Thorkel i fickan', () => {
  it('har spåret på plats', () => {
    const fil = `public${SPAR.src}`
    expect(existsSync(fil)).toBe(true)
    expect(statSync(fil).size).toBeGreaterThan(9_000_000)
  })
  it('har planen som spåret gjordes efter', () => {
    // Ändras det här måste ljudspåret göras om.
    expect(PLAN.ut['55'].map(p => p[1])).toEqual([0.3, 1.3, 3.11, 5.94, 7.6, 9.4, 11.92, 14.12, 15.03, 17.79, 21, 26.6, 29.3, 32.02, 36.3, 39.75, 41.8, 44, 47.3, 50.05, 53.01, 53.85])
  })
  it('har plats för varje historia före nästa, och före slutet', () => {
    D.forEach((x, i) => {
      expect(x.till).toBeGreaterThan(x.fran + 5)
      expect(x.till).toBeLessThan(D[i + 1] ? D[i + 1]!.fran - KLOCKA : SPAR.langd)
    })
  })
  it('avbryter aldrig en historia för att båten är någon annanstans', () => {
    expect(rattaTill(2000, d('fjader').fran + 3, D)).toBeNull()
  })
  it('bryr sig inte om några sekunder', () => {
    expect(rattaTill(1400, 1390, D)).toBeNull()
  })
  it('börjar historien från början om båten är mitt i den', () => {
    expect(rattaTill(d('hasselud').fran + 8, 1400, D)).toBeCloseTo(d('hasselud').fran - KLOCKA)
  })
  it('säger aldrig samma sak två gånger när båten är sen', () => {
    const till = rattaTill(d('fjader').fran, 1200, D)
    expect(till).toBeCloseTo(d('fjader').till)
  })
  it('går vidare till där båten är efter ett samtal, men aldrig bakåt', () => {
    expect(efterAvbrott(1400, 1150, D)).toBe(1400)
    expect(efterAvbrott(1100, 1150, D)).toBeNull()
  })
})
