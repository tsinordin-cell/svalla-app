import type { Metadata } from 'next'
import { Suspense } from 'react'
import Icon from '@/components/Icon'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createServerSupabaseClient as createClient } from '@/lib/supabase-server'
import type { ScoredStop } from '@/lib/planner'
import { haversineKm, crossTrack } from '@/lib/planner'
import { buildRouteForecast } from '@/lib/routeForecast'
import PlaneraCTA from './PlaneraCTA'
import PlaneraShare from './PlaneraShare'
import PlaneraRouteSection from './PlaneraRouteSection'
import PlaneraDistanceBadge from './PlaneraDistanceBadge'
import PlaneraIslands from './PlaneraIslands'
import PlaneraMarkVisited from './PlaneraMarkVisited'
import { islandsAlongRoute } from '@/lib/islandsAlongRoute'
import RouteDisclaimer from '@/components/RouteDisclaimer'
import RouteFeedbackButton from '@/components/RouteFeedbackButton'
import RouteWeatherStrip from '@/components/RouteWeatherStrip'
import SaveRouteCTA from '@/components/SaveRouteCTA'
import { metaBeskrivning } from '@/lib/metaBeskrivning'
import { RUBRIK, DEL_AVSTAND } from './rubrik'

type Props = { params: Promise<{ id: string }> }

// ── Display helpers ────────────────────────────────────────────────────────

// Mappning från intresse/anledning till SVG-ikonnamn (Icon-komponenten).
// Tomma emoji-strängar bröt ut som tomma blåa cirklar på kartan.
const INTEREST_ICON: Record<string, 'utensils' | 'sun' | 'waves' | 'anchor' | 'leaf' | 'fuel'> = {
 krog: 'utensils', bastu: 'sun', bad: 'waves', brygga: 'anchor', natur: 'leaf', bensin: 'fuel',
}

const REASON_ICON: Record<string, 'utensils' | 'sun' | 'waves' | 'anchor' | 'leaf' | 'fuel'> = {
 'Krog längs rutten': 'utensils',
 'Bastu längs rutten': 'sun',
 'Badplats längs rutten': 'waves',
 'Brygga att lägga till vid': 'anchor',
 'Naturupplevelse längs rutten': 'leaf',
 'Bränslestopp längs rutten': 'fuel',
}

