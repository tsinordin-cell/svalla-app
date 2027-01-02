import { describe, expect, it } from 'vitest'
import { arKod, avgick, BORTA, fick, gemensam, type Hen, MAX_TEL, nyKod, taEmot, tolka, vantarPa } from './sallskap'

const hen = (tel: string, poang = 0, mer: Partial<Hen> = {}): Hen => ({ tel: tel.padEnd(8, '0'), tur: 'sandhamn-ut', rader: [{ id: tel, namn: tel, poang, max: 9 }], svarat: [], start: 1e12, hej: false, hejda: false, ...mer })
describe('gruppen', () => {
  it('har koder som går att läsa', () => { for (let i = 0; i < 200; i++) expect(arKod(nyKod())).toBe(true); for (const x of ['', null, 'ABCDEF', 'abc', 'abcde1', 'a/../b']) expect(arKod(x)).toBe(false) })
  it('släpper bara igenom riktiga meddelanden', () => {
    expect(tolka(hen('anna', 3))).toEqual(hen('anna', 3))
    for (const x of [null, 'hej', {}, { ...hen('a'), tel: '<b>' }, { ...hen('a'), rader: [{ id: 'a', namn: 'a', poang: 12, max: 9 }] }, { ...hen('a'), rader: [{ id: 'a', namn: 5, poang: 1, max: 9 }] }, { ...hen('a'), start: 'nu' }, { ...hen('a'), svarat: [1] }, { ...hen('a'), rader: new Array(9).fill({ id: 'a', namn: 'a', poang: 1, max: 9 }) }]) expect(tolka(x)).toBeNull()
    expect(tolka(hen('a', 0, { rader: [{ id: 'a', namn: 'x'.repeat(500), poang: 0, max: 9 }] }))!.rader[0]!.namn.length).toBe(12)
  })
  it('lägger till, uppdaterar och tar bort, och blir aldrig för stor', () => {
    let g = taEmot([], hen('anna', 1), 5)
    g = taEmot(g, hen('anna', 2), 9)
    expect(g.length).toBe(1)
    expect(g[0]!.vid).toBe(9)
    for (let i = 0; i < 40; i++) g = taEmot(g, hen(`x${i}`), 9)
    expect(g.length).toBe(MAX_TEL - 1)
    expect(taEmot(g, hen('anna', 2, { hejda: true }), 9).some(m => m.rader[0]!.namn === 'anna')).toBe(false)
  })
  it('vet vem som fick poäng, men hälsar inte nya med poäng', () => {
    const g = taEmot([], hen('anna', 1), 5)
    expect(fick(g, hen('anna', 4))).toEqual([{ namn: 'anna', plus: 3 }])
    expect(fick(g, hen('anna', 1))).toEqual([])
    expect(fick(g, hen('bo', 7))).toEqual([])
  })
  it('sorterar tavlan, och väntar inte på den som har släckt eller inte har startat', () => {
    const g = [hen('anna', 1), hen('bo', 5), hen('cia', 0, { start: null }), hen('dan', 0, { svarat: ['ekno'] })].map((m, i) => ({ ...m, vid: i === 1 ? 0 : BORTA }))
    expect(gemensam([{ id: 'j', namn: 'jag', poang: 3, max: 9 }], g).map(r => r.namn).slice(0, 3)).toEqual(['bo', 'jag', 'anna'])
    expect(vantarPa(g, 'ekno', BORTA + 1).map(m => m.rader[0]!.namn)).toEqual(['anna'])
  })
  it('hänger bara med på samma tur, och bara medan den pågår', () => {
    const g = taEmot([], hen('anna'), 5)
    expect(avgick(g, 'sandhamn-ut', 3600, 1e12 + 60_000)).toBe(1e12)
    expect(avgick(g, 'sandhamn-hem', 3600, 1e12 + 60_000)).toBeNull()
    expect(avgick(g, 'sandhamn-ut', 3600, 1e12 + 3_700_000)).toBeNull()
  })
})
