import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { oskyddade } from '../../scripts/guard-lagring.mjs'

const rader = (kalla: string) => oskyddade('x.tsx', kalla)

describe('guard-lagring', () => {
  it('en åtkomst utan try fälls, med och utan window framför', () => {
    expect(rader("const a = localStorage.getItem('a')")).toEqual([1])
    expect(rader("\nwindow.sessionStorage.setItem('a', '1')")).toEqual([2])
    expect(rader("globalThis.localStorage.removeItem('a')")).toEqual([1])
    expect(rader('const n = localStorage.length')).toEqual([1])
    expect(rader('const l = localStorage')).toEqual([1])
  })

  it('en åtkomst i try i samma funktion går igenom', () => {
    expect(rader("function f() { try { return localStorage.getItem('a') } catch { return null } }")).toEqual([])
    expect(rader("try { if (x) { for (;;) { sessionStorage.setItem('a', '1') } } } catch {}")).toEqual([])
  })

  it('catch och finally är inte skyddade', () => {
    expect(rader("try { f() } catch { localStorage.removeItem('a') }")).toEqual([1])
    expect(rader("try { f() } finally { localStorage.removeItem('a') }")).toEqual([1])
  })

  it('ett try runt en funktion som körs senare skyddar inte', () => {
    expect(rader("try { setTimeout(() => { localStorage.setItem('a', '1') }, 10) } catch {}")).toEqual([1])
    expect(rader("try { p.then(function () { return sessionStorage.getItem('a') }) } catch {}")).toEqual([1])
    expect(rader("useEffect(() => { setA(localStorage.getItem('a')) }, [])")).toEqual([1])
  })

  it('en funktion med eget try är skyddad också när den ligger i en annan', () => {
    expect(rader("useEffect(() => { try { setA(localStorage.getItem('a')) } catch {} }, [])")).toEqual([])
  })

  it('typeof-prov räknas, för de kastar också när lagringen är blockerad', () => {
    expect(rader("if (typeof localStorage === 'undefined') f()")).toEqual([1])
    expect(rader("if (typeof window.localStorage === 'undefined') f()")).toEqual([1])
    expect(rader("try { if (typeof localStorage === 'undefined') f() } catch {}")).toEqual([])
    // Som typ körs det aldrig.
    expect(rader('type T = typeof localStorage')).toEqual([])
  })

  it('andra skrivsätt för samma åtkomst fälls', () => {
    expect(rader("window['localStorage'].getItem('a')")).toEqual([1])
    expect(rader('(window as any).sessionStorage.clear()')).toEqual([1])
    expect(rader("window!.localStorage.getItem('a')")).toEqual([1])
    expect(rader("(window).localStorage.getItem('a')")).toEqual([1])
    expect(rader('const { localStorage } = window')).toEqual([1])
    expect(rader('const { sessionStorage: s } = window as Window')).toEqual([1])
    expect(rader("try { const { localStorage: l } = window; l.getItem('a') } catch {}")).toEqual([])
  })

  it('ett try utan catch skyddar inte', () => {
    expect(rader("try { localStorage.getItem('a') } finally { f() }")).toEqual([1])
  })

  it('fältnamn, text och kommentarer är inte åtkomster', () => {
    expect(rader("const o = { sessionStorage: minne }")).toEqual([])
    expect(rader('const { localStorage } = installningar')).toEqual([])
    expect(rader("opts['sessionStorage'].getItem('a')")).toEqual([])
    expect(rader("const s = 'localStorage.getItem' // localStorage.getItem('a')")).toEqual([])
    expect(rader("opts.sessionStorage.getItem('a')")).toEqual([])
    expect(rader('interface A { localStorage: Storage }')).toEqual([])
  })

  it('spärren körs i bygget', () => {
    const paket = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }
    expect(paket.scripts.prebuild).toContain('node scripts/guard-lagring.mjs')
  })

  it('varje oskyddad åtkomst ger sin rad', () => {
    expect(rader("localStorage.getItem('a')\nfoo()\nsessionStorage.getItem('b')")).toEqual([1, 3])
  })
})
