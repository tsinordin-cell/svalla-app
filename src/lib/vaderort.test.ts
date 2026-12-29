import { describe, expect, it } from 'vitest'
import { AVGANGSPLATSER } from './avgangsplatser'
import { DEPARTURES, haversineKm, isLandlocked } from './planner-client'
import { inomSmhi } from './weatherGrid'
import { STANDARDORT, kortHamnnamn, vaderortForHamn, vaderortForKollektivt } from './vaderort'
import { NYNASHAMN_ID, SALTHOLMEN_ID, STROMKAJEN_ID } from './transit-stops'

describe('vaderort', () => {
  it('Vaxholm är reservorten', () => {
    expect(STANDARDORT.namn).toBe('Vaxholm')
  })

  it('varje valbar hamn ger väder i SMHI:s område, i hamnens läge och med kort namn', () => {
    for (const d of DEPARTURES.filter(h => !isLandlocked(h))) {
      const o = vaderortForHamn(d)!
      expect([o.lat, o.lng]).toEqual([d.lat, d.lng])
      expect(inomSmhi(o.lat, o.lng), d.name).toBe(true)
      expect(o.namn.length, d.name).toBeGreaterThan(1)
      expect(o.namn, d.name).not.toMatch(/[()]/)
    }
    expect(vaderortForHamn(null)).toBeNull()
  })

  it('tar bara bort tillägget inom parentes', () => {
    expect(kortHamnnamn('Stora Nassa (naturhamn vid Bäckskäret)')).toBe('Stora Nassa')
    expect(kortHamnnamn('Hässelby strand')).toBe('Hässelby strand')
  })

  it('varje startpunkt i Färja och buss har ett läge på rätt kust', () => {
    const mitt = { stockholm: [59.3, 18.4], goteborg: [57.7, 11.9], blekinge: [56.17, 15.6] } as const
    for (const p of AVGANGSPLATSER) {
      const o = vaderortForKollektivt(p.slug, null)
      expect(o?.namn, p.slug).toBe(p.namn)
      expect(haversineKm(o!.lat, o!.lng, mitt[p.kust][0], mitt[p.kust][1]), p.slug).toBeLessThan(60)
    }
  })

  it('vanlig startpunkt ger väder först när en ö är vald', () => {
    expect(vaderortForKollektivt('hamn', null)).toBeNull()
    expect(vaderortForKollektivt('hamn', STROMKAJEN_ID)?.namn).toBe('Strömkajen')
    expect(vaderortForKollektivt('hamn', SALTHOLMEN_ID)?.namn).toBe('Saltholmen')
    expect(vaderortForKollektivt('hamn', NYNASHAMN_ID)?.namn).toBe('Nynäshamn')
  })

  it('"Där jag är nu" och okänd startpunkt faller tillbaka på position eller Vaxholm', () => {
    expect(vaderortForKollektivt('position', STROMKAJEN_ID)).toBeNull()
    expect(vaderortForKollektivt('finns-inte', null)).toBeNull()
  })
})
