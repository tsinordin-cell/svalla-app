import type { Trip } from '@/lib/supabase'

/** Påhittade konton till förhandsvisningen av profilerna. */

const BILD = (id: string) => `https://oiklttwylndesewauytj.supabase.co/storage/v1/object/public/images/places/${id}/0.jpg`
const BILDER = ['23df65b2-d4ce-42a9-8517-f1fe32b0d8a1', '524bb7dc-2dc6-4f4b-8470-17b0c6aee939', '0d1f200f-794a-4d74-b6e6-778fc41cbb29', '17b23044-b102-4821-bc8a-117dcbff9c8b'].map(BILD)
const SPAR = [[59.3236, 18.098], [59.3215, 18.118], [59.3228, 18.14], [59.3262, 18.158], [59.329, 18.1735]].map(([lat, lng]) => ({ lat: lat!, lng: lng! }))

const tur = (i: number, o: Partial<Trip>): Trip => ({
  id: `prov-${i}`, user_id: 'prov', boat_type: 'Segelbåt', distance: 0, duration: 0, average_speed_knots: 0, max_speed_knots: 0,
  image: null, location_name: null, start_location: null, caption: null, pinnar_rating: null, route_id: null,
  started_at: '2026-07-03T09:00:00Z', ended_at: null, created_at: '2026-07-03T12:00:00Z', route_points: null, ...o,
})

/** Går rakt söderut: provar att rutten inte hamnar bakom texten. */
const SPAR_SODER = [[59.418, 18.35], [59.36, 18.42], [59.31, 18.44], [59.25, 18.56], [59.19, 18.63]].map(([lat, lng]) => ({ lat: lat!, lng: lng! }))

const FA: Trip[] = [
  tur(1, { location_name: 'Fjäderholmarna', distance: 3.48, duration: 36, started_at: '2026-11-16T14:06:00Z', route_points: SPAR }),
  tur(2, { location_name: 'Arholma, Stockholms län, Sverige', image: BILDER[0]!, started_at: '2026-08-01T13:02:00Z', pinnar_rating: 3 }),
  tur(3, { location_name: 'Nämdö, Stockholms län, Sverige', image: BILDER[3]!, distance: 14.2, duration: 185, started_at: '2026-07-30T17:41:00Z' }),
  tur(4, { location_name: null, started_at: '2026-07-08T11:44:00Z' }),
  tur(5, { location_name: 'Tunanäs', image: BILDER[2]!, started_at: '2026-07-04T11:45:00Z' }),
]
const MANGA: Trip[] = Array.from({ length: 23 }, (_, i) => {
  const mall = FA[(i + 1) % FA.length]!
  const dag = new Date(Date.UTC(2026, 9 - Math.floor(i / 4), 26 - (i % 4) * 6, 9)).toISOString()
  return { ...mall, id: `prov-m${i}`, distance: 11.3, duration: 140, started_at: dag, created_at: dag, max_speed_knots: 7 }
})
const rutt = (...p: [number, number][]) => p.map(([lat, lng]) => ({ lat, lng }))
/** Flera farvatten: de flesta i Stockholms skärgård och en på västkusten, som inte ska dra ut kartan. */
const FLER_RUTTER: Record<number, Trip['route_points']> = {
  2: rutt([59.4, 18.36], [59.38, 18.45], [59.36, 18.55], [59.33, 18.66], [59.29, 18.8], [59.285, 18.91]),
  7: rutt([59.4, 18.36], [59.42, 18.5], [59.43, 18.62], [59.41, 18.74], [59.4, 18.87]),
  12: rutt([59.19, 18.63], [59.15, 18.6], [59.08, 18.52], [59.0, 18.42], [58.95, 18.33]),
  15: rutt([58.35, 11.22], [58.3, 11.3], [58.25, 11.4]),
}
const MANGA_MED_KARTA = MANGA.map((t, i) => (i === 0 || i === 3 ? { ...t, image: null, location_name: 'Sandhamn', route_points: SPAR_SODER } : FLER_RUTTER[i] ? { ...t, route_points: FLER_RUTTER[i]! } : t))
const EN: Trip[] = [FA[1]!]

export const KONTON = { nytt: 'Nytt konto', en: 'En tur', fa: 'Några turer', manga: 'Många turer' } as const
export type Konto = keyof typeof KONTON
export const TURER: Record<Konto, Trip[]> = { nytt: [], en: EN, fa: FA, manga: MANGA_MED_KARTA }
export const PROV_ID = '00000000-0000-0000-0000-000000000000'
