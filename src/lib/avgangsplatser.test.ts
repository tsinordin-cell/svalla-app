import { describe, expect, it } from 'vitest'
import { HALLPLATS_ID } from './ferries'
import { kollektivaMal } from './kollektivaMal'
import {
  AVGANGSPLATSER,
  avgangsplats,
  avgangsplatserForMal,
  grupperadeAvgangsplatser,
  kollektivResaHref,
  tolkaFran,
  ursprungFor,
} from './avgangsplatser'
import {
  ARSTA_BRYGGA_ID,
  ASATTRA_ID,
  CENTRALEN_ID,
  DALARO_ID,
  FURUSUND_ID,
  GOTEBORG_C_ID,
  ISLAND_TRANSIT,
  KARLSKRONA_C_ID,
  NYNASHAMN_ID,
  SALTHOLMEN_ID,
  SLUSSEN_BUSS_ID,
  SOLLENKROKA_BRYGGA_ID,
  STAVSNAS_ID,
  STROMKAJEN_ID,
  VAXHOLM_ID,
} from './transit-stops'

describe('AVGANGSPLATSER', () => {
  it('har de knutpunkter Tom bad om, med låsta stop-id', () => {
    const namn = AVGANGSPLATSER.map(p => p.namn)
    expect(namn).toEqual(expect.arrayContaining([
      'Strömkajen', 'Slussen', 'Stavsnäs vinterhamn', 'Vaxholm',
      'Nynäshamn', 'Årsta brygga', 'Dalarö', 'Sollenkroka brygga',
    ]))
    expect(avgangsplats('stromkajen')?.stopId).toBe(STROMKAJEN_ID)
    expect(avgangsplats('slussen')?.stopId).toBe(SLUSSEN_BUSS_ID)
    expect(avgangsplats('stavsnas')?.stopId).toBe(STAVSNAS_ID)
    expect(avgangsplats('vaxholm')?.stopId).toBe(VAXHOLM_ID)
    expect(avgangsplats('nynashamn')?.stopId).toBe(NYNASHAMN_ID)
    expect(avgangsplats('arsta')?.stopId).toBe(ARSTA_BRYGGA_ID)
    expect(avgangsplats('dalaro')?.stopId).toBe(DALARO_ID)
    expect(avgangsplats('sollenkroka')?.stopId).toBe(SOLLENKROKA_BRYGGA_ID)
    expect(avgangsplats('stockholm-c')?.stopId).toBe(CENTRALEN_ID)
    expect(avgangsplats('asattra')?.stopId).toBe(ASATTRA_ID)
    expect(avgangsplats('furusund')?.stopId).toBe(FURUSUND_ID)
    expect(avgangsplats('saltholmen')?.stopId).toBe(SALTHOLMEN_ID)
    expect(avgangsplats('goteborg-c')?.stopId).toBe(GOTEBORG_C_ID)
    expect(avgangsplats('karlskrona-c')?.stopId).toBe(KARLSKRONA_C_ID)
  })

  it('använder bara id som redan är låsta eller som Slussen-terminalen från stop-lookup', () => {
    expect(ISLAND_TRANSIT.vaxholm?.destStopId).toBe(VAXHOLM_ID)
    expect(ISLAND_TRANSIT.dalaro?.destStopId).toBe(DALARO_ID)
    expect(ISLAND_TRANSIT.ljustero?.destStopId).toBe(ASATTRA_ID)
    expect(ISLAND_TRANSIT.furusund?.destStopId).toBe(FURUSUND_ID)
    expect(HALLPLATS_ID['wxb-uto']?.fran).toBe(ARSTA_BRYGGA_ID)
    expect(HALLPLATS_ID['wxb-moja']?.fran).toBe(SOLLENKROKA_BRYGGA_ID)
    expect(SLUSSEN_BUSS_ID).toBe('740078987')
    expect(AVGANGSPLATSER.every(p => /^7400\d{5}$/.test(p.stopId))).toBe(true)
    expect(new Set(AVGANGSPLATSER.map(p => p.slug)).size).toBe(AVGANGSPLATSER.length)
    expect(new Set(AVGANGSPLATSER.map(p => p.stopId)).size).toBe(AVGANGSPLATSER.length)
  })

  it('synlig text har inga tankstreck', () => {
    for (const p of AVGANGSPLATSER) {
      expect(p.namn).not.toMatch(/[–—]/)
      expect(p.grupp).not.toMatch(/[–—]/)
    }
  })
})

