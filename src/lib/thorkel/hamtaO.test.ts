import { describe, it, expect } from 'vitest'
import { byggOFakta, hittaO, type OPlatsRad } from './hamtaO'

const plats = (p: Partial<OPlatsRad> & { id: string; name: string }): OPlatsRad => ({
  slug: p.id, type: 'restaurant', description: null, island: null, latitude: null, longitude: null,
  opening_hours: null, booking_url: null, ...p,
})

describe('hamta_o', () => {
  it('hittar ön på slug, oavsett versaler', () => {
    expect(hittaO('HONO')?.name).toBe('Hönö')
    expect(hittaO('finns-inte')).toBeNull()
  })

  it('ger öns data och platserna på ön, inte namnbrodern i Mälaren (testet 2026-12-12)', () => {
    const o = hittaO('bjorko-ockero')!
    const fakta = byggOFakta(o, [
      plats({ id: 'solhem', name: 'Solhem', type: 'hotel', island: 'Björkö', latitude: 57.73, longitude: 11.68, description: 'Boende på Björkö.' }),
      plats({ id: 'birka', name: 'Glamping på Birka', type: 'camping', island: 'Björkö', latitude: 59.33, longitude: 17.5333 }),
    ])
    expect(fakta.sida).toBe('https://svalla.se/o/bjorko-ockero')
    expect(fakta.sida_komma_dit).toBe('https://svalla.se/o/bjorko-ockero/komma-dit')
    const namn = fakta.platser_pa_on.map(p => p.namn)
    expect(namn).toContain('Solhem')
    expect(namn).not.toContain('Glamping på Birka')
    const solhem = fakta.platser_pa_on.find(p => p.namn === 'Solhem')!
    expect(solhem.lank).toBe('https://svalla.se/upptack/solhem')
    expect(solhem.oppettider).toBe('saknas i Svallas data')
    expect(fakta.ta_sig_dit.length).toBeGreaterThan(0)
  })

  it('tar med öns beskrivning, där Hönös badplatser står (testet 2026-12-12 gav Viviks badplats, som ligger på Fotö)', () => {
    const fakta = byggOFakta(hittaO('hono')!, [])
    expect(fakta.beskrivning).toContain('Hästen och Lapposand')
    expect(fakta.region).toBeTruthy()
  })
})
