import type { Metadata } from 'next'
import { platsKategori } from '@/lib/platskategori'
import type { KartnalKategori } from '@/lib/kartnal'
import { Suspense } from 'react'
import Icon from '@/components/Icon'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createServerSupabaseClient as createClient } from '@/lib/supabase-server'
import type { ScoredStop } from '@/lib/planner'
import { haversineKm, crossTrack } from '@/lib/planner'
import { buildRouteForecast } from '@/lib/routeForecast'
import PlaneraRouteSection from './PlaneraRouteSection'
import { battFranProfil } from '../ruttkort'
import type { BoatProfile } from '@/lib/routeTime'
import RuttHandlingar from './RuttHandlingar'
import VindRad, { type VindData } from './VindRad'
import LangsVagen, { type LangsPost } from './LangsVagen'
import { islandsAlongRoute } from '@/lib/islandsAlongRoute'
import RouteDisclaimer from '@/components/RouteDisclaimer'
import RouteFeedbackButton from '@/components/RouteFeedbackButton'
import { metaBeskrivning } from '@/lib/metaBeskrivning'
import { getViewerId } from '@/lib/authClaims'

type Props = { params: Promise<{ id: string }> }

// ── Display helpers ────────────────────────────────────────────────────────

const REASON_ICON: Record<string, 'utensils' | 'sun' | 'waves' | 'anchor' | 'leaf' | 'fuel'> = {
 'Krog längs rutten': 'utensils',
 'Bastu längs rutten': 'sun',
 'Badplats längs rutten': 'waves',
 'Brygga att lägga till vid': 'anchor',
 'Naturupplevelse längs rutten': 'leaf',
 'Bränslestopp längs rutten': 'fuel',
}

// Utforskas nålkategori när platsens egen typ inte säger något.
const REASON_KAT: Record<string, KartnalKategori> = {
 'Krog längs rutten': 'krog',
 'Bastu längs rutten': 'bastu',
 'Badplats längs rutten': 'bad',
 'Brygga att lägga till vid': 'brygga',
 'Bränslestopp längs rutten': 'bensin',
}

const REASON_SHORT: Record<string, string> = {
 'Krog längs rutten': 'Krog',
 'Bastu längs rutten': 'Bastu',
 'Badplats längs rutten': 'Badplats',
 'Brygga att lägga till vid': 'Gästhamn',
 'Naturupplevelse längs rutten': 'Natur',
 'Bränslestopp längs rutten': 'Bränsle',
}

const REASON_COLOR: Record<string, string> = {
 'Krog längs rutten': '#e8924a',
 'Bastu längs rutten': '#d97706',
 'Badplats längs rutten': '#2d7aaa',
 'Brygga att lägga till vid': '#1a4a5e',
 'Naturupplevelse längs rutten': '#2a9d5c',
 'Bränslestopp längs rutten': '#c96e2a',
}

// ── Metadata ───────────────────────────────────────────────────────────────

export async function generateMetadata({ params }: Props): Promise<Metadata> {
 const { id } = await params
 const supabase = await createClient()
 // Genom funktionen planerad_rutt: rutter går inte längre att lista i
 // tabellen för andra än ägaren (2026-11-20), men den som har länken ser rutten.
 const { data: rad } = await supabase.rpc('planerad_rutt', { p_id: id }).maybeSingle()
 // Samma villkor som sidan. notFound() här ger riktig 404-status, eftersom
 // loading.tsx annars hinner skicka 200 innan sidan säger notFound().
 if (!rad || (rad as { status: string }).status === 'draft') notFound()
 const data = rad && (rad as { status: string }).status === 'published'
 ? (rad as { start_name: string; end_name: string })
 : null

 // Användares egna planer ska inte ligga i Google (Tom 2026-11-20). Länken
 // fungerar för den som har den; sidan är också borttagen ur sitemapen.
 const robots = { index: false, follow: true }
 if (!data) return { title: { absolute: 'Rutt | Svalla' }, robots }
 const desc = `Planerad skärgårdsrutt från ${data.start_name} till ${data.end_name} med stopp längs vägen.`
 const ogImage = `https://svalla.se/api/og/planera/${id}`
 return {
 robots,
 title: `${data.start_name} → ${data.end_name}`,
 description: metaBeskrivning(desc),
 openGraph: {
 title: `${data.start_name} → ${data.end_name} | Svalla`,
 description: metaBeskrivning(desc),
 images: [{ url: ogImage, width: 1200, height: 630, alt: `${data.start_name} → ${data.end_name}` }],
 url: `https://svalla.se/planera/${id}`,
 type: 'article',
 },
 twitter: {
 card: 'summary_large_image',
 title: `${data.start_name} → ${data.end_name} | Svalla`,
 description: metaBeskrivning(desc),
 images: [ogImage],
 },
 alternates: { canonical: `https://svalla.se/planera/${id}` },
 }
}

