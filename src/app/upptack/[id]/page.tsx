import { serializeForScript } from '@/lib/serializeForScript'
import { kastaVidDatabasfel } from '@/lib/databasfel'
import { hamtaMedOmforsok, PLATSFRAGA_TIMEOUT_MS } from '@/lib/hamtaMedOmforsok'
import { forbyggUrval } from '@/lib/forbygge'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import type { Restaurant } from '@/lib/supabase'
import Image from 'next/image'
import Link from 'next/link'
import PlatsTillbakaPil from '@/components/PlatsTillbakaPil'
import { notFound } from 'next/navigation'
import ReviewSection from '@/components/ReviewForm'
import BookmarkButton from '@/components/BookmarkButton'
import ShareButton from '@/components/ShareButton'
import PlaceContactSection from '@/components/PlaceContactSection'
import PlacePremiumHeader from '@/components/PlacePremiumHeader'
import PlaceFactsSection from '@/components/PlaceFactsSection'
import PlaceFAQSection from '@/components/PlaceFAQSection'
import PlaceHeroGallery from '@/components/PlaceHeroGallery'
import { FÖRHANDSBILDER } from './forhandsbilder'
import PlaceMiniMap from '@/components/PlaceMiniMap'
import PlaceAgarRuta from '@/components/PlaceAgarRuta'
import { platsKategori } from '@/lib/platskategori'
import TrackPlaceView from '@/components/TrackPlaceView'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import type { Metadata } from 'next'
import { fixMojibake, fixMojibakeLista } from '@/lib/mojibake'
import { regionEtikett } from '@/lib/regionEtikett'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { metaBeskrivning } from '@/lib/metaBeskrivning'
import { platsRattelse } from '@/lib/platsRattelser'

// PRESTANDA (2026-08-02): stod tidigare på 60 s "för att uppdatera recensioner
// ofta". Med 699 platssidor hann cachen nästan alltid gå ut mellan två besök på
// samma sida, så i praktiken byggdes varje sida om vid varje besök —
// x-vercel-cache: MISS genomgående och ~3-4 s svarstid.
// Platsdata (namn, bilder, öppettider) ändras via /admin och recensioner är
// sällsynta; en timme är gott om färskhet och gör att de allra flesta besök
// serveras direkt från CDN:en i stället.
export const revalidate = 3600

/**
 * Förgenerera alla platssidor.
 *
 * Utan generateStaticParams behandlar Next.js en dynamisk route som
 * on-demand-renderad (`ƒ` i byggutdata) och sidorna hamnar aldrig i CDN-cachen
 * — verifierat live 2026-08-02: `x-vercel-cache: MISS` på varje besök, även
 * efter att cookie-beroendet tagits bort och revalidate satts till en timme.
 * Samma sak drabbade /ta-dig-till tidigare, se CLAUDE.md punkt 7.
 *
 * Med förgenerering byggs sidorna en gång och serveras därefter från cache,
 * med ISR-uppdatering en gång i timmen.
 */
export async function generateStaticParams() {
  try {
    const supabase = createPublicSupabaseClient()
    const { data } = await supabase
      .from('restaurants')
      .select('id, slug')
      .order('id')
    // Föredra slug (snyggare URL och det sitemapen pekar på), fallback till id.
    // Förhandsvisningar förbygger bara ett fåtal, se lib/forbygge.ts.
    return forbyggUrval((data ?? []).map((r: { id: string; slug: string | null }) => ({
      id: r.slug || r.id,
    })))
  } catch {
    // Hellre on-demand-rendering än ett trasigt bygge.
    return []
  }
}

/**
 * Hämta restaurang via slug ELLER UUID. UUIDv4 har 36 tecken med bindestreck.
 * Slugs är kortare och innehåller bara a-z/0-9/-. Vi försöker slug först
 * (snyggare URL), fallback till UUID för bakåtkompatibilitet.
 */
// Platstyper som ingen driver som verksamhet.
const UTAN_DRIFT = new Set(['pier', 'nature_harbor', 'anchorage', 'beach', 'pumpout', 'nature'])

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
async function fetchRestaurant(rawIdOrSlug: string, columns: string) {
  // Next avkodar inte dynamiska segment (CLAUDE.md p13/p33): /upptack/svartsö-…
  // kommer in som svarts%C3%B6-… och matchade aldrig sluggen i databasen.
  // Fem synliga platser visade därför "Platsen kunde inte hittas" (revision
  // 2026-10-02). decodeURIComponent är en no-op för ASCII-slugs och UUID:n.
  let idOrSlug = rawIdOrSlug
  try { idOrSlug = decodeURIComponent(rawIdOrSlug) } catch { /* ogiltig kodning: slå upp som den är */ }
  const supabase = createPublicSupabaseClient()
  const isUuid = UUID_RE.test(idOrSlug)
  const col = isUuid ? 'id' : 'slug'
  // Avbryt efter 10 s och försök en gång till vid tillfälligt fel (2026-12-12).
  // Signalen är AbortSignal.timeout(10_000), samma gräns som i articles.ts.
  // En hängande fråga ska inte vänta i två minuter. Saknad rad och ogiltigt
  // värde försöks inte om. Två fel kastas nedan, så den cachade sidan står kvar.
  const { data, error } = await hamtaMedOmforsok((signal) =>
    supabase
      .from('restaurants')
      .select(columns)
      .eq(col, idOrSlug)
      .abortSignal(signal)
      .maybeSingle(),
    PLATSFRAGA_TIMEOUT_MS,
  )
  // Databasfel kastas, så att den cachade platssidan står kvar vid ett avbrott i stället
  // för att bli 404 (avbrottet 30 okt–3 nov; src/lib/databasfel.ts).
  kastaVidDatabasfel(error, 'upptack/[id]')
  return data
}

