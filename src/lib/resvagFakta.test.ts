import { describe, expect, it } from 'vitest'
import { ALL_ISLANDS } from '../app/o/island-data'
import { RESVAG_FAKTA, resvagFor } from './resvagFakta'

describe('resvägsfakta', () => {
  it('varje post gäller en ö som finns och har källa, datum och svar i rätt form', () => {
    for (const [slug, f] of Object.entries(RESVAG_FAKTA)) {
      expect(ALL_ISLANDS.some(i => i.slug === slug), slug).toBe(true)
      expect(f.giltigTill, slug).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(f.kontrollerad, slug).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(f.kallor.length, slug).toBeGreaterThan(0)
      for (const k of f.kallor) expect(k, slug).toMatch(/^https:\/\//)
      expect(f.beskrivning.length, `${slug}: beskrivningen är ${f.beskrivning.length} tecken`).toBeLessThanOrEqual(170)
      for (const q of f.faq) {
        expect(q.fraga.endsWith('?'), `${slug}: ${q.fraga}`).toBe(true)
        // Inga avgångstider i svaren; bara beställningsgränser som "senast kl. 17.00".
        const utanGranser = q.svar.replace(/senast (?:kl\.|klockan) \d{1,2}[.:]\d{2}/gi, '')
        expect(/\b\d{1,2}[.:]\d{2}\b/.test(utanGranser), `${slug}: ${q.svar}`).toBe(false)
      }
    }
  })

  it('visar ingenting efter giltighetsdagen', () => {
    RESVAG_FAKTA['__test'] = { beskrivning: 'x', faq: [], kallor: ['https://example.se'], kontrollerad: '2026-12-14', giltigTill: '2027-03-14' }
    try {
      expect(resvagFor('__test', '2027-03-14')).not.toBeNull()
      expect(resvagFor('__test', '2027-03-15')).toBeNull()
    } finally {
      delete RESVAG_FAKTA['__test']
    }
  })
})