describe('avgangsplatserForMal', () => {
  it('visar Stockholms knutpunkter för Grinda och döljer Saltholmen', () => {
    const grinda = kollektivaMal().find(m => m.slug === 'grinda')!
    const platser = avgangsplatserForMal(grinda)
    expect(platser.map(p => p.slug)).toContain('stavsnas')
    expect(platser.map(p => p.slug)).toContain('slussen')
    expect(platser.map(p => p.slug)).not.toContain('saltholmen')
    expect(platser.map(p => p.slug)).not.toContain('karlskrona-c')
  })

  it('döljer Vaxholm som start när målet är Vaxholm', () => {
    const vaxholm = kollektivaMal().find(m => m.slug === 'vaxholm')!
    expect(avgangsplatserForMal(vaxholm).map(p => p.slug)).not.toContain('vaxholm')
  })

  it('visar Saltholmen och Göteborg C för Brännö', () => {
    const branno = kollektivaMal().find(m => m.slug === 'branno')!
    expect(avgangsplatserForMal(branno).map(p => p.slug)).toEqual(['saltholmen', 'goteborg-c'])
  })

  it('grupperar i samma ordning som listan', () => {
    const grupper = grupperadeAvgangsplatser(null)
    expect(grupper.map(g => g.grupp)).toEqual([
      'Stockholm', 'Värmdö', 'Södra skärgården', 'Norra skärgården', 'Göteborg', 'Blekinge',
    ])
  })
})

describe('tolkaFran och ursprungFor', () => {
  const cfg = { originStopId: STROMKAJEN_ID, originStopName: 'Stockholm Strömkajen' }

  it('tomt och hamn är vanlig startpunkt, position är position', () => {
    expect(tolkaFran(null)).toEqual({ slag: 'hamn' })
    expect(tolkaFran('hamn')).toEqual({ slag: 'hamn' })
    expect(tolkaFran('position')).toEqual({ slag: 'position' })
  })

  it('känd knutpunkt ger dess hållplats, okänd slug är ogiltig', () => {
    const fran = tolkaFran('Stavsnas')
    expect(fran).toMatchObject({ slag: 'plats', plats: { slug: 'stavsnas', stopId: STAVSNAS_ID } })
    expect(tolkaFran('hittepa')).toBe('ogiltig')
    expect(tolkaFran('740001312')).toBe('ogiltig')
    if (fran === 'ogiltig' || fran.slag !== 'plats') throw new Error('stavsnas')
    expect(ursprungFor(cfg, fran)).toEqual({ stopId: STAVSNAS_ID, stopName: 'Stavsnäs vinterhamn' })
    expect(ursprungFor(cfg, { slag: 'hamn' })).toEqual({ stopId: STROMKAJEN_ID, stopName: 'Stockholm Strömkajen' })
  })
})

describe('kollektivResaHref', () => {
  it('behåller vanlig startpunkt utan fran, och lägger knutpunkten i adressen', () => {
    expect(kollektivResaHref({ slug: 'grinda', dag: '2026-12-28', idag: '2026-12-28', fran: 'hamn' }))
      .toBe('/planera/kollektivt?till=grinda')
    expect(kollektivResaHref({ slug: 'grinda', dag: '2026-12-28', idag: '2026-12-28', fran: 'position' }))
      .toBe('/planera/kollektivt?till=grinda&fran=position')
    expect(kollektivResaHref({ slug: 'sandhamn', dag: '2026-12-29', idag: '2026-12-28', fran: 'stavsnas' }))
      .toBe('/planera/kollektivt?till=sandhamn&datum=2026-12-29&fran=stavsnas')
  })
})
