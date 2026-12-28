/**
 * Origin-hantering i transit-API:erna (2026-12-28). Inga ResRobot-anrop:
 * hamtaResa och trafiklab stubbas.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { STAVSNAS_ID, STROMKAJEN_ID } from '@/lib/transit-stops'

const hamtaResa = vi.hoisted(() => vi.fn())
const fetchTripsResult = vi.hoisted(() => vi.fn())
const fetchLastTripOfDayMedFel = vi.hoisted(() => vi.fn())

vi.mock('@/lib/rateLimit', () => ({ checkRateLimit: async () => true }))
vi.mock('@/lib/kollektivResaServer', () => ({ hamtaResa: (...a: unknown[]) => hamtaResa(...a) }))
vi.mock('@/lib/trafiklab', async (orig) => {
  const actual = await orig<typeof import('@/lib/trafiklab')>()
  return {
    ...actual,
    fetchTripsResult: (...a: unknown[]) => fetchTripsResult(...a),
    fetchLastTripOfDayMedFel: (...a: unknown[]) => fetchLastTripOfDayMedFel(...a),
  }
})

import { GET as resaGET } from './resa/route'
import { GET as departuresGET } from './departures/route'
import { GET as lastGET } from './last-departure/route'

const resaSvar = {
  slug: 'grinda', destName: 'Grinda Södra brygga', originName: 'Stavsnäs vinterhamn',
  fran: 'hamn', trips: [], hem: null, fel: null,
}

beforeEach(() => {
  hamtaResa.mockReset().mockResolvedValue(resaSvar)
  fetchTripsResult.mockReset().mockResolvedValue({ trips: [], fel: null, errorCode: null })
  fetchLastTripOfDayMedFel.mockReset().mockResolvedValue({ trip: null, fel: null })
})

describe('/api/transit/resa origin', () => {
  it('utan fran räknar från öns vanliga startpunkt', async () => {
    const svar = await resaGET(new NextRequest('https://svalla.se/api/transit/resa?dest=grinda'))
    expect(svar.status).toBe(200)
    expect(hamtaResa).toHaveBeenCalledTimes(1)
    expect(hamtaResa.mock.calls[0]![4]).toBeNull()
  })

  it('fran=stavsnas skickar Stavsnäs vinterhamn som ursprung', async () => {
    await resaGET(new NextRequest('https://svalla.se/api/transit/resa?dest=sandhamn&fran=stavsnas'))
    expect(hamtaResa.mock.calls[0]![4]).toEqual({ stopId: STAVSNAS_ID, stopName: 'Stavsnäs vinterhamn' })
  })

  it('okänd fran ger 400 och frågar inte Trafiklab', async () => {
    const svar = await resaGET(new NextRequest('https://svalla.se/api/transit/resa?dest=grinda&fran=hittepa'))
    expect(svar.status).toBe(400)
    expect(await svar.json()).toEqual({ error: 'invalid_origin' })
    expect(hamtaResa).not.toHaveBeenCalled()
  })

  it('rått stop-id godtas inte som fran', async () => {
    const svar = await resaGET(new NextRequest(`https://svalla.se/api/transit/resa?dest=grinda&fran=${STROMKAJEN_ID}`))
    expect(svar.status).toBe(400)
    expect(hamtaResa).not.toHaveBeenCalled()
  })
})

describe('/api/transit/departures origin', () => {
  it('utan fran söker från Strömkajen till Grinda', async () => {
    const svar = await departuresGET(new NextRequest('https://svalla.se/api/transit/departures?dest=grinda'))
    expect(svar.status).toBe(200)
    expect(fetchTripsResult.mock.calls[0]![0]).toBe(STROMKAJEN_ID)
    expect((await svar.json()).originName).toBe('Stockholm Strömkajen')
  })

  it('fran=slussen söker från Slussen bussterminal', async () => {
    const svar = await departuresGET(new NextRequest('https://svalla.se/api/transit/departures?dest=sandhamn&fran=slussen'))
    expect(fetchTripsResult.mock.calls[0]![0]).toBe('740078987')
    expect((await svar.json()).originName).toBe('Slussen')
  })

  it('okänd fran ger 400 utan ResRobot-anrop', async () => {
    const svar = await departuresGET(new NextRequest('https://svalla.se/api/transit/departures?dest=grinda&fran=oslo'))
    expect(svar.status).toBe(400)
    expect(fetchTripsResult).not.toHaveBeenCalled()
  })
})

describe('/api/transit/last-departure origin', () => {
  it('fran=stavsnas vänder hemresan till Stavsnäs', async () => {
    const svar = await lastGET(new NextRequest('https://svalla.se/api/transit/last-departure?dest=sandhamn&fran=stavsnas'))
    expect(svar.status).toBe(200)
    expect(fetchLastTripOfDayMedFel.mock.calls[0]![0]).toBe(STAVSNAS_ID)
    expect(fetchLastTripOfDayMedFel.mock.calls[1]![1]).toBe(STAVSNAS_ID)
    expect((await svar.json()).originName).toBe('Stavsnäs vinterhamn')
  })

  it('position godtas inte på last-departure', async () => {
    const svar = await lastGET(new NextRequest('https://svalla.se/api/transit/last-departure?dest=grinda&fran=position'))
    expect(svar.status).toBe(400)
    expect(fetchLastTripOfDayMedFel).not.toHaveBeenCalled()
  })
})
