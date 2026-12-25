/**
 * Publik data till /upptack/[id], cachad så en crawlrunda inte slår mot
 * databasen en gång per platssida.
 *
 * BAKGRUND (2026-12-21): sitemapen har ~1 051 /upptack-adresser. Sidan hade
 * revalidate = 3600, så nästan varje plats var inaktuell när en crawler
 * svepte över alla URL:er. Varje träff blev ISR-förnyelse: generateMetadata
 * och sidan hämtade restaurangen var för sig, plus foton, turer, rutter,
 * betyg och närliggande platser. Cirka 7 frågor × 1 051 sidor ≈ 7 400
 * Supabase-anrop. HTML:en låg i CDN (x-nextjs-prerender), men förnyelsen
 * körde ändå funktionen.
 *
 * Sidan läser bara publik data. Inloggning, sparade platser, egna omdömen
 * och ägarrutan hämtas i webbläsaren. Cachen får därför delas mellan alla
 * besökare. Använd ALDRIG createServerSupabaseClient här.
 */
import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import { kastaVidDatabasfel } from '@/lib/databasfel'
import { hamtaMedOmforsok, PLATSFRAGA_TIMEOUT_MS } from '@/lib/hamtaMedOmforsok'
import { hamtaAllaSidor } from '@/lib/hamtaAllaSidor'
import { turTitel } from '@/lib/turTitel'

/** HTML-ISR: en crawlrunda var tredje–fjärde dag ska träffa färsk cache. */
export const PLATS_SIDA_REVALIDATE_S = 604800

/**
 * Datacache för publik platsdata. Måste vara minst lika lång som sidans ISR.
 * Next sätter ruttens revalidate till det lägsta värdet bland sidan och
 * cacherna den läser. En timme här hade tvingat tillbaka /upptack/[id] till
 * 1 h, och crawlrundan hade åter förnyat varje sida. On-demand-taggar tömmer
 * cachen när omdöme, foto, tur eller platsfakta sparas.
 */
export const PLATS_DATA_REVALIDATE_S = 604800

export const PLATS_LISTA_TAG = 'plats-lista'
export const PLATS_TURER_TAG = 'plats-turer'
export const PLATS_RUTTER_TAG = 'plats-rutter'

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const PLATS_SIDA_KOLUMNER =
  'id, slug, name, latitude, longitude, images, menu, menu_url, opening_hours, opening_hours_json, description, tags, core_experience, type, categories, best_for, facilities, seasonality, archipelago_region, island, contact_phone, phone, email, website, booking_url, instagram, facebook, formatted_address, postal_code, city, google_rating, google_ratings_total, google_place_id, google_photo_refs, google_rating_updated, verified_at, endast_medlemmar, image_url'

export function platsIdTag(placeId: string): string {
  return `plats-id:${placeId}`
}

export function platsSlugTag(slug: string): string {
  return `plats-slug:${slug}`
}

