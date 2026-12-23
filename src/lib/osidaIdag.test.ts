import { describe, it, expect } from 'vitest'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { bryggnamn, delaText, minuterKvar } from './osidaIdag'

describe('ösidans svarsruta', () => {
  it('tar bort kommunen ur bryggnamnet och visar aldrig ett okänt namn', () => {
    expect(bryggnamn('Sandhamn brygga (Värmdö kn)')).toBe('Sandhamn brygga')
    expect(bryggnamn('?')).toBe('')
    expect(bryggnamn(undefined)).toBe('')
  })
  it('räknar i svensk tid, både vinter och sommar', () => {
    expect(minuterKvar('18:30', Date.parse('2026-12-23T17:00:00Z'))).toBe(30)
    expect(minuterKvar('18:30', Date.parse('2026-07-01T17:00:00Z'))).toBe(-30)
  })
  it('ger null för tider som inte går att läsa', () => {
    expect(minuterKvar('', Date.now())).toBeNull()
    expect(minuterKvar('kväll', Date.now())).toBeNull()
  })
  it('delar säsong och restid i kort svar och tillägg', () => {
    expect(delaText('Maj till September (Seglarhotellet: helår)')).toEqual({ kort: 'Maj till september', mer: 'Seglarhotellet: helår' })
    expect(delaText('Året runt. Naturum är stängt.')).toEqual({ kort: 'Året runt', mer: 'Naturum är stängt.' })
    expect(delaText('Året runt (färjan går året om); buss på ön sommartid').mer).toBe('Färjan går året om. Buss på ön sommartid')
    expect(delaText('Båt till Stavsnäs')).toEqual({ kort: 'Båt till Stavsnäs', mer: '' })
    expect(delaText('Båt (sommar) från Furusund')).toEqual({ kort: 'Båt (sommar) från Furusund', mer: '' })
    expect(delaText('')).toEqual({ kort: '', mer: '' })
  })
  it('tappar inget ord på någon ö, även öar som läggs till senare', () => {
    const ord = (s: string) => s.toLowerCase().match(/[a-zåäö0-9]+/g) ?? []
    for (const o of ALL_ISLANDS) for (const t of [o.facts.season ?? '', (o.facts.travel_time ?? '').split(' · ')[0] ?? '']) {
      const d = delaText(t)
      expect(ord(`${d.kort} ${d.mer}`), o.slug).toEqual(ord(t))
      expect(!!d.kort, o.slug).toBe(!!t.trim())
    }
  })
})
