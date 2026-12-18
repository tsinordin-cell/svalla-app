import { describe, it, expect } from 'vitest'
import { vanligaBokstaver } from './adressText'

describe('vanligaBokstaver (2026-12-05)', () => {
  it('skriver adressdelar i versaler med vanliga bokstäver', () => {
    expect(vanligaBokstaver('NÄMDÖ BULLERÖN 115, 130 36 Nämdö')).toBe('Nämdö Bullerön 115, 130 36 Nämdö')
  })
  it('lämnar normala adresser och korta förkortningar', () => {
    expect(vanligaBokstaver('Strandvägen 1, 111 51 Stockholm')).toBe('Strandvägen 1, 111 51 Stockholm')
    expect(vanligaBokstaver('STF, Rödlöga')).toBe('STF, Rödlöga')
  })
})
