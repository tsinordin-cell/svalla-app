import { describe, expect, it } from 'vitest'
import { GATA, klar, kortFor, nyttSpel, packa, packaUpp, placering, SPORT, stallning, svara, type Kort } from './sport'
import { linjeMed } from './linjer'
import type { LinjeId } from './linjetyp'

const alla = Object.entries(SPORT) as Array<[LinjeId, (typeof SPORT)[LinjeId]]>
describe('frågorna', () => {
  it('hör till en historia som finns, på alla språk turen har', () => {
    for (const [l, fragor] of alla) for (const id of Object.keys(fragor)) {
      const L = linjeMed(l)
      expect([...L.klipp, ...(L.mer ?? [])].some(k => k.id === id)).toBe(true)
      for (const s of L.sprak) expect(kortFor(l, id, s, false)?.val.length).toBe(3)
    }
  })
  it('har tre olika svar, och det rätta ligger inte alltid på samma plats', () => {
    const platser = new Set<number>()
    for (const [l, fragor] of alla) for (const [id, f] of Object.entries(fragor)) for (const s of ['sv', 'en', 'de'] as const) {
      const k = kortFor(l, id, s, false)
      if (!k) continue
      expect(new Set(k.val).size).toBe(3)
      expect(k.val[k.ratt]).toBe(f[s]![1])
      platser.add(k.ratt)
    }
    expect(platser.size).toBe(3)
  })
  it('barnen får bara frågor som barnspåret svarar på', () => {
    expect(kortFor('vaxholm', 'milles', 'sv', true)).not.toBeNull()
    expect(kortFor('vaxholm', 'kastell', 'sv', true)).toBeNull()
    expect(kortFor('vaxholm', 'waldemar', 'sv', true)!.fraga === kortFor('vaxholm', 'waldemar', 'sv', false)!.fraga).toBe(false)
  })
  it('har svar som får plats tre i bredd på kartan', () => {
    for (const [, fragor] of alla) for (const f of Object.values(fragor)) for (const s of ['sv', 'en', 'de'] as const) for (const v of f[s]?.slice(1) ?? []) {
      expect(v.length).toBeLessThan(28)
      for (const ord of v.split(' ')) expect(ord.length).toBeLessThan(15)
    }
  })
})
describe('poängen', () => {
  const k = (id: string, poang = 1): Kort => ({ id, fraga: '', val: ['a', 'b', 'c'], ratt: 1, poang })
  it('räknas först när alla i laget har svarat, och svaret går inte att ändra', () => {
    let s = nyttSpel('vaxholm-ut', ['Anna', 'Bo'], 1e12)
    s = svara(s, 'x', 1)
    expect(klar(s, 'x')).toBe(false)
    expect(stallning(s, [k('x')]).poang).toEqual([0, 0])
    s = svara(s, 'x', 0)
    expect(svara(s, 'x', 1)).toBe(s)
    expect(stallning(s, [k('x'), k(GATA, 3)])).toEqual({ poang: [1, 0], max: 4 })
  })
  it('följer med i länken, även å, ä, ö och emoji, och trasiga länkar avvisas', () => {
    const r = [{ id: 'abc120', namn: 'Åsa Ö', poang: 7, max: 11 }, { id: 'abc121', namn: '⛵', poang: 0, max: 11 }]
    expect(packaUpp('#' + packa('vaxholm-ut', r))).toEqual({ tur: 'vaxholm-ut', rader: r })
    for (const x of ['', '#', 'vaxholm-ut', 'vaxholm-ut.11', 'vaxholm-ut.11.ab.12.QQ', 'vaxholm-ut.11.ab.-1.QQ', 'vaxholm-ut.11.ab..QQ', 'vaxholm-ut.11.ab.1.%%', '<b>.11.ab.1.QQ']) expect(packaUpp(x)).toBeNull()
  })
  it('lika poäng ger delad plats', () => {
    const r = [5, 5, 3].map((poang, i) => ({ id: `a${i}`, namn: '', poang, max: 9 }))
    expect(r.map(x => placering(r, x))).toEqual([1, 1, 3])
  })
})
