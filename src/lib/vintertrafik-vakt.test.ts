import { describe, it, expect } from 'vitest'
import { rad, kortText, nya, svTid } from '../../scripts/vintertrafik-vakt.mjs'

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

describe('Vintertrafikvakten', () => {
  it('skriver tider i svensk tid', () => {
    expect(svTid('2026-11-29T16:00:00+01:00')).toBe('29 nov 16:00')
    expect(svTid(undefined)).toBe('?')
    expect(svTid('inte ett datum')).toBe('?')
  })

  it('tar den svenska texten, linjen, bryggan och ärendet', () => {
    const r = rad(rovholmen)
    expect(r).toContain('[Waxholmsbolaget 31] Bryggan Rovholmen indragen.')
    expect(r).toContain('29 nov 16:00 till 4 dec 20:00.')
    expect(r).toContain('Bryggor: Rovholmen.')
    expect(r).toContain('Trafikbolaget skriver: "Bryggan är stängd för reparation."')
    expect(r).toContain('(ärende 13489506)')
    expect(r).not.toContain('English')
  })

  it('lägger bara till nya ärenden och flyttar förra körningen till loggen', () => {
    const forsta = kortText([rovholmen], '', '2026-11-30 06:00')
    expect(forsta).toContain('1 nya meddelanden')
    expect(forsta).not.toContain('Tidigare körningar:')

    expect(nya([rovholmen, landsort], forsta)).toEqual([landsort])
    const andra = kortText([rovholmen, landsort], forsta, '2026-12-01 06:00')
    expect(andra.indexOf('(ärende 13498405)')).toBeLessThan(andra.indexOf('Tidigare körningar:'))
    expect(andra.indexOf('(ärende 13489506)')).toBeGreaterThan(andra.indexOf('Tidigare körningar:'))
    expect(andra.match(/Tidigare körningar:/g)).toHaveLength(1)
    expect(andra.match(/Källan är trafikbolagets eget meddelande\./g)).toHaveLength(1)
    expect(nya([rovholmen, landsort], andra)).toEqual([])
  })

  it('håller kortet under 8000 tecken', () => {
    const manga = Array.from({ length: 200 }, (_, i) => ({ ...landsort, deviation_case_id: i }))
    expect(kortText(manga, '', 'nu').length).toBeLessThanOrEqual(8000)
  })
})
