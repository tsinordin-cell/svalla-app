import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ryms } from '../linje'
import { KUSTER, kustFor } from './kust'
import { berattelser } from './oar'

describe('Thorkel på öarna', () => {
  const alla = berattelser()
  it('har tio nya öar och de sex från Vaxholmsturen', () => {
    expect(alla).toHaveLength(16)
    expect(new Set(alla.map(o => o.id)).size).toBe(16)
  })
  it('har ljud, foto och en tid för varje mening', () => {
    for (const o of alla) {
      expect(existsSync(`public${o.ljud.src}`), o.id).toBe(true)
      expect(o.ljud.tider, o.id).toHaveLength(o.rader.length)
      expect([...o.ljud.tider, o.ljud.sek].every((t, i, l) => i === 0 || t > l[i - 1]!), o.id).toBe(true)
      expect(o.foto, o.id).not.toBeNull()
    }
  })
  it('säger aldrig vänster eller höger, och hälsar inte som på båten', () => {
    for (const o of alla) {
      const hors = o.rader.filter((_, i) => i >= o.fran && !o.hopp.some(([a, b]) => o.ljud.tider[i]! >= a && o.ljud.tider[i]! < (b ?? Infinity)))
      expect(hors.length, o.id).toBeGreaterThan(2)
      expect(hors.join(' '), o.id).not.toMatch(/vänster|höger|på din sida|samma väg som du|klev av/i)
    }
  })
  it('visar varje ö på en av de två kusterna, aldrig hela Skandinavien', () => {
    const antal = KUSTER.map(([k]) => alla.filter(o => kustFor(o) === k))
    expect(antal.map(a => a.length)).toEqual([3, 13])
    for (const a of antal) expect(ryms(a.map(o => [o.lng, o.lat]), 375, 760, 60, 340).z).toBeGreaterThan(6)
  })
})
