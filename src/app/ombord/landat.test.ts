import { describe, expect, it } from 'vitest'
import { LANDAT } from './kliverAv'
import { ALLA_TURER, LINJER } from './linjer'
import { SPRAK } from './data'
import { baraOarna, planFor } from './fardplan'
import { byggTakt } from './takt'
import { ljudnyckel } from './linjetyp'

describe('när man kliver av', () => {
  it('finns för målet på varje linje, utan priser, klockslag och streck', () => {
    for (const l of LINJER) {
      const rader = LANDAT[l.vidare[0]![0]]
      expect(rader, l.id).toBeDefined()
      for (const r of rader!) for (const text of r.slice(2).flat()) expect(text).not.toMatch(/\d|kr\b|[–—-]/)
    }
  })
})

describe('bara öarna', () => {
  it('behåller välkomsten, gåtan, svaret och alla öar, och inget annat', () => {
    for (const l of ALLA_TURER) for (const r of ['ut', 'hem'] as const) for (const t of l.turer) for (const [s] of SPRAK.filter(([x]) => l.sprak.includes(x))) {
      const allt = planFor(l, r, t, s), fa = baraOarna(allt, l), oar = l.klipp.filter(k => k.lat !== undefined).map(k => k.id)
      expect(fa.filter(p => oar.includes(p[0])).length, `${l.id} ${r} ${t}`).toBe(allt.filter(p => oar.includes(p[0])).length)
      expect(fa.some(p => p[0] === l.svar.id)).toBe(allt.some(p => p[0] === l.svar.id))
      expect(fa.every(p => oar.includes(p[0]) || ['hej', 'gata', 'slut', l.svar.id].includes(p[0]))).toBe(true)
      const takt = byggTakt(l, t, r, id => l.ljud[ljudnyckel(l, s, id, r)]!.sek, fa)
      expect(takt.slut).toBeGreaterThan(60)
      let forra = takt.km(0)
      for (let x = 1; x <= takt.slut; x++) { const nu = takt.km(x); expect(r === 'ut' ? nu >= forra - 0.01 : nu <= forra + 0.01).toBe(true); forra = nu }
    }
  })
})
