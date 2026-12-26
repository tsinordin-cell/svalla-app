import { describe, expect, it } from 'vitest'
import { arSkrivfalt, lasYta } from './tangentbord'

describe('tangentbordet på telefon', () => {
  const hel = lasYta(null, { bredd: 390, hojd: 700 })
  it('är uppe när ytan krymper mycket, och nere igen när den växer', () => {
    expect(hel.uppe).toBe(false)
    const uppe = lasYta(hel, { bredd: 390, hojd: 390 })
    expect(uppe.uppe).toBe(true)
    expect(lasYta(uppe, { bredd: 390, hojd: 700 }).uppe).toBe(false)
  })
  it('förväxlas inte med adressfältet, zoom eller en vriden telefon', () => {
    expect(lasYta(hel, { bredd: 390, hojd: 610 }).uppe).toBe(false)
    expect(lasYta(hel, { bredd: 390, hojd: 350, zoom: 2 }).uppe).toBe(false)
    expect(lasYta(hel, { bredd: 844, hojd: 330 }).uppe).toBe(false)
  })
  it('hör bara ihop med fält man skriver i', () => {
    expect(arSkrivfalt({ tagName: 'INPUT', type: 'text' })).toBe(true)
    expect(arSkrivfalt({ tagName: 'INPUT', type: 'search' })).toBe(true)
    expect(arSkrivfalt({ tagName: 'TEXTAREA' })).toBe(true)
    expect(arSkrivfalt({ tagName: 'DIV', isContentEditable: true })).toBe(true)
    expect(arSkrivfalt({ tagName: 'INPUT', type: 'checkbox' })).toBe(false)
    expect(arSkrivfalt({ tagName: 'SELECT' })).toBe(false)
    expect(arSkrivfalt(null)).toBe(false)
  })
})
