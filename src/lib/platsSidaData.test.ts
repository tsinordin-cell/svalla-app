import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

vi.mock('next/cache', () => ({
  unstable_cache: <T,>(fn: T) => fn,
}))

vi.mock('@/lib/supabase-server', () => ({
  createPublicSupabaseClient: () => {
    throw new Error('testerna här anropar inte databasen')
  },
}))

import {
  avkodaPlatsId,
  naraPlatserFran,
  PLATS_DATA_REVALIDATE_S,
  PLATS_SIDA_REVALIDATE_S,
  platsIdTag,
  platsSlugTag,
  rutterNaraPlatsen,
  snittBetyg,
  turerTillPlatsen,
  type NaraPlatsRad,
  type PlatsRuttRad,
} from './platsSidaData'

describe('platssidan cache', () => {
  it('ISR är längre än en crawlrunda på några dygn, så svepet inte förnyar varje sida', () => {
    expect(PLATS_SIDA_REVALIDATE_S).toBeGreaterThanOrEqual(4 * 24 * 3600)
    expect(PLATS_DATA_REVALIDATE_S).toBe(PLATS_SIDA_REVALIDATE_S)
  })

  it('taggar är stabila per plats, det är dem revalidateTag måste träffa', () => {
    expect(platsIdTag('abc')).toBe('plats-id:abc')
    expect(platsSlugTag('froken-trulls')).toBe('plats-slug:froken-trulls')
  })

  it('avkodar åäö-slugs och lämnar ogiltig kodning orörd', () => {
    expect(avkodaPlatsId('svarts%C3%B6-krog')).toBe('svartsö-krog')
    expect(avkodaPlatsId('froken-trulls')).toBe('froken-trulls')
    expect(avkodaPlatsId('%E0%A4%A')).toBe('%E0%A4%A')
  })
})

describe('turerTillPlatsen', () => {
  const turer = [
    { id: '1', image: 'a.jpg', location_name: 'Möja, skärgården', created_at: '2026-12-01', user_id: 'u1', username: 'Ada' },
    { id: '2', image: 'b.jpg', location_name: 'Sandhamn', created_at: '2026-12-02', user_id: 'u2', username: 'Bo' },
    { id: '3', image: null, location_name: 'Möja', created_at: '2026-12-03', user_id: 'u3', username: 'Cia' },
    { id: '4', image: 'c.jpg', location_name: 'Möja krog', created_at: '2026-12-04', user_id: 'u4' },
  ]

  it('tar bara turer vars första ort är ön eller platsnamnet', () => {
    const ut = turerTillPlatsen(turer, 'Möja', 'Möja krog')
    expect(ut.map((t) => t.id)).toEqual(['1', '4'])
    expect(ut[0]?.users.username).toBe('Ada')
    expect(ut[1]?.users.username).toBe('Seglare')
  })
})

describe('rutterNaraPlatsen', () => {
  const rutter: PlatsRuttRad[] = [
    { id: 'nara', waypoints: [{ lat: 59.28, lng: 18.91 }] },
    { id: 'fjarran', waypoints: [{ lat: 57.6, lng: 11.9 }] },
    { id: 'tom', waypoints: [] },
  ]

  it('behåller rutter med en punkt inom 3 sjömil', () => {
    const ut = rutterNaraPlatsen(rutter, 59.28, 18.91)
    expect(ut.map((r) => r.id)).toEqual(['nara'])
  })
})

describe('naraPlatserFran', () => {
  const alla: NaraPlatsRad[] = [
    { id: 'sjalv', slug: 'sjalv', name: 'Själv', type: 'cafe', island: 'Möja', latitude: 59.4, longitude: 18.9 },
    { id: 'nara', slug: 'nara', name: 'Nära', type: 'harbor', island: 'Möja', latitude: 59.41, longitude: 18.91 },
    { id: 'langt', slug: 'langt', name: 'Långt', type: 'cafe', island: 'Koster', latitude: 58.9, longitude: 11.0 },
  ]

  it('hoppar över platsen själv och platser längre bort än 20 km', () => {
    const ut = naraPlatserFran(alla, { id: 'sjalv', latitude: 59.4, longitude: 18.9 })
    expect(ut.map((p) => p.id)).toEqual(['nara'])
    expect(ut[0]?.km).toBeGreaterThan(0)
    expect(ut[0]?.km).toBeLessThan(20)
  })
})

describe('snittBetyg', () => {
  it('räknar medel och antal, tom lista ger null', () => {
    expect(snittBetyg([])).toEqual({ avg: null, count: 0 })
    expect(snittBetyg([4, 5])).toEqual({ avg: 4.5, count: 2 })
  })
})

describe('platssidan läcker inte inloggat läge in i cachen', () => {
  it('sidan och datahämtningen använder bara den publika klienten', () => {
    const sida = readFileSync(resolve('src/app/upptack/[id]/page.tsx'), 'utf8')
    const data = readFileSync(resolve('src/lib/platsSidaData.ts'), 'utf8')
    for (const kalla of [sida, data]) {
      expect(kalla).not.toMatch(/createServerSupabaseClient\s*\(/)
      expect(kalla).not.toMatch(/\bcookies\s*\(/)
      expect(kalla).not.toMatch(/\bheaders\s*\(/)
      expect(kalla).not.toMatch(/\bsearchParams\b/)
      expect(kalla).not.toMatch(/\bauth\s*\.\s*getUser\s*\(/)
    }
    expect(sida).toMatch(/export const revalidate = 604800/)
    expect(PLATS_SIDA_REVALIDATE_S).toBe(604800)
    expect(sida).toMatch(/hamtaPlatsSidaBundle/)
    expect(sida).toMatch(/BookmarkButton/)
    expect(sida).toMatch(/ReviewSection/)
    expect(sida).toMatch(/PlaceAgarRuta/)
  })
})
