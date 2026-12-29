import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { antalPlatser, platsnamn } from './platsnamn'
import { computeUnlocked } from './achievements'

const tur = (location_name: string | null) => ({ location_name, created_at: '2026-10-01T10:00:00Z' })

describe('platsnamn', () => {
  it('tar bort län och land, men rör inte andra namn', () => {
    expect(platsnamn('Sandhamn, Stockholms län, Sverige')).toBe('Sandhamn')
    expect(platsnamn('Käringön, Sverige')).toBe('Käringön')
    expect(platsnamn('Käringön, Västra Götalands län')).toBe('Käringön')
    expect(platsnamn('Storholmen, Vaxholm')).toBe('Storholmen, Vaxholm')
    expect(platsnamn('  Utö ')).toBe('Utö')
    expect(platsnamn(null)).toBe('')
  })
  it('Sandhamn är en plats', () => {
    expect(antalPlatser([tur('Sandhamn'), tur('Sandhamn, Stockholms län, Sverige'), tur('sandhamn '), tur(null), tur(''), tur('Utö')])).toBe(2)
  })
  it('olika platser med samma början slås inte ihop', () => {
    expect(antalPlatser([tur('Storholmen, Vaxholm'), tur('Storholmen, Norrtälje')])).toBe(2)
  })
  it('märket Kartläggaren kräver fem riktiga platser', () => {
    const fyra = ['Sandhamn', 'Sandhamn, Stockholms län, Sverige', 'Utö', 'Grinda', 'Möja'].map(tur)
    expect(computeUnlocked(fyra).some(a => a.id === 'explorer')).toBe(false)
    expect(computeUnlocked([...fyra, tur('Finnhamn')]).some(a => a.id === 'explorer')).toBe(true)
  })
  it('ingen fil räknar platser på egen hand', () => {
    const src = join(__dirname, '..')
    const egna = (readdirSync(src, { recursive: true }) as string[])
      .filter(f => /\.tsx?$/.test(f) && !f.includes('.test.'))
      .filter(f => /new Set\([^\n]*=> \w+\.location_name\)/.test(readFileSync(join(src, f), 'utf8')))
    expect(egna).toEqual([])
  })
})
