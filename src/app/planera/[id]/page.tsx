import type { Metadata } from 'next'
import { Suspense } from 'react'
import Icon from '@/components/Icon'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createServerSupabaseClient as createClient } from '@/lib/supabase-server'
import type { ScoredStop } from '@/lib/planner'
import { haversineKm, crossTrack } from '@/lib/planner'
import { buildRouteForecast, classifyBand } from '@/lib/routeForecast'
import PlaneraRouteSection from './PlaneraRouteSection'
import RuttHandlingar from './RuttHandlingar'
import { bortDolda, naraLeden } from '@/lib/stoppNara'
import VindRad, { type VindData } from './VindRad'
import type { LangsPost } from './LangsVagen'
import { OBILDER } from '@/app/o/obilder.generated'
import { commonsTumme } from '@/lib/commonsTumme'
import { islandsAlongRoute, sjoledFor } from '@/lib/islandsAlongRoute'
import RouteDisclaimer from '@/components/RouteDisclaimer'
import RouteFeedbackButton from '@/components/RouteFeedbackButton'
import { metaBeskrivning } from '@/lib/metaBeskrivning'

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

 // Bara stopp inom 2 km från leden, även på rutter som sparades med den gamla
 // korridoren på upp till 8 km (2026-12-13).
 const sparadeStopp: ScoredStop[] = Array.isArray(route.suggested_stops) ? route.suggested_stops : []
 const interests: string[] = Array.isArray(route.interests) ? route.interests : []

 // Haversine-distans (rät linje) — visas direkt i headern.
 // Faktisk sjöledsdistans beräknas async av PlaneraRouteSection.
 const haversineDistKm = Math.round(haversineKm(route.start_lat, route.start_lng, route.end_lat, route.end_lng))

 // Hämta stops + väderprognos parallellt för kortast möjlig väntetid
 const fetchStops = (sparadeStopp.length === 0
   ? fetch(`${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://svalla.se'}/api/planera`, {
       method: 'POST',
       headers: { 'content-type': 'application/json' },
       body: JSON.stringify({ routeId: id }),
       cache: 'no-store',
     })
       .then(r => r.ok ? r.json() as Promise<{ stops?: ScoredStop[] }> : Promise.resolve({ stops: [] }))
       .then(j => j.stops ?? [])
       .catch((): ScoredStop[] => [])
   : Promise.resolve(sparadeStopp)
 ).then(naraLeden).then(async stopp => {
   // Platser som dolts efter att rutten sparades visas inte (2026-12-14).
   if (stopp.length === 0) return stopp
   const { data, error } = await supabase.from('restaurants').select('id').in('id', stopp.map(s => s.id))
   return bortDolda(stopp, error || !data ? null : data.map(r => r.id as string))
 })

 const fetchForecast = buildRouteForecast(
   route.start_name, route.start_lat, route.start_lng,
   route.end_name,   route.end_lat,   route.end_lng,
 ).catch(() => null)

 const [resolvedStops, forecast] = await Promise.all([fetchStops, fetchForecast])
 // Öar längs rutten: öns strand högst 2 km från sjöleden (2026-12-13), i
 // ruttordning. Leden är den sparade (cached_path) eller räknas fram här.
 const islands = islandsAlongRoute(route.start_lat, route.start_lng, route.end_lat, route.end_lng, {
   path: sjoledFor(route),
 })

 // Sort stops geographically along the route (start → end)
 const sortedStops = [...resolvedStops].sort((a, b) => {
 const { t: ta } = crossTrack(a.lat, a.lng, route.start_lat, route.start_lng, route.end_lat, route.end_lng)
 const { t: tb } = crossTrack(b.lat, b.lng, route.start_lat, route.start_lng, route.end_lat, route.end_lng)
 return ta - tb
 })

 // Map stop data (only what PlaneraMap needs)
 const mapStops = sortedStops.map(s => ({
 key: `s-${s.id}`,
 lat: s.lat,
 lng: s.lng,
 name: s.name,
 reason: s.reason,
 color: REASON_COLOR[s.reason] ?? '#1e5c82',
 emoji: (MARKER_SVG[REASON_ICON[s.reason] ?? 'pin'] ?? MARKER_SVG.pin ?? '') as string,
 }))


 // Bilder till listan Längs vägen (2026-12-12, Max punkt 3). Bara bilder vi
 // redan har: platsens egen bild (image_url) först, som i Utforska, annars
 // första lagrade fotot (place_photos). Inga stockbilder och inga anrop till
 // Google (svarar 403 sedan augusti). Saknas bild visas kategoriikonen.
 const stoppIds = sortedStops.map(s => String(s.id))
 const [{ data: egnaBilder }, { data: lagradeFoton }] = stoppIds.length > 0
   ? await Promise.all([
       supabase.from('restaurants').select('id, image_url').in('id', stoppIds),
       supabase.from('place_photos')
         .select('place_id, url, credit, source, source_ref, is_hero, sort_order')
         .in('place_id', stoppIds)
         .order('is_hero', { ascending: false })
         .order('sort_order', { ascending: true }),
     ])
   : [{ data: null }, { data: null }]
 type Foto = { url: string; kredit?: { text: string; href: string | null } }
 const fotoPerStopp = new Map<string, Foto>()
 for (const r of (egnaBilder ?? []) as Array<{ id: string; image_url: string | null }>) {
   if (r.image_url && /^https:\/\//.test(r.image_url) && !r.image_url.includes('images.unsplash.com')) {
     fotoPerStopp.set(String(r.id), { url: r.image_url })
   }
 }
 for (const f of (lagradeFoton ?? []) as Array<{ place_id: string; url: string; credit: string | null; source: string | null; source_ref: string | null }>) {
   const id = String(f.place_id)
   if (fotoPerStopp.has(id) || !/^https:\/\//.test(f.url) || f.url.includes('images.unsplash.com')) continue
   // Commons-bilder kräver fotograf och licens; de står under listan.
   const wiki = f.source === 'wikimedia'
   if (wiki && !f.credit) continue
   fotoPerStopp.set(id, {
     url: wiki ? commonsTumme(f.url, 330) : f.url,
     ...(wiki ? { kredit: { text: f.credit!.replace(/^Foto:\s*/, '').replace(/,\s*Wikimedia Commons$/, ''), href: f.source_ref } } : {}),
   })
 }

 // Längs vägen: öar och stopp i en lista, i ordning från start till mål.
 const poster: Array<LangsPost & { t: number }> = [
   ...islands.map(o => {
     const b = OBILDER[o.slug]
     return {
     key: `o-${o.slug}`,
     namn: o.name,
     typ: 'Ö',
     under: o.regionLabel,
     ikon: 'island' as const,
     farg: '#1e5c82',
     distKm: o.distKm,
     href: `/o/${o.slug}`,
     o: { slug: o.slug, chips: o.chips },
     ...(b ? {
       bild: commonsTumme(b.url, 330),
       kredit: { text: `${b.fotograf}, ${b.licens}`, href: b.kalla },
     } : {}),
     t: o.t,
   }
   }),
   ...sortedStops.map(s => ({
     key: `s-${s.id}`,
     namn: s.name,
     typ: REASON_SHORT[s.reason] ?? s.reason,
     under: s.island ?? '',
     ikon: REASON_ICON[s.reason] ?? ('pin' as const),
     farg: REASON_COLOR[s.reason] ?? '#1e5c82',
     distKm: s.distance_from_line_km,
     href: `/upptack/${s.id}`,
     stopp: { lat: s.lat, lng: s.lng },
     ...((f => f ? { bild: f.url, ...(f.kredit ? { kredit: f.kredit } : {}) } : {})(fotoPerStopp.get(String(s.id)))),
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
   // Vinden över dagen: varannan timme, sex värden (~10 h). Klockslag i svensk tid.
   timmar: forecast.overDagen
     .filter((_, i) => i % 2 === 0)
     .slice(0, 6)
     .map(h => ({
       klocka: new Intl.DateTimeFormat('sv-SE', { hour: '2-digit', timeZone: 'Europe/Stockholm' }).format(new Date(h.timeIso)),
       ms: h.speedMs,
       grad: h.directionDeg,
       band: classifyBand(h.speedMs),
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
     poster={poster.map(({ t: _t, ...p }) => p)}
     intressen={interests}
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
