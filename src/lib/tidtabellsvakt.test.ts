import { describe, it, expect } from 'vitest'
import { datumI, tolkaKallrad, linjenyckel, utgaende, tabellTitel } from '../../scripts/tidtabellsvakt.mjs'

describe('tidtabellsvakten', () => {
  it('läser svenska, ISO- och tryckeridatum', () => {
    expect(datumI('Gäller 17 augusti 2026 – 12 december 2026')).toEqual(['2026-08-17', '2026-12-12'])
    expect(datumI('20261213-20270620')).toEqual(['2026-12-13', '2027-06-20'])
    expect(datumI('gäller 2026-12-13 till 2027-04-11')).toEqual(['2026-12-13', '2027-04-11'])
    expect(datumI('gäller från 17 augusti')).toEqual([])
  })

  it('tolkar en KÄLLA-rad och bortser från lästdatumet', () => {
    const t = tolkaKallrad('// KÄLLA: https://kund.printhuset-sthlm.se/wa/h11.pdf — "Gäller 17 augusti – 12 december 2026" (läst 2026-11-20)')
    expect(t).toMatchObject({ url: 'https://kund.printhuset-sthlm.se/wa/h11.pdf', slut: '2026-12-12' })
    expect(tolkaKallrad('// KÄLLA: https://example.com/a — "Öppet 1 maj 2026" (läst 2026-05-01)')).toBeNull()
    expect(tolkaKallrad('// vanlig kommentar 12 december 2026')).toBeNull()
  })

  it('ser h11 och w11 som samma linje', () => {
    expect(linjenyckel('https://kund.printhuset-sthlm.se/wa/h11.pdf')).toBe(linjenyckel('https://kund.printhuset-sthlm.se/wa/w11.pdf'))
    expect(linjenyckel('https://kund.printhuset-sthlm.se/sl/h312.pdf')).not.toBe(linjenyckel('https://kund.printhuset-sthlm.se/wa/h312.pdf'))
  })

  it('varnar inom 21 dagar, inte för redan utgångna, och hittar nästa tabell', () => {
    const kallor = [
      { fil: 'a.ts', rad: 1, url: 'https://kund.printhuset-sthlm.se/wa/h11.pdf', vardnamn: 'kund.printhuset-sthlm.se', start: '2026-08-17', slut: '2026-12-12' },
      { fil: 'b.ts', rad: 2, url: 'https://kund.printhuset-sthlm.se/wa/w11.pdf', vardnamn: 'kund.printhuset-sthlm.se', start: '2026-12-13', slut: '2027-04-11' },
      { fil: 'c.ts', rad: 3, url: 'https://kund.printhuset-sthlm.se/wa/s11.pdf', vardnamn: 'kund.printhuset-sthlm.se', start: '2026-06-20', slut: '2026-08-16' },
      { fil: 'd.ts', rad: 4, url: 'https://kund.printhuset-sthlm.se/wa/h12.pdf', vardnamn: 'kund.printhuset-sthlm.se', start: '2026-08-17', slut: '2027-01-30' },
    ]
    const ut = utgaende(kallor, '2026-11-29')
    expect(ut.map((p: { url: string }) => p.url)).toEqual(['https://kund.printhuset-sthlm.se/wa/h11.pdf'])
    const forsta = ut[0]
    if (!forsta) throw new Error('saknar utgående tabell')
    expect(forsta.nasta.url).toBe('https://kund.printhuset-sthlm.se/wa/w11.pdf')
    expect(utgaende(kallor, '2026-11-20')).toHaveLength(0)
  })

  it('ger samma titel för samma slutdatum varje vecka', () => {
    expect(tabellTitel('2026-12-12')).toBe('TIDTABELL: Tabeller som går ut 12 december 2026')
  })
})

describe('egna giltigTill-datum (beställningsrutan och resvägsfakta)', () => {
  it('läser giltigTill ur bestallning.ts och resvagFakta.ts med ö och rad', async () => {
    const { lasGiltigTill } = await import('../../scripts/tidtabellsvakt.mjs')
    const poster = lasGiltigTill()
    const filer = new Set(poster.map((p: { fil: string }) => p.fil))
    expect(filer.has('src/lib/bestallning.ts')).toBe(true)
    expect(filer.has('src/lib/resvagFakta.ts')).toBe(true)
    for (const p of poster) {
      expect(p.slut).toMatch(/^20\d\d-\d\d-\d\d$/)
      expect(p.url).toMatch(/^svalla:src\/lib\/[A-Za-z]+\.ts#[a-z0-9-]+:\d+$/)
    }
  })

  it('varnar 21 dagar innan ett eget giltigTill går ut, och korttexten säger vad som händer', async () => {
    const m = await import('../../scripts/tidtabellsvakt.mjs')
    const egen = [{ fil: 'src/lib/resvagFakta.ts', rad: 10, url: 'svalla:src/lib/resvagFakta.ts#sandhamn:10', vardnamn: 'svalla (giltigTill)', start: '2027-04-11', slut: '2027-04-11' }]
    expect(m.utgaende(egen, '2027-03-15')).toHaveLength(0)
    const ut = m.utgaende(egen, '2027-03-25')
    expect(ut).toHaveLength(1)
    const text = m.tabellText('2027-04-11', ut, 'nu')
    expect(text).toContain('(sandhamn): giltigTill 2027-04-11')
    expect(text).toContain('döljs pris, biljett och vanliga frågor')
  })
})
