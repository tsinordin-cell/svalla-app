import { describe, it, expect } from 'vitest'
import { utanLangVantan, langstaVantan, batenGarEfterMidnatt, MAX_VANTAN_MIN } from './langa-resor'

const ben = (fromTime: string, toTime: string, bat = false) => ({ fromTime, toTime, bat })
const arBat = (b: { bat: boolean }) => b.bat

// Sandhamn 29 nov kväll: buss till Stavsnäs, väntan över natten, båten på morgonen.
const nattresa = {
  durationMin: 456, startTime: '23:19', endTime: '06:55',
  legs: [ben('23:19', '23:50'), ben('00:05', '00:40'), ben('06:15', '06:55', true)],
}

describe('utanLangVantan', () => {
  it('döljer en resa med väntan över natten', () => {
    expect(langstaVantan(nattresa)).toBe(335)
    expect(utanLangVantan([nattresa])).toHaveLength(0)
  })
  it('behåller en lång direktbåt utan byte (Sandhamn linje 15, 4 h 55 min)', () => {
    const direkt = { durationMin: 295, startTime: '09:00', endTime: '13:55', legs: [ben('09:00', '13:55', true)] }
    expect(utanLangVantan([direkt])).toHaveLength(1)
  })
  it('behåller en resa med väntan på exakt 2 timmar och döljer 2 h 1 min', () => {
    const exakt = { durationMin: 200, startTime: '08:00', endTime: '11:20', legs: [ben('08:00', '08:30'), ben('10:30', '11:20', true)] }
    const over = { ...exakt, legs: [ben('08:00', '08:30'), ben('10:31', '11:20', true)] }
    expect(langstaVantan(exakt)).toBe(MAX_VANTAN_MIN)
    expect(utanLangVantan([exakt, over])).toEqual([exakt])
  })
  it('kort byte strax före midnatt räknas inte som lång väntan', () => {
    const resa = { durationMin: 60, startTime: '23:30', endTime: '00:30', legs: [ben('23:30', '23:55'), ben('00:05', '00:30', true)] }
    expect(langstaVantan(resa)).toBe(10)
    expect(utanLangVantan([resa])).toHaveLength(1)
  })
  it('visar en resa med okända tider som förut', () => {
    const resa = { durationMin: 0, startTime: '08:00', endTime: '09:00', legs: [{ fromTime: '08:00', bat: true }, { fromTime: '', bat: false }] }
    expect(utanLangVantan([resa])).toHaveLength(1)
  })
  it('saknad reslista eller en resa utan ben kraschar inte', () => {
    const utanBen = { durationMin: 30, startTime: '08:00', endTime: '08:30', legs: undefined as unknown as typeof nattresa.legs }
    expect(langstaVantan(utanBen)).toBe(0)
    expect(batenGarEfterMidnatt(utanBen, arBat)).toBe(false)
    expect(utanLangVantan(undefined)).toEqual([])
    expect(utanLangVantan(null)).toEqual([])
    expect(utanLangVantan([utanBen, nattresa])).toEqual([])
  })
})

describe('batenGarEfterMidnatt', () => {
  it('Sandhamn sent på kvällen: båten går 06:15 nästa morgon', () => {
    expect(batenGarEfterMidnatt(nattresa, arBat)).toBe(true)
  })
  it('lång resa samma dag räknas inte som natt', () => {
    const resa = { durationMin: 240, startTime: '08:00', endTime: '12:00', legs: [ben('08:00', '09:00'), ben('09:15', '12:00', true)] }
    expect(batenGarEfterMidnatt(resa, arBat)).toBe(false)
  })
  it('resa utan båt räknas inte som natt', () => {
    const resa = { durationMin: 240, startTime: '23:00', endTime: '03:00', legs: [ben('23:00', '03:00')] }
    expect(batenGarEfterMidnatt(resa, arBat)).toBe(false)
  })
})
