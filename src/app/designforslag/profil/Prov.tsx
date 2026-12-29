'use client'
import Link from 'next/link'
import ProfilVy from '@/app/profil/ProfilVy'
import type { Trip, User } from '@/lib/supabase'

const BILD = (id: string) => `https://oiklttwylndesewauytj.supabase.co/storage/v1/object/public/images/places/${id}/0.jpg`
const BILDER = ['23df65b2-d4ce-42a9-8517-f1fe32b0d8a1', '524bb7dc-2dc6-4f4b-8470-17b0c6aee939', '0d1f200f-794a-4d74-b6e6-778fc41cbb29', '17b23044-b102-4821-bc8a-117dcbff9c8b'].map(BILD)
const SPAR = [[59.3236, 18.098], [59.3215, 18.118], [59.3228, 18.14], [59.3262, 18.158], [59.329, 18.1735]].map(([lat, lng]) => ({ lat: lat!, lng: lng! }))

const tur = (i: number, o: Partial<Trip>): Trip => ({
  id: `prov-${i}`, user_id: 'prov', boat_type: 'Segelbåt', distance: 0, duration: 0, average_speed_knots: 0, max_speed_knots: 0,
  image: null, location_name: null, start_location: null, caption: null, pinnar_rating: null, route_id: null,
  started_at: '2026-07-03T09:00:00Z', ended_at: null, created_at: '2026-07-03T12:00:00Z', route_points: null, ...o,
})

const FA: Trip[] = [
  tur(1, { location_name: 'Fjäderholmarna', distance: 3.48, duration: 36, started_at: '2026-11-16T14:06:00Z', route_points: SPAR }),
  tur(2, { location_name: 'Arholma, Stockholms län, Sverige', image: BILDER[0]!, started_at: '2026-08-01T13:02:00Z', pinnar_rating: 3 }),
  tur(3, { location_name: 'Nämdö, Stockholms län, Sverige', image: BILDER[1]!, distance: 14.2, duration: 185, started_at: '2026-07-30T17:41:00Z' }),
  tur(4, { location_name: null, started_at: '2026-07-08T11:44:00Z' }),
  tur(5, { location_name: 'Tunanäs', image: BILDER[2]!, started_at: '2026-07-04T11:45:00Z' }),
]
const MANGA: Trip[] = Array.from({ length: 23 }, (_, i) => {
  const mall = FA[(i + 1) % FA.length]!
  const dag = new Date(Date.UTC(2026, 9 - Math.floor(i / 4), 26 - (i % 4) * 6, 9)).toISOString()
  return { ...mall, id: `prov-m${i}`, distance: 11.3, duration: 140, started_at: dag, created_at: dag, max_speed_knots: 7 }
})
const EN: Trip[] = [FA[1]!]

const KONTON = { nytt: 'Nytt konto', en: 'En tur', fa: 'Några turer', manga: 'Många turer' } as const

export default function Prov({ konto }: { konto: keyof typeof KONTON }) {
  const nytt = konto === 'nytt'
  const user = {
    id: '00000000-0000-0000-0000-000000000000', username: 'provkonto', avatar: null, email: '',
    ...(nytt ? {} : { vessel_type: 'Segelbåt', vessel_name: 'Provbåten', home_port: 'Vaxholm', bio: 'Seglar helst ut på fredag eftermiddag.' }),
  } as unknown as User
  return (
    <>
      <ProfilVy
        user={user} trips={{ nytt: [], en: EN, fa: FA, manga: MANGA }[konto]}
        foljare={nytt ? 0 : 6} foljer={nytt ? 0 : 6} besoktaOar={nytt ? 0 : 3} sparadeOar={nytt ? 0 : 2} onRedigera={() => {}}
      />
      <nav aria-label="Provkonton" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', padding: '0 16px 120px' }}>
        {(Object.keys(KONTON) as (keyof typeof KONTON)[]).map(k => (
          <Link key={k} href={`/designforslag/profil?konto=${k}`} aria-current={k === konto ? 'page' : undefined}
            style={{ minHeight: 44, display: 'flex', alignItems: 'center', padding: '0 14px', borderRadius: 999, fontSize: 14, fontWeight: 600, textDecoration: 'none', color: k === konto ? '#fff' : 'var(--sea)', background: k === konto ? 'var(--sea-knapp)' : 'var(--white)' }}>
            {KONTON[k]}
          </Link>
        ))}
      </nav>
    </>
  )
}
