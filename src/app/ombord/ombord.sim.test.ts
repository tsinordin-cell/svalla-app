import { describe, expect, it } from 'vitest'
import { grundForst, planFor } from './fardplan'
import { ALLA_TURER } from './linjer'
import { BORTA_MIN, borjan, dagsFor, efterKlockan, felHall, hoppaOver, klivitAv, meningar, pekarForst, STILLA_MIN, turMin } from './linje'
import { ljudnyckel } from './linjetyp'

/**
 * På en riktig båt kommer positionen någon gång i sekunden och aldrig precis på planens plats. Provturen visar inte det.
 * Här åker båten hela linjen i steg om 5 till 40 meter, med olika start, och Thorkel ska peka rätt varje gång.
 */
describe('på båten, efter telefonens position', () => {
  const alla = ALLA_TURER.flatMap(l => l.sprak.flatMap(s => (['ut', 'hem'] as const).map(r => ({ l, s, r, namn: `${l.id} ${s} ${r}` }))))
  it.each(alla)('$namn: varje ö sägs en gång och första meningen hoppas aldrig över', ({ l, s, r }) => {
    const oar = l.klipp.filter(k => k.lat !== undefined && l.plan[r][l.turer[0]]!.some(p => p[0] === k.id))
    for (const steg of [0.005, 0.012, 0.02, 0.04]) for (const borjan of [0, 0.3, 0.7]) {
      const kvar = new Set(oar.map(k => k.id))
      for (let vag = borjan * steg; vag <= l.langdKm; vag += steg) {
        const km = r === 'ut' ? vag : l.langdKm - vag
        for (const k of oar) {
          const rader = meningar(k, s, r)
          if (!kvar.has(k.id) || !dagsFor(k, rader, km, r, l)) continue
          kvar.delete(k.id)
          if (pekarForst(rader)) expect(hoppaOver(k, rader, l.ljud[ljudnyckel(l, s, k.id, r)]!.tider, efterKlockan(km, r), r, l), `${k.id} vid ${km.toFixed(2)} km`).toBe(0)
        }
      }
      expect([...kvar]).toEqual([])
    }
  })
})

describe('när resan inte blir som man har valt', () => {
  const alla = ALLA_TURER.flatMap(l => (['ut', 'hem'] as const).map(r => ({ l, r, namn: `${l.id} ${r}` })))
  it.each(alla)('$namn: märker att båten åker åt andra hållet, och aldrig när den åker rätt', ({ l, r }) => {
    const t = l.turer[0]
    for (let fran = 0.5; fran < l.langdKm - 2; fran += 0.5) {
      const fram = r === 'ut' ? 1 : -1, start = r === 'ut' ? fran : l.langdKm - fran
      expect(felHall(start, start + fram * 0.4, t, r, l)).toBe(false)
      expect(felHall(start, start - fram * 1.1, t, r, l)).toBe(start - fram * 1.1 !== start)
    }
    // Vid kajen man ska till är hållet fel redan från början. Vid startkajen är det rätt.
    expect(felHall(r === 'ut' ? l.langdKm : 0, r === 'ut' ? l.langdKm : 0, t, r, l)).toBe(true)
    expect(felHall(r === 'ut' ? 0 : l.langdKm, r === 'ut' ? 0 : l.langdKm, t, r, l)).toBe(false)
  })
  it('låter inte en enda konstig position bestämma var resan började', () => {
    expect(borjan([9, 1, 1.01, 1.02])).toBeNull()
    expect(borjan([9, 1, 1.01, 1.02, 1.03])).toBe(1.02)
  })
  it.each(alla)('$namn: undrar om man har klivit av, men inte medan båten väntar vid startkajen', ({ l, r }) => {
    const mitt = l.langdKm / 2, kaj = r === 'ut' ? 0 : l.langdKm
    expect(klivitAv({ stillaMin: STILLA_MIN, bortaMin: 0, km: mitt, riktning: r, l })).toBe(true)
    expect(klivitAv({ stillaMin: STILLA_MIN - 1, bortaMin: 0, km: mitt, riktning: r, l })).toBe(false)
    expect(klivitAv({ stillaMin: 60, bortaMin: 0, km: kaj, riktning: r, l })).toBe(false)
    expect(klivitAv({ stillaMin: 0, bortaMin: BORTA_MIN, km: mitt, riktning: r, l })).toBe(true)
  })
  it.each(alla)('$namn: ger gåtan eller bakgrunden först till den som kliver på halvvägs', ({ l, r }) => {
    const t = l.turer[0], p = planFor(l, r, t, 'sv'), slut = turMin(t, r, l)
    expect(grundForst(p, () => false, slut / 2, slut, 2.5)).toBe(l.id === 'resan1719' ? 'krig' : 'gata')
    expect(grundForst(p, () => true, slut / 2, slut, 2.5)).toBeUndefined()
    expect(grundForst(p, () => false, slut - 3, slut, 2.5)).toBeUndefined()
  })
})
