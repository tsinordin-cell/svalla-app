import { describe, expect, it } from 'vitest'
import { FORVALD_PLATS, byggKontext, dynamiskaVariabler, tidText, tidsfonsterFranTimme, tomtVader } from './kontext'
import { kategoriFranTyp, tolkaFraga } from './fraga'
import { rankaPlatser, tillGastPlats } from './ranka'
import { byggRutt } from './rutt'
import { byggSvar } from './svar'
import { skyddstextFranBeskrivning } from './skydd'
import { lasFragaText, lasKoordinat, lasManuellVind, lasOSlug } from './validera'
import type { PlatsRad } from './typer'

const kontext = byggKontext({
  lat: FORVALD_PLATS.lat,
  lng: FORVALD_PLATS.lng,
  platsEtikett: FORVALD_PLATS.namn,
  gpsKalla: 'forval',
  vader: {
    kalla: 'smhi',
    tempC: 4,
    vindMs: 6.2,
    vindFranGrader: 225,
    vindFranText: 'SV',
    symbolText: 'Klart',
  },
  nu: new Date('2026-07-15T10:00:00Z'),
})

function rad(partial: Partial<PlatsRad> & { id: string; name: string; latitude: number; longitude: number }): PlatsRad {
  return {
    opening_hours: null,
    description: null,
    island: null,
    image_url: null,
    type: 'restaurant',
    slug: partial.id,
    archipelago_region: 'stockholm',
    categories: null,
    facilities: null,
    seasonality: null,
    website: null,
    endast_medlemmar: false,
    ...partial,
  }
}

describe('gast kontext', () => {
  it('delar in dygnet i svenska fönster', () => {
    expect(tidsfonsterFranTimme(8)).toBe('morgon')
    expect(tidsfonsterFranTimme(12)).toBe('lunch')
    expect(tidsfonsterFranTimme(15)).toBe('eftermiddag')
    expect(tidsfonsterFranTimme(19)).toBe('kvall')
    expect(tidsfonsterFranTimme(2)).toBe('natt')
  })

  it('skriver tid i Europe/Stockholm utan tankstreck', () => {
    const t = tidText(new Date('2026-07-15T10:05:00Z'))
    expect(t).toMatch(/klockan \d{2}\.\d{2}/)
    expect(t).not.toMatch(/[–—]/)
  })

  it('bygger dynamiska variabler utan hemligheter', () => {
    const v = dynamiskaVariabler(kontext)
    expect(v.visitor_place).toBe('Strömkajen, Stockholm')
    expect(v.wind_from_label).toBe('SV')
    expect(JSON.stringify(v)).not.toMatch(/ELEVENLABS|api[_-]?key/i)
  })
})

describe('gast fråga och validering', () => {
  it('tolkar lunch som krog och rutt när flera kategorier nämns', () => {
    expect(tolkaFraga('lunch nära mig').kategorier).toContain('krog')
    expect(tolkaFraga('rutt med fika och bad').lage).toBe('rutt')
    expect(tolkaFraga('nästa båt till Sandhamn').lage).toBe('tidtabell')
  })

  it('tolkar naturhamn som sökning och inte som rutt', () => {
    const nara = tolkaFraga('naturhamn nära mig')
    expect(nara.lage).toBe('sok')
    expect(nara.kategorier).toContain('naturhamn')
    const vilka = tolkaFraga('vilka naturhamnar finns')
    expect(vilka.lage).toBe('sok')
    expect(vilka.kategorier).toContain('naturhamn')
  })

  it('tolkar riktiga ruttfrågor, även fristående tur, som rutt', () => {
    expect(tolkaFraga('tur').lage).toBe('rutt')
    expect(tolkaFraga('en tur med fika').lage).toBe('rutt')
    expect(tolkaFraga('rutt').lage).toBe('rutt')
    expect(tolkaFraga('dagsrutt').lage).toBe('rutt')
    expect(tolkaFraga('runda med bad').lage).toBe('rutt')
  })

  it('tolkar tanka som bränslefråga', () => {
    const fraga = tolkaFraga('var kan jag tanka')
    expect(fraga.lage).toBe('sok')
    expect(fraga.kategorier).toContain('bensin')
  })

  it('avvisar ogiltiga koordinater och tom fråga', () => {
    expect(lasKoordinat(10, 18)).toBeNull()
    expect(lasKoordinat(59.3, 18.1)).toEqual({ lat: 59.3, lng: 18.1 })
    expect(lasFragaText('')).toBeNull()
    expect(lasFragaText('x'.repeat(401))).toBeNull()
    expect(lasManuellVind('SV')).toBe(225)
    expect(lasOSlug('Sandhamn')).toBe('sandhamn')
    expect(lasOSlug('sand hamn')).toBeNull()
  })
})

