import { describe, it, expect } from 'vitest'
import { smhiPunktUrl, varde, narmasteSteg, solhojd, arDag, dygnsPrognos, arGammal, hamtaSmhi, type SmhiSteg } from './smhi'
import { smhiSymbol } from './smhiSymbol'

describe('smhiPunktUrl', () => {
  it('bygger SNOW1gv1-adressen med lon före lat och avrundar till 0,01°', () => {
    expect(smhiPunktUrl(59.2812, 18.9234, ['air_temperature', 'wind_speed'], 3)).toBe(
      'https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/18.92/lat/59.28/data.json?parameters=air_temperature,wind_speed&timeseries=3',
    )
  })
})

describe('varde', () => {
  it('tolkar 9999 som saknat värde', () => {
    expect(varde(9999)).toBeNull()
    expect(varde(undefined)).toBeNull()
    expect(varde(0)).toBe(0)
    expect(varde(-2.4)).toBe(-2.4)
  })
})

describe('narmasteSteg', () => {
  const serie: SmhiSteg[] = [
    { time: '2026-12-05T15:00:00Z', data: { air_temperature: 4.5 } },
    { time: '2026-12-05T16:00:00Z', data: { air_temperature: 4.3 } },
    { time: '2026-12-05T17:00:00Z', data: { air_temperature: 4.0 } },
  ]
  it('väljer steget närmast måltiden', () => {
    expect(narmasteSteg(serie, Date.parse('2026-12-05T15:40:00Z'))?.data.air_temperature).toBe(4.3)
    expect(narmasteSteg(serie, Date.parse('2026-12-05T10:00:00Z'))?.data.air_temperature).toBe(4.5)
  })
})

describe('solhojd', () => {
  it('ger dag mitt på dagen och natt mitt i natten i Stockholm', () => {
    expect(arDag(59.33, 18.07, new Date('2026-06-21T10:00:00Z'))).toBe(true)
    expect(arDag(59.33, 18.07, new Date('2026-12-05T22:00:00Z'))).toBe(false)
    // Vintersolståndet: solen står lågt, runt 7 grader vid lunch.
    const h = solhojd(59.33, 18.07, new Date('2026-12-21T10:50:00Z'))
    expect(h).toBeGreaterThan(5)
    expect(h).toBeLessThan(9)
  })
})

describe('smhiSymbol', () => {
  it('täcker alla 27 koder och visar måne bara vid klar natt', () => {
    for (let k = 1; k <= 27; k++) expect(smhiSymbol(k, true).text).not.toBe('Okänt väder')
    expect(smhiSymbol(1, false)).toEqual({ icon: 'moon', text: 'Klar natt' })
    expect(smhiSymbol(6, true)).toEqual({ icon: 'cloud', text: 'Mulet' })
    expect(smhiSymbol(26, true).icon).toBe('snow')
    expect(smhiSymbol(0, true).text).toBe('Okänt väder')
  })
})

describe('dygnsPrognos', () => {
  it('räknar dygnets högsta värden i svensk tid', () => {
    const serie: SmhiSteg[] = [
      // 22:30 UTC den 5:e är 23:30 svensk tid, alltså fortfarande den 5:e.
      { time: '2026-12-05T22:30:00Z', data: { air_temperature: 3, wind_speed: 4, probability_of_precipitation: 10 } },
      // 23:30 UTC är 00:30 den 6:e svensk tid.
      { time: '2026-12-05T23:30:00Z', data: { air_temperature: 1, wind_speed: 6, probability_of_precipitation: 9999 } },
      { time: '2026-12-06T12:00:00Z', data: { air_temperature: 2, wind_speed: 5, probability_of_precipitation: 30 } },
    ]
    expect(dygnsPrognos(serie)).toEqual([
      { datum: '2026-12-05', tempMax: 3, nederbordsrisk: 10, vindMax: 4 },
      { datum: '2026-12-06', tempMax: 2, nederbordsrisk: 30, vindMax: 6 },
    ])
  })
})

describe('gammal prognos ur cachen (2026-12-11)', () => {
  const nu = Date.parse('2026-12-11T16:10:00Z')
  const steg = (t: string): SmhiSteg => ({ time: t, data: { wind_speed: 5 } })

  it('arGammal: färsk serie börjar på innevarande timme', () => {
    expect(arGammal([steg('2026-12-11T16:00:00Z')], nu)).toBe(false)
    expect(arGammal([steg('2026-12-11T14:00:00Z')], nu)).toBe(false)
  })
  it('arGammal: serie från i går räknas som gammal', () => {
    expect(arGammal([steg('2026-12-10T21:00:00Z')], nu)).toBe(true)
    expect(arGammal([{ time: 'x', data: {} }], nu)).toBe(true)
  })

  it('hamtaSmhi hämtar en gång till utan cache när svaret är gammalt', async () => {
    const gammal = { timeSeries: [steg('2020-01-01T00:00:00Z')] }
    const farsk = { timeSeries: [steg(new Date().toISOString())] }
    const anrop: Array<RequestInit | undefined> = []
    const orig = globalThis.fetch
    globalThis.fetch = (async (_u: unknown, init?: RequestInit) => {
      anrop.push(init)
      return new Response(JSON.stringify(anrop.length === 1 ? gammal : farsk))
    }) as typeof fetch
    try {
      const s = await hamtaSmhi(59.3, 18.2, ['wind_speed'], { revalidate: 1800, tidssteg: 13 })
      expect(s?.[0]?.time).toBe(farsk.timeSeries[0]!.time)
      expect(anrop).toHaveLength(2)
      expect(anrop[1]?.cache).toBe('no-store')
    } finally {
      globalThis.fetch = orig
    }
  })

  it('hamtaSmhi visar hellre inget än en gammal prognos', async () => {
    const orig = globalThis.fetch
    globalThis.fetch = (async () => new Response(JSON.stringify({ timeSeries: [steg('2020-01-01T00:00:00Z')] }))) as typeof fetch
    try {
      expect(await hamtaSmhi(59.3, 18.2, ['wind_speed'], { revalidate: 1800 })).toBeNull()
    } finally {
      globalThis.fetch = orig
    }
  })
})
