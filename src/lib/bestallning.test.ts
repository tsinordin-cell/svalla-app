import { describe, expect, it } from 'vitest'
import { ALL_ISLANDS } from '../app/o/island-data'
import { BESTALLNING, BESTALLNING_UNDANTAG, bestallningFor, datumText } from './bestallning'

describe('beställningsrutan', () => {
  it('varje ö vars trafiktext kräver beställning har en post (annars ett motiverat undantag)', () => {
    const saknas = ALL_ISLANDS
      .filter(i => i.getting_there.some(t => /beställ/i.test(t.desc)))
      .map(i => i.slug)
      .filter(s => !BESTALLNING[s] && !BESTALLNING_UNDANTAG[s])
    expect(saknas).toEqual([])
  })

  it('varje post har källa, läsdatum och giltighet i rätt form', () => {
    for (const [slug, poster] of Object.entries(BESTALLNING)) {
      expect(ALL_ISLANDS.some(i => i.slug === slug), slug).toBe(true)
      for (const p of poster) {
        expect(p.giltigFran, slug).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(p.giltigTill, slug).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(p.giltigFran <= p.giltigTill, slug).toBe(true)
        expect(p.kontrollerad, slug).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(p.kalla, slug).toMatch(/^https:\/\//)
        expect(p.operatorUrl, slug).toMatch(/^https:\/\//)
        expect(p.senast.length, slug).toBeGreaterThan(0)
        // Inga avgångstider i "Gäller": bara beställningsgränser får ha klockslag, och de står i `senast`.
        expect(/\b\d{1,2}[.:]\d{2}\b/.test(p.galler), `${slug}: ${p.galler}`).toBe(false)
      }
    }
  })

  it('efter tabellens sista dag visas aldrig gamla regler', () => {
    const post = {
      linje: 'Testlinje', krav: 'vissa' as const, galler: 'Vissa turer', senast: [{ kod: 'b', text: 'minst 1 timme innan avgång' }],
      via: 'SL-appen', operatorUrl: 'https://example.se', operator: 'Testbolaget', giltigFran: '2026-12-13', giltigTill: '2027-04-11',
      kalla: 'https://example.se/t.pdf', kontrollerad: '2026-12-14',
    }
    BESTALLNING['__test'] = [post]
    try {
      const giltig = bestallningFor('__test', '2027-04-11')[0]
      const efter = bestallningFor('__test', '2027-04-12')[0]
      const fore = bestallningFor('__test', '2026-12-12')[0]
      if (!giltig || !efter || !fore) throw new Error('saknar beställningspost')
      expect(giltig.lage).toBe('giltig')
      expect(efter.lage).toBe('utgangen')
      expect(fore.lage).toBe('utgangen')
    } finally {
      delete BESTALLNING['__test']
    }
  })

  it('skriver datum på svenska', () => {
    expect(datumText('2027-04-11')).toBe('11 april 2027')
  })
})
