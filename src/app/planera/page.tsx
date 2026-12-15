import type { Metadata } from 'next'
import { createServerSupabaseClient as createClient } from '@/lib/supabase-server'
import PlaneraVy from './PlaneraVy'
import { battFranProfil, tillRuttKort, type PlannedRoute, type RuttRad } from './ruttkort'
import type { BoatProfile } from '@/lib/routeTime'
import WeatherPillServer from '@/components/WeatherPillServer'
import { ogSida } from '@/lib/og-standard'
import { ISLAND_COORDS } from '@/lib/islandCoords'
import { getViewerId } from '@/lib/authClaims'
import { bortDolda } from '@/lib/stoppNara'

export const metadata: Metadata = {
  title: 'Planera din skärgårdsrutt',
  description: 'Välj start, mål och intressen. Svalla hittar de bästa stoppen längs din rutt: krogar, bastur, bryggor och naturupplevelser.',
  openGraph: {
    images: ogSida('https://svalla.se/planera'),
    title: 'Planera din skärgårdsrutt | Svalla',
    description: 'Smart ruttplanerare för Stockholms skärgård.',
    url: 'https://svalla.se/planera',
  },
  alternates: { canonical: 'https://svalla.se/planera' },
}

export const dynamic = 'force-dynamic'

/**
 * Vädret på Planera gällde förut en punkt utan namn (59.32, 18.20). Nu en
 * namngiven ort ur islandCoords, så man vet var vädret gäller. Vaxholm är
 * porten till innerskärgården, dit de flesta rutter börjar.
 */
const VADERORT = ISLAND_COORDS.find(o => o.slug === 'vaxholm') ?? { name: 'Vaxholm', lat: 59.4022, lng: 18.3520 }

export default async function PlaneraPage() {
  const supabase = await createClient()
  // getViewerId verifierar token (getClaims); session.user ur cookien är overifierad
  const viewerId = await getViewerId(supabase)

  let myRoutes: PlannedRoute[] = []
  let batt: BoatProfile | null = null
  if (viewerId) {
    const [{ data }, { data: profil }] = await Promise.all([supabase
      .from('planned_routes')
      .select('id, start_name, end_name, interests, suggested_stops, status, created_at, start_lat, start_lng, end_lat, end_lng, cached_path, cached_quality')
      .eq('user_id', viewerId)
      .order('created_at', { ascending: false })
      .limit(20),
      // Egen profil via min_profil(): båttypen går inte att läsa direkt ur users.
      supabase.rpc('min_profil').maybeSingle<{ vessel_type: string | null }>(),
    ])
    // Vägen räknas om här på servern; webbläsaren får bara längden, formen och
    // en förenklad väg för kartbilden.
    myRoutes = ((data ?? []) as RuttRad[]).map(tillRuttKort)
    // Kartans nålar: platser som dolts sedan rutten sparades visas inte, som på
    // ruttsidan (2026-12-14). En fråga för alla rutter.
    const ids = [...new Set(myRoutes.flatMap(r => r.stopp.map(s => s.id)))]
    if (ids.length > 0) {
      const { data: synliga, error } = await supabase.from('restaurants').select('id').in('id', ids)
      const synligaIds = error || !synliga ? null : synliga.map(r => r.id as string)
      myRoutes = myRoutes.map(r => ({ ...r, stopp: bortDolda(r.stopp, synligaIds) }))
    }
    batt = battFranProfil(profil?.vessel_type)
  }

  return (
    <PlaneraVy
      inloggad={!!viewerId}
      myRoutes={myRoutes}
      batt={batt}
      vader={<WeatherPillServer lat={VADERORT.lat} lng={VADERORT.lng} plats={VADERORT.name} tone="onLight" />}
    />
  )
}