/** Next avkodar inte dynamiska segment (åäö-slugs). Ogiltig kodning lämnas orörd. */
export function avkodaPlatsId(raw: string): string {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export type PlatsRad = Record<string, unknown> & {
  id: string
  slug?: string | null
  name: string
  latitude?: number | null
  longitude?: number | null
  island?: string | null
}

export type PlatsFotoRad = {
  url: string
  credit: string | null
  source: string | null
  source_ref: string | null
  sort_order: number | null
  is_hero: boolean | null
}

export type PlatsTurRad = {
  id: string
  image: string
  location_name: string | null
  created_at: string
  user_id: string
  users: { username: string }
}

export type PlatsRuttRad = {
  id: string
  title?: string | null
  start_location?: string | null
  destination?: string | null
  duration_label?: string | null
  best_for?: string[] | null
  cover_image?: string | null
  waypoints: { lat: number; lng: number }[]
}

export type NaraPlatsRad = {
  id: string
  slug: string | null
  name: string
  type: string | null
  island: string | null
  latitude: number
  longitude: number
}

export type PlatsSidaBundle = {
  rad: PlatsRad
  foton: PlatsFotoRad[]
  turer: PlatsTurRad[]
  rutter: PlatsRuttRad[]
  betyg: number[]
  naraUnderlag: NaraPlatsRad[]
}

async function hamtaPlatsRadLive(idOrSlug: string): Promise<PlatsRad | null> {
  const supabase = createPublicSupabaseClient()
  const col = UUID_RE.test(idOrSlug) ? 'id' : 'slug'
  const { data, error } = await hamtaMedOmforsok(
    (signal) =>
      supabase
        .from('restaurants')
        .select(PLATS_SIDA_KOLUMNER)
        .eq(col, idOrSlug)
        .abortSignal(signal)
        .maybeSingle(),
    PLATSFRAGA_TIMEOUT_MS,
  )
  kastaVidDatabasfel(error, 'upptack/[id]')
  return (data as PlatsRad | null) ?? null
}

/**
 * Rader som har rättats direkt i databasen. Datacachen överlever en driftsättning, så utan ny
 * nyckel visas den gamla texten i upp till sju dagar. Höj siffran, eller lägg till platsens slug
 * och id, när en rad rättas utanför appen.
 */
const RAD_VERSION: Record<string, string> = {
  // Grisslehamns två poster för samma gästhamn blev en, 2026-12-24.
  'grisslehamns-marina-och-camping': '2',
  '74f9eed2-c442-4950-8ae9-dfa37fe5762f': '2',
}

function cachaPlatsRad(idOrSlug: string): Promise<PlatsRad | null> {
  const taggar = UUID_RE.test(idOrSlug)
    ? [platsIdTag(idOrSlug), PLATS_LISTA_TAG]
    : [platsSlugTag(idOrSlug), PLATS_LISTA_TAG]
  return unstable_cache(
    () => hamtaPlatsRadLive(idOrSlug),
    [`plats-rad-v${RAD_VERSION[idOrSlug] ?? '1'}`, idOrSlug],
    { revalidate: PLATS_DATA_REVALIDATE_S, tags: taggar },
  )()
}

/**
 * En platsrad per slug eller UUID. React cache() gör att generateMetadata
 * och sidkroppen delar samma hämtning. En cachad null litas inte på: en ny
 * plats ska synas direkt, inte efter en timme.
 */
export const hamtaPlatsRad = cache(async (rawIdOrSlug: string): Promise<PlatsRad | null> => {
  const idOrSlug = avkodaPlatsId(rawIdOrSlug)
  const cached = await cachaPlatsRad(idOrSlug)
  if (cached) return cached
  return hamtaPlatsRadLive(idOrSlug)
})

async function hamtaFotonLive(placeId: string): Promise<PlatsFotoRad[]> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('place_photos')
    .select('url, credit, source, source_ref, sort_order, is_hero')
    .eq('place_id', placeId)
    .order('is_hero', { ascending: false })
    .order('sort_order', { ascending: true })
    .limit(12)
  kastaVidDatabasfel(error, 'upptack/[id] foton')
  return (data ?? []) as PlatsFotoRad[]
}

async function hamtaBetygLive(placeId: string): Promise<number[]> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase.from('reviews').select('rating').eq('place_id', placeId)
  kastaVidDatabasfel(error, 'upptack/[id] betyg')
  return ((data ?? []) as Array<{ rating?: number | null }>)
    .map((r) => r.rating)
    .filter((n): n is number => typeof n === 'number')
}

type TurRadLive = {
  id: string
  image: string | null
  location_name: string | null
  created_at: string
  user_id: string
  username: string
}

async function hamtaTurerLive(): Promise<TurRadLive[]> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('trips')
    .select('id, image, location_name, created_at, user_id')
    .is('deleted_at', null)
    .not('image', 'is', null)
    .order('created_at', { ascending: false })
    .limit(60)
  kastaVidDatabasfel(error, 'upptack/[id] turer')
  const rader = (data ?? []) as Array<{
    id: string
    image: string | null
    location_name: string | null
    created_at: string
    user_id: string
  }>
  const uids = [...new Set(rader.map((t) => t.user_id).filter(Boolean))]
  const namn = await hamtaTurnamn(uids)
  return rader.map((t) => ({ ...t, username: namn[t.user_id] ?? 'Seglare' }))
}

async function hamtaRutterLive(): Promise<PlatsRuttRad[]> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('tours')
    .select('id, title, duration_label, start_location, destination, waypoints, best_for, cover_image')
    .order('title', { ascending: true })
    .limit(200)
  kastaVidDatabasfel(error, 'upptack/[id] rutter')
  return ((data ?? []) as PlatsRuttRad[]).map((t) => (t.title ? { ...t, title: turTitel(t.title) } : t))
}

async function hamtaNaraUnderlagLive(): Promise<NaraPlatsRad[]> {
  const supabase = createPublicSupabaseClient()
  // PostgREST ger högst 1 000 rader per anrop. limit(3000) räckte inte när
  // platsdatabasen passerade 1 000 synliga platser, så listan hämtas i sidor.
  const { data, error } = await hamtaAllaSidor((fran, till) =>
    supabase
      .from('restaurants')
      .select('id, slug, name, type, island, latitude, longitude')
      .not('latitude', 'is', null)
      .order('id', { ascending: true })
      .range(fran, till),
  )
  kastaVidDatabasfel(error, 'upptack/[id] närliggande')
  return ((data ?? []) as NaraPlatsRad[]).filter(
    (p) => typeof p.latitude === 'number' && typeof p.longitude === 'number',
  )
}

const hamtaFotonCachat = (placeId: string) =>
  unstable_cache(() => hamtaFotonLive(placeId), ['plats-foton-v1', placeId], {
    revalidate: PLATS_DATA_REVALIDATE_S,
    tags: [platsIdTag(placeId)],
  })()

