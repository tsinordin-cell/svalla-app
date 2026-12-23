import { describe, expect, it } from 'vitest'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { oppetRad, resRader } from './platsSvar'
import { stockholmManad } from './stockholmManad'

const krog = { tider: 'Öppet juni–augusti.', kontrollerad: '2026-12-09T10:00:00Z', hemsida: 'https://exempel.se' }

describe('platsSvar', () => {
  it('vet vilka månader det är stängt och behåller hela texten', () => {
    const r = oppetRad(krog)!
    expect(r.stangdaManader).toEqual([1, 2, 3, 4, 5, 9, 10, 11, 12])
    expect(oppetRad({ ...krog, tider: 'Måndag–lördag 10–18.' })!.stangdaManader).toEqual([])
    expect(r.varde).toBe('Öppet juni–augusti.')
    expect(r.under).toContain('9 december 2026')
  })
  it('visar aldrig okontrollerade tider', () => {
    const r = oppetRad({ ...krog, kontrollerad: null })!
    expect(JSON.stringify(r)).not.toContain('juni')
    expect(r.lank?.href).toBe('https://exempel.se')
    expect(oppetRad({ ...krog, kontrollerad: null, hemsida: null })).toBeNull()
  })
  it('hittar inte på en resa för en okänd ö', () => {
    expect(resRader(null, '')).toEqual([])
    expect(resRader('finns-inte', 'X')).toEqual([])
  })
  it('ger varje ö med en resväg ett ifyllt besked utan tankstreck', () => {
    for (const o of ALL_ISLANDS) for (const r of resRader(o.slug, o.name)) {
      expect(r.varde.trim(), o.slug).not.toBe('')
      expect(`${r.rubrik} ${r.varde} ${r.under ?? ''}`, o.slug).not.toMatch(/—|undefined|null/)
    }
  })
})

describe('stockholmManad', () => {
  it('byter månad vid svensk midnatt, inte vid UTC', () => {
    expect(stockholmManad(new Date('2027-04-30T21:59:00Z'))).toBe(4)
    expect(stockholmManad(new Date('2027-04-30T22:01:00Z'))).toBe(5)
  })
})
