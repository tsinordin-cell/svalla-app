import { describe, expect, it } from 'vitest'
import {
  arHandelse, arUuid, bildSokvag, byggText, delarAttLaggaTill, giltigEpost,
  giltigaSokvagar, MAX_BILDER, rensaText, skalaMatt,
} from './agarBidrag'

const ID = '0b4a2f1e-3c5d-4e6f-8a9b-1c2d3e4f5a6b'

describe('agarBidrag', () => {
  it('känner igen uuid och händelser', () => {
    expect(arUuid(ID)).toBe(true)
    expect(arUuid('../etc')).toBe(false)
    expect(arHandelse('visad')).toBe(true)
    expect(arHandelse('klick')).toBe(false)
  })

  it('rensar text: styrtecken bort, radbrytning kvar, tomt blir null', () => {
    expect(rensaText('  hej\u0007\r\nda  ', 50)).toBe('hej\nda')
    expect(rensaText('   ', 50)).toBeNull()
    expect(rensaText(42, 50)).toBeNull()
    expect(rensaText('abcdef', 3)).toBe('abc')
  })

  it('godtar bara rimliga e-postadresser', () => {
    expect(giltigEpost(' Info@Cafe.se ')).toBe('info@cafe.se')
    expect(giltigEpost('info@cafe')).toBeNull()
    expect(giltigEpost('')).toBeNull()
  })

  it('bygger texten med rubriker och hoppar över tomma fält', () => {
    expect(byggText('Fik på bryggan', '')).toBe('Om stället:\nFik på bryggan')
    expect(byggText('', 'Juni–aug')).toBe('Säsong och öppettider:\nJuni–aug')
    expect(byggText('A', 'B')).toBe('Om stället:\nA\n\nSäsong och öppettider:\nB')
    expect(byggText(' ', null)).toBeNull()
  })

  it('godkänner bara sökvägar vi delat ut för bidraget', () => {
    const ok = bildSokvag(ID, 0)
    expect(giltigaSokvagar(ID, [ok, ok, `${ID}/9.jpg`, 'annan/0.jpg', `${ID}/1.jpg`]))
      .toEqual([ok, `${ID}/1.jpg`])
    expect(giltigaSokvagar(ID, 'x')).toEqual([])
    expect(giltigaSokvagar(ID, [bildSokvag(ID, MAX_BILDER)])).toEqual([])
  })

  it('skalar ned till längsta sidan och behåller proportionerna', () => {
    expect(skalaMatt(4000, 3000)).toEqual({ w: 2000, h: 1500 })
    expect(skalaMatt(1200, 1600)).toEqual({ w: 1200, h: 1600 })
    expect(skalaMatt(3000, 4000, 1000)).toEqual({ w: 750, h: 1000 })
    expect(skalaMatt(0, 10)).toEqual({ w: 0, h: 0 })
  })

  it('delar upp profilen i det som finns och det som kan läggas till', () => {
    expect(delarAttLaggaTill([
      { text: 'Läge', finns: true }, { text: 'Bilder', finns: false },
    ])).toEqual({ finns: ['Läge'], kan: ['Bilder'] })
  })
})
