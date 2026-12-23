import { describe, it, expect } from 'vitest'
import {
  rad, kortText, nya, svTid, skaSkriva, lasKanda, malForSkrivning, tidigareTillKort,
  korplan, uppdateringskropp, MAX,
} from '../../scripts/vintertrafik-vakt.mjs'

const rovholmen = {
  deviation_case_id: 13489506,
  publish: { from: '2026-11-29T16:00:00+01:00', upto: '2026-12-04T20:00:00+01:00' },
  message_variants: [
    { header: 'Bridge closed', details: 'English text', language: 'en' },
    { header: 'Bryggan Rovholmen indragen', details: 'Bryggan  är stängd\nför reparation.', scope_alias: 'Waxholmsbolaget 31', language: 'sv' },
  ],
  scope: { stop_areas: [{ id: 542, name: 'Rovholmen' }], lines: [{ designation: '31', group_of_lines: 'Waxholmsbolaget', transport_mode: 'SHIP' }] },
}
const landsort = {
  deviation_case_id: 13498405,
  publish: { from: '2026-11-29T18:11:00.81+01:00', upto: '2026-11-30T17:10:00+01:00' },
  message_variants: [{ header: 'Ändrad avgångs- och ankomsthamn Landsort', language: 'sv' }],
  scope: { stop_areas: [{ name: 'Landsort' }], lines: [{ designation: '29', group_of_lines: 'Waxholmsbolaget' }] },
}

type Variant = { header?: string; details?: string; language?: string; scope_alias?: string }
type Meddelande = {
  deviation_case_id?: number
  version?: number
  publish?: { from?: string; upto?: string }
  message_variants: Variant[]
  scope?: {
    stop_areas?: { id?: number; name?: string }[]
    lines?: { designation?: string; group_of_lines?: string; transport_mode?: string }[]
  }
}

function medVersion(m: Meddelande, version: number, details?: string): Meddelande {
  return {
    ...m,
    version,
    message_variants: m.message_variants.map(v => v.language === 'sv' && details != null ? { ...v, details } : v),
  }
}

function utanNummer(header: string, from = '2026-12-01T08:00:00+01:00'): Meddelande {
  return {
    publish: { from, upto: '2026-12-02T08:00:00+01:00' },
    message_variants: [{ header, details: `Detalj för ${header}.`, language: 'sv' }],
    scope: { lines: [{ designation: '31', group_of_lines: 'Waxholmsbolaget' }], stop_areas: [{ name: 'Rovholmen' }] },
  }
}

