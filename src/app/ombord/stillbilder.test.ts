import { existsSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LINJER } from './linjer'
import { oversikt, ryms } from './linje'
import { berattelser } from './sverige/oar'
import { kustFor } from './sverige/kust'
import { STILL, STILL_PX, stillUrl } from './stillbilder'

/** Allt som har en stillbild: turerna, och öarna i Stockholms skärgård. */
const oar = berattelser().filter(o => kustFor(o) === 'stockholm').map(o => [o.lng, o.lat] as [number, number])
const ALLA = [...LINJER.map(l => ({ id: l.id as string, var: (...m: [number, number, number, number]) => oversikt(l, ...m) })), { id: 'stockholm', var: (...m: [number, number, number, number]) => ryms(oar, ...m) }]

describe('stillbilderna av kartan', () => {
  it('finns för varje linje och ljus, och är lätta', () => {
    for (const l of ALLA) for (const ljus of ['dag', 'solnedgang', 'kvall'] as const) {
      const fil = `public${stillUrl(l.id, ljus)}`
      expect(existsSync(fil), fil).toBe(true)
      expect(statSync(fil).size, fil).toBeLessThan(230_000)
    }
  })
  it('ligger mitt i samma karta och täcker en telefon och en stor skärm', () => {
    for (const l of ALLA) for (const [w, h, topp, botten] of [[375, 812, 60, 400], [430, 932, 60, 460], [900, 900, 60, 0], [1500, 1000, 60, 0]] as const) {
      const o = l.var(w, h, topp, botten), s = STILL[l.id]!
      expect(o.c[0]).toBeCloseTo(s.c[0], 4)
      expect(o.c[1]).toBeCloseTo(s.c[1], 4)
      const halv = (STILL_PX * 2 ** (o.z - s.z)) / 2, mitt = topp + (h - topp - botten) / 2
      expect(halv, `${l.id} ${w}`).toBeGreaterThan(w / 2)
      expect(halv, `${l.id} ${w}`).toBeGreaterThan(Math.max(mitt, h - botten - mitt))
    }
  })
})
