import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { lasMedReserv, type Las } from './authLas'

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

describe('databasklienten i webbläsaren', () => {
  const kalla = readFileSync('src/lib/supabase.ts', 'utf8')

  it('ger inloggningen låset med reserv, och bara där webbläsaren har lås', () => {
    expect(kalla).toContain('lasMedReserv(navigatorLock)')
    expect(kalla).toMatch(/harLas\s*\?\s*\{ auth: \{ lock: lasMedReserv\(navigatorLock\) \} \}\s*:\s*undefined/)
    expect(kalla).toContain("typeof navigator !== 'undefined' && !!navigator.locks")
  })
})
