import { describe, it, expect } from 'vitest'
import { platsRattelse, PLATS_RATTELSER } from './platsRattelser'

describe('platsRattelse (2026-12-07)', () => {
  it('ger Bromskärs egen medlemstext utan "kontakta föreningen"', () => {
    const r = platsRattelse('bromskar')
    expect(r?.medlemsText).toContain('inga gästplatser')
    expect(r?.medlemsText).not.toContain('kontakta föreningen')
  })
  it('ger inget för platser utan rättelse eller utan slug', () => {
    expect(platsRattelse('sandhamn')).toBeUndefined()
    expect(platsRattelse(null)).toBeUndefined()
    expect(platsRattelse(undefined)).toBeUndefined()
  })
  it('har bara icke-tomma texter', () => {
    for (const r of Object.values(PLATS_RATTELSER)) {
      for (const v of Object.values(r)) expect(String(v).trim().length).toBeGreaterThan(0)
    }
  })
})
