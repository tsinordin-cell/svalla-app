import { describe, expect, it } from 'vitest'
import { krockar, sarade, stangTill, type Huvud } from './figurer'

const h = (x: number, y: number, storlek = 34, fast = false): Huvud => ({ x, y, storlek, fast })
const efter = (l: Huvud[]) => sarade(l).map((f, i) => ({ ...l[i]!, x: l[i]!.x + f.dx, y: l[i]!.y + f.dy }))

describe('Figurerna på kartan', () => {
  it('rör inte figurer som har plats', () => {
    expect(sarade([h(0, 0), h(0, 60), h(80, 0)])).toEqual([{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }, { dx: 0, dy: 0 }])
  })
  it('flyttar isär dem som krockar, och inte mer än så', () => {
    for (const l of [[h(0, 0), h(4, 30)], [h(0, 0), h(0, 0)], [h(0, 0), h(-14, 20), h(-10, 45), h(-12, 90)]]) {
      const e = efter(l)
      expect(krockar(e, -1)).toBe(false)
      for (const f of sarade(l)) expect(Math.hypot(f.dx, f.dy)).toBeLessThan(40)
    }
  })
  it('behåller ordningen från norr till söder', () => {
    const y = efter([h(0, 0), h(-14, 20), h(-10, 45)]).map(p => p.y)
    expect(y).toEqual([...y].sort((a, b) => a - b))
  })
  it('låter den som berättar stå still', () => {
    expect(sarade([h(0, 0, 62, true), h(10, 10)])[0]).toEqual({ dx: 0, dy: 0 })
  })
  it('drar strecket från foten till huvudet', () => {
    expect(stangTill(18, 0, 0)).toEqual({ langd: 1, grader: 0 })
    expect(stangTill(18, 18, 0).grader).toBeCloseTo(45)
    expect(stangTill(18, -24, 0).langd).toBeCloseTo(30 / 18)
  })
})
