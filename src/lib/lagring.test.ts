import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { LAGRINGSSKYDD, lasLagrat, sparaLagrat, taBortLagrat } from './lagring'

/** Kör skriptet mot ett låtsasfönster, precis som webbläsaren gör i <head>. */
function kor(w: object) {
  new Function('window', LAGRINGSSKYDD)(w)
  return w as { localStorage: Storage; sessionStorage: Storage }
}

/** En lagring som fungerar, så att vi ser att den lämnas i fred. */
function riktig(): Storage {
  const d = new Map<string, string>()
  return {
    getItem: k => d.get(k) ?? null,
    setItem: (k, v) => void d.set(k, String(v)),
    removeItem: k => void d.delete(k),
    clear: () => d.clear(),
    key: i => [...d.keys()][i] ?? null,
    get length() { return d.size },
  }
}

function kastar(): never {
  throw new DOMException('The operation is insecure.', 'SecurityError')
}

describe('LAGRINGSSKYDD', () => {
  it('lämnar en lagring som fungerar i fred', () => {
    const lokal = riktig(); const session = riktig()
    const w = kor({ localStorage: lokal, sessionStorage: session })
    expect(w.localStorage).toBe(lokal)
    expect(w.sessionStorage).toBe(session)
  })

  it('byter en lagring som kastar när man rör den', () => {
    const w = {}
    Object.defineProperty(w, 'localStorage', { configurable: true, get: kastar })
    Object.defineProperty(w, 'sessionStorage', { configurable: true, get: kastar })
    const efter = kor(w)
    expect(efter.localStorage.getItem('a')).toBeNull()
    efter.localStorage.setItem('a', '1')
    expect(efter.localStorage.getItem('a')).toBe('1')
    expect(efter.sessionStorage.getItem('a')).toBeNull()
  })

  it('byter en lagring vars metoder kastar', () => {
    const w = kor({ localStorage: { getItem: kastar, setItem: kastar }, sessionStorage: riktig() })
    w.localStorage.setItem('tema', 'dark')
    expect(w.localStorage.getItem('tema')).toBe('dark')
  })

  it('byter en lagring som saknas', () => {
    const w = kor({ localStorage: null, sessionStorage: undefined })
    expect(w.localStorage.getItem('a')).toBeNull()
    expect(w.sessionStorage.getItem('a')).toBeNull()
  })

  it('byter bara den som är trasig', () => {
    const session = riktig()
    const w = {}
    Object.defineProperty(w, 'localStorage', { configurable: true, get: kastar })
    Object.defineProperty(w, 'sessionStorage', { configurable: true, value: session })
    const efter = kor(w)
    expect(efter.sessionStorage).toBe(session)
    expect(efter.localStorage.getItem('a')).toBeNull()
  })

  it('byter inte en lagring som är full, för då försvann det som redan är sparat', () => {
    const full = riktig(); full.setItem('svalla-theme', 'dark')
    full.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
    const w = kor({ localStorage: full, sessionStorage: riktig() })
    expect(w.localStorage).toBe(full)
    expect(w.localStorage.getItem('svalla-theme')).toBe('dark')
  })

  it('ersättaren beter sig som en lagring', () => {
    const w = kor({ localStorage: null, sessionStorage: riktig() })
    const l = w.localStorage
    expect(l.length).toBe(0)
    l.setItem('a', '1'); l.setItem('b', '2'); l.setItem('a', '3')
    expect(l.length).toBe(2)
    expect(l.getItem('a')).toBe('3')
    expect([l.key(0), l.key(1), l.key(2)]).toEqual(['a', 'b', null])
    // Tal blir text, som i den riktiga lagringen.
    l.setItem('n', 7 as unknown as string)
    expect(l.getItem('n')).toBe('7')
    l.removeItem('a')
    expect(l.getItem('a')).toBeNull()
    // Namn som finns på alla objekt är inte sparade värden.
    expect(l.getItem('toString')).toBeNull()
    expect(l.getItem('__proto__')).toBeNull()
    l.setItem('toString', 'x')
    expect(l.getItem('toString')).toBe('x')
    // Nycklarna är inte egna fält: en genomgång av fälten hittar inga metoder.
    expect(Object.keys(l)).toEqual([])
    l.clear()
    expect(l.length).toBe(0)
    expect(l.getItem('b')).toBeNull()
  })

  it('de två lagringarna delar inte minne', () => {
    const w = kor({ localStorage: null, sessionStorage: null })
    w.localStorage.setItem('a', '1')
    expect(w.sessionStorage.getItem('a')).toBeNull()
  })

  it('går fönstret inte att ändra kastar skriptet ändå inte', () => {
    const w = Object.freeze({ localStorage: null, sessionStorage: null })
    expect(() => kor(w)).not.toThrow()
  })

  it('är gammal JavaScript och stänger inte skripttaggen', () => {
    expect(LAGRINGSSKYDD).not.toMatch(/=>|\bconst\b|\blet\b|`|<\/|<!--/)
  })
})

describe('lasLagrat, sparaLagrat och taBortLagrat', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('läser, sparar och tar bort i rätt lagring', () => {
    const lokal = riktig(); const session = riktig()
    vi.stubGlobal('window', { localStorage: lokal, sessionStorage: session })
    expect(sparaLagrat('local', 'a', '1')).toBe(true)
    expect(sparaLagrat('session', 'a', '2')).toBe(true)
    expect(lasLagrat('local', 'a')).toBe('1')
    expect(lasLagrat('session', 'a')).toBe('2')
    taBortLagrat('local', 'a')
    expect(lasLagrat('local', 'a')).toBeNull()
    expect(lasLagrat('session', 'a')).toBe('2')
  })

  it('utan fönster (på servern) finns inget att läsa och inget kastas', () => {
    vi.stubGlobal('window', undefined)
    expect(lasLagrat('local', 'a')).toBeNull()
    expect(sparaLagrat('local', 'a', '1')).toBe(false)
    expect(() => taBortLagrat('local', 'a')).not.toThrow()
  })

  it('en lagring som kastar när man rör den ger null och false', () => {
    const w = {}
    Object.defineProperty(w, 'localStorage', { get: kastar })
    Object.defineProperty(w, 'sessionStorage', { get: kastar })
    vi.stubGlobal('window', w)
    expect(lasLagrat('local', 'a')).toBeNull()
    expect(lasLagrat('session', 'a')).toBeNull()
    expect(sparaLagrat('local', 'a', '1')).toBe(false)
    expect(() => taBortLagrat('session', 'a')).not.toThrow()
  })

  it('en full lagring går att läsa, och skrivningen svarar false', () => {
    const full = riktig(); full.setItem('a', '1')
    full.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
    vi.stubGlobal('window', { localStorage: full, sessionStorage: riktig() })
    expect(lasLagrat('local', 'a')).toBe('1')
    expect(sparaLagrat('local', 'a', '2')).toBe(false)
    expect(lasLagrat('local', 'a')).toBe('1')
  })

  it('en lagring vars metoder kastar ger null och false, och inget kastas vidare', () => {
    const trasig = { getItem: kastar, setItem: kastar, removeItem: kastar }
    vi.stubGlobal('window', { localStorage: trasig, sessionStorage: trasig })
    expect(lasLagrat('local', 'a')).toBeNull()
    expect(sparaLagrat('session', 'a', '1')).toBe(false)
    expect(() => taBortLagrat('local', 'a')).not.toThrow()
  })

  it('en lagring som saknas ger null och false', () => {
    vi.stubGlobal('window', { localStorage: null, sessionStorage: undefined })
    expect(lasLagrat('local', 'a')).toBeNull()
    expect(sparaLagrat('session', 'a', '1')).toBe(false)
  })
})

describe('layouten', () => {
  const layout = readFileSync('src/app/layout.tsx', 'utf8')

  it('kör lagringsskyddet som ett vanligt skript, och före temat som läser lagringen', () => {
    // Ett vanligt skript i sidhuvudet körs när webbläsaren läser det. Ett
    // Script från next/script eller ett skript med annan typ gör inte det.
    const tagg = '<script dangerouslySetInnerHTML={{ __html: LAGRINGSSKYDD }} />'
    expect(layout.split(tagg)).toHaveLength(2)
    expect(layout).toContain("import { LAGRINGSSKYDD } from '@/lib/lagring'")
    const skydd = layout.indexOf(tagg)
    const tema = layout.indexOf("localStorage.getItem('svalla-theme')")
    expect(skydd).toBeGreaterThan(0)
    expect(tema).toBeGreaterThan(skydd)
    expect(layout.indexOf('<head>')).toBeLessThan(skydd)
  })
})
