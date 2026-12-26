import { describe, expect, it } from 'vitest'
import { foreslaKategori } from './forumForslag'
import { foreslaOar, oarForTrad, oarIText, oarISokning, ofragor, oMedNamn, paO } from './forumO'
import { O_NAMN } from './oNamn'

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

describe('förslagen i fältet "Handlar det om en ö?"', () => {
  const namn = (s: string) => foreslaOar(s).map(o => o.namn)
  it('är få redan vid första bokstaven, annars hänger sig fältet på telefon', () => {
    for (const b of 'abcdefghijklmnopqrstuvwxyzåäö') expect(foreslaOar(b).length).toBeLessThanOrEqual(5)
    expect(foreslaOar('')).toEqual([])
    expect(foreslaOar('   ')).toEqual([])
  })
  it('hittar varje ö på sitt namn, även utan prickar och med lösa accenter', () => {
    for (const [slug, n] of Object.entries(O_NAMN)) {
      expect(foreslaOar(n)[0]?.slug).toBe(slug)
      expect(foreslaOar(n.normalize('NFD'))[0]?.slug).toBe(slug)
    }
    expect(namn('moja')[0]).toBe('Möja')
    expect(namn('MÖ')).toContain('Möja')
    expect([namn('Ä')[0], namn('å')[0], namn('Ö')[0]]).toEqual(['Älgön', 'Åstol', 'Öckerö'])
  })
  it('följer med för varje bokstav, framåt och bakåt', () => {
    const ord = 'Vendelsö'
    for (let i = 1; i <= ord.length; i++) expect(namn(ord.slice(0, i)).length).toBeGreaterThan(0)
    for (let i = ord.length; i >= 4; i--) expect(namn(ord.slice(0, i))[0]).toBe('Vendelsö')
  })
  it('säger tomt när ön inte finns', () => {
    expect(namn('Xyzzy')).toEqual([])
  })
  it('väljer inte Ven åt den som skriver Vendelsö', () => {
    expect(oMedNamn('Ven')).toEqual({ slug: 'ven', fardig: false })
    expect(oMedNamn('Djurö')?.fardig).toBe(false)
    expect(oMedNamn('möja ')).toEqual({ slug: 'moja', fardig: true })
    expect(oMedNamn('Möj')).toBeNull()
  })
})
