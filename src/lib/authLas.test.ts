import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { inloggningslas, lasMedReserv, type Las } from './authLas'

const nekat = () => new DOMException('The request was denied.', 'SecurityError')

describe('lasMedReserv', () => {
  it('ett lås som fungerar används som vanligt, med samma namn och väntetid', async () => {
    const sedda: unknown[] = []
    const las: Las = async (namn, vantaMs, fn) => { sedda.push([namn, vantaMs]); return await fn() }
    const fn = vi.fn(async () => 'svar')
    await expect(lasMedReserv(las)('lock:a', 10_000, fn)).resolves.toBe('svar')
    expect(sedda).toEqual([['lock:a', 10_000]])
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('nekas låset körs frågan ändå, en gång', async () => {
    const las: Las = async () => { throw nekat() }
    const fn = vi.fn(async () => 'svar')
    await expect(lasMedReserv(las)('lock:a', 10_000, fn)).resolves.toBe('svar')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('frågans eget fel går vidare och frågan körs inte om, också när felet heter SecurityError', async () => {
    const las: Las = async (_n, _v, fn) => await fn()
    const fn = vi.fn(async () => { throw nekat() })
    await expect(lasMedReserv(las)('lock:a', 10_000, fn)).rejects.toMatchObject({ name: 'SecurityError' })
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('andra fel från låset går vidare utan att frågan körs', async () => {
    for (const namn of ['NavigatorLockAcquireTimeoutError', 'AbortError', 'Error']) {
      const fel = Object.assign(new Error('nej'), { name: namn })
      const las: Las = async () => { throw fel }
      const fn = vi.fn(async () => 'svar')
      await expect(lasMedReserv(las)('lock:a', 0, fn)).rejects.toBe(fel)
      expect(fn).not.toHaveBeenCalled()
    }
  })

  it('kastar låset något som inte är ett fel går det vidare', async () => {
    for (const sak of [null, undefined, 'text']) {
      const las: Las = async () => { throw sak }
      await expect(lasMedReserv(las)('lock:a', 0, async () => 1)).rejects.toBe(sak)
    }
  })

  it('nekas låset och frågan sedan kastar går frågans fel vidare', async () => {
    const las: Las = async () => { throw nekat() }
    const fel = new Error('frågan')
    await expect(lasMedReserv(las)('lock:a', 0, async () => { throw fel })).rejects.toBe(fel)
  })
})

describe('inloggningslas', () => {
  const las: Las = async (_n, _v, fn) => await fn()
  const locks = { request: () => undefined }

  it('en webbläsare med lås får låset, och det är låset med reserv', async () => {
    const val = inloggningslas(async () => { throw nekat() }, { window: {}, document: {}, navigator: { locks } })
    expect(val).toBeDefined()
    // Reserven sitter på: ett nekat lås kör frågan ändå.
    await expect(val!.auth.lock('lock:a', 0, async () => 'svar')).resolves.toBe('svar')
  })

  it('servern får inget, också när den har navigator.locks som Node 24', () => {
    expect(inloggningslas(las, { navigator: { locks } })).toBeUndefined()
    expect(inloggningslas(las, { window: {}, navigator: { locks } })).toBeUndefined()
    expect(inloggningslas(las, { document: {}, navigator: { locks } })).toBeUndefined()
  })

  it('en webbläsare utan lås får inget', () => {
    expect(inloggningslas(las, { window: {}, document: {} })).toBeUndefined()
    expect(inloggningslas(las, { window: {}, document: {}, navigator: {} })).toBeUndefined()
    expect(inloggningslas(las, { window: {}, document: {}, navigator: null })).toBeUndefined()
  })

  it('utan angiven miljö gäller den verkliga, och testet kör på en server', () => {
    expect(typeof window).toBe('undefined')
    expect(inloggningslas(las)).toBeUndefined()
  })
})

describe('databasklienten i webbläsaren', () => {
  const kalla = readFileSync('src/lib/supabase.ts', 'utf8')

  it('ger inloggningen bibliotekets eget lås genom inloggningslas', () => {
    expect(kalla).toContain("import { navigatorLock } from '@supabase/supabase-js'")
    expect(kalla).toContain("import { inloggningslas } from '@/lib/authLas'")
    expect(kalla).toMatch(/placeholder-anon-key',\n {4}inloggningslas\(navigatorLock\),\n {2}\)/)
    expect(kalla.match(/createBrowserClient\(/g)).toHaveLength(1)
  })
})
