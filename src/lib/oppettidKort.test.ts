import { describe, it, expect } from 'vitest'
import { oppettidKort } from './oppettidKort'

const dec = (t: string) => oppettidKort(t, 12)
describe('öppettiden på en rad', () => {
  it('säger stängt när texten anger en ren säsong eller säger det själv', () => {
    expect(dec('Öppen 1 maj–31 augusti')).toEqual({ stangt: true, text: 'Stängt för säsongen. Öppet maj till augusti' })
    expect(dec('Början av juni till mitten av augusti: måndag–söndag 10.00–22.00.')?.stangt).toBe(true)
    expect(dec('Säsong maj–september. Maj och september: tors–lör 11.30–22.30. Juni–augusti: mån–lör 11.30–22.30.')?.text).toBe('Stängt för säsongen. Öppet maj till september')
    expect(dec('Stängt för säsongen. Öppnar åter fredag 30 april 2027.')?.text).toBe('Stängt för säsongen, öppnar åter fredag 30 april 2027')
    expect(dec('Stängt för säsongen – öppnar igen 30 april 2027.')?.text).toBe('Stängt för säsongen, öppnar igen 30 april 2027')
    expect(dec('Stängt för säsongen december–februari. Mars–maj: lördag–söndag 12.00–16.00.')?.stangt).toBe(true)
  })
  it('gissar aldrig stängt när något kan vara öppet', () => {
    for (const t of [
      'Öppet året runt.', 'Alla dagar 7–22.', 'Vissa lördagar kl 12-15 under sommarsäsongen och i december',
      'Hamnkontoret: 1 maj–14 juni fredag–söndag 09–20; 1 oktober–30 april vardagar 09–15.',
      'Stugor och tält 1 maj–30 september. Ställplatser för husbil året runt.',
      'Restaurang 1 maj–13 september: mån–lör 11:30–23:30. Julbord 20 november–20 december: mån–lör 12:00–23:30.',
      'Öppet hela sommaren och varje helg april–december.', 'Stängt 1 november–30 april. Högsäsong 1 juni–31 augusti: hamnvärdar på plats.',
      'Puben alla dagar 12–22. Uteserveringen juni–augusti.',
    ]) expect(dec(t), t).toEqual({ stangt: false, text: t })
    expect(oppettidKort('', 12)).toBeNull()
  })
  it('säger inte stängt under säsongen eller när en gammal vintertext ligger kvar på sommaren', () => {
    expect(oppettidKort('Öppen 1 maj–31 augusti', 7)?.stangt).toBe(false)
    expect(oppettidKort('Stängt för säsongen december–februari. Mars–maj: helger.', 3)?.stangt).toBe(false)
    expect(oppettidKort('Stängt för säsongen. Öppnar åter fredag 30 april 2027.', 6)?.stangt).toBe(false)
  })
})