describe('Vintertrafikvakten', () => {
  it('skriver tider i svensk tid', () => {
    expect(svTid('2026-11-29T16:00:00+01:00')).toBe('29 nov 16:00')
    expect(svTid(undefined)).toBe('?')
    expect(svTid('inte ett datum')).toBe('?')
  })

  it('tar den svenska texten, linjen, bryggan och ärendet, och kallar tiden publicering', () => {
    const r = rad(rovholmen)
    expect(r).toContain('[Waxholmsbolaget 31] Bryggan Rovholmen indragen.')
    expect(r).toContain('Publicering: 29 nov 16:00 till 4 dec 20:00.')
    expect(r).toContain('Bryggor: Rovholmen.')
    expect(r).toContain('Trafikbolaget skriver: "Bryggan är stängd för reparation."')
    expect(r).toContain('(ärende 13489506)')
    expect(r).not.toContain('English')
    expect(r).not.toContain('(ärende ?)')
  })

  it('säger vilka källor som ingår och vilka som saknas', () => {
    const t = kortText([rovholmen], '', '2026-11-30 06:00')
    expect(t).toContain('SHIP')
    expect(t).toContain('FERRY')
    expect(t).toContain('Östanå-Ljusterö')
    expect(t).toContain('Vaxholm-Rindö')
    expect(t).toContain('Rindö-Värmdö')
    expect(t).toContain('Adelsö-Munsö')
    expect(t).toContain('Västtrafik')
    expect(t).toContain('Furusund-Yxlan')
    expect(t).toContain('kräver en nyckel')
    expect(t).toContain('kräver inloggning')
  })

  it('lägger bara till nya ärenden och flyttar förra körningen till loggen', () => {
    const forsta = kortText([rovholmen], '', '2026-11-30 06:00')
    expect(forsta).toContain('1 nytt meddelande')
    expect(forsta).not.toContain('Tidigare körningar:')

    expect(nya([rovholmen, landsort], forsta)).toEqual([landsort])
    const andra = kortText([rovholmen, landsort], forsta, '2026-12-01 06:00')
    expect(andra.indexOf('(ärende 13498405)')).toBeLessThan(andra.indexOf('Tidigare körningar:'))
    expect(andra.indexOf('(ärende 13489506)')).toBeGreaterThan(andra.indexOf('Tidigare körningar:'))
    expect(andra.match(/Tidigare körningar:/g)).toHaveLength(1)
    expect(andra.match(/Källan är trafikbolagets eget meddelande\./g)).toHaveLength(1)
    expect(andra.match(/Täckning:/g)).toHaveLength(3)
    expect(nya([rovholmen, landsort], andra)).toEqual([])
    expect(skaSkriva([rovholmen, landsort], andra)).toBe(false)
  })

  it('känner igen ett gammalt kort som bara har ärendenumret i texten', () => {
    const gammalt = '- [Waxholmsbolaget 31] Bryggan Rovholmen indragen. 29 nov 16:00 till 4 dec 20:00. Bryggor: Rovholmen. Trafikbolaget skriver: "Bryggan är stängd för reparation." (ärende 13489506)'
    expect(nya([rovholmen], gammalt)).toEqual([])
    expect(skaSkriva([rovholmen], gammalt)).toBe(false)
    const annorlunda = medVersion(rovholmen, 2, 'Bryggan öppnar tidigast på fredag och resten av veckan är inställd.')
    expect(skaSkriva([annorlunda], gammalt)).toBe(true)
    expect(kortText([annorlunda], gammalt, 'senare')).toContain('Uppdatering.')
  })

  it('skriver en ny rad när texten ändras och hoppar över samma text', () => {
    const v1 = medVersion(rovholmen, 1)
    const forsta = kortText([v1], '', 'dag 1')
    expect(forsta).toContain('(ärende 13489506, version 1)')

    const v2 = medVersion(rovholmen, 2, 'Bryggan är öppen igen på fredag.')
    const andra = kortText([v2], forsta, 'dag 2')
    const topp = andra.split('Tidigare körningar:')[0]
    expect(topp).toContain('Uppdatering.')
    expect(topp).toContain('version 2')
    expect(topp).toContain('tidigare version 1')
    expect(topp).toContain('öppen igen på fredag')
    expect(nya([v2], andra)).toEqual([])
    expect(skaSkriva([v2], andra)).toBe(false)

    const baraVersion = medVersion(rovholmen, 2)
    const samma = kortText([baraVersion], forsta, 'dag 2')
    const sammaTopp = samma.split('Tidigare körningar:')[0]
    expect(sammaTopp).toContain('Texten är densamma.')
    expect(sammaTopp).not.toContain('Bryggan är stängd')
    expect(skaSkriva([medVersion(rovholmen, 2)], samma)).toBe(false)
  })

  it('behandlar meddelanden utan ärendenummer som olika', () => {
    const a = utanNummer('Is vid Norrsund')
    const b = utanNummer('Is vid Södersund', '2026-12-01T09:00:00+01:00')
    const forsta = kortText([a, b], '', 'dag 1')
    expect(forsta).not.toContain('(ärende ?)')
    expect(forsta.match(/ärende saknas, igenkänning/g)).toHaveLength(2)
    expect(nya([a, b], forsta)).toEqual([])
    expect(skaSkriva([a], forsta)).toBe(false)
    expect(skaSkriva([b], forsta)).toBe(false)
    const c = utanNummer('Is vid Östersund')
    expect(nya([a, b, c], forsta)).toEqual([c])
  })

  it('behåller redan sedda ärenden när loggen kortas, även efter att de lämnat svaret', () => {
    const textstycke = 'Bryggan är avstängd för underhåll och ersättningsskylt saknas vid vägen. '.repeat(4)
    const alla = []
    let text = ''
    for (let korning = 0; korning < 12; korning++) {
      const batch = [0, 1, 2].map(j => {
        const id = korning * 3 + j + 1
        return {
          deviation_case_id: 500000 + id,
          version: 1,
          publish: { from: `2026-11-${String((id % 28) + 1).padStart(2, '0')}T08:00:00+01:00`, upto: '2026-12-20T18:00:00+01:00' },
          message_variants: [{ header: `Störning ${id}`, details: `${textstycke}${id}`, language: 'sv' }],
          scope: { lines: [{ designation: String(id), group_of_lines: 'Waxholmsbolaget' }], stop_areas: [{ name: 'Rovholmen' }] },
        }
      })
      alla.push(...batch)
      text = kortText(alla, text, `körning ${korning}`)
      expect(text.length).toBeLessThanOrEqual(MAX)
      for (const m of alla) expect(lasKanda(text).has(String(m.deviation_case_id))).toBe(true)
    }
    expect(alla).toHaveLength(36)
    expect(text.length).toBeLessThanOrEqual(MAX)
    const synliga = new Set([...text.matchAll(/\(ärende (\d+)/g)].map(m => m[1]))
    expect(synliga.size).toBeLessThan(alla.length)
    expect(nya(alla, text)).toEqual([])
    expect(skaSkriva(alla, text)).toBe(false)

    const borta = alla.slice(3)
    const nasta = kortText(borta, text, 'senare')
    const aldsta = alla[0]
    expect(aldsta).toBeDefined()
    if (!aldsta) return
    expect(lasKanda(nasta).has(String(aldsta.deviation_case_id))).toBe(true)
    expect(nya([aldsta], nasta)).toEqual([])
    expect(skaSkriva([aldsta], nasta)).toBe(false)
  })

  it('håller kortet under 8000 tecken och tappar inte ärendenumren', () => {
    const manga = Array.from({ length: 200 }, (_, i) => ({ ...landsort, deviation_case_id: i + 1, version: 1 }))
    const text = kortText(manga, '', 'nu')
    expect(text.length).toBeLessThanOrEqual(MAX)
    for (const m of manga) expect(lasKanda(text).has(String(m.deviation_case_id))).toBe(true)
    expect(nya(manga, text)).toEqual([])
  })

  it('skriver inte ett tomt kort och återanvänder ett kort som är markerat klart', () => {
    expect(korplan([], [])).toEqual({ skriv: false, handling: 'hoppa', id: null, behallStatus: null })
    expect(skaSkriva([], '')).toBe(false)

    const logg = kortText([rovholmen], '', 'då')
    const klart = [{ id: 'kort-1', status: 'done', description: logg, updated_at: '2026-12-01T00:00:00Z' }]
    expect(malForSkrivning(klart)).toEqual({ handling: 'uppdatera', id: 'kort-1', behallStatus: 'done' })
    expect(korplan([rovholmen], klart)).toMatchObject({ skriv: false, handling: 'hoppa', id: 'kort-1' })
    expect(korplan([landsort], klart)).toEqual({ skriv: true, handling: 'uppdatera', id: 'kort-1', behallStatus: 'done' })

    const fortsatt = kortText([rovholmen, landsort], tidigareTillKort(klart, 'kort-1'), 'nu', { lamnaKlar: true })
    expect(fortsatt).toContain('markerat klart')
    expect(fortsatt).toContain('(ärende 13498405)')
    expect(lasKanda(fortsatt).has('13489506')).toBe(true)
    expect(nya([rovholmen], fortsatt)).toEqual([])

    const oppna = [
      { id: 'kort-2', status: 'todo', description: '', updated_at: '2026-12-02T00:00:00Z' },
      ...klart,
    ]
    expect(malForSkrivning(oppna)).toEqual({ handling: 'uppdatera', id: 'kort-2', behallStatus: 'todo' })
    expect(nya([rovholmen], tidigareTillKort(oppna, 'kort-2'))).toEqual([])
    expect(korplan([landsort], oppna)).toMatchObject({ skriv: true, handling: 'uppdatera', id: 'kort-2', behallStatus: 'todo' })
  })

  it('skickar ingen status när ett kort uppdateras', () => {
    expect(uppdateringskropp('hej', '2026-12-18T05:15:00.000Z')).toEqual({
      description: 'hej',
      updated_at: '2026-12-18T05:15:00.000Z',
    })
  })
})
