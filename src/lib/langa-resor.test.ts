import { describe, it, expect } from 'vitest'
import { korta, batenGarEfterMidnatt, MAX_RESTID_MIN } from './langa-resor'

const ben = (fromTime: string, bat = false) => ({ fromTime, bat })
const arBat = (b: { bat: boolean }) => b.bat

describe('korta', () => {
  it('döljer resor över 3 timmar och behåller resten', () => {
    const resor = [
      { durationMin: 67, startTime: '20:45', endTime: '21:52', legs: [] },
      { durationMin: 456, startTime: '23:19', endTime: '06:55', legs: [] },
      { durationMin: MAX_RESTID_MIN, startTime: '10:00', endTime: '13:00', legs: [] },
    ]
    expect(korta(resor).map(r => r.startTime)).toEqual(['20:45', '10:00'])
  })
  it('visar en resa utan känd restid som förut', () => {
    expect(korta([{ durationMin: 0, startTime: '08:00', endTime: '09:00', legs: [] }])).toHaveLength(1)
  })
})

describe('batenGarEfterMidnatt', () => {
  it('Sandhamn sent på kvällen: buss 23:19, båten 06:00 nästa morgon', () => {
    const resa = { durationMin: 456, startTime: '23:19', endTime: '06:55', legs: [ben('23:19'), ben('00:30'), ben('06:00', true)] }
    expect(batenGarEfterMidnatt(resa, arBat)).toBe(true)
  })
  it('lång resa samma dag räknas inte som natt', () => {
    const resa = { durationMin: 240, startTime: '08:00', endTime: '12:00', legs: [ben('08:00'), ben('09:15', true)] }
    expect(batenGarEfterMidnatt(resa, arBat)).toBe(false)
  })
  it('resa utan båt räknas inte som natt', () => {
    const resa = { durationMin: 240, startTime: '23:00', endTime: '03:00', legs: [ben('23:00')] }
    expect(batenGarEfterMidnatt(resa, arBat)).toBe(false)
  })
})