/** Typord för titel, metabeskrivning och nyckelord (små bokstäver). */
const META_TYP_ORD: Record<string, string> = {
  restaurant: 'restaurang', cafe: 'kafé', bar: 'bar',
  marina: 'gästhamn', harbor: 'hamn', anchorage: 'naturhamn', nature_harbor: 'naturhamn',
  fuel: 'tankställe', fuel_station: 'tankställe',
  beach: 'badplats', sauna: 'bastu', shop: 'butik', hotel: 'hotell', nature: 'naturplats',
  attraction: 'sevärdhet',
  // Vandrarhem och stugor fanns i databasen utan typord ("Möja vandrarhem · Hotell", full-19 k036), och camping
  // läggs till enligt Toms beslut 4 (mallarnas runda 5, 2026-11-10; boendetyperna i src/lib/platstyper.ts).
  hostel: 'vandrarhem', cabin: 'stugor', camping: 'camping',
  // Omtaget av /upptack 2026-11-27 (Toms beslut A).
  pier: 'brygga', pumpout: 'tömningsstation', service: 'båtservice',
}

/**
 * schema.org-typ per platstyp. Förut var ALLA platser "Restaurant" med
 * priceRange "$$" – även bad, hamnar och bastur. Påhittat pris och fel typ
 * är fel fakta i Googles ögon (Tom 2026-09-23).
 */
const SCHEMA_TYP: Record<string, string> = {
  restaurant: 'Restaurant', cafe: 'CafeOrCoffeeShop', bar: 'BarOrPub',
  hotel: 'Hotel', hostel: 'Hostel', camping: 'Campground', cabin: 'LodgingBusiness',
  beach: 'Beach', fuel: 'GasStation', fuel_station: 'GasStation',
  nature: 'TouristAttraction', attraction: 'TouristAttraction', sauna: 'TouristAttraction',
  marina: 'TouristAttraction', harbor: 'TouristAttraction',
  anchorage: 'TouristAttraction', nature_harbor: 'TouristAttraction',
  pier: 'TouristAttraction', shop: 'Store',
}

/** Öns sida på Svalla, om platsens ö-fält motsvarar en ö vi har (exakt namn). */
const OAR_EFTER_NAMN = new Map(ALL_ISLANDS.map(o => [o.name.toLowerCase(), o.slug]))
function oSidaFor(island: string | null | undefined): { namn: string; slug: string } | null {
  if (!island) return null
  const slug = OAR_EFTER_NAMN.get(island.trim().toLowerCase())
  return slug ? { namn: island.trim(), slug } : null
}

function kmTextSv(km: number): string {
  return km < 1 ? `${Math.round(km * 1000 / 50) * 50} m` : `${km.toFixed(1).replace('.', ',')} km`
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
 const { id } = await params
 const data = await fetchRestaurant(
   id,
   'id, name, description, island, image_url, tags, slug, google_photo_refs, type, archipelago_region',
 ) as {
   id: string; name: string; description?: string; island?: string;
   type?: string | null; archipelago_region?: string | null;
   image_url?: string; tags?: string[]; slug?: string;
   google_photo_refs?: { reference: string }[] | null;
 } | null
 // SOFT-404-SKYDD: notFound() måste kastas HÄR, inte bara i sidkroppen.
  // loading.tsx gör att svaret streamas — 200-statusen flushas med skalet
  // innan sidkroppen hunnit köra, så ett notFound() där ger 404-INNEHÅLL
  // med STATUS 200 (soft 404, uppmätt live 2026-08-12 på samtliga rutter
  // med loading.tsx). generateMetadata körs före headers och är därför
  // enda stället som kan sätta riktig 404-status.
 if (!data) notFound()
 // Canonical pekar alltid på slug-URL om sluggen finns, annars UUID
 const canonicalPath = data.slug ?? data.id
 // SEO (Tom 2026-09-23): titel och reservbeskrivning ska säga VAD platsen är
 // och VAR den ligger. Den gamla reserven ("… – mat och dryck längs kusten")
 // och de fasta nyckelorden ("skärgårdsrestaurang", "Stockholms skärgård")
 // stod även på bad, bastur och hamnar i Bohuslän – fel fakta.
 const typOrd = data.type ? (META_TYP_ORD[data.type] ?? null) : null
 const region = regionEtikett(data.archipelago_region)
 const plats = [data.island, region].filter(Boolean).join(', ')
 const desc = data.description
   ?? `${data.name}${typOrd ? `: ${typOrd}` : ''}${plats ? `, ${plats}` : ''}. Läge och karta på Svalla.`
 const keywords = [
 data.name?.toLowerCase(),
 typOrd && data.island ? `${typOrd} ${data.island.toLowerCase()}` : null,
 typOrd && region ? `${typOrd} ${region.toLowerCase()}` : null,
 region,
 ...(Array.isArray(data.tags) ? data.tags : []),
 ].filter(Boolean) as string[]
 const titelTyp = typOrd ? typOrd.charAt(0).toUpperCase() + typOrd.slice(1) : null
 const titel = titelTyp ? `${data.name} · ${titelTyp}${data.island ? `, ${data.island}` : ''}` : data.name

 /**
  * OG-image — peka till vår CUSTOM OG-route som bygger ett premium-card
  * med Google-foto som bakgrund + Svalla-branding ovanpå (logo, namn,
  * lokation, rating). Mycket mer premium än rå Google-bild.
  *
  * Routen ligger i /api/og/upptack/[id]/route.tsx och cachar 1h.
  */
 const SITE = 'https://svalla.se'
 const ogUrl = `${SITE}/api/og/upptack/${canonicalPath}`
 const ogWidth = 1200
 const ogHeight = 630

 return {
 title: titel,
 description: metaBeskrivning(desc),
 keywords,
 alternates: { canonical: `${SITE}/upptack/${canonicalPath}` },
 openGraph: {
 title: `${data.name} | Svalla`,
 description: metaBeskrivning(desc),
 images: [{ url: ogUrl, width: ogWidth, height: ogHeight, alt: data.name }],
 url: `${SITE}/upptack/${canonicalPath}`,
 type: 'website',
 locale: 'sv_SE',
 },
 twitter: {
 card: 'summary_large_image',
 title: `${data.name} | Svalla`,
 description: metaBeskrivning(desc),
 images: [ogUrl],
 },
 }
}

