import { describe, it, expect, vi, afterEach } from 'vitest'
import { sparaBattyp, sparadBattyp, tolkaBattyp } from './egenBattyp'

describe('tolkaBattyp', () => {
  it('ger den sparade båttypen när den är en av de tre', () => {
    expect(tolkaBattyp('segel')).toBe('segel')
    expect(tolkaBattyp('motor')).toBe('motor')
    expect(tolkaBattyp('kajak')).toBe('kajak')
  })

  it('ger segelbåt för allt annat, också när inget är sparat', () => {
    expect(tolkaBattyp(null)).toBe('segel')
    expect(tolkaBattyp('')).toBe('segel')
    expect(tolkaBattyp('Motor')).toBe('segel')
    expect(tolkaBattyp('{"profil":"motor"}')).toBe('segel')
  })
})

describe('sparaBattyp och sparadBattyp', () => {
  afterEach(() => { vi.unstubAllGlobals() })

  /** Ett låtsasfönster med ett lager som går att stänga av. */
  function fonster() {
    const lager = new Map<string, string>()
    const lage = { trasigt: false }
    vi.stubGlobal('window', { localStorage: {
      getItem: (k: string) => { if (lage.trasigt) throw new Error('avstängt'); return lager.get(k) ?? null },
      setItem: (k: string, v: string) => { if (lage.trasigt) throw new Error('avstängt'); lager.set(k, v) },
    } })
    return { lager, lage }
  }

  it('sparar och läser båttypen', () => {
    const { lager } = fonster()
    sparaBattyp('motor')
    expect(lager.get('svalla:battyp:v1')).toBe('motor')
    expect(sparadBattyp()).toBe('motor')
    sparaBattyp('segel')
  })

  it('valet gäller också när det inte går att spara', () => {
    const { lage } = fonster()
    lage.trasigt = true
    sparaBattyp('motor')
    expect(sparadBattyp()).toBe('motor')
    lage.trasigt = false
    sparaBattyp('segel')
  })

  it('ett val som inte gick att spara ligger inte kvar över ett senare som gick', () => {
    // Granskning 2026-12-30: lagret kastade en gång (motorbåt), sedan valdes
    // segelbåt och sparades, men sidan stod kvar på motorbåt.
    const { lager, lage } = fonster()
    lage.trasigt = true
    sparaBattyp('motor')
    lage.trasigt = false
    sparaBattyp('segel')
    expect(lager.get('svalla:battyp:v1')).toBe('segel')
    expect(sparadBattyp()).toBe('segel')
  })
})
