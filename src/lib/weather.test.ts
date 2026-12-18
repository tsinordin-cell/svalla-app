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

  it('faller tillbaka på Open-Meteos prognos-API när SMHI inte svarar', async () => {
    const start = new Date(Date.now() - 2 * DAG)
    start.setUTCMinutes(0, 0, 0)
    const t = start.toISOString().slice(0, 13) + ':00'
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('smhi.se')) return new Response('', { status: 503 })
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
    expect(v.windKalla).toEqual({ typ: 'open-meteo' })
  })

  it('tar vinden från närmaste SMHI-station och frågar inte Open-Meteo om vind', async () => {
    const start = new Date(Date.now() - 3 * DAG)
    start.setUTCMinutes(10, 0, 0)
    const h0 = start.getTime() - 10 * 60 * 1000 // hel timme före start
    const h1 = h0 + 3600 * 1000
    const slut = new Date(h1 - 5 * 60 * 1000).toISOString()
    const serie = (vals: string[]) => JSON.stringify({ value: [
      { date: h0 - 3600 * 1000, value: '99', quality: 'G' }, // utanför turen
      { date: h0, value: vals[0], quality: 'G' },
      { date: h1, value: vals[1], quality: 'G' },
    ] })
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/parameter/4.json')) {
        return new Response(JSON.stringify({ station: [
          { id: 1, name: 'Långt bort A', latitude: 61, longitude: 18.74, active: true },
          { id: 98160, name: 'Skarpö A', latitude: 59.3446, longitude: 18.7404, active: true },
          { id: 2, name: 'Nedlagd A', latitude: 59.31, longitude: 18.70, active: false },
        ] }))
      }
      if (url.includes('/parameter/4/station/98160/period/latest-months/')) return new Response(serie(['4', '6']))
      if (url.includes('/parameter/3/station/98160/')) return new Response(serie(['350', '10']))
      if (url.includes('/parameter/21/station/98160/')) return new Response(serie(['7', '9.5']))
      if (url.includes('/v1/marine')) return new Response(JSON.stringify({ hourly: { time: [], wave_height: [] } }))
      return new Response('', { status: 404 })
    })
    vi.stubGlobal('fetch', fetchMock)
    const v = await getTripWeather(59.32, 18.72, start.toISOString(), slut)
    const urls = fetchMock.mock.calls.map(c => String(c[0]))
    expect(urls.some(u => u.includes('/v1/forecast'))).toBe(false)
    expect(urls.some(u => u.includes('/station/2/'))).toBe(false)
    expect(v.wind?.speedMs).toBe(5)
    expect(v.wind?.gustMaxMs).toBe(9.5)
    expect(Math.round(v.wind!.directionDeg) % 360).toBe(0)
    expect(v.hourly).toHaveLength(2)
    expect(v.windKalla).toMatchObject({ typ: 'smhi', station: 'Skarpö A' })
    expect(v.source).toBe('smhi')
  })

  it('tar byvinden från Open-Meteo när stationen inte mäter byvind', async () => {
    const start = new Date(Date.now() - 3 * DAG)
    start.setUTCMinutes(10, 0, 0)
    const h0 = start.getTime() - 10 * 60 * 1000
    const slut = new Date(h0 + 40 * 60 * 1000).toISOString()
    const serie = (v: string) => JSON.stringify({ value: [{ date: h0, value: v, quality: 'G' }] })
    const t = new Date(h0).toISOString().slice(0, 13) + ':00'
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/parameter/4.json')) {
        return new Response(JSON.stringify({ station: [
          { id: 97200, name: 'Stockholm-Bromma Flygplats', latitude: 59.3537, longitude: 17.9513, active: true },
        ] }))
      }
      if (url.includes('/parameter/4/station/97200/')) return new Response(serie('1.0'))
      if (url.includes('/parameter/3/station/97200/')) return new Response(serie('360'))
      if (url.includes('/parameter/21/station/97200/')) return new Response('', { status: 404 })
      if (url.includes('/v1/forecast')) {
        return new Response(JSON.stringify({ hourly: { time: [t], wind_speed_10m: [2.1], wind_direction_10m: [44], wind_gusts_10m: [3.6] } }))
      }
      return new Response(JSON.stringify({ hourly: { time: [], wave_height: [] } }))
    })
    vi.stubGlobal('fetch', fetchMock)
    const v = await getTripWeather(59.329, 18.0775, start.toISOString(), slut)
    expect(v.wind?.speedMs).toBe(1)
    expect(v.wind?.directionDeg).toBeCloseTo(0, 5)
    expect(v.wind?.gustMaxMs).toBe(3.6)
    expect(v.windKalla).toMatchObject({ typ: 'smhi', station: 'Stockholm-Bromma Flygplats' })
    expect(v.byvindKalla).toBe('open-meteo')
  })

  it('tar timmen närmast turens mitt när turen inte rymmer en hel timme', async () => {
    const dag = new Date(Date.now() - 4 * DAG).toISOString().slice(0, 10)
    const tider = Array.from({ length: 24 }, (_, i) => `${dag}T${String(i).padStart(2, '0')}:00`)
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('smhi.se')) return new Response('', { status: 503 })
      if (url.includes('/v1/forecast')) {
        return new Response(JSON.stringify({ hourly: {
          time: tider,
          wind_speed_10m: tider.map((_, i) => i),
          wind_direction_10m: tider.map(() => 90),
          wind_gusts_10m: tider.map(() => null),
        } }))
      }
      return new Response(JSON.stringify({ hourly: { time: tider, wave_height: tider.map((_, i) => i / 10) } }))
    })
    vi.stubGlobal('fetch', fetchMock)
    const v = await getTripWeather(59.3, 18.1, `${dag}T14:06:00Z`, `${dag}T14:42:00Z`)
    // Mitten är 14:24, så kl 14 ska väljas, inte kl 12 som förut.
    expect(v.wind?.speedMs).toBe(14)
    expect(v.wave?.heightM).toBeCloseTo(1.4, 5)
    expect(v.byvindKalla).toBeNull()
  })

  it('frågar inte Open-Meteo alls för en tur äldre än 92 dagar', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const v = await getTripWeather(58, 11.5, new Date(Date.now() - 200 * DAG).toISOString(), null)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(v.source).toBe('empty')
  })
})