const hamtaBetygCachat = (placeId: string) =>
  unstable_cache(() => hamtaBetygLive(placeId), ['plats-betyg-v1', placeId], {
    revalidate: PLATS_DATA_REVALIDATE_S,
    tags: [platsIdTag(placeId)],
  })()

const hamtaTurerCachat = unstable_cache(hamtaTurerLive, ['plats-turer-v1'], {
  revalidate: PLATS_DATA_REVALIDATE_S,
  tags: [PLATS_TURER_TAG],
})

const hamtaRutterCachat = unstable_cache(hamtaRutterLive, ['plats-rutter-v1'], {
  revalidate: PLATS_DATA_REVALIDATE_S,
  tags: [PLATS_RUTTER_TAG],
})

const hamtaNaraUnderlagCachat = unstable_cache(hamtaNaraUnderlagLive, ['plats-nara-v2'], {
  revalidate: PLATS_DATA_REVALIDATE_S,
  tags: [PLATS_LISTA_TAG],
})

async function hamtaTurnamn(userIds: string[]): Promise<Record<string, string>> {
  if (userIds.length === 0) return {}
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase.from('users').select('id, username').in('id', userIds)
  kastaVidDatabasfel(error, 'upptack/[id] turnamn')
  const map: Record<string, string> = {}
  for (const u of data ?? []) {
    if (u?.id) map[u.id] = u.username ?? 'Seglare'
  }
  return map
}

export function turerTillPlatsen(
  turer: Array<{
    id: string
    image: string | null
    location_name: string | null
    created_at: string
    user_id: string
    username?: string
  }>,
  island: string | null | undefined,
  name: string,
): PlatsTurRad[] {
  const platsOrd = [island, name].filter(Boolean).map((v) => String(v).toLowerCase().trim())
  return turer
    .filter((t) => {
      if (!t.image) return false
      const plats = ((t.location_name ?? '').split(',')[0] ?? '').toLowerCase().trim()
      return plats.length > 0 && platsOrd.includes(plats)
    })
    .slice(0, 6)
    .map((t) => ({
      id: t.id,
      image: t.image as string,
      location_name: t.location_name,
      created_at: t.created_at,
      user_id: t.user_id,
      users: { username: t.username ?? 'Seglare' },
    }))
}

function haversineNM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3440.065
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function rutterNaraPlatsen(
  rutter: PlatsRuttRad[],
  lat: number,
  lng: number,
  maxNm = 3,
  limit = 3,
): PlatsRuttRad[] {
  return rutter
    .filter((t) => Array.isArray(t.waypoints) && t.waypoints.length > 0)
    .map((t) => ({
      t,
      nm: Math.min(...t.waypoints.map((wp) => haversineNM(lat, lng, wp.lat, wp.lng))),
    }))
    .filter((x) => x.nm <= maxNm)
    .sort((a, b) => a.nm - b.nm)
    .slice(0, limit)
    .map((x) => x.t)
}

export function naraPlatserFran(
  alla: NaraPlatsRad[],
  plats: { id: string; latitude: number; longitude: number },
  maxKm = 20,
  limit = 6,
): Array<NaraPlatsRad & { km: number }> {
  return alla
    .filter((p) => p.id !== plats.id && typeof p.latitude === 'number' && typeof p.longitude === 'number')
    .map((p) => ({ ...p, km: haversineNM(plats.latitude, plats.longitude, p.latitude, p.longitude) * 1.852 }))
    .filter((p) => p.km <= maxKm)
    .sort((a, b) => a.km - b.km)
    .slice(0, limit)
}

export function snittBetyg(betyg: number[]): { avg: number | null; count: number } {
  if (betyg.length === 0) return { avg: null, count: 0 }
  return { avg: betyg.reduce((a, n) => a + n, 0) / betyg.length, count: betyg.length }
}

/** All publik sidodata. Saknad plats ger null; anroparen kör notFound(). */
export const hamtaPlatsSidaBundle = cache(async (rawIdOrSlug: string): Promise<PlatsSidaBundle | null> => {
  const rad = await hamtaPlatsRad(rawIdOrSlug)
  if (!rad) return null

  const harLage = typeof rad.latitude === 'number' && typeof rad.longitude === 'number'
  const [foton, turerRaw, rutter, betyg, naraUnderlag] = await Promise.all([
    hamtaFotonCachat(rad.id),
    hamtaTurerCachat(),
    harLage ? hamtaRutterCachat() : Promise.resolve([] as PlatsRuttRad[]),
    hamtaBetygCachat(rad.id),
    harLage ? hamtaNaraUnderlagCachat() : Promise.resolve([] as NaraPlatsRad[]),
  ])

  const turer = turerTillPlatsen(turerRaw, rad.island, rad.name)

  return { rad, foton, turer, rutter, betyg, naraUnderlag }
})
