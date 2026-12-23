import { describe, it, expect } from 'vitest'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { farjeOmraden } from './farjelista'
import { sokO, sokPlats } from './farjelista-sok'

const omraden = farjeOmraden()
const alla = omraden.flatMap(o => o.oar)

describe('Färjor-sidans öar', () => {
  it('har varje ö exakt en gång, i ett riktigt område', () => {
    expect(alla.map(o => o.slug).sort()).toEqual(ALL_ISLANDS.map(o => o.slug).sort())
    expect(omraden.map(o => o.namn)).not.toContain('Fler öar')
    for (const o of omraden) expect(o.oar.length, o.namn).toBeGreaterThan(0)
  })
  it('lovar ingen båt där bryggan är stängd och gissar inte utan källa', () => {
    const kort = (s: string) => alla.find(o => o.slug === s)!.kort
    expect(kort('fjardlang')).toBe('Ingen båt just nu')
    expect(kort('oaxen')).toBe('')
    expect(kort('oland')).toContain('Ölandsbron')
    expect(kort('sandhamn')).toBe('Waxholmsbåt från Stavsnäs')
    for (const o of alla) expect(o.kort, o.slug).not.toMatch(/undefined|\(|\s{2}| \+ /)
  })
  it('hittar ön utan prickar och med ord inne i namnet', () => {
    expect(sokO(alla, 'uto')[0]?.slug).toBe('uto')
    expect(sokO(alla, 'MÖJ')[0]?.slug).toBe('moja')
    expect(sokO(alla, 'sandön').map(o => o.slug)).toContain('gotska-sandon')
    expect(sokO(alla, '  ')).toEqual([])
    expect(sokO(alla, 'xyz')).toEqual([])
    // Riktig sökning i december 2026 som gav noll träffar
    expect(sokO(alla, 'alholma')[0]?.slug).toBe('arholma')
    expect(sokO(alla, 'sandhman')[0]?.slug).toBe('sandhamn')
    expect(sokO(alla, 'qwerty')).toEqual([])
  })
})

describe('sokPlats', () => {
  const p = [{ namn: 'Dykarbaren', slug: 'dykarbaren', o: 'Sandhamn', typ: 'Bar' }, { namn: 'Sandhamns Värdshus', slug: 'sandhamns-vardshus', o: 'Sandhamn', typ: 'Restaurang' }]
  it('hittar på namn, utan å, ä och ö', () => {
    expect(sokPlats(p, 'dyk', 5).map(x => x.slug)).toEqual(['dykarbaren'])
    expect(sokPlats(p, 'vards', 5).map(x => x.slug)).toEqual(['sandhamns-vardshus'])
  })
  it('håller sig till antalet och kräver två tecken', () => {
    expect(sokPlats(p, 'd', 5)).toEqual([])
    expect(sokPlats(p, 'dyk', 0)).toEqual([])
  })
})
