import { describe, expect, it } from 'vitest'
import { HALLPLATS_ID } from './ferries'
import { kollektivaMal } from './kollektivaMal'
import {
  AVGANGSPLATSER,
  FRAN_POSITION,
  FRAN_RENSA,
  FRAN_SOK_PLATSHALLARE,
  FRAN_TOM_SOK,
  FRAN_VANLIG,
  avgangsplats,
  avgangsplatserForMal,
  filtreraFranLista,
  grupperadeAvgangsplatser,
  kollektivResaHref,
  plattaFranLista,
  tolkaFran,
  ursprungFor,
  vikFranSok,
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

describe('filtreraFranLista', () => {
  const grinda = () => kollektivaMal().find(m => m.slug === 'grinda')!
  const vaxholm = () => kollektivaMal().find(m => m.slug === 'vaxholm')!
  const branno = () => kollektivaMal().find(m => m.slug === 'branno')!

  it('viker skiftläge och diakriter så att ASCII-sökning träffar', () => {
    expect(vikFranSok('  Stavsnäs  ')).toBe('stavsnas')
    expect(vikFranSok('Årsta')).toBe('arsta')
    expect(vikFranSok('Göteborg')).toBe('goteborg')
    expect(vikFranSok('STAVSNAS')).toBe('stavsnas')
  })

  it('visar genvägar överst och grupperade knutpunkter när sökfältet är tomt', () => {
    const lista = filtreraFranLista(grinda(), '', 'Strömkajen (vanlig startpunkt)')
    expect(lista.tom).toBe(false)
    expect(lista.genvagar.map(g => g.namn)).toEqual(['Strömkajen (vanlig startpunkt)', FRAN_POSITION])
    expect(lista.grupper.map(g => g.grupp)).toEqual(['Stockholm', 'Värmdö', 'Södra skärgården', 'Norra skärgården'])
    expect(plattaFranLista(lista).slice(0, 2).map(r => r.varde)).toEqual(['hamn', 'position'])
  })

  it('hittar Stavsnäs vinterhamn på stavsnas, oberoende av skiftläge', () => {
    for (const q of ['stavsnas', 'STAVSNAS', 'Stavsnäs']) {
      const namn = filtreraFranLista(grinda(), q, FRAN_VANLIG).grupper.flatMap(g => g.platser.map(p => p.namn))
      expect(namn).toContain('Stavsnäs vinterhamn')
    }
  })

  it('hittar Årsta brygga på arsta och Göteborg C på goteborg', () => {
    expect(filtreraFranLista(grinda(), 'arsta', FRAN_VANLIG).grupper.flatMap(g => g.platser.map(p => p.namn)))
      .toEqual(['Årsta brygga'])
    expect(filtreraFranLista(null, 'goteborg', FRAN_VANLIG).grupper.flatMap(g => g.platser.map(p => p.namn)))
      .toEqual(expect.arrayContaining(['Göteborg C']))
    expect(filtreraFranLista(null, 'GOTEBORG', FRAN_VANLIG).grupper.flatMap(g => g.platser.map(p => p.slug)))
      .toContain('goteborg-c')
  })

  it('behåller kustfiltret: Grinda ser inte Saltholmen, Brännö ser bara Göteborg', () => {
    const forGrinda = filtreraFranLista(grinda(), '', FRAN_VANLIG).grupper.flatMap(g => g.platser.map(p => p.slug))
    expect(forGrinda).toContain('stavsnas')
    expect(forGrinda).not.toContain('saltholmen')
    expect(forGrinda).not.toContain('karlskrona-c')
    expect(filtreraFranLista(branno(), '', FRAN_VANLIG).grupper.flatMap(g => g.platser.map(p => p.slug)))
      .toEqual(['saltholmen', 'goteborg-c'])
    expect(filtreraFranLista(branno(), 'stavsnas', FRAN_VANLIG).grupper).toEqual([])
  })

  it('döljer vald ös egen brygga även när sökningen träffar namnet', () => {
    expect(filtreraFranLista(vaxholm(), '', FRAN_VANLIG).grupper.flatMap(g => g.platser.map(p => p.slug)))
      .not.toContain('vaxholm')
    expect(filtreraFranLista(vaxholm(), 'vaxholm', 'Vaxholm (vanlig startpunkt)').grupper.flatMap(g => g.platser.map(p => p.slug)))
      .not.toContain('vaxholm')
  })

  it('filtrerar genvägarna på vanlig och dar, och lämnar tom lista när inget matchar', () => {
    expect(filtreraFranLista(grinda(), 'vanlig', FRAN_VANLIG).genvagar.map(g => g.varde)).toEqual(['hamn'])
    expect(filtreraFranLista(grinda(), 'dar', FRAN_VANLIG).genvagar.map(g => g.varde)).toEqual(['position'])
    expect(filtreraFranLista(grinda(), 'xyzzy', FRAN_VANLIG)).toEqual({ genvagar: [], grupper: [], tom: true })
  })

  it('synliga texter i sökningen har inga tankstreck', () => {
    for (const t of [FRAN_VANLIG, FRAN_POSITION, FRAN_SOK_PLATSHALLARE, FRAN_TOM_SOK, FRAN_RENSA]) {
      expect(t).not.toMatch(/[–—]/)
    }
    const lista = filtreraFranLista(grinda(), '', 'Strömkajen (vanlig startpunkt)')
    for (const rad of plattaFranLista(lista)) {
      expect(rad.namn).not.toMatch(/[–—]/)
      if (rad.slag === 'plats') expect(rad.grupp).not.toMatch(/[–—]/)
    }
  })
})
