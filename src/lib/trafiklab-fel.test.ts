/**
 * Felklassning och kvotbesparing i trafiklab.ts. Inga nätanrop: fetch stubbas.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

type Svar = { status?: number; body: unknown; raText?: boolean } | Error

function stubba(svar: (url: URL) => Svar) {
  const anrop: URL[] = []
  const fn = vi.fn(async (input: unknown) => {
    const url = new URL(String(input))
    anrop.push(url)
    const s = svar(url)
    if (s instanceof Error) throw s
    const kropp = s.raText ? String(s.body) : JSON.stringify(s.body)
    return new Response(kropp, { status: s.status ?? 200 })
  })
  vi.stubGlobal('fetch', fn)
  return { anrop, fn }
}

async function ladda(nyckel = 'testnyckel') {
  vi.resetModules()
  vi.stubEnv('TRAFIKLAB_RESROBOT_KEY', nyckel)
  return import('./trafiklab')
}

const FRAN = { date: '2026-12-23', time: '12:00' }

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('fetchTripsResult felklassning', () => {
  it('API_QUOTA med HTTP 400 blir kvot, inte api_fel', async () => {
    stubba(() => ({ status: 400, body: { errorCode: 'API_QUOTA' } }))
    const { fetchTripsResult } = await ladda()
    expect(await fetchTripsResult('740020691', '740098471', 4, FRAN)).toEqual({
      trips: [], fel: 'kvot', errorCode: 'API_QUOTA',
    })
  })

  it('429 utan kropp blir kvot', async () => {
    stubba(() => ({ status: 429, body: '', raText: true }))
    const { fetchTripsResult } = await ladda()
    expect(await fetchTripsResult('740020691', '740098471', 4, FRAN)).toMatchObject({ fel: 'kvot' })
  })

  it('API_TOO_MANY_REQUESTS blir kvot', async () => {
    stubba(() => ({ status: 429, body: { errorCode: 'API_TOO_MANY_REQUESTS' } }))
    const { fetchTripsResult } = await ladda()
    expect(await fetchTripsResult('740020691', '740098471', 4, FRAN)).toMatchObject({
      fel: 'kvot', errorCode: 'API_TOO_MANY_REQUESTS',
    })
  })

  it('401 blir api_fel, inte kvot', async () => {
    stubba(() => ({ status: 401, body: { errorCode: 'API_AUTH' } }))
    const { fetchTripsResult } = await ladda()
    expect(await fetchTripsResult('740020691', '740098471', 4, FRAN)).toEqual({
      trips: [], fel: 'api_fel', errorCode: 'API_AUTH',
    })
  })

  it('403 API_AUTH blir api_fel', async () => {
    stubba(() => ({ status: 403, body: { errorCode: 'API_AUTH' } }))
    const { fetchTripsResult } = await ladda()
    expect(await fetchTripsResult('740020691', '740098471', 4, FRAN)).toMatchObject({ fel: 'api_fel' })
  })
})

describe('kvotspärr och delade anrop', () => {
  it('efter API_QUOTA frågas ResRobot inte igen förrän spärren släppt', async () => {
    const f = stubba(() => ({ status: 400, body: { errorCode: 'API_QUOTA' } }))
    const { fetchTripsResult } = await ladda()
    await fetchTripsResult('740020691', '740098471', 4, FRAN)
    const andra = await fetchTripsResult('740000001', '740000002', 4, FRAN)
    expect(andra.fel).toBe('kvot')
    expect(f.anrop).toHaveLength(1)
  })

  it('identiska samtidiga frågor delar ett ResRobot-anrop', async () => {
    let slapp: () => void = () => {}
    const vantan = new Promise<void>(r => { slapp = r })
    const anrop: URL[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: unknown) => {
      anrop.push(new URL(String(input)))
      await vantan
      return new Response(JSON.stringify({ Trip: [] }), { status: 200 })
    }))
    const { fetchTripsResult } = await ladda()
    const a = fetchTripsResult('740020691', '740098471', 4, FRAN)
    const b = fetchTripsResult('740020691', '740098471', 4, FRAN)
    slapp()
    await Promise.all([a, b])
    expect(anrop).toHaveLength(1)
  })

  it('sista båten hoppar över förmiddagssökningen när kvoten redan är slut', async () => {
    const f = stubba(() => ({ status: 400, body: { errorCode: 'API_QUOTA' } }))
    const { fetchLastTripOfDayMedFel } = await ladda()
    const svar = await fetchLastTripOfDayMedFel('740020694', '740020691', '2026-12-23', 'start')
    expect(svar).toEqual({ trip: null, fel: 'kvot' })
    // Första vågen är 14:00 och 19:00, vardera med och utan färjefilter = 4.
    // Spärren gör att de fyra kan bli färre än 4 om de inte hinner starta,
    // men förmiddagens två extra anrop ska aldrig gå iväg.
    expect(f.anrop.length).toBeGreaterThan(0)
    expect(f.anrop.length).toBeLessThanOrEqual(4)
    expect(f.anrop.every(u => u.searchParams.get('time') !== '09:00')).toBe(true)
  })
})

describe('återanvändning av svar (kvoten 2026-12-23)', () => {
  afterEach(() => { vi.useRealTimers() })

  const farja = {
    Trip: [{
      duration: 'PT1H',
      LegList: { Leg: [{
        type: 'JNY',
        Origin: { name: 'A', date: '2026-12-23', time: '19:30:00' },
        Destination: { name: 'B', date: '2026-12-23', time: '20:30:00' },
        Product: [{ catCode: '8', cls: '256', catOutL: 'Färja', num: '1' }],
      }] },
    }],
  }

  it('sista båten: en timmes hämtning varje minut ger sex omgångar anrop (var elva)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-23T12:00:00Z'))
    const f = stubba(() => ({ body: farja }))
    const { fetchLastTripOfDayMedFel } = await ladda()
    for (let min = 0; min <= 60; min++) {
      vi.setSystemTime(new Date(Date.UTC(2026, 11, 23, 12, min)))
      const svar = await fetchLastTripOfDayMedFel('1', '2', '2026-12-23', 'start')
      expect(svar.trip?.startTime).toBe('19:30')
    }
    expect(f.anrop).toHaveLength(24) // 4 frågor, minut 0, 11, 22, 33, 44 och 55
  })

  it('en ny dag ger alltid nya frågor, aldrig gårdagens svar', async () => {
    const f = stubba(() => ({ body: farja }))
    const { fetchLastTripOfDayMedFel } = await ladda()
    await fetchLastTripOfDayMedFel('1', '2', '2026-12-23', 'start')
    const nasta = await fetchLastTripOfDayMedFel('1', '2', '2026-12-24', 'start')
    expect(nasta.trip).toBeNull()
    expect(f.anrop.some(u => u.searchParams.get('date') === '2026-12-24')).toBe(true)
  })

  it('olika startpunkter delar inte cache: Stavsnäs får inte Strömkajens svar', async () => {
    const f = stubba(() => ({ body: { Trip: [] } }))
    const { fetchTripsResult } = await ladda()
    await fetchTripsResult('740020691', '740020694', 4, FRAN)
    await fetchTripsResult('740001312', '740020694', 4, FRAN)
    await fetchTripsResult('740020691', '740020694', 4, FRAN)
    expect(f.anrop.map(u => u.searchParams.get('originId'))).toEqual(['740020691', '740001312'])
  })

  it('avgångar från nu frågas på nytt när klockslaget byts, och cachetiderna skickas med', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-23T12:00:00Z'))
    const f = stubba(() => ({ body: { Trip: [] } }))
    const { fetchTripsResult, CACHE_IDAG_S, CACHE_ANNAN_DAG_S } = await ladda()
    await fetchTripsResult('1', '2')
    vi.setSystemTime(new Date('2026-12-23T12:06:00Z'))
    await fetchTripsResult('1', '2')
    await fetchTripsResult('1', '2', 4, { date: '2026-12-24', time: '06:00' })
    expect(f.anrop.map(u => u.searchParams.get('time'))).toEqual(['13:00', '13:05', '06:00'])
    const tider = (f.fn.mock.calls as unknown as [string, { next: { revalidate: number } }][]).map(c => c[1].next.revalidate)
    expect(tider).toEqual([CACHE_IDAG_S, CACHE_IDAG_S, CACHE_ANNAN_DAG_S])
  })
})
