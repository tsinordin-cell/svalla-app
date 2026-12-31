import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { smhiSymbol } from './smhiSymbol'
import { ljusIkonSrc, ljusVaderikon } from './vaderradIkon'

const lagen = [true, false].flatMap(dag => Array.from({ length: 27 }, (_, i) => ({ symbol: i + 1, dag })))

describe('ljusVaderikon', () => {
  it('har en ljus bild för varje väder, dag och natt', () => {
    for (const { symbol, dag } of lagen) for (const val of ['ljusa', 'fler'] as const) {
      const { icon } = smhiSymbol(symbol, dag)
      const namn = ljusVaderikon(icon, symbol, dag, val)
      if (!namn) { expect(icon).toBe('moon'); continue }
      expect(existsSync(join(process.cwd(), 'public', ljusIkonSrc(namn))), `${symbol} ${namn}`).toBe(true)
    }
  })
  it('byter bara färg, inte väder, utan tilläggen', () => {
    for (const { symbol, dag } of lagen) {
      const { icon } = smhiSymbol(symbol, dag)
      expect(ljusVaderikon(icon, symbol, dag, 'ljusa') ?? icon).toBe(icon)
    }
  })
  it('visar blixt vid åska och måne på natten med tilläggen', () => {
    expect(ljusVaderikon('cloud', 11, true, 'fler')).toBe('aska')
    expect(ljusVaderikon('cloud', 21, false, 'fler')).toBe('aska')
    expect(ljusVaderikon('sun', 4, false, 'fler')).toBe('moon')
    expect(ljusVaderikon('sun', 4, true, 'fler')).toBe('sun')
  })
})
