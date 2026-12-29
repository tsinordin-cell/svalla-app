import { beforeEach, describe, expect, it, vi } from 'vitest'
import { STAVSNAS_ID, STROMKAJEN_ID } from './transit-stops'
import { getIslandTransit } from './transit-stops'

const fetchTripsResult = vi.hoisted(() => vi.fn())
const fetchLastTripOfDay = vi.hoisted(() => vi.fn())
const fetchBatarTill = vi.hoisted(() => vi.fn())
const fetchSistaResan = vi.hoisted(() => vi.fn())
const resaViaBrygga = vi.hoisted(() => vi.fn())

vi.mock('./trafiklab', () => ({
  fetchTripsResult: (...a: unknown[]) => fetchTripsResult(...a),
  fetchLastTripOfDay: (...a: unknown[]) => fetchLastTripOfDay(...a),
  fetchBatarTill: (...a: unknown[]) => fetchBatarTill(...a),
  fetchSistaResan: (...a: unknown[]) => fetchSistaResan(...a),
  resaViaBrygga: (...a: unknown[]) => resaViaBrygga(...a),
  nuIStockholm: () => ({ date: '2026-12-28', time: '12:00' }),
}))

import { hamtaResa } from './kollektivResaServer'

beforeEach(() => {
  fetchTripsResult.mockReset().mockResolvedValue({
    trips: [{ startDate: '2026-12-28', startTime: '08:00', endTime: '09:00', legs: [{ catCode: '8' }] }],
    fel: null,
  })
  fetchLastTripOfDay.mockReset().mockResolvedValue({ startDate: '2026-12-28', startTime: '16:00', endTime: '17:00', legs: [{ fromTime: '16:00', catCode: '8' }] })
  fetchBatarTill.mockReset().mockResolvedValue([])
  fetchSistaResan.mockReset().mockResolvedValue(null)
  resaViaBrygga.mockReset().mockResolvedValue({ trips: [], hem: null })
})

describe('hamtaResa ursprung', () => {
  it('utan ursprung använder öns vanliga startpunkt', async () => {
    const cfg = getIslandTransit('sandhamn')!
    const svar = await hamtaResa('sandhamn', cfg, '2026-12-28', null)
    expect(fetchTripsResult.mock.calls[0]![0]).toBe(STROMKAJEN_ID)
    expect(fetchLastTripOfDay.mock.calls[0]![1]).toBe(STROMKAJEN_ID)
    expect(svar.originName).toBe('Stockholm Strömkajen')
  })

  it('valt ursprung styr både resan dit och sista båten hem', async () => {
    const cfg = getIslandTransit('sandhamn')!
    const svar = await hamtaResa('sandhamn', cfg, '2026-12-28', null, {
      stopId: STAVSNAS_ID, stopName: 'Stavsnäs vinterhamn',
    })
    expect(fetchTripsResult.mock.calls[0]![0]).toBe(STAVSNAS_ID)
    expect(fetchLastTripOfDay.mock.calls[0]![0]).toBe(cfg.destStopId)
    expect(fetchLastTripOfDay.mock.calls[0]![1]).toBe(STAVSNAS_ID)
    expect(svar.originName).toBe('Stavsnäs vinterhamn')
  })
})