export default async function RestaurantPage({ params }: { params: Promise<{ id: string }> }) {
 const { id: idOrSlug } = await params
 const supabase = createPublicSupabaseClient()

 const data = await fetchRestaurant(
   idOrSlug,
   'id, slug, name, latitude, longitude, images, menu, menu_url, opening_hours, opening_hours_json, description, tags, core_experience, type, categories, best_for, facilities, seasonality, archipelago_region, island, contact_phone, phone, email, website, booking_url, instagram, facebook, formatted_address, postal_code, city, google_rating, google_ratings_total, google_place_id, google_photo_refs, google_rating_updated, verified_at, endast_medlemmar'
 )
 if (!data) notFound()
 // Sanera dubbelkodad UTF-8 innan raden anvands. En del platsdata har
 // importerats med fel teckenkodning, sa taggar visades som "mÃ¶lle" och
 // "Ã¶resund" i stallet for "molle"/"oresund" (upptackt 2026-08-01).
 // Datan bor stadas i databasen ocksa, men detta gor att inget nagonsin
 // visas trasigt for besokaren. fixMojibake ar idempotent — korrekt text
 // passerar orord. Se src/lib/mojibake.ts.
 const raden = data as unknown as Record<string, unknown>
 for (const nyckel of ['name', 'description', 'core_experience', 'island', 'formatted_address', 'city'] as const) {
   const v = raden[nyckel]
   if (typeof v === 'string') raden[nyckel] = fixMojibake(v)
 }
 for (const nyckel of ['tags', 'best_for', 'categories', 'facilities'] as const) {
   if (Array.isArray(raden[nyckel])) raden[nyckel] = fixMojibakeLista(raden[nyckel] as string[])
 }
 // Förvaltarens egna rättelser (src/lib/platsRattelser.ts) läggs efter beskrivningen.
 const rattelse = platsRattelse(raden.slug as string | null | undefined)
 if (rattelse?.beskrivningTillagg) {
   const fore = typeof raden.description === 'string' ? raden.description.trim() : ''
   raden.description = fore ? `${fore} ${rattelse.beskrivningTillagg}` : rattelse.beskrivningTillagg
 }
 const r = data as unknown as Restaurant & { slug?: string; postal_code?: string | null; city?: string | null }
 // Verklig UUID — används för reviews/place-relations som har FK till restaurants.id
 const id = r.id
 // Canonical slug-URL för länkar och delningar
 const canonicalPath = r.slug ?? r.id

 // ── place_photos: lagrade kopior av platsens Google-foton ──────────────────
 // (scripts/cache-google-photos.mjs, source='google'). Visas först i galleriet;
 // se placePhotos nedan för ordningen. Felar tyst om platsen saknar rader.
 // PRESTANDA (2026-08-02): de här fyra frågorna är oberoende av varandra och
 // kördes tidigare i serie, en efter en. Varje led lade på full nätverkslatens
 // mot Supabase — platssidan låg på ~4 s TTFB, och det är sajtens tyngsta
 // sidtyp (699 sidor). Nu körs de parallellt. Bara users-uppslaget nedan är
 // äkta beroende (det behöver user_id från trips).
 //
 // place_photos: lagrade kopior av Google-foton, se ovan.
 //
 // tours: hoppas över helt när platsen saknar koordinater — nearbyTours blir
 // ändå tom då, så anropet var rent slöseri. Frågan är dessutom begränsad nu;
 // förut hämtades HELA tours-tabellen för att sedan filtreras i JavaScript.
 const [
   { data: placePhotoRowsRaw },
   { data: recentTripsRaw },
   { data: allTours },
   { data: reviewStats },
   { data: allaPlatser },
 ] = await Promise.all([
   supabase
     .from('place_photos')
     .select('url, credit, source, source_ref, sort_order, is_hero')
     .eq('place_id', id)
     .order('is_hero', { ascending: false })
     .order('sort_order', { ascending: true })
     .limit(12),
   supabase
     .from('trips')
     .select('id, image, location_name, created_at, user_id')
     // LÄNKKONTROLL 2026-09-03: en mjukraderad tur (deleted_at satt) låg kvar
     // här och länkades från 835 sidor till en 404. Raderat är raderat.
     .is('deleted_at', null)
     .not('image', 'is', null)
     .order('created_at', { ascending: false })
     .limit(60),
   r.latitude && r.longitude
     ? supabase
         .from('tours')
         .select('id, title, usp, duration_label, start_location, destination, waypoints, best_for, cover_image')
         .order('title', { ascending: true })
         .limit(200)
     : Promise.resolve({ data: null }),
   supabase
     .from('reviews')
     .select('rating')
     .eq('place_id', id),
   // I närheten: alla synliga platser med läge (RLS döljer dolda). ~600 rader.
   r.latitude && r.longitude
     ? supabase
         .from('restaurants')
         .select('id, slug, name, type, island, latitude, longitude')
         .not('latitude', 'is', null)
         .limit(3000)
     : Promise.resolve({ data: null }),
 ])

 const placePhotoRowsDb = (placePhotoRowsRaw ?? []) as Array<{ url: string; credit: string | null; source: string | null; source_ref: string | null; sort_order: number | null; is_hero: boolean | null }>
 // ENDAST FÖRHANDSVISNING, se forhandsbilder.ts. Aldrig i produktion.
 const förhandsbild = process.env.VERCEL_ENV !== 'production' && placePhotoRowsDb.length === 0 ? FÖRHANDSBILDER[id] : undefined
 const placePhotoRows = förhandsbild
   ? [{ url: förhandsbild.url, credit: förhandsbild.credit, source: 'wikimedia', source_ref: förhandsbild.source_ref, sort_order: 0, is_hero: true }]
   : placePhotoRowsDb
 // Fotograf och licens för bilder som kräver det (Wikimedia Commons, 2026-11-28).
 const fotoKrediter: Record<string, { text: string; href: string | null }> = Object.fromEntries(
   placePhotoRows.filter(p => p.credit && p.source === 'wikimedia').map(p => [p.url, { text: p.credit!, href: p.source_ref }]),
 )

 // Turer på platssidan (2026-11-28): förut visades de sex senaste turerna i
 // hela skärgården på varje platssida, även på en brygga på Möja. Nu bara
 // turer vars plats (första delen av location_name) är platsens ö eller namn.
 // Inga träffar ger ingen sektion.
 const platsOrd = [r.island, r.name].filter(Boolean).map(v => String(v).toLowerCase().trim())
 const tripsHar = ((recentTripsRaw ?? []) as Array<{ location_name: string | null; user_id: string }>)
   .filter(t => {
     const plats = ((t.location_name ?? '').split(',')[0] ?? '').toLowerCase().trim()
     return plats.length > 0 && platsOrd.includes(plats)
   })
   .slice(0, 6)
 const tripUids = [...new Set(tripsHar.map((t: { user_id: string }) => t.user_id).filter(Boolean))]
 const { data: tripUserRows } = tripUids.length
 ? await supabase.from('users').select('id, username').in('id', tripUids)
 : { data: [] }
 const tripUmap: Record<string, string> = {}
 for (const u of tripUserRows ?? []) {
 if (u?.id) tripUmap[u.id] = u.username ?? 'Seglare'
 }
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const recentTrips = tripsHar.map((t: any) => ({ ...t, users: { username: tripUmap[t.user_id] ?? 'Seglare' } }))

 // Rutter som passerar nära platsen (allTours hämtas parallellt ovan)
 function haversineNM(lat1: number, lon1: number, lat2: number, lon2: number): number {
 const R = 3440.065
 const dLat = (lat2 - lat1) * Math.PI / 180
 const dLon = (lon2 - lon1) * Math.PI / 180
 const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2
 return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
 }

 // Rutter som passar (2026-11-28): gränsen var 25 sjömil, vilket gav
 // Stockholm–Fjäderholmarna på Möjas sidor. Nu krävs att rutten har en
 // punkt inom 3 sjömil, och de närmaste visas först.
 type TourRad = { waypoints: { lat: number; lng: number }[] }
 const RUTT_MAX_NM = 3
 const nearbyTours = r.latitude && r.longitude
 ? ((allTours ?? []) as TourRad[])
     .filter((t: TourRad) => Array.isArray(t.waypoints) && t.waypoints.length > 0)
     .map((t: TourRad) => ({
       t,
       nm: Math.min(...t.waypoints.map((wp: { lat: number; lng: number }) => haversineNM(r.latitude!, r.longitude!, wp.lat, wp.lng))),
     }))
     .filter(x => x.nm <= RUTT_MAX_NM)
     .sort((a, b) => a.nm - b.nm)
     .slice(0, 3)
     .map(x => x.t)
 : []

 // I närheten (SEO + nytta, Tom 2026-09-23): de sex närmaste synliga
 // platserna inom 20 km, med typ och fågelvägsavstånd. Räknat från platsernas
 // egna koordinater – inga påståenden utöver läget. Ger varje platssida unikt
 // innehåll och interna länkar.
 type NaraRad = { id: string; slug: string | null; name: string; type: string | null; island: string | null; latitude: number; longitude: number }
 const naraPlatser = r.latitude && r.longitude
   ? ((allaPlatser ?? []) as NaraRad[])
       .filter(p => p.id !== r.id && typeof p.latitude === 'number' && typeof p.longitude === 'number')
       .map(p => ({ ...p, km: haversineNM(r.latitude!, r.longitude!, p.latitude, p.longitude) * 1.852 }))
       .filter(p => p.km <= 20)
       .sort((a, b) => a.km - b.km)
       .slice(0, 6)
   : []
 const oSida = oSidaFor(r.island)

 // Aggregate review stats for header (reviewStats hämtas parallellt ovan)
 const avgRating = reviewStats && reviewStats.length > 0
 ? (reviewStats.reduce((a: number, r: { rating?: number }) => a + (r?.rating ?? 0), 0) / reviewStats.length)
 : null
 const reviewCount = reviewStats?.length ?? 0

 // JSON-LD structured data
 const schemaTyp = (r.type && SCHEMA_TYP[r.type]) || 'TouristAttraction'
 const regionNamn = regionEtikett((r as Restaurant & { archipelago_region?: string | null }).archipelago_region)
 const jsonLd = {
 '@context': 'https://schema.org',
 '@type': schemaTyp,
 name: r.name,
 description: r.description ?? undefined,
 url: `https://svalla.se/upptack/${canonicalPath}`,
 ...(r.latitude && r.longitude ? {
 geo: {
 '@type': 'GeoCoordinates',
 latitude: r.latitude,
 longitude: r.longitude,
 },
 hasMap: `https://maps.apple.com/?q=${r.latitude},${r.longitude}`,
 } : {}),
 ...(r.images?.[0] ? { image: r.images[0] } : {}),
 ...(avgRating !== null ? {
 aggregateRating: {
 '@type': 'AggregateRating',
 ratingValue: avgRating.toFixed(1),
 reviewCount: reviewCount,
 bestRating: 5,
 worstRating: 1,
 },
 } : {}),
 ...(r.island || regionNamn ? {
 address: {
 '@type': 'PostalAddress',
 ...(r.island ? { addressLocality: r.island } : {}),
 ...(regionNamn ? { addressRegion: regionNamn } : {}),
 addressCountry: 'SE',
 },
 } : {}),
 ...(oSida ? { containedInPlace: { '@type': 'Place', name: oSida.namn, url: `https://svalla.se/o/${oSida.slug}` } } : {}),
 ...(r.contact_phone ? { telephone: r.contact_phone } : {}),
 }

 /**
  * Bygg bild-array i prioritetsordning (se placePhotos nedan):
  *   1. Lagrade foton (place_photos — kopior av platsens Google-foton)
  *   2. Google-foton via proxyn, bara om inga lagrade finns
  *   3. r.images, utan stockbilder
  */
 const googlePhotoRefs = ((r as Restaurant & { google_photo_refs?: { reference: string }[] | null }).google_photo_refs) ?? []
 const googlePhotoUrls = googlePhotoRefs
   .filter(p => p?.reference)
   .map(p => {
     // photoName format: "places/{placeId}/photos/{photoRef}" — encoda till base64url så vi slipper "/" i URL
     const encoded = Buffer.from(p.reference, 'utf-8').toString('base64url')
     return `/api/places/photo/${encoded}?w=1600`
   })
 /**
  * Validera URL:er strikt innan vi skickar dem till hero-galleriet.
  * Trasiga, tomma eller relativa-utan-prefix-URLer ger en trasig bild-alt
  * i UI:t — det ser oseriöst ut. Bara http(s)://, /api/ eller /-prefixerade
  * URL:er passerar.
  */
 const isValidPhotoUrl = (u: unknown): u is string =>
   typeof u === 'string' &&
   u.length > 0 &&
   (u.startsWith('http://') || u.startsWith('https://') || u.startsWith('/'))

 // Lagrade foton först; is_hero-ordningen från SELECT gör att hero-bilden hamnar först.
 const adminPhotoUrls = placePhotoRows.map(p => p.url).filter(isValidPhotoUrl)
 /**
  * Stockbilder får INTE bli hero på en platssida.
  *
  * 2026-08-05: Möja Lanthandel visade en dramatisk havsvåg från Unsplash som
  * hero. Bilden är inte tagen på platsen, men placerad överst på sidan
  * påstår den i praktiken att den är det — samma sorts osanning som de
  * påhittade färjetiderna, fast visuell.
  *
  * 56 platser saknar både eget foto och Google-foto. De faller nu igenom till
  * PlaceHeroGallerys tom-state: tonad yta med pin-ikon och en rad text. Det
  * ser avsiktligt ut i stället för falskt, och signalerar ärligt att vi inte
  * har någon bild ännu.
  *
  * Supabase-lagrade och Google-proxade bilder är oförändrade — de föreställer
  * faktiskt platsen.
  */
 const ärStockbild = (u: string) => u.includes('images.unsplash.com')
 const fallbackImages = Array.isArray(r.images)
   ? r.images.filter(isValidPhotoUrl).filter(u => !ärStockbild(u))
   : []
 /**
  * Google-fotona tas bara med när platsen saknar lagrade foton (revision
  * 2026-10-02). De lagrade fotona i place_photos är kopior av platsens tre
  * första Google-foton (scripts/cache-google-photos.mjs), så när båda fanns
  * visades samma bild två gånger. Och sedan augusti svarar Google 403: varje
  * sidvisning gjorde upp till sex anrop som alla misslyckades, och rutorna
  * blinkade förbi innan onError plockade bort dem. Priset: när Google
  * fungerar igen visas högst de tre lagrade, inte foto 4–6.
  */
 const placePhotos: string[] = [
   ...adminPhotoUrls,
   ...(adminPhotoUrls.length === 0 ? googlePhotoUrls : []),
   ...fallbackImages,
 ]

 /**
  * One-liner-genering — säger på 2 sek vad platsen är.
  * Prio: core_experience (specifikt skrivet för det), annars första meningen
  * av description (kapad till ~140 tecken). Tom plats → undefined.
  */
 const oneLiner: string | null = (() => {
   if (r.core_experience) return r.core_experience
   if (!r.description) return null
   const firstSentence = r.description.split(/(?<=[.!?])\s+/)[0]?.trim() ?? ''
   if (firstSentence.length <= 160) return firstSentence
   return firstSentence.slice(0, 140).trim() + '…'
 })()

 /**
  * Beskrivningen under rubriken (2026-11-28): första meningen visas redan som
  * one-liner i rubrikkortet. Rutan visar resten, så att samma text inte står
  * två gånger. Kapades meningen (…) visas hela beskrivningen.
  */
 const beskrivningResten: string | null = (() => {
   if (!r.description) return null
   if (r.core_experience || !oneLiner || oneLiner.endsWith('…')) return r.description
   const rest = r.description.slice(r.description.indexOf(oneLiner) + oneLiner.length).trim()
   return rest.length > 0 ? rest : null
 })()

 /**
  * Mappa rå type → svensk label för PremiumHeader och FactsSection.
  */
 const TYPE_LABEL_MAP: Record<string, string> = {
   restaurant: 'Restaurang', cafe: 'Kafé', bar: 'Bar',
   marina: 'Gästhamn', harbor: 'Hamn', anchorage: 'Naturhamn', nature_harbor: 'Naturhamn',
   fuel: 'Bränsle', fuel_station: 'Bränsle',
   beach: 'Bad', sauna: 'Bastu', shop: 'Butik', hotel: 'Hotell', nature: 'Naturplats',
   attraction: 'Sevärdhet',
   hostel: 'Vandrarhem', cabin: 'Stugor', camping: 'Camping',
   pier: 'Brygga', pumpout: 'Tömning', service: 'Service',
 }
 const typeLabel = r.type ? (TYPE_LABEL_MAP[r.type] ?? null) : null

 // Mini-kartans nål: samma kategori och samma nål som på Utforska.
 const kartKategori = platsKategori(r as Restaurant & { categories?: string[] | null })
 // Naturreservat har typen attraction men ingen som driver dem (2026-11-28).
 const utanDrift = UTAN_DRIFT.has(r.type ?? '') || /naturreservat/i.test(r.name)
 const kartaSomToppbild = placePhotos.length === 0 && !!r.latitude && !!r.longitude

 // Det den som driver stället ser i ägarrutan (2026-12-05). Bara det vi faktiskt
 // visar räknas som klart: obekräftade öppettider visas inte, så de räknas inte.
 const agarPunkter = [
   { text: 'Läge på sjökortet', klar: !!r.latitude && !!r.longitude },
   { text: 'Bilder', klar: placePhotos.length > 0 },
   { text: 'Några rader om stället', klar: !!r.description || !!r.core_experience },
   { text: 'Säsong och öppettider', klar: !!(r as Restaurant & { verified_at?: string | null }).verified_at && !!(r as Restaurant & { opening_hours?: string | null }).opening_hours },
   { text: 'Telefon eller hemsida', klar: !!((r as Restaurant & { phone?: string | null }).phone ?? r.contact_phone) || !!r.website },
 ]

 return (
 <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 'calc(var(--nav-h) + env(safe-area-inset-bottom, 0px) + 16px)' }}>
 <TrackPlaceView placeId={r.id} />
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: serializeForScript(jsonLd) }}
 />
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: serializeForScript({
 '@context': 'https://schema.org',
 '@type': 'BreadcrumbList',
 itemListElement: [
 { '@type': 'ListItem', position: 1, name: 'Hem', item: 'https://svalla.se' },
 ...(oSida
   ? [{ '@type': 'ListItem', position: 2, name: oSida.namn, item: `https://svalla.se/o/${oSida.slug}` }]
   : [{ '@type': 'ListItem', position: 2, name: 'Utforska', item: 'https://svalla.se/upptack' }]),
 { '@type': 'ListItem', position: 3, name: r.name, item: `https://svalla.se/upptack/${canonicalPath}` },
 ],
 }) }}
 />

 {/* ── Hero-galleri (thatsup-style: flera bilder synliga, scroll-snap, pilar) ── */}
 <div style={{ position: 'relative' }}>
   {/* SEO: rikare alt-text för Google Image Search.
       Ex: "Bistro Sands — Restaurang på Sandhamn" */}
   {/* Utan foto visas kartan överst i stället för en tom yta (2026-11-28,
       Tom: förslag A). Då visas den inte en gång till längre ned. */}
   {kartaSomToppbild ? (
     <PlaceMiniMap
       lat={r.latitude!}
       lng={r.longitude!}
       name={r.name}
       kategori={kartKategori}
       placeId={r.id}
       hero
     />
   ) : (
     <PlaceHeroGallery
       photos={placePhotos}
       credits={fotoKrediter}
       alt={`${r.name}${typeLabel ? ': ' + typeLabel : ''}${r.island ? ' på ' + r.island : ''}`}
     />
   )}

   {/* Knappar ovanpå bilden: tillbaka till vänster, dela + spara till höger.
       2026-11-23 (Tom: "kladdigt ... klumpigt"): förut fyra olika stilar
       (mörk pill med text, blå pill "Dela", vit rundel, vita pilar). Nu en
       stil för alla: lika stora runda, halvgenomskinligt mörka knappar med
       vit ikon (.bild-knapp i globals.css). */}
   {/* Samma pil som förut. Kom man hit direkt från en rutt står "Rutten"
       bredvid pilen och den går tillbaka dit (Tom 2026-12-14). */}
   <PlatsTillbakaPil
     className="bild-knapp"
     style={{
       position: 'absolute', top: 'calc(14px + env(safe-area-inset-top, 0px))', left: 14,
       zIndex: 4,
     }}
   />

   <div style={{
     position: 'absolute', top: 'calc(14px + env(safe-area-inset-top, 0px))', right: 14,
     display: 'flex', alignItems: 'center', gap: 8,
     zIndex: 4,
   }}>
     <ShareButton
       title={r.name}
       description={r.description ?? `${typeLabel ?? 'Plats'} på ${r.island ?? 'skärgården'}`}
       url={`https://svalla.se/upptack/${canonicalPath}`}
       surface="upptack_detail"
       entityId={r.id}
       variant="bild"
     />
     <BookmarkButton restaurantId={r.id} variant="bild" />
   </div>
 </div>

 {/* Platssidan i två spalter på dator (2026-12-05, Toms beslut D): rubrik och text
     till vänster, kontakt, karta och knappar i en klistrad spalt till höger.
     I telefon samma ordning som förut. Klasserna står i globals.css. */}
 <div className="plats-yta">
 <div className="plats-huvud">

 {/* ── Premium-header: namn, one-liner, betyg, prisklass, action-pills ── */}
 <PlacePremiumHeader
   name={r.name}
   oneLiner={oneLiner}
   typeLabel={typeLabel}
   island={r.island ?? null}
   region={(r as Restaurant & { archipelago_region?: string | null }).archipelago_region ?? null}
   googleRating={(r as Restaurant & { google_rating?: number | null }).google_rating ?? null}
   googleRatingsTotal={(r as Restaurant & { google_ratings_total?: number | null }).google_ratings_total ?? null}
   svallaRating={avgRating}
   svallaRatingCount={reviewCount}
   priceLevel={null}
   websiteUrl={r.website}
   endastMedlemmar={(r as Restaurant & { endast_medlemmar?: boolean }).endast_medlemmar === true}
   medlemsText={rattelse?.medlemsText}
   menuUrl={(r as Restaurant & { menu_url?: string | null }).menu_url ?? null}
   bookingUrl={r.booking_url}
   instagram={(r as Restaurant & { instagram?: string | null }).instagram ?? null}
   placeId={r.id}
 />

 {/* Rutan "Varför hit?" borttagen 2026-11-28: den visade core_experience,
     som redan står som one-liner i rubrikkortet, så samma mening stod två
     gånger direkt efter varandra (t.ex. Artipelag). */}

 {/* Taggraden borttagen 2026-11-28: rå taggar med liten bokstav ("boende",
     "b&b") stod lösa under rubriken och upprepade Egenskaper längre ned. */}

 {/* ── Description (resten efter one-linern) ── */}
 {beskrivningResten && (
 <div style={{
 background: 'var(--white)', borderRadius: 18, padding: '16px 18px', marginBottom: 14,
 boxShadow: '0 2px 10px rgba(0,45,60,0.06)',
 }}>
 <p style={{ fontSize: 14, color: 'var(--txt2)', lineHeight: 1.65, margin: 0 }}>{beskrivningResten}</p>
 </div>
 )}

 {/* Rutan för den som driver stället, bara när sidan öppnas från vårt mejl
     (?fran=mejl). Visar vad som finns och vad som saknas på profilen. */}
 {!utanDrift && (
   <PlaceAgarRuta
     namn={r.name}
     punkter={agarPunkter}
   />
 )}
 </div>

 <aside className="plats-sida" aria-label={`Kontakt och karta för ${r.name}`}>
 {/* ── Premium-info: kontakt, adress, öppettider, Google Maps ── */}
 <PlaceContactSection
   phone={(r as Restaurant & { phone?: string | null }).phone ?? r.contact_phone}
   email={(r as Restaurant & { email?: string | null }).email}
   website={r.website}
   menuUrl={(r as Restaurant & { menu_url?: string | null }).menu_url}
   // Boka bord och Google-betyget står redan i rubrikkortet (2026-11-28).
   bookingUrl={null}
   instagram={(r as Restaurant & { instagram?: string | null }).instagram}
   facebook={(r as Restaurant & { facebook?: string | null }).facebook}
   formattedAddress={
     (r as Restaurant & { formatted_address?: string | null }).formatted_address
       || [r.postal_code, r.city].filter(Boolean).join(' ')
       || null
   }
   googleRating={null}
   googleRatingsTotal={null}
   googleKalla={!!(r as Restaurant & { google_rating?: number | null }).google_rating}
   googlePlaceId={(r as Restaurant & { google_place_id?: string | null }).google_place_id}
   // Obekräftade öppettider skickas inte ens med till klienten (de hamnade annars i RSC-datat).
   openingHours={(r as Restaurant & { verified_at?: string | null }).verified_at ? (r as Restaurant & { opening_hours?: string | null }).opening_hours : null}
   hoursVerifiedAt={(r as Restaurant & { verified_at?: string | null }).verified_at ?? null}
   harObekraftadeTider={!!(r as Restaurant & { opening_hours?: string | null }).opening_hours && !(r as Restaurant & { verified_at?: string | null }).verified_at}
   openingHoursJson={(r as Restaurant & { opening_hours_json?: unknown }).opening_hours_json}
   latitude={r.latitude}
   longitude={r.longitude}
   name={r.name}
 />

 {/* Väg att rätta eller ta bort uppgifter (2026-10-07). Platssidorna visar
     verksamheters kontaktuppgifter, ibland ett mobilnummer. Policyn lovar att
     den som driver stället kan få det ändrat eller borttaget. */}
 {/* Bryggor, naturhamnar, badplatser m.fl. har ingen som "driver" dem
     (2026-11-28). Där frågar vi efter fel i stället; vägen att rätta finns kvar. */}
 <p style={{ fontSize: 12.5, color: 'var(--txt3)', margin: '-4px 2px 14px', lineHeight: 1.5 }}>
   {utanDrift ? <>Ser något fel ut om {r.name}?</> : <>Driver du {r.name}?</>} Skriv till{' '}
   <a href="mailto:info@svalla.se" style={{ color: 'var(--sea)', fontWeight: 600 }}>info@svalla.se</a>{' '}
   {utanDrift ? 'så rättar vi.' : 'om du vill ändra eller ta bort något.'}
 </p>

 {/* ── Mini-karta — visar var platsen ligger, knapp för vägbeskrivning ── */}
 {r.latitude && r.longitude && !kartaSomToppbild && (
   <PlaceMiniMap
     lat={r.latitude}
     lng={r.longitude}
     name={r.name}
     kategori={kartKategori}
     placeId={r.id}
   />
 )}


 {/* ── CTA: Logga ett besök ── */}
 <Link
 href={`/logga/manuell?plats=${encodeURIComponent(r.name)}`}
 style={{
 display: 'flex', alignItems: 'center', gap: 12,
 background: 'var(--grad-acc)',
 borderRadius: 18, padding: '16px 20px', marginBottom: 14,
 textDecoration: 'none',
 boxShadow: '0 4px 20px rgba(201,110,42,0.35)',
 }}
 >
 <span style={{ fontSize: 28 }}> </span>
 <div>
 <div style={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>Jag var här!</div>
 <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>Logga ditt besök och dela med gemenskapen</div>
 </div>
 <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.5} style={{ width: 18, height: 18, marginLeft: 'auto', flexShrink: 0 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
 </svg>
 </Link>

 {/* ── Plan trip CTA ── */}
 <Link
 href={`/guide?fråga=${encodeURIComponent(`Hjälp mig planera en tur till ${r.name}${r.island ? ` på ${r.island}` : ''}`)}`}
 style={{
 display: 'flex', alignItems: 'center', gap: 12,
 background: 'var(--white)', border: '1.5px solid rgba(10,123,140,0.13)',
 borderRadius: 18, padding: '14px 18px', marginBottom: 14,
 textDecoration: 'none',
 boxShadow: '0 2px 8px rgba(0,45,60,0.05)',
 }}
 >
 <div style={{ flexShrink: 0 }}>
 <ThorkelAvatar size={38} />
 </div>
 <div>
 <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)', marginBottom: 1 }}>Planera en tur hit</div>
 <div style={{ fontSize: 11, color: 'var(--txt3)' }}>Thorkel hjälper dig bygga hela rutten</div>
 </div>
 <svg viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2} style={{ width: 16, height: 16, marginLeft: 'auto', flexShrink: 0 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
 </svg>
 </Link>

 </aside>

 <div className="plats-resten">

 {/* ── Egenskaper: typ, kategorier, faciliteter, best for, säsong ── */}
 <PlaceFactsSection
   type={r.type ?? null}
   categories={(r as Restaurant & { categories?: string[] | null }).categories}
   bestFor={(r as Restaurant & { best_for?: string[] | null }).best_for}
   facilities={(r as Restaurant & { facilities?: string[] | null }).facilities}
   seasonality={(r as Restaurant & { seasonality?: string | null }).seasonality}
 />

 {/* PlaceSocialSection borttagen 2026-10-01: den byggde på check_ins och
     place_reviews, tabeller som aldrig skapats (samma fynd som #409). Den gav
     en "Checka in här"-knapp till en sida som inte finns, ett omdömesformulär
     som inte kunde spara och ca 1 500 misslyckade anrop per dygn. Omdömen på
     platssidan sköts av ReviewForm mot tabellen reviews. */}

 {/* (Tidigare separat bilder-rad är borttagen — alla bilder visas nu i hero-carouseln ovan) */}

 {/* ── Menu ── */}
 {r.menu && (
 <div style={{
 background: 'var(--white)', borderRadius: 18, padding: '16px 18px', marginBottom: 14,
 boxShadow: '0 2px 10px rgba(0,45,60,0.06)',
 }}>
 <h2 style={{ fontSize: 11, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', margin: '0 0 10px' }}>
 Meny
 </h2>
 <pre style={{
 fontSize: 13, color: 'var(--txt2)', lineHeight: 1.6, margin: 0,
 whiteSpace: 'pre-wrap', fontFamily: 'inherit',
 }}>
 {r.menu}
 </pre>
 </div>
 )}

 {/* ── Recent visits (trips linked to this spot) ── */}
 {recentTrips && recentTrips.length > 0 && (
 <div style={{ marginBottom: 14 }}>
 <h2 style={{ fontSize: 11, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 10 }}>
 Turer till {r.island ?? r.name}
 </h2>
 <div className="chiprad-kant" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
 {recentTrips.map((t: { id: string; image: string; location_name: string | null; created_at: string; users?: { username: string } | { username: string }[] | null }) => (
 <Link key={t.id} href={`/tur/${t.id}`} style={{ textDecoration: 'none', flexShrink: 0 }}>
 <div style={{
 width: 100, background: 'var(--white)', borderRadius: 12, overflow: 'hidden',
 boxShadow: '0 2px 8px rgba(0,45,60,0.07)', border: '1px solid rgba(10,123,140,0.08)',
 }}>
 <div style={{ position: 'relative', width: '100%', height: 70 }}>
 <Image src={t.image} alt="" fill sizes="100px" style={{ objectFit: 'cover' }} />
 </div>
 <div style={{ padding: '6px 8px' }}>
 <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--txt)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
 {Array.isArray(t.users) ? t.users[0]?.username : (t.users as { username: string } | null)?.username ?? 'Okänd'}
 </div>
 <div style={{ fontSize: 8, color: 'var(--txt3)', marginTop: 1 }}>
 {new Date(t.created_at).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' })}
 </div>
 </div>
 </div>
 </Link>
 ))}
 </div>
 </div>
 )}

 {/* ── Rutter som passar (Phase 4: connect data) ── */}
 {nearbyTours.length > 0 && (
 <div style={{ marginBottom: 14 }}>
 <h2 style={{ fontSize: 11, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 10 }}>
 Rutter som passar
 </h2>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
 {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
 {nearbyTours.map((t: any) => (
 <Link key={t.id} href={`/rutter/${t.id}`} style={{ textDecoration: 'none' }}>
 <div style={{
 background: 'var(--white)', borderRadius: 16, padding: '13px 16px',
 boxShadow: '0 2px 10px rgba(0,45,60,0.07)',
 border: '1px solid rgba(10,123,140,0.09)',
 display: 'flex', alignItems: 'center', gap: 12,
 }}>
 <div style={{
 width: 42, height: 42, borderRadius: 12, flexShrink: 0,
 background: 'var(--grad-sea)',
 display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
 }}>
 <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7"/></svg>
 </div>
 <div style={{ flex: 1, minWidth: 0 }}>
 <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--txt)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
 {t.title}
 </div>
 <div style={{ fontSize: 12, color: 'var(--txt3)', marginTop: 2 }}>
 {t.start_location} → {t.destination}
 {t.duration_label ? ` · ${t.duration_label}` : ''}
 </div>
 </div>
 <svg viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2} style={{ width: 16, height: 16, flexShrink: 0 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
 </svg>
 </div>
 </Link>
 ))}
 </div>
 </div>
 )}

 {/* ── I närheten + öns sida (interna länkar, unikt innehåll per plats) ── */}
 {(naraPlatser.length > 0 || oSida) && (
 <div style={{ marginBottom: 14 }}>
 <h2 style={{ fontSize: 11, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 10 }}>
 I närheten av {r.name}
 </h2>
 {naraPlatser.length > 0 && (
 <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
 {naraPlatser.map(p => (
 <li key={p.id}>
 <Link href={`/upptack/${p.slug ?? p.id}`} style={{
 textDecoration: 'none', display: 'flex', alignItems: 'baseline', gap: 10,
 background: 'var(--white)', borderRadius: 12, padding: '10px 14px',
 border: '1px solid rgba(10,123,140,0.09)',
 }}>
 <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600, color: 'var(--txt)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
 <span style={{ fontSize: 12, color: 'var(--txt3)', whiteSpace: 'nowrap' }}>
 {[p.type ? META_TYP_ORD[p.type] : null, kmTextSv(p.km)].filter(Boolean).join(' · ')}
 </span>
 </Link>
 </li>
 ))}
 </ul>
 )}
 {naraPlatser.length > 0 && (
 <p style={{ fontSize: 11, color: 'var(--txt3)', margin: '6px 2px 0' }}>Avstånd fågelvägen.</p>
 )}
 {oSida && (
 <Link href={`/o/${oSida.slug}`} style={{ display: 'inline-block', marginTop: 10, fontSize: 14, fontWeight: 600, color: 'var(--sea, #0a7b8c)', textDecoration: 'none' }}>
 Mer om {oSida.namn} →
 </Link>
 )}
 </div>
 )}

 {/* ── Vanliga frågor (FAQ) — SEO + ger Google rich snippets ── */}
 <PlaceFAQSection
   name={r.name}
   type={r.type ?? null}
   island={r.island ?? null}
   region={(r as Restaurant & { archipelago_region?: string | null }).archipelago_region ?? null}
   formattedAddress={(r as Restaurant & { formatted_address?: string | null }).formatted_address ?? null}
   phone={(r as Restaurant & { phone?: string | null }).phone ?? r.contact_phone ?? null}
   websiteUrl={r.website ?? null}
   bookingUrl={r.booking_url ?? null}
   openingHours={(r as Restaurant & { verified_at?: string | null }).verified_at ? (r.opening_hours ?? null) : null}
   hoursVerifiedAt={(r as Restaurant & { verified_at?: string | null }).verified_at ?? null}
   facilities={(r as Restaurant & { facilities?: string[] | null }).facilities ?? null}
   bestFor={(r as Restaurant & { best_for?: string[] | null }).best_for ?? null}
   hasGuestHarbor={Array.isArray((r as Restaurant & { facilities?: string[] | null }).facilities) &&
     (((r as Restaurant & { facilities?: string[] | null }).facilities ?? []).includes('guest_dock'))}
 />

 {/* ── Reviews ── */}
 <ReviewSection restaurantId={id} />

 {/* ── Senast uppdaterad — diskret credit i botten ── */}
 {(r as Restaurant & { google_rating_updated?: string | null }).google_rating_updated && (
   <div style={{
     fontSize: 11,
     color: 'var(--txt3)',
     textAlign: 'center',
     marginTop: 18,
     fontStyle: 'italic',
   }}>
     Information uppdaterad {new Date((r as Restaurant & { google_rating_updated?: string | null }).google_rating_updated!).toLocaleDateString('sv-SE', { year: 'numeric', month: 'long', day: 'numeric' })}
   </div>
 )}
 </div>
 </div>
 </div>
 )
}
