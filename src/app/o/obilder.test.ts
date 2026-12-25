import { describe, expect, it } from 'vitest'
import { OBILDER } from './obilder.generated'
import { commonsThumb } from '@/lib/commonsBild'

/**
 * Wikimedia nekar direktlänkar till originalfiler (429), och commonsThumb kan inte byta
 * storlek på dem. 21 öar låg så till 2026-12-25: listorna hämtade originalet till en ruta
 * på 64 × 48 punkter.
 */
describe('OBILDER', () => {
  it('pekar bara på miniatyrer, aldrig på originalfiler', () => {
    const original = Object.entries(OBILDER).filter(([, b]) => !/\/thumb\/.+\/\d+px-/.test(b.url)).map(([slug]) => slug)
    expect(original).toEqual([])
  })
  it('kan bytas till liten storlek för varje ö', () => {
    for (const [slug, b] of Object.entries(OBILDER)) expect(commonsThumb(b.url, 250), slug).toContain('/250px-')
  })
})
