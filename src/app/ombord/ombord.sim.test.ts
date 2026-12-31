import { describe, expect, it } from 'vitest'
import { ALLA_TURER } from './linjer'
import { dagsFor, efterKlockan, hoppaOver, meningar, pekarForst } from './linje'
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
