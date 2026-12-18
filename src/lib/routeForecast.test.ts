import { describe, it, expect } from 'vitest'
import { vindOverDagen, classifyBand } from './routeForecast'

const steg = (iso: string, ms: number | null, grad: number | null, by: number | null = null) =>
  ({ time: iso, data: { wind_speed: ms, wind_from_direction: grad, wind_speed_of_gust: by } }) as never

describe('vindOverDagen', () => {
  const nu = Date.parse('2026-12-10T12:10:00Z')

  it('hoppar över passerade steg och steg utan värden', () => {
    const ut = vindOverDagen([
      steg('2026-12-10T10:00:00Z', 3, 180),
      steg('2026-12-10T12:00:00Z', 4.26, 200, 7),
      steg('2026-12-10T13:00:00Z', null, 210),
      steg('2026-12-10T14:00:00Z', 6, 220),
    ], nu)
    expect(ut.map(u => u.timeIso)).toEqual(['2026-12-10T12:00:00Z', '2026-12-10T14:00:00Z'])
    expect(ut[0]).toEqual({ timeIso: '2026-12-10T12:00:00Z', speedMs: 4.3, gustMs: 7, directionDeg: 200 })
  })

  it('ger tom lista utan serie', () => {
    expect(vindOverDagen(null, nu)).toEqual([])
  })
})

describe('classifyBand', () => {
  it('följer gränserna 4, 8 och 13 m/s', () => {
    expect([3.9, 4, 8, 13].map(classifyBand)).toEqual(['calm', 'moderate', 'fresh', 'strong'])
  })
})
