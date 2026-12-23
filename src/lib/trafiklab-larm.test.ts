import { describe, it, expect } from 'vitest'
import { perioderI, sajtnyckel, sajtensPerioder, jamfor, kalldelar, FLODEN } from '../../scripts/trafiklab-larm.mjs'

describe('Trafiklab-larmet', () => {
  it('läser perioder i citaten', () => {
    expect(perioderI('GÄLLER 2 APRIL 2026 – 18 JUNI 2026 OCH 17 AUGUSTI 2026 – 12 DECEMBER 2026')).toEqual([
      { start: '2026-04-02', slut: '2026-06-18' },
      { start: '2026-08-17', slut: '2026-12-12' },
    ])
    expect(perioderI('Gäller 13 december – 11 april 2027')).toEqual([{ start: '2026-12-13', slut: '2027-04-11' }])
    expect(perioderI('2025-12-14 till 2026-12-12')).toEqual([{ start: '2025-12-14', slut: '2026-12-12' }])
    expect(perioderI('20261213-20270620')).toEqual([{ start: '2026-12-13', slut: '2027-06-20' }])
    expect(perioderI('Går under perioden 2 april - 18 juni.')).toEqual([])
  })

  it('ger varje adress på en KÄLLA-rad sina egna citat', () => {
    const delar = kalldelar(' https://kund.printhuset-sthlm.se/wa/s15.pdf — "GÄLLER 19 JUNI 2026 – 16 AUGUSTI 2026" (läst 2026-09-27); https://kund.printhuset-sthlm.se/wa/h11.pdf — linje 11, "GÄLLER 17 AUGUSTI 2026 – 12 DECEMBER 2026" -->')
    expect(delar.map(d => [d.url, perioderI(d.citat)])).toEqual([
      ['https://kund.printhuset-sthlm.se/wa/s15.pdf', [{ start: '2026-06-19', slut: '2026-08-16' }]],
      ['https://kund.printhuset-sthlm.se/wa/h11.pdf', [{ start: '2026-08-17', slut: '2026-12-12' }]],
    ])
  })

  it('citerar vinterperioden för linje 7 och 12, och behåller den för linje 8', () => {
    const s = sajtensPerioder()
    for (const n of ['wa:7', 'wa:8', 'wa:12']) {
      const p = s.get(n) || []
      expect(p.some((x: { start: string; slut: string }) => x.start === '2026-12-13' && x.slut === '2027-04-11')).toBe(true)
    }
    // Linje 14X har ingen vintertabell. Den ska inte få en KÄLLA-rad förrän operatören publicerar en period.
    expect(s.has('wa:14x')).toBe(false)
  })

  it('ger linjenycklar för tryckeriet och Västtrafik', () => {
    expect(sajtnyckel('https://kund.printhuset-sthlm.se/wa/w12.pdf')).toBe('wa:12')
    expect(sajtnyckel('https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014630200000/')).toBe('vt:9011014630200000')
    expect(sajtnyckel('https://www.waxholmsbolaget.se/')).toBeNull()
  })

  it('hittar turer utan period, perioder utan turer och linjer som sajten saknar', () => {
    const dagar = (fran: string, till: string) => {
      const ut = new Set<string>()
      for (let t = Date.parse(`${fran}T00:00:00Z`); t <= Date.parse(`${till}T00:00:00Z`); t += 86400000) ut.add(new Date(t).toISOString().slice(0, 10))
      return ut
    }
    const info = (kort: string) => ({ nyckel: `wa:${kort}`, kort, lang: '', bolag: 'Waxholmsbolaget' })
    const flode = {
      perLinje: new Map([['wa:1', dagar('2026-11-29', '2027-04-11')], ['wa:18', dagar('2026-12-13', '2027-04-11')]]),
      info: new Map([['wa:1', info('1')], ['wa:18', info('18')]]),
      sista: '2027-04-11',
    }
    const sajt = new Map([
      ['wa:1', [{ start: '2026-08-17', slut: '2026-12-12', fil: 'a.ts', rad: 1 }]],
      ['wa:2', [{ start: '2026-12-13', slut: '2027-04-11', fil: 'b.ts', rad: 2 }]],
      ['wa:24', [{ start: '2027-06-19', slut: '2027-08-16', fil: 'c.ts', rad: 3 }]],
    ])
    const fynd = jamfor({ sajt, flode, idag: '2026-11-29', helaBolaget: FLODEN.sl.helaBolaget })
    expect(fynd.map(f => [f.typ, f.nyckel])).toEqual([[1, 'wa:1'], [2, 'wa:2'], [3, 'wa:18']])
    expect(fynd[0].text).toContain('2026-12-13 till 2027-04-11')
  })
})