// Inline SVG-paths för Leaflet-markörer (kan inte rendera React-komponenter i divIcon).
const MARKER_SVG: Record<string, string> = {
 utensils: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h0a2 2 0 0 0 2-2V2"/><line x1="5" y1="11" x2="5" y2="22"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></svg>',
 sun:      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
 waves:    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2"/><path d="M2 12c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2"/><path d="M2 18c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2"/></svg>',
 anchor:   '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2"/><path d="M12 7v13"/><path d="M5 15a7 7 0 0 0 14 0"/><line x1="8" y1="11" x2="16" y2="11"/></svg>',
 leaf:     '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19.2 2.96c1.4 9.3-3.8 15.04-8.2 17.04Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6"/></svg>',
 fuel:     '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="22" x2="15" y2="22"/><line x1="4" y1="9" x2="14" y2="9"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/></svg>',
 pin:      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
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

export default async function PlaneraIdPage({ params }: Props) {
 const { id } = await params
 const supabase = await createClient()

 // planerad_rutt lämnar inte ut ägarens id, bara ar_min och har_agare.
 const { data: ruttRad } = await supabase.rpc('planerad_rutt', { p_id: id }).maybeSingle()
 const route = ruttRad as PlaneradRutt | null

 if (!route || route.status === 'draft') notFound()

 const { data: { session } } = await supabase.auth.getSession()
 const isLoggedIn = !!session
 const hasOwner = route.har_agare
 const ownsRoute = !!session && route.ar_min

 // Har den som tittar gjort turen? trips.planned_route_id sätts av både GPS-
 // och manuell loggning (2026-11-16); planned_routes.trip_id bara när rutten
 // är ens egen (RLS). Utloggad: visa rutt-ägarens tur om den finns.
 let doneTripId: string | null = route.trip_id ?? null
 if (session) {
 const { data: egenTur } = await supabase
 .from('trips')
 .select('id')
 .eq('planned_route_id', route.id)
 .eq('user_id', session.user.id)
 .is('deleted_at', null)
 .order('created_at', { ascending: false })
 .limit(1)
 .maybeSingle()
 if (egenTur?.id) doneTripId = egenTur.id
 }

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

 // Map stop data (only what PlaneraMap needs)
 const mapStops = sortedStops.map(s => ({
 lat: s.lat,
 lng: s.lng,
 name: s.name,
 reason: s.reason,
 color: REASON_COLOR[s.reason] ?? '#1e5c82',
 emoji: (MARKER_SVG[REASON_ICON[s.reason] ?? 'pin'] ?? MARKER_SVG.pin ?? '') as string,
 }))

 return (
 <div style={{
 minHeight: '100dvh', background: 'var(--bg)',
 paddingBottom: 'calc(var(--nav-h, 64px) + env(safe-area-inset-bottom, 0px) + 24px)',
 }}>
 {/* Header */}
 <header style={{
 background: 'var(--grad-sea)',
 padding: '14px 16px 20px',
 paddingTop: 'calc(14px + env(safe-area-inset-top, 0px))',
 }}>
 <div style={{ maxWidth: 560, margin: '0 auto' }}>
 <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
 <Link href="/planera" prefetch={false} style={{
 width: 34, height: 34, borderRadius: '50%',
 background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
 }}>
 <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.5} style={{ width: 16, height: 16 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
 </svg>
 </Link>
 <div style={{ flex: 1, minWidth: 0 }}>
 <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
 Planerad rutt
 </div>
 <h1 style={{ fontSize: 20, fontWeight: 800, color: '#fff', margin: 0, lineHeight: 1.2 }}>
 {route.start_name} → {route.end_name}
 </h1>
 </div>
 {/* Total distance badge — uppdateras till faktisk sjöväg när /api/route/calculate svarat */}
 <PlaneraDistanceBadge
   startLat={route.start_lat}
   startLng={route.start_lng}
   endLat={route.end_lat}
   endLng={route.end_lng}
   haversineDistKm={haversineDistKm}
   routeId={route.id}
 />
 </div>

 {/* Intresse-chips */}
 <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
 {interests.map(i => (
 <span key={i} style={{
 display: 'inline-flex', alignItems: 'center', gap: 6,
 fontSize: 11, fontWeight: 700, padding: '3px 10px 3px 3px', borderRadius: 20,
 background: 'rgba(255,255,255,0.15)', color: '#fff', textTransform: 'capitalize',
 }}>
 {/* Den målade ikonen är mörkblå och syntes inte mot det blå sidhuvudet.
     Samma ikon, nu på en liten vit rund platta. */}
 <span aria-hidden style={{
 width: 20, height: 20, borderRadius: '50%', background: '#fff', flexShrink: 0,
 display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
 }}>
 <Icon name={INTEREST_ICON[i] ?? 'pin'} size={14} stroke={2.2} />
 </span>
 {i}
 </span>
 ))}
 </div>
 </div>
 </header>

 <div style={{ padding: '20px 16px', maxWidth: 560, margin: '0 auto' }}>

 {/* Karta + tidsestimat — klientkomponent som fetchar rutten async */}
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
 />

 {/* Lugnare ruttsida (2026-12-10, Tom: "rörigt", ska se premium ut inför App
     Store). Ordningen följer beslutet: karta och restid, vind, sedan vad man gör
     (starta, logga, markera), och sist det man kan stanna vid längs vägen.
     Säkerhetsnoteringen ligger kvar med samma text, längst ner. */}
 {forecast && <RouteWeatherStrip forecast={forecast} />}

 {/* Huvudhandlingen: starta eller logga turen. Låg förut sist, under stoppen. */}
 {/* Avslut utan GPS (markera öarna som besökta) står bredvid "Jag har
     redan gjort turen", så att det blir en huvudknapp och en rad med två
     likadana mindre knappar i stället för tre staplade. */}
 <PlaneraCTA routeId={route.id} doneTripId={doneTripId}>
 <PlaneraMarkVisited routeId={route.id} slugs={islands.map(i => i.slug)} names={islands.map(i => i.name)} />
 </PlaneraCTA>

 {/* Spara/claim CTA — främst för utloggade */}
 <Suspense fallback={null}>
 <SaveRouteCTA
 routeId={route.id}
 hasOwner={hasOwner}
 isLoggedIn={isLoggedIn}
 ownsRoute={ownsRoute}
 />
 </Suspense>

 <div style={{ height: DEL_AVSTAND + 8 }} />

 {/* Öar längs rutten — Svallas ösidor, med spara-knapp */}
 <PlaneraIslands islands={islands} />

 {/* Stop list */}
 {sortedStops.length > 0 ? (
 <>
 <h2 style={RUBRIK}>
 {sortedStops.length === 1 ? '1 stopp längs rutten' : `${sortedStops.length} stopp längs rutten`}
 </h2>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
 {sortedStops.map((stop, idx) => {
 const iconName = REASON_ICON[stop.reason] ?? 'pin'
 const short = REASON_SHORT[stop.reason] ?? stop.reason
 const color = REASON_COLOR[stop.reason] ?? '#1e5c82'
 const isFar = stop.distance_from_line_km > 5
 const distLabel = stop.distance_from_line_km < 1
 ? '<1 km'
 : `${String(stop.distance_from_line_km).replace('.', ',')} km`
 return (
 <Link key={stop.id} href={`/upptack/${stop.id}`} style={{ textDecoration: 'none' }}>
 <div style={{
 background: 'var(--white)', borderRadius: 16, padding: '12px 12px 12px 16px',
 border: `1px solid ${isFar ? 'rgba(232,146,74,0.2)' : 'rgba(10,123,140,0.08)'}`,
 boxShadow: '0 2px 8px rgba(0,45,60,0.06)',
 display: 'flex', alignItems: 'center', gap: 12,
 }}>
 {/* Ikon och nummer. Samma ljusblå rundel som öarna ovanför, så att
     de två listorna ser ut som en familj; färgen på siffran visar
     fortfarande typen och matchar markören på kartan. */}
 <div style={{
 width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
 background: 'rgba(30,92,130,0.10)', color: color,
 display: 'flex', alignItems: 'center', justifyContent: 'center',
 position: 'relative',
 }}>
 <Icon name={iconName} size={18} stroke={2} />
 <span style={{
 position: 'absolute', top: -4, right: -4,
 width: 16, height: 16, borderRadius: '50%',
 background: color, color: '#fff',
 fontSize: 9, fontWeight: 800,
 display: 'flex', alignItems: 'center', justifyContent: 'center',
 border: '1.5px solid var(--white)',
 }}>
 {idx + 1}
 </span>
 </div>

 <div style={{ flex: 1, minWidth: 0 }}>
 <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt)', marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
 {stop.name}
 </div>
 <div style={{ fontSize: 12, color: 'var(--txt3)', display: 'flex', gap: 6, alignItems: 'center' }}>
 {stop.island && <span>{stop.island}</span>}
 {stop.island && <span>·</span>}
 <span style={{ color, fontWeight: 600 }}>{short}</span>
 </div>
 </div>

 <div style={{ flexShrink: 0, textAlign: 'right' }}>
 <div style={{ fontSize: 11, color: isFar ? '#e8924a' : 'var(--txt3)', fontWeight: isFar ? 700 : 400, whiteSpace: 'nowrap' }}>
 {distLabel}
 </div>
 <div style={{ fontSize: 10, color: isFar ? '#e8924a' : 'var(--txt3)', opacity: 0.7 }}>
 {isFar ? 'omväg' : 'från rutten'}
 </div>
 </div>

 <svg viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2} style={{ width: 16, height: 16, flexShrink: 0 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
 </svg>
 </div>
 </Link>
 )
 })}
 </div>
 </>
 ) : (
 <div style={{
 background: 'var(--white)', borderRadius: 16, padding: '24px 20px',
 border: '1px solid rgba(10,123,140,0.08)',
 }}>
 <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
   <div aria-hidden><Icon name="map" size={24} /></div>
   <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--txt)', margin: 0 }}>Inga registrerade stopp längs rutten</p>
 </div>
 <p style={{ fontSize: 13, color: 'var(--txt3)', margin: '0 0 14px', lineHeight: 1.5 }}>
   Vi hittade inga platser som matchar dina intressen ({interests.length > 0 ? interests.join(', ') : 'alla'}) längs den här sträckan. Det kan bero på att rutten går utanför skärgårdsområden vi täcker, eller att platser ännu inte lagts till.
 </p>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
   <Link href="/upptack" style={{
     display: 'flex', alignItems: 'center', gap: 8,
     padding: '11px 14px', borderRadius: 12,
     background: 'rgba(10,123,140,0.06)', border: '1px solid rgba(10,123,140,0.12)',
     textDecoration: 'none', color: 'var(--sea)', fontSize: 13, fontWeight: 600,
   }}>
     <span aria-hidden><Icon name="compass" size={20} /></span> Utforska platser i hela skärgården
   </Link>
   <Link href="/planera/ny" style={{
     display: 'flex', alignItems: 'center', gap: 8,
     padding: '11px 14px', borderRadius: 12,
     background: 'rgba(10,123,140,0.04)', border: '1px solid rgba(10,123,140,0.08)',
     textDecoration: 'none', color: 'var(--txt2)', fontSize: 13, fontWeight: 500,
   }}>
     <span aria-hidden><Icon name="compass" size={20} /></span> Planera en annan rutt
   </Link>
 </div>
 </div>
 )}

 {/* Share */}
 <PlaneraShare routeId={route.id} startName={route.start_name} endName={route.end_name} />

 {/* Säkerhetsnotering, samma text som förut, nu som lugn text längst ner */}
 <RouteDisclaimer />

 {/* Sidfot: ny rutt och felrapport på en rad */}
 <div style={{
 display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap',
 gap: 12, marginTop: 20,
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
 </div>
 </div>
 )
}
