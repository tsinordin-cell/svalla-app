import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { gaTillbakaTillRutten, harRuttKnapp, lasFranRutt, minnsRutten, noteraSida, tasSkrollForRutt } from './franRutt'

function lagring() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v) },
    removeItem: (k: string) => { m.delete(k) },
  }
}

let historik: { length: number; state: unknown; back: ReturnType<typeof vi.fn>; replaceState: (s: unknown) => void }

beforeEach(() => {
  historik = { length: 3, state: { __NA: true }, back: vi.fn(), replaceState(s: unknown) { historik.state = s } }
  vi.stubGlobal('sessionStorage', lagring())
  vi.stubGlobal('window', {
    location: { pathname: '/planera/abc', search: '?via=1,2' },
    scrollY: 640,
    history: historik,
  })
})
afterEach(() => { vi.unstubAllGlobals() })

/** Trycker på en rad i rutten och landar på sidan. */
function franRuttTill(mal: string) {
  noteraSida('/planera/abc')
  minnsRutten(mal)
  noteraSida(mal)
}

describe('tillbaka till rutten', () => {
  it('minns rutten med valda stopp och visar knappen bara på sidan man gick till', () => {
    franRuttTill('/o/fjaderholmarna')
    expect(lasFranRutt('/o/fjaderholmarna')?.tillbaka).toBe('/planera/abc?via=1,2')
    expect(lasFranRutt('/o/vaxholm')).toBeNull()
  })

  it('går bakåt när man står på posten man landade på från rutten', () => {
    franRuttTill('/o/fjaderholmarna')
    lasFranRutt('/o/fjaderholmarna') // sidan visas: posten märks
    expect((historik.state as Record<string, unknown>).__NA).toBe(true)
    const push = vi.fn()
    gaTillbakaTillRutten(lasFranRutt('/o/fjaderholmarna')!, push)
    expect(historik.back).toHaveBeenCalledOnce()
    expect(push).not.toHaveBeenCalled()
    expect(lasFranRutt('/o/fjaderholmarna')).toBeNull()
  })

  it('öppnar ruttens adress när man har gått vidare på sidan', () => {
    franRuttTill('/o/fjaderholmarna')
    lasFranRutt('/o/fjaderholmarna')
    historik.state = { eNav: true } // en ny post på samma sida
    const push = vi.fn()
    gaTillbakaTillRutten(lasFranRutt('/o/fjaderholmarna')!, push)
    expect(push).toHaveBeenCalledWith('/planera/abc?via=1,2')
    expect(historik.back).not.toHaveBeenCalled()
  })

  it('ger ruttsidan läget i listan en gång', () => {
    franRuttTill('/o/fjaderholmarna')
    gaTillbakaTillRutten(lasFranRutt('/o/fjaderholmarna')!, vi.fn())
    expect(tasSkrollForRutt('/planera/annan')).toBeNull()
    expect(tasSkrollForRutt('/planera/abc')).toEqual({ y: 640, ark: 0 })
    expect(tasSkrollForRutt('/planera/abc')).toBeNull()
  })

  it('säger när knappen syns, utan att märka historiken', () => {
    expect(harRuttKnapp('/o/fjaderholmarna')).toBe(false)
    franRuttTill('/o/fjaderholmarna')
    expect(harRuttKnapp('/o/fjaderholmarna')).toBe(true)
    expect(harRuttKnapp('/o/fjaderholmarna/komma-dit')).toBe(false)
    expect(historik.state).toEqual({ __NA: true })
    gaTillbakaTillRutten(lasFranRutt('/o/fjaderholmarna')!, vi.fn())
    expect(harRuttKnapp('/o/fjaderholmarna')).toBe(false)
  })

  it('minns panelens läge på dator', () => {
    vi.stubGlobal('document', { querySelector: () => ({ scrollTop: 1210 }) })
    franRuttTill('/o/yxlan')
    gaTillbakaTillRutten(lasFranRutt('/o/yxlan')!, vi.fn())
    expect(tasSkrollForRutt('/planera/abc')).toEqual({ y: 640, ark: 1210 })
  })

  it('ingen knapp om man kom till ön på annat sätt', () => {
    franRuttTill('/o/ingaro')
    expect(harRuttKnapp('/o/ingaro')).toBe(true)
    // Går vidare till en annan sida och sedan till ön igen.
    noteraSida('/o/ingaro/komma-dit')
    noteraSida('/o/ingaro')
    expect(harRuttKnapp('/o/ingaro')).toBe(false)
    expect(lasFranRutt('/o/ingaro')).toBeNull()
  })

  it('ingen knapp när man öppnar ön direkt', () => {
    noteraSida('/feed')
    expect(harRuttKnapp('/o/ingaro')).toBe(false)
  })

  it('knappen syns medan sidbytet ännu inte noterats', () => {
    noteraSida('/planera/abc')
    minnsRutten('/o/ingaro')
    expect(harRuttKnapp('/o/ingaro')).toBe(true)
  })
})
