import { describe, it, expect, vi, afterEach } from 'vitest'
import { harVaderData, getTripWeather, VADER_DAGAR_BAKAT } from './weather'

const DAG = 24 * 3600 * 1000
const NU = Date.parse('2026-11-29T12:00:00Z')

describe('harVaderData', () => {
  it('sant för en tur i går', () => {
    expect(harVaderData(new Date(NU - DAG).toISOString(), NU)).toBe(true)
  })
  it('sant 90 dagar bakåt', () => {
    expect(harVaderData(new Date(NU - 90 * DAG).toISOString(), NU)).toBe(true)
  })
  it('falskt bortom gränsen', () => {
    expect(harVaderData(new Date(NU - VADER_DAGAR_BAKAT * DAG).toISOString(), NU)).toBe(false)
  })
  it('falskt för trasigt datum', () => {
    expect(harVaderData('inte ett datum', NU)).toBe(false)
  })
})

describe('getTripWeather', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('hämtar vind från prognos-API:et, inte historiken', async () => {
    const start = new Date(Date.now() - 2 * DAG)
    start.setUTCMinutes(0, 0, 0)
    const t = start.toISOString().slice(0, 13) + ':00'
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/v1/forecast')) {
        return new Response(JSON.stringify({ hourly: { time: [t], wind_speed_10m: [5], wind_direction_10m: [180], wind_gusts_10m: [8] } }))
      }
      return new Response(JSON.stringify({ hourly: { time: [t], wave_height: [0.4] } }))
    })
    vi.stubGlobal('fetch', fetchMock)
    const v = await getTripWeather(58, 11.5, start.toISOString(), null)
    const urls = fetchMock.mock.calls.map(c => String(c[0]))
    expect(urls.some(u => u.includes('archive'))).toBe(false)
    expect(urls.some(u => u.includes('/v1/forecast'))).toBe(true)
    expect(v.wind?.speedMs).toBe(5)
    expect(v.wave?.heightM).toBe(0.4)
    expect(v.source).toBe('forecast+marine')
  })

  it('frågar inte Open-Meteo alls för en tur äldre än 92 dagar', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const v = await getTripWeather(58, 11.5, new Date(Date.now() - 200 * DAG).toISOString(), null)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(v.source).toBe('empty')
  })
})
