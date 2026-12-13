import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { gaTillbakaTillRutten, lasFranRutt, minnsRutten, tasSkrollForRutt } from './franRutt'

function lagring() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v) },
    removeItem: (k: string) => { m.delete(k) },
  }
}

let historik: { length: number; back: ReturnType<typeof vi.fn> }

beforeEach(() => {
  historik = { length: 3, back: vi.fn() }
  vi.stubGlobal('sessionStorage', lagring())
  vi.stubGlobal('window', {
    location: { pathname: '/planera/abc', search: '?via=1,2' },
    scrollY: 640,
    history: historik,
  })
})
afterEach(() => { vi.unstubAllGlobals() })

describe('tillbaka till rutten', () => {
  it('minns rutten med valda stopp och visar knappen bara på sidan man gick till', () => {
    minnsRutten('/o/fjaderholmarna')
    expect(lasFranRutt('/o/fjaderholmarna')?.tillbaka).toBe('/planera/abc?via=1,2')
    expect(lasFranRutt('/o/vaxholm')).toBeNull()
  })

  it('går bakåt när rutten ligger direkt bakom i historiken', () => {
    minnsRutten('/o/fjaderholmarna')
    historik.length = 4
    const push = vi.fn()
    gaTillbakaTillRutten(lasFranRutt('/o/fjaderholmarna')!, push)
    expect(historik.back).toHaveBeenCalledOnce()
    expect(push).not.toHaveBeenCalled()
    expect(lasFranRutt('/o/fjaderholmarna')).toBeNull()
  })

  it('öppnar ruttens adress när man har gått vidare på sidan', () => {
    minnsRutten('/o/fjaderholmarna')
    historik.length = 6
    const push = vi.fn()
    gaTillbakaTillRutten(lasFranRutt('/o/fjaderholmarna')!, push)
    expect(push).toHaveBeenCalledWith('/planera/abc?via=1,2')
    expect(historik.back).not.toHaveBeenCalled()
  })

  it('ger ruttsidan läget i listan en gång', () => {
    minnsRutten('/o/fjaderholmarna')
    gaTillbakaTillRutten(lasFranRutt('/o/fjaderholmarna')!, vi.fn())
    expect(tasSkrollForRutt('/planera/annan')).toBeNull()
    expect(tasSkrollForRutt('/planera/abc')).toBe(640)
    expect(tasSkrollForRutt('/planera/abc')).toBeNull()
  })
})
