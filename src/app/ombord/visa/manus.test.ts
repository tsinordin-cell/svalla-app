import { describe, expect, it } from 'vitest'
import { kvarAtSidan, pilen } from '../linje'
import { kmI, L, O, ORDNING, PAUS, SJUNKER, TAL, type Steg } from './manus'

describe('visningsläget', () => {
  it('tar 90 sekunder, med tid för resekortet', () => {
    const fore = PAUS.karta + PAUS.klocka + TAL.o.sek + PAUS.fraga + TAL.svar.sek
    expect(fore).toBeGreaterThan(75)
    expect(fore).toBeLessThan(86)
  })
  it('säger hela meningar, och inget om att kliva av i Vaxholm', () => {
    expect(TAL.o.rader[TAL.o.fran]).toMatch(/Fjäderholmarna/)
    expect(TAL.o.rader[5]).toMatch(/brännvin/)
    expect(TAL.svar.rader[2]).toBe('Man fyllde igen vattnet.')
    expect(TAL.svar.rader[12]).toBe('Systern sänkte man med flit.')
    expect(SJUNKER.every(n => n >= 2 && n <= 13)).toBe(true)
  })
  it('har ön till vänster när han säger vänster, och kvar åt sidan hela historien', () => {
    expect(pilen(O, kmI('o', 1), 'ut', L)).toBe('v')
    for (let t = 0; t <= TAL.o.sek; t += 0.5) expect(kvarAtSidan(O, kmI('o', t), 'ut', L), `${t} s`).toBe(true)
  })
  it('låter färjan fortsätta där den var, utan hopp', () => {
    for (let i = 1; i < ORDNING.length; i++) expect(kmI(ORDNING[i] as Steg, 0)).toBeCloseTo(kmI(ORDNING[i - 1] as Steg, 999), 5)
  })
})
