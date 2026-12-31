import { afterEach, describe, expect, it, vi } from 'vitest'
import { POSITION_GILTIG_MS, hamtaTillatenPosition, noteraPosition, platstillstand, senastePosition } from './delatPosition'

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

describe('delatPosition', () => {
  it('frågar aldrig efter platsen när tillståndet läses', async () => {
    const getCurrentPosition = vi.fn()
    for (const state of ['granted', 'prompt', 'denied']) {
      vi.stubGlobal('navigator', { geolocation: { getCurrentPosition }, permissions: { query: async () => ({ state }) } })
      expect((await platstillstand())?.state).toBe(state)
    }
    expect(getCurrentPosition).not.toHaveBeenCalled()
  })

  it('ger null när tillståndet inte går att läsa (äldre Safari, fel, ingen GPS)', async () => {
    const geolocation = { getCurrentPosition: vi.fn() }
    vi.stubGlobal('navigator', { geolocation })
    expect(await platstillstand()).toBeNull()
    vi.stubGlobal('navigator', { geolocation, permissions: { query: async () => { throw new TypeError('stöds inte') } } })
    expect(await platstillstand()).toBeNull()
    vi.stubGlobal('navigator', { permissions: { query: async () => ({ state: 'granted' }) } })
    expect(await platstillstand()).toBeNull()
    expect(geolocation.getCurrentPosition).not.toHaveBeenCalled()
  })

  it('väntar inte för evigt på webbläsarens svar', async () => {
    vi.stubGlobal('navigator', { geolocation: {}, permissions: { query: () => new Promise(() => {}) } })
    expect(await platstillstand(5)).toBeNull()
  })

  it('en tillåten position används, och ett GPS-fel ger null', async () => {
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: (ok: (p: unknown) => void) => ok({ coords: { latitude: 59.29, longitude: 18.92 } }) } })
    expect(await hamtaTillatenPosition()).toEqual({ lat: 59.29, lng: 18.92 })
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: (_: unknown, fel: () => void) => fel() } })
    expect(await hamtaTillatenPosition()).toBeNull()
  })

  it('en position från en annan sida gäller i en halvtimme', () => {
    noteraPosition(58.2, 11.7, 1000)
    expect(senastePosition(1000 + POSITION_GILTIG_MS)).toEqual({ lat: 58.2, lng: 11.7 })
    expect(senastePosition(1001 + POSITION_GILTIG_MS)).toBeNull()
    noteraPosition(Number.NaN, 11.7, 5000)
    expect(senastePosition(5000)).toEqual({ lat: 58.2, lng: 11.7 })
  })
})
