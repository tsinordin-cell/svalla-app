import { describe, expect, it } from 'vitest'
import { foreslaKategori } from './forumForslag'
import { oarForTrad, oarIText, oarISokning, ofragor, paO } from './forumO'

describe('ön en fråga handlar om', () => {
  it('läses ur rubriken, i ordning och med böjning', () => {
    expect(oarIText('Vad kostar en helg i Sandhamns gästhamn?')).toEqual(['sandhamn'])
    expect(oarIText('Från Vaxholm till Möja')).toEqual(['vaxholm', 'moja'])
    expect(oarIText('Djurö nationalpark i juni')).toEqual(['djuro-nationalpark'])
  })
  it('gissar inte på delar av ord eller små bokstäver', () => {
    expect(oarIText('Möjaskärgården')).toEqual([])
    expect(oarIText('Är det möjligt?')).toEqual([])
  })
  it('vald ö gäller före rubriken, och ett nej gäller', () => {
    const t = { title: 'Från Vaxholm till Möja', category_id: 'segling' }
    expect(oarForTrad({ ...t, island_slug: 'grinda' })).toEqual(['grinda'])
    expect(oarForTrad({ ...t, island_slug: '' })).toEqual([])
    expect(oarForTrad({ ...t, island_slug: null })).toEqual(['vaxholm', 'moja'])
    expect(oarForTrad({ title: 'Segel säljes på Möja', category_id: 'loppis' })).toEqual([])
  })
  it('hittas i en sökning utan stor bokstav och prickar', () => {
    expect(oarISokning('ankring moja')).toEqual(['moja'])
    expect(oarISokning('sandhamns hamn')).toEqual(['sandhamn'])
    expect(oarISokning('bästa hamnen')).toEqual([])
  })
  it('står med rätt ord framför', () => {
    expect([paO('moja'), paO('sandhamn')]).toEqual(['på Möja', 'i Sandhamn'])
    for (const f of ofragor('moja')) expect(f).toMatch(/Möja.*\?$/)
  })
})

describe('kategorin som föreslås', () => {
  it('följer det frågan handlar om, och rubriken väger tyngst', () => {
    expect(foreslaKategori('Var kan man ankra vid Utö?', '')).toBe('hamnar-bryggor')
    expect(foreslaKategori('Vilket spö till havsöring?', 'Jag har segelbåt')).toBe('fiske')
    expect(foreslaKategori('Hur laddar jag batteriet med solceller?', '')).toBe('teknik-underhall')
  })
  it('gissar inte utan grund', () => {
    expect(foreslaKategori('Hej alla', '')).toBeNull()
    expect(foreslaKategori('Hej alla', '', true)).toBe('nyborjare')
  })
})
