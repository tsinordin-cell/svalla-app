import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createServerSupabaseClient as createClient } from '@/lib/supabase-server'
import type { ScoredStop } from '@/lib/planner'
import { crossTrack } from '@/lib/planner'
import { buildRouteForecast } from '@/lib/routeForecast'
import { islandsAlongRoute } from '@/lib/islandsAlongRoute'
import { PASSAGER } from '@/lib/farbaraPassager'
import Forslag, { type Variant, type Langs } from './Forslag'

/**
 * Tre utseenden för ruttsidan (2026-12-10, Tom: "JAG VILL HA PREMIUM").
 * Samma riktiga rutt och data som /planera/[id], tre olika sätt att visa den.
 * ?v=a karta först, ?v=b siffror och tidslinje, ?v=c mörk kväll.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: ruttsidan',
  robots: { index: false, follow: false },
}

const TESTRUTT = '0306a769-acdf-4f3a-b9e5-b1a6758a60fd'

const REASON_ICON: Record<string, string> = {
  'Krog längs rutten': 'utensils',
  'Bastu längs rutten': 'sun',
  'Badplats längs rutten': 'waves',
  'Brygga att lägga till vid': 'anchor',
  'Naturupplevelse längs rutten': 'leaf',
  'Bränslestopp längs rutten': 'fuel',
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
// Samma vita linjeikoner som kartmarkörerna på /planera/[id].
const MARKER_SVG: Record<string, string> = {
  utensils: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h0a2 2 0 0 0 2-2V2"/><line x1="5" y1="11" x2="5" y2="22"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg>',
  waves: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2"/><path d="M2 12c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2"/><path d="M2 18c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2"/></svg>',
  anchor: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2"/><path d="M12 7v13"/><path d="M5 15a7 7 0 0 0 14 0"/><line x1="8" y1="11" x2="16" y2="11"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19.2 2.96c1.4 9.3-3.8 15.04-8.2 17.04Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6"/></svg>',
  fuel: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="22" x2="15" y2="22"/><line x1="4" y1="9" x2="14" y2="9"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/></svg>',
  pin: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
}

type Rad = {
  id: string; start_name: string; end_name: string
  start_lat: number; start_lng: number; end_lat: number; end_lng: number
  interests: string[] | null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  suggested_stops: any
  status: string
}

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { v } = await searchParams
  const variant: Variant = v === 'b' ? 'b' : v === 'c' ? 'c' : 'a'

  const supabase = await createClient()
  const { data } = await supabase.rpc('planerad_rutt', { p_id: TESTRUTT }).maybeSingle()
  const r = data as Rad | null
  if (!r) notFound()

  const stops: ScoredStop[] = Array.isArray(r.suggested_stops) ? r.suggested_stops : []
  const forecast = await buildRouteForecast(
    r.start_name, r.start_lat, r.start_lng, r.end_name, r.end_lat, r.end_lng,
  ).catch(() => null)
  const islands = islandsAlongRoute(r.start_lat, r.start_lng, r.end_lat, r.end_lng)

  const t = (lat: number, lng: number) =>
    crossTrack(lat, lng, r.start_lat, r.start_lng, r.end_lat, r.end_lng).t

  // Öar och stopp i en lista, i den ordning man passerar dem.
  const langs: Langs[] = [
    ...islands.map(i => ({
      key: `o-${i.slug}`, namn: i.name, typ: 'Ö', under: i.regionLabel,
      ikon: 'island', farg: '#1e5c82', distKm: i.distKm, t: i.t, href: `/o/${i.slug}`,
    })),
    ...stops.map(s => ({
      key: `s-${s.id}`, namn: s.name, typ: REASON_SHORT[s.reason] ?? s.reason,
      under: s.island ?? '', ikon: REASON_ICON[s.reason] ?? 'pin',
      farg: REASON_COLOR[s.reason] ?? '#1e5c82', distKm: s.distance_from_line_km,
      t: t(s.lat, s.lng), href: `/upptack/${s.id}`,
    })),
  ].sort((a, b) => a.t - b.t)

  const mapStops = stops.map(s => ({
    lat: s.lat, lng: s.lng, name: s.name, reason: s.reason,
    color: REASON_COLOR[s.reason] ?? '#1e5c82',
    emoji: MARKER_SVG[REASON_ICON[s.reason] ?? 'pin'] ?? MARKER_SVG.pin ?? '',
  }))

  // Var på sträckan varje känd passage ligger, för tidslinjen i förslag B.
  const passageT: Record<string, number> = {}
  for (const p of PASSAGER) {
    const m = p.mittlinje[Math.floor(p.mittlinje.length / 2)]
    if (m) passageT[p.namn] = t(m[0], m[1])
  }

  return (
    <Forslag
      variant={variant}
      rutt={{
        id: r.id, start: r.start_name, mal: r.end_name,
        startLat: r.start_lat, startLng: r.start_lng, endLat: r.end_lat, endLng: r.end_lng,
        intressen: Array.isArray(r.interests) ? r.interests : [],
      }}
      langs={langs}
      mapStops={mapStops}
      passageT={passageT}
      vind={forecast ? {
        band: forecast.summary.band,
        medelMs: forecast.summary.avgSpeedMs,
        byarMs: forecast.summary.maxGustMs,
        punkter: forecast.waypoints.map(w => ({
          namn: w.name,
          ms: w.forecast?.speedMs ?? null,
          grad: w.forecast?.directionDeg ?? null,
          kompass: w.forecast?.directionCompass ?? null,
        })),
      } : null}
    />
  )
}