// ── Page ───────────────────────────────────────────────────────────────────

type PlaneradRutt = {
 id: string
 start_name: string
 end_name: string
 start_lat: number
 start_lng: number
 end_lat: number
 end_lng: number
 interests: string[] | null
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 suggested_stops: any
 status: string
 created_at: string
 trip_id: string | null
 ar_min: boolean
 har_agare: boolean
}

export default async function PlaneraIdPage({ params, searchParams }: Props & {
 searchParams?: Promise<{ batt?: string }>
}) {
 const { id } = await params
 // TILLFÄLLIGT, bara i förhandsvisning: ?batt=motor visar ruttsidan som för en
 // motorbåtsägare, så att listan och ruttsidan kan jämföras utan inloggning.
 // Tas bort innan det går live.
 const forhandsBatt = process.env.VERCEL_ENV !== 'production'
 ? battFranProfil((await searchParams)?.batt) : null
 const supabase = await createClient()

 // planerad_rutt lämnar inte ut ägarens id, bara ar_min och har_agare.
 const { data: ruttRad } = await supabase.rpc('planerad_rutt', { p_id: id }).maybeSingle()
 const route = ruttRad as PlaneradRutt | null

 if (!route || route.status === 'draft') notFound()

 // getViewerId verifierar token (getClaims); session.user ur cookien är overifierad
 const viewerId = await getViewerId(supabase)
 const isLoggedIn = !!viewerId
 const hasOwner = route.har_agare
 const ownsRoute = !!viewerId && route.ar_min

 // Har den som tittar gjort turen? trips.planned_route_id sätts av både GPS-
 // och manuell loggning (2026-11-16); planned_routes.trip_id bara när rutten
 // är ens egen (RLS). Utloggad: visa rutt-ägarens tur om den finns.
 let doneTripId: string | null = route.trip_id ?? null
 // Restiden räknas på båttypen i den egna profilen, samma som i listan på
 // /planera (2026-12-10, Tom: "Rätta ruttsidan först"). Segelbåt annars.
 let startBatt: BoatProfile = 'segel'
 if (viewerId) {
 const [{ data: egenTur }, { data: profil }] = await Promise.all([
 supabase
 .from('trips')
 .select('id')
 .eq('planned_route_id', route.id)
 .eq('user_id', viewerId)
 .is('deleted_at', null)
 .order('created_at', { ascending: false })
 .limit(1)
 .maybeSingle(),
 // Egen profil via min_profil(): båttypen går inte att läsa direkt ur users.
 supabase.rpc('min_profil').maybeSingle<{ vessel_type: string | null }>(),
 ])
 if (egenTur?.id) doneTripId = egenTur.id
 startBatt = battFranProfil(profil?.vessel_type) ?? 'segel'
 }
 if (forhandsBatt) startBatt = forhandsBatt

 const stops: ScoredStop[] = Array.isArray(route.suggested_stops) ? route.suggested_stops : []
 const interests: string[] = Array.isArray(route.interests) ? route.interests : []

 // Haversine-distans (rät linje) — visas direkt i headern.
 // Faktisk sjöledsdistans beräknas async av PlaneraRouteSection.
 const haversineDistKm = Math.round(haversineKm(route.start_lat, route.start_lng, route.end_lat, route.end_lng))

 // Hämta stops + väderprognos parallellt för kortast möjlig väntetid
 const fetchStops = stops.length === 0
   ? fetch(`${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://svalla.se'}/api/planera`, {
       method: 'POST',
       headers: { 'content-type': 'application/json' },
       body: JSON.stringify({ routeId: id }),
       cache: 'no-store',
     })
       .then(r => r.ok ? r.json() as Promise<{ stops?: ScoredStop[] }> : Promise.resolve({ stops: [] }))
       .then(j => j.stops ?? [])
       .catch((): ScoredStop[] => [])
   : Promise.resolve(stops)

 const fetchForecast = buildRouteForecast(
   route.start_name, route.start_lat, route.start_lng,
   route.end_name,   route.end_lat,   route.end_lng,
 ).catch(() => null)

 const [resolvedStops, forecast] = await Promise.all([fetchStops, fetchForecast])
 // Öar längs rutten (2026-09-28): ösidor inom 5 km från linjen start→mål, i ruttordning.
 const islands = islandsAlongRoute(route.start_lat, route.start_lng, route.end_lat, route.end_lng)

 // Sort stops geographically along the route (start → end)
 const sortedStops = [...resolvedStops].sort((a, b) => {
 const { t: ta } = crossTrack(a.lat, a.lng, route.start_lat, route.start_lng, route.end_lat, route.end_lng)
 const { t: tb } = crossTrack(b.lat, b.lng, route.start_lat, route.start_lng, route.end_lat, route.end_lng)
 return ta - tb
 })

 // Kartans nålar (2026-12-10, Tom): samma nålar som på Utforska, så att man
 // ser om platsen är en krog, en bensinmack eller en badplats. Platsens egen
 // typ avgör, precis som på Utforska; skälet till stoppet tar över bara när
 // typen inte säger något.
 // Öarna i Längs vägen får öns nål, så att kartan visar samma platser som listan.
 const mapStops = [
   ...islands.map(o => ({ lat: o.lat, lng: o.lng, name: o.name, kat: 'o' as KartnalKategori })),
   ...sortedStops.map(s => {
     const kat = platsKategori({ name: s.name, type: s.type, categories: s.categories })
     return {
       lat: s.lat,
       lng: s.lng,
       name: s.name,
       kat: (kat === 'annat' ? (REASON_KAT[s.reason] ?? 'annat') : kat) as KartnalKategori,
     }
   }),
 ]


 // Längs vägen: öar och stopp i en lista, i ordning från start till mål.
 const poster: Array<LangsPost & { t: number }> = [
   ...islands.map(o => ({
     key: `o-${o.slug}`,
     namn: o.name,
     typ: 'Ö',
     under: o.regionLabel,
     ikon: 'island' as const,
     farg: '#1e5c82',
     distKm: o.distKm,
     href: `/o/${o.slug}`,
     o: { slug: o.slug, chips: o.chips },
     t: o.t,
   })),
   ...sortedStops.map(s => ({
     key: `s-${s.id}`,
     namn: s.name,
     typ: REASON_SHORT[s.reason] ?? s.reason,
     under: s.island ?? '',
     ikon: REASON_ICON[s.reason] ?? ('pin' as const),
     farg: REASON_COLOR[s.reason] ?? '#1e5c82',
     distKm: s.distance_from_line_km,
     href: `/upptack/${s.id}`,
     t: crossTrack(s.lat, s.lng, route.start_lat, route.start_lng, route.end_lat, route.end_lng).t,
   })),
 ].sort((a, b) => a.t - b.t)

 const vind: VindData | null = forecast ? {
   band: forecast.summary.band,
   medelMs: forecast.summary.avgSpeedMs,
   medelKnop: forecast.summary.avgSpeedKnots,
   byarMs: forecast.summary.maxGustMs,
   punkter: forecast.waypoints.map(w => ({
     namn: w.name,
     ms: w.forecast?.speedMs ?? null,
     grad: w.forecast?.directionDeg ?? null,
     kompass: w.forecast?.directionCompass ?? null,
   })),
 } : null

 // Kartan först (2026-12-10, Tom valde A). Sidhuvudet, sträck-brickan och
 // intresse-chipsen är borta: namnet och sträckan står i arket över kartan.
 return (
   <PlaneraRouteSection
     startLat={route.start_lat}
     startLng={route.start_lng}
     startName={route.start_name}
     endLat={route.end_lat}
     endLng={route.end_lng}
     endName={route.end_name}
     stops={mapStops}
     haversineDistKm={haversineDistKm}
     routeId={route.id}
     startBatt={startBatt}
     vind={vind ? <VindRad vind={vind} /> : undefined}
     handlingar={
       <Suspense fallback={null}>
         <RuttHandlingar
           routeId={route.id}
           doneTripId={doneTripId}
           startName={route.start_name}
           endName={route.end_name}
           oar={{ slugs: islands.map(i => i.slug), names: islands.map(i => i.name) }}
           spara={{ hasOwner, isLoggedIn, ownsRoute }}
         />
       </Suspense>
     }
     langs={<LangsVagen poster={poster.map(({ t: _t, ...p }) => p)} intressen={interests} />}
     fot={
       <>
         <RouteDisclaimer />
         <div style={{
           display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap',
           gap: 12, marginTop: 16,
         }}>
           <Link href="/planera/ny" style={{
             display: 'inline-flex', alignItems: 'center', gap: 6,
             padding: '7px 12px', borderRadius: 18,
             border: '1px solid rgba(10,123,140,0.25)',
             fontSize: 12, color: 'var(--sea)', fontWeight: 700, textDecoration: 'none',
           }}>
             <Icon name="plus" size={13} stroke={2.4} />
             Planera en ny rutt
           </Link>
           {/* Felrapport-knapp — crowdsourcad förbättring av farledsdata */}
           <RouteFeedbackButton
             routeId={route.id}
             startName={route.start_name}
             endName={route.end_name}
           />
         </div>
       </>
     }
   />
 )
}
