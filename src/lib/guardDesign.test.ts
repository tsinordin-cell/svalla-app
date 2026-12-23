import { describe, it, expect } from 'vitest'
import { raknaAvvikelser, jamfor } from '../../scripts/guard-design.mjs'

describe('guard-design', () => {
  it('värden ur skalan och variabler räknas inte', () => {
    expect(raknaAvvikelser("{ fontSize: 14, borderRadius: 999, color: 'var(--txt)' }")).toEqual({ text: 0, horn: 0, farg: 0 })
    expect(raknaAvvikelser("{ borderRadius: '50%' }").horn).toBe(0)
  })
  it('avvikelser räknas, även med px', () => {
    expect(raknaAvvikelser("{ fontSize: 13, borderRadius: '12px', color: '#1e5c82' }")).toEqual({ text: 1, horn: 1, farg: 1 })
    expect(raknaAvvikelser("{ border: '1px solid #fff', fontSize: 12.5 }")).toEqual({ text: 1, horn: 0, farg: 1 })
  })
  it('CSS-text räknas, och fotokredit på 10 px är tillåten', () => {
    expect(raknaAvvikelser('.kredit{font-size:10px;border-radius:14px}')).toEqual({ text: 0, horn: 0, farg: 0 })
    expect(raknaAvvikelser('.kort{font-size:13px;border-radius:12px}')).toEqual({ text: 1, horn: 1, farg: 0 })
  })
  it('kommentarer och ankarlänkar är inte färger', () => {
    expect(raknaAvvikelser("// PR #123456\n/* #1e5c82 */ <a href=\"/om#faq\" />").farg).toBe(0)
  })
  it('gammalt får stå kvar, nytt fälls, ny fil får inga', () => {
    const a = { text: 2, horn: 0, farg: 0 }
    expect(jamfor({ 'x.tsx': a }, { 'x.tsx': a })).toEqual([])
    expect(jamfor({ 'x.tsx': { ...a, text: 3 } }, { 'x.tsx': a })).toHaveLength(1)
    expect(jamfor({ 'ny.tsx': a }, {})).toHaveLength(1)
  })
})
