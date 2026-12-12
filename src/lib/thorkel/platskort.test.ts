import { describe, it, expect } from 'vitest'
import { lankadePlatsIdn, byggPlatskort, visaKarta, type PlatskortRad } from './platskort'

const A = 'aaaaaaaa-1111-2222-3333-444444444444'
const B = 'bbbbbbbb-1111-2222-3333-444444444444'
const C = 'cccccccc-1111-2222-3333-444444444444'

const rad = (r: Partial<PlatskortRad> & { id: string }): PlatskortRad => ({
  slug: null, name: 'Plats', type: 'restaurant', categories: null, island: null, image_url: null,
  google_rating: null, google_ratings_total: null, booking_url: null, opening_hours: null,
  latitude: null, longitude: null, ...r,
})

describe('lankadePlatsIdn', () => {
  it('tar platslänkarna i svarets ordning, utan dubbletter och med tak', () => {
    const t = `[B](https://svalla.se/upptack/${B}) och [A](https://svalla.se/upptack/${A}), igen [B](https://svalla.se/upptack/${B})`
    expect(lankadePlatsIdn(t)).toEqual([B, A])
    expect(lankadePlatsIdn(t, 1)).toEqual([B])
  })
})

describe('byggPlatskort', () => {
  const rader = [
    rad({ id: A, slug: 'johans-krog', phone: '+46 303 612 12', name: 'Johans Krog', island: 'Marstrand', image_url: 'https://x.supabase.co/a.jpg', google_rating: '4.4', google_ratings_total: 199, latitude: 57.88, longitude: 11.58 }),
    rad({ id: B, name: 'Solhem Björkö', type: 'hostel', booking_url: 'https://solhembjorko.se/bokningssystem/', opening_hours: 'Maj till september' }),
  ]

  it('fyller korten ur databasen och hoppar över platser som inte finns', () => {
    const kort = byggPlatskort([A, C, B], rader)
    expect(kort.map(k => k.namn)).toEqual(['Johans Krog', 'Solhem Björkö'])
    expect(kort[0]).toMatchObject({ telefon: '+4630361212', lank: '/upptack/johans-krog', betyg: '4,4', antalOmdomen: 199, kategori: 'krog', oppettider: null, bild: 'https://x.supabase.co/a.jpg' })
    expect(kort[1]).toMatchObject({ telefon: null, lank: `/upptack/${B}`, kategori: 'boende', bokasSomBoende: true, bild: null, oppettider: 'Maj till september' })
  })

  it('visar kartan först vid två kort med koordinater', () => {
    expect(visaKarta(byggPlatskort([A, B], rader))).toBe(false)
    const tva = [...rader, rad({ id: C, name: 'Arnell', latitude: 57.89, longitude: 11.58 })]
    expect(visaKarta(byggPlatskort([A, C], tva))).toBe(true)
  })
})
