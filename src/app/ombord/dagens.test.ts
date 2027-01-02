import { describe, expect, it } from 'vitest'
import { dagarFore, dagen, jamfor, lasInskick, lottatNamn } from './dagens'

const id = (n: number) => `spelare${String(n).padStart(8, '0')}`
const rad = (n: number, poang: number, dag = '2027-07-02', max = 10) => ({ spelare: id(n), poang, max, dag })
describe('dagens båt', () => {
  it('byter dag vid midnatt i Sverige, sommar som vinter', () => {
    expect(dagen(new Date('2027-07-01T21:59:00Z'))).toBe('2027-07-01')
    expect(dagen(new Date('2027-07-01T22:01:00Z'))).toBe('2027-07-02')
    expect(dagen(new Date('2027-01-01T23:01:00Z'))).toBe('2027-01-02')
    expect(dagarFore('2027-01-02', 3)).toBe('2026-12-30')
  })
  it('släpper bara in riktiga resultat', () => {
    const bra = { linje: 'sandhamn', resultat: [{ spelare: id(1), poang: 7, max: 11 }] }
    expect(lasInskick(bra)).toEqual(bra)
    for (const r of [{ spelare: id(1), poang: 12, max: 11 }, { spelare: id(1), poang: 1, max: 1 }, { spelare: 'kort', poang: 1, max: 11 }, { spelare: id(1), poang: 1.5, max: 11 }, null]) expect(lasInskick({ linje: 'sandhamn', resultat: [r] })).toBeNull()
    expect(lasInskick({ ...bra, linje: 'titanic' })).toBeNull()
    expect(lasInskick({ ...bra, resultat: [bra.resultat[0], bra.resultat[0]] })).toBeNull()
    expect(lasInskick(null)).toBeNull()
  })
  it('jämför med i dag när tillräckligt många har åkt', () => {
    const d = jamfor([rad(1, 7), ...[2, 3, 7, 8, 9].map((p, i) => rad(10 + i, p)), rad(99, 10, '2027-07-01')], [id(1)], '2027-07-02')
    expect(d.period).toBe('dag')
    expect(d.antal).toBe(5)
    expect(d.jag[0]!.battre).toBe(2)
    expect(d.topp.map(t => t.poang)).toEqual([9, 8, 7])
  })
  it('tar hela veckan när få har åkt, och säger att man är först när ingen har det', () => {
    const d = jamfor([rad(1, 7), rad(2, 5), rad(3, 9, '2027-06-29')], [id(1)], '2027-07-02')
    expect(d.period).toBe('vecka')
    expect(d.antal).toBe(2)
    expect(jamfor([rad(1, 7)], [id(1)], '2027-07-02').antal).toBe(0)
  })
  it('jämför andelen rätt, för alla får inte lika många frågor', () => {
    const d = jamfor([rad(1, 5, '2027-07-02', 5), rad(2, 8, '2027-07-02', 11)], [id(1)], '2027-07-02')
    expect(d.jag[0]!.battre).toBe(1)
  })
  it('lottar samma namn varje gång', () => { expect(lottatNamn(id(1))).toBe(lottatNamn(id(1))); expect(new Set(Array.from({ length: 300 }, (_, i) => lottatNamn(id(i)))).size > 100).toBe(true) })
})
