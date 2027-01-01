import type { Metadata } from 'next'
import { createServerSupabaseClient as createClient } from '@/lib/supabase-server'
import PlaneraVy from './PlaneraVy'
import { battFranProfil, tillRuttKort, type PlannedRoute, type RuttRad } from './ruttkort'
import type { BoatProfile } from '@/lib/routeTime'
import PlaneraVaderServer from './PlaneraVaderServer'
import { ogSida } from '@/lib/og-standard'
import { getViewerId } from '@/lib/authClaims'
import { hamtaFardigaTurer, type FardigTur } from './fardigaTurer'
import { kollektivaMal } from '@/lib/kollektivaMal'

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

export default async function PlaneraPage({ searchParams }: { searchParams: Promise<{ satt?: string }> }) {
  const { satt } = await searchParams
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
    batt = battFranProfil(profil?.vessel_type)
  }

  // Färdiga turer visas bara när man inte har några egna rutter (förslag A, 2026-12-15).
  const turer: FardigTur[] = myRoutes.length === 0 ? await hamtaFardigaTurer() : []

  return (
    <PlaneraVy
      inloggad={!!viewerId}
      myRoutes={myRoutes}
      batt={batt}
      turer={turer}
      kollektivaMal={kollektivaMal().map(m => ({ slug: m.slug, namn: m.namn, region: m.region, avgangshamn: m.avgangshamn, destStopId: m.destStopId, originStopId: m.originStopId }))}
      satt={satt === 'farja' ? 'farja' : 'bat'}
      vader={<PlaneraVaderServer />}
    />
  )
}

