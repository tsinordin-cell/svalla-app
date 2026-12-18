import { describe, expect, it } from 'vitest'
import { spridNalar } from './spridNalar'

describe('spridNalar (nålar som krockar på ruttkartan)', () => {
  it('låter nålar som inte krockar stå kvar på sin plats', () => {
    expect(spridNalar([{ x: 0, y: 0 }, { x: 100, y: 0 }], 38)).toEqual([0, 0])
  })

  it('lägger två krockande nålar bredvid varandra kring mittpunkten', () => {
    const dx = spridNalar([{ x: 100, y: 50 }, { x: 110, y: 52 }], 38)
    const nyaX = [100 + dx[0]!, 110 + dx[1]!]
    expect(nyaX[1]! - nyaX[0]!).toBe(38)
    expect((nyaX[0]! + nyaX[1]!) / 2).toBe(105)
  })

  it('sprider en kedja av tre nålar utan att någon krockar', () => {
    const p = [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 40, y: 0 }]
    const dx = spridNalar(p, 38)
    const nyaX = p.map((q, i) => q.x + dx[i]!).sort((a, b) => a - b)
    expect(nyaX[1]! - nyaX[0]!).toBe(38)
    expect(nyaX[2]! - nyaX[1]!).toBe(38)
  })

  it('rör inte en ensam nål', () => {
    expect(spridNalar([{ x: 5, y: 5 }], 38)).toEqual([0])
  })
})