describe('gast ranking och rutt', () => {
  const rader: PlatsRad[] = [
    rad({ id: 'nara-krog', name: 'Nära krog', latitude: 59.33, longitude: 18.08, type: 'restaurant', opening_hours: '11 till 20' }),
    rad({ id: 'sommarkrog', name: 'Sommarkrogen', latitude: 59.331, longitude: 18.081, type: 'restaurant', seasonality: 'summer_only' }),
    rad({ id: 'fjarran-krog', name: 'Fjärran krog', latitude: 59.50, longitude: 18.50, type: 'restaurant' }),
    rad({ id: 'bad', name: 'Badberget', latitude: 59.34, longitude: 18.10, type: 'beach', description: 'Badplats på klippor.' }),
    rad({ id: 'hamn', name: 'Skyddshamnen', latitude: 59.35, longitude: 18.12, type: 'harbor', description: 'Hamnen är skyddad för alla vindar.' }),
    rad({ id: 'utan-koord', name: 'Trasig', latitude: null as unknown as number, longitude: 18.1, type: 'cafe' }),
  ]

  it('rankar närmaste krog först och hoppar över rader utan koordinater', () => {
    const platser = rankaPlatser(rader, kontext, tolkaFraga('lunch'))
    expect(platser[0]?.namn).toBe('Nära krog')
    expect(platser.every(p => p.lank.startsWith('/upptack/'))).toBe(true)
    expect(tillGastPlats(rader[5]!, kontext)).toBeNull()
  })

  it('lägger sommarstängda krogar längre ner utanför maj till september', () => {
    const vinter = { ...kontext, tidIso: '2026-12-21T14:00:00.000Z', tidsfonster: 'eftermiddag' as const }
    const platser = rankaPlatser(rader, vinter, tolkaFraga('lunch'))
    expect(platser.some(p => p.namn === 'Nära krog')).toBe(true)
    expect(platser.findIndex(p => p.namn === 'Sommarkrogen')).toBeGreaterThan(platser.findIndex(p => p.namn === 'Nära krog'))
  })

  it('tar bara med platser vars beskrivning nämner skydd när frågan gäller lä', () => {
    const platser = rankaPlatser(rader, kontext, tolkaFraga('hamn i lä'))
    expect(platser).toHaveLength(1)
    expect(platser[0]?.skyddstext).toMatch(/skyddad/)
    expect(skyddstextFranBeskrivning('Hamnen är skyddad för alla vindar.')).toMatch(/skyddad/)
    expect(skyddstextFranBeskrivning('Fin utsikt över fjärden.')).toBeNull()
  })

  it('bygger rutt bara från verifierade stopp med riktiga avstånd', () => {
    const platser = rankaPlatser(rader, kontext, tolkaFraga('rutt med lunch och bad'), 24)
    const rutt = byggRutt(platser, { lat: kontext.lat, lng: kontext.lng }, ['krog', 'bad'])
    expect(rutt).not.toBeNull()
    expect(rutt!.stopp.length).toBe(2)
    expect(rutt!.stopp[0]?.plats.lank).toMatch(/^\/upptack\//)
    expect(rutt!.totalKm).toBeGreaterThan(0)
  })

  it('säger till när öppettider saknas och hittar inte på fakta', () => {
    const platser = rankaPlatser(rader, kontext, tolkaFraga('lunch'))
    const svar = byggSvar({
      tolkning: tolkaFraga('lunch'),
      kontext: { ...kontext, vader: tomtVader() },
      platser,
      rutt: null,
      tidtabell: null,
    })
    expect(svar).toMatch(/vind saknas/i)
    expect(platser.some(p => !p.oppettider)).toBe(true)
    expect(svar).not.toMatch(/[–—]/)
    expect(kategoriFranTyp('cafe', null, null, null)).toBe('kafé')
  })
})
