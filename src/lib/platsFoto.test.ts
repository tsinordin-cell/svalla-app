import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { giltigtFotoNamn, lasFotoNamn } from './platsFoto'

const GILTIGT = 'places/ChIJrTLr-GyuEmsRBfy61i59si0/photos/AelY_Cu123-ref'

describe('giltigtFotoNamn', () => {
  it('godtar places/{id}/photos/{ref}', () => {
    expect(giltigtFotoNamn(GILTIGT)).toBe(true)
  })

  it('avvisar traversal, query och extra sökväg', () => {
    expect(giltigtFotoNamn('places/../photos/x')).toBe(false)
    expect(giltigtFotoNamn('places/abc/photos/../../v1/places')).toBe(false)
    expect(giltigtFotoNamn('places/abc/photos/xyz?key=stulen')).toBe(false)
    expect(giltigtFotoNamn('places/abc/photos/xyz&maxWidthPx=1')).toBe(false)
    expect(giltigtFotoNamn('places/abc/photos/xyz/media')).toBe(false)
    expect(giltigtFotoNamn('places/abc/photos/xyz#fragment')).toBe(false)
    expect(giltigtFotoNamn('places/abc\\/photos/xyz')).toBe(false)
    expect(giltigtFotoNamn('places/abc/photos/xy z')).toBe(false)
    expect(giltigtFotoNamn('places/abc/photos/xyz\n')).toBe(false)
    expect(giltigtFotoNamn('Places/abc/photos/xyz')).toBe(false)
    expect(giltigtFotoNamn('places/abc')).toBe(false)
    expect(giltigtFotoNamn('')).toBe(false)
  })
})

describe('lasFotoNamn', () => {
  it('avkodar base64url till ett giltigt namn', () => {
    const ref = Buffer.from(GILTIGT, 'utf8').toString('base64url')
    expect(ref.includes('/')).toBe(false)
    expect(lasFotoNamn(ref)).toBe(GILTIGT)
  })

  it('godtar ett redan avkodat giltigt namn', () => {
    expect(lasFotoNamn(GILTIGT)).toBe(GILTIGT)
  })

  it('fotoproxyn använder kontrollen innan namnet klistras in i URL:en', () => {
    const kod = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../app/api/places/photo/[ref]/route.ts'), 'utf8')
    const anvandning = kod.indexOf('lasFotoNamn(ref)')
    const url = kod.indexOf('places.googleapis.com/v1/${photoName}')
    expect(anvandning).toBeGreaterThan(-1)
    expect(url).toBeGreaterThan(anvandning)
    expect(kod).not.toContain(".startsWith('places/')")
  })

  it('avvisar base64url som avkodas till traversal eller query', () => {
    for (const namn of [
      'places/../../v1/places/abc',
      'places/abc/photos/xyz?x=1',
      'places/abc/photos/xyz/../../../etc',
      'https://evil.example/photo',
    ]) {
      expect(lasFotoNamn(Buffer.from(namn, 'utf8').toString('base64url')), namn).toBeNull()
    }
  })
})
