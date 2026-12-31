import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { smhiSymbol } from './smhiSymbol'
import { ljusIkonSrc, ljusVaderikon } from './vaderradIkon'

const finns = (src: string) => existsSync(join(process.cwd(), 'public', src))

describe('ljusVaderikon', () => {
  it('har en ljus bild för varje väder, dag och natt, och för vinden', () => {
    for (const dag of [true, false]) for (let symbol = 1; symbol <= 27; symbol++) {
      const namn = ljusVaderikon(smhiSymbol(symbol, dag).icon, symbol, dag)
      expect(finns(ljusIkonSrc(namn)), `${symbol} ${namn}`).toBe(true)
    }
    expect(finns(ljusIkonSrc('wind'))).toBe(true)
  })
  it('visar aldrig en sol på natten', () => {
    for (let symbol = 1; symbol <= 27; symbol++) {
      expect(ljusVaderikon(smhiSymbol(symbol, false).icon, symbol, false)).not.toBe('sun')
    }
  })
  it('visar blixt vid åska och annars samma väder som smhiSymbol på dagen', () => {
    for (let symbol = 1; symbol <= 27; symbol++) {
      const { icon } = smhiSymbol(symbol, true)
      expect(ljusVaderikon(icon, symbol, true)).toBe(symbol === 11 || symbol === 21 ? 'aska' : icon)
    }
  })
})
