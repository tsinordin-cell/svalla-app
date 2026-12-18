import { describe, it, expect } from 'vitest'
import { felText, KREDITER_SLUT, UTE_PA_SJON, ALLMANT_FEL } from './felText'
import { strommaSvar } from './strom'

describe('felText', () => {
  it('krediter slut ger den lugna raden med länkar', () => {
    expect(felText(KREDITER_SLUT)).toBe(UTE_PA_SJON)
    expect(UTE_PA_SJON).toContain('(/guider)')
    expect(UTE_PA_SJON).toContain('(/o)')
  })
  it('andra fel behåller felmeddelandet', () => {
    expect(felText('anthropic')).toBe(ALLMANT_FEL)
    expect(felText('okänt')).toBe(ALLMANT_FEL)
    expect(felText(undefined)).toBe(ALLMANT_FEL)
  })
  it('strömmen skickar koden för krediter slut', async () => {
    const res = strommaSvar(async () => { throw new Error(KREDITER_SLUT) }, { hjartslagMs: 1000, ordPausMs: 0 })
    const text = await res.text()
    expect(text).toContain(`data: {"fel":"${KREDITER_SLUT}"}`)
  })
})
