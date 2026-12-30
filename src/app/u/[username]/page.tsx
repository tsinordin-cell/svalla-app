import { kastaVidDatabasfel } from '@/lib/databasfel'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import { hittaAnvandarnamn } from '@/lib/anvandarnamn'
import type { Trip } from '@/lib/supabase'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { OAR, ANTAL_OAR, GAMLA_SLUGS, getIsland } from '@/app/o/island-data'
import { isProEnabled } from '@/lib/pro'
import { ogSida } from '@/lib/og-standard'
import { metaBeskrivning } from '@/lib/metaBeskrivning'
import PublikProfil from './PublikProfil'
import { tradrubrik } from '@/lib/forumBorttagen'

export const revalidate = 60

/**
 * Utan generateStaticParams behandlas en dynamisk route som on-demand och
 * hamnar aldrig i CDN-cachen, aven om revalidate ar satt (CLAUDE.md punkt 18
 * och 26 - det var det avgorande steget bade for /upptack/[id] och /o/[slug]).
 * Funktionen maste darfor finnas kvar.
 *
 * Den returnerar medvetet en tom lista (2026-09-28): ingen profil byggs i
 * forvag, varje profil renderas vid forsta besoket och cachas darefter
 * (dynamicParams ar pa som standard, revalidate = 60).
 * Skal: forhandsbygget for PR #397 fol for att /u/dellwik tog over 60 s
 * att bygga, tre forsok i rad, och da stoppas hela bygget. Samma sida
 * svarade pa ca 1 s i produktion och anvandaren har inga tunga data, sa
 * felet satt i ett Supabase-anrop som hangde under bygget, inte i sidan.
 * ~120 profiler x ~10 anrop per profil i bygget ar 1 000+ anrop som var
 * och ett kan stoppa en publicering. Profilerna ar noindex och ligger inte
 * i sitemapen, sa det finns inget SEO-varde i att forgenerera dem.
 */
export async function generateStaticParams(): Promise<{ username: string }[]> {
  return []
}

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
 // Next.js dekodar INTE dynamiska segment automatiskt (verifierat live 2026-08-01:
 // params.username kom in som t.ex. "ingriidleek%40yahoo.se" med kvarvarande %40
 // istallet for "@", vilket gjorde att Supabase-uppslaget aldrig matchade och alla
 // profiler med specialtecken i username (fran e-postadress i signup-flodet) 404:ade
 // aven efter att encodeURIComponent lades pa lankarna. decodeURIComponent ar en
 // no-op for redan avkodade strangar, sa detta ar sakert aven for vanliga username.
 const { username: rawUsername } = await params
 // revision 2026-10-02: namnet med rätt skiftläge ur databasen (layouten
 // omdirigerar fel skiftläge, se layout.tsx och src/lib/anvandarnamn.ts).
 const username = await hittaAnvandarnamn(decodeURIComponent(rawUsername))

 // SOFT-404-SKYDD (2026-08-12): metadata gjorde inget uppslag alls, så okända
 // användare fick 200 med 404-innehåll — loading.tsx streamar svaret och
 // sidkroppens notFound() hinner aldrig påverka statusen. Uppslaget här är
 // billigt (PK-index på username) och är enda stället som kan ge riktig 404.
 if (!username) notFound()

 return {
 title: `${username}`,
 description: metaBeskrivning(`Se ${username}s seglarturer på Svalla.`),
 openGraph: { images: ogSida(`https://svalla.se/u/${encodeURIComponent(username)}`), title: `${username} på Svalla`, url: `https://svalla.se/u/${encodeURIComponent(username)}` },
 alternates: { canonical: `https://svalla.se/u/${encodeURIComponent(username)}` },
 // MEDVETET noindex (2026-08-01). Sidan hade index:true samtidigt som
 // robots.txt hade 'Disallow: /u/' — en motsägelse som gav det sämsta
 // utfallet: sidorna kunde indexeras via inlänkar men noindexen gick inte
 // att läsa, så de kunde aldrig plockas bort. Utlösande fall: sju konton
 // hade fått hela sin e-postadress som username via det ovaliderade
 // signup-formuläret, så en privatpersons mejladress låg publikt sökbar –
 // både i rubriken och i själva URL:en.
 // Profilsidor ligger inte i sitemapen och gav ingen SEO-nytta, medan
 // medlemmars namn, hemmahamn och båt inte bör vara googlingsbara.
 // Vill vi ha profil-SEO senare: gör det till ett opt-in per användare
 // (kolumnen public_fields finns redan) i stället för på som standard.
 robots: { index: false, follow: true },
 }
}

export default async function PublicProfilePage({
 params,
 }: {
 params: Promise<{ username: string }>
}) {
 // Se kommentar i generateMetadata ovan: dekoda alltid params.username.
 const { username: rawUsername } = await params
 // revision 2026-10-02: rätt skiftläge ur databasen (samma uppslag som i
 // layouten, delat via cache()). Saknas namnet faller vi tillbaka på
 // adressen, och notFound() nedan gäller som förut.
 const username = (await hittaAnvandarnamn(decodeURIComponent(rawUsername))) ?? decodeURIComponent(rawUsername)
 // Server component → server-klient som forwardar auth-cookies.
 // Browser-client (createClient från '@/lib/supabase') saknar session i server-context
 // och RLS blockerar då trips-läsningen → 0 turer trots att data finns.
 const supabase = createPublicSupabaseClient()

 const { data: userRow, error: userErr } = await supabase
 // users_publik lämnar bara ut fält som användaren valt att visa (integritet 2026-11-20).
 .from('users_publik')
 .select('id, username, avatar, bio, website, nationality, experience_years, vessel_type, vessel_model, vessel_name, home_port, sailing_region, public_fields')
 .eq('username', username)
 .single()
 kastaVidDatabasfel(userErr, 'u/[username]')
 if (!userRow) notFound()

 // Ingen auth här. Villkoret "visa DM-knappen" räknas ut i DmButton på
 // klienten i stället. auth.getUser() läser cookies, vilket gjorde hela
 // sidan dynamisk och satte revalidate = 60 ur spel: sidan svarade MISS på
 // varje anrop och tog 1042-2219 ms. Se DmButton.tsx.

 // Användarens aktiva Loppis-annonser (max 3) för cross-link på publika profilen
 const { data: rawActiveListings } = await supabase
 .from('forum_threads')
 .select('id, title, listing_data')
 .eq('user_id', userRow.id)
 .eq('category_id', 'loppis')
 .eq('in_spam_queue', false)
 .order('created_at', { ascending: false })
 .limit(10)

 type ActiveAd = { id: string; title: string; image: string | null; price: number | null; location: string | null }
 const activeListings: ActiveAd[] = ((rawActiveListings ?? []) as Array<{ id: string; title: string; listing_data: { price?: number; images?: string[]; location?: string; status?: string } | null }>)
 .filter(t => !!t.listing_data && (t.listing_data.status ?? 'aktiv') !== 'sald')
 .slice(0, 3)
 .map(t => ({
 id: t.id,
 title: t.title,
 image: t.listing_data?.images?.[0] ?? null,
 price: typeof t.listing_data?.price === 'number' ? t.listing_data.price : null,
 location: t.listing_data?.location ?? null,
 }))

 const [
 { data: rawTrips },
 { data: talRader },
 { data: visitedIslandsData },
 { data: subRow },
 { data: taggedTripIds },
 { data: forumThreadsRaw },
 { data: forumPostsRaw },
 ] = await Promise.all([
 supabase
 .from('trips')
 .select('id, user_id, boat_type, distance, duration, average_speed_knots, max_speed_knots, image, location_name, caption, pinnar_rating, started_at, ended_at, created_at, route_points')
 .eq('user_id', userRow.id)
 .is('deleted_at', null)
 .order('created_at', { ascending: false }),
 // Antalen genom funktionen profiltal: listorna över följare går bara att
 // läsa inloggad (2026-11-20), och den här sidan renderas alltid utloggad.
 supabase.rpc('profiltal', { p_user: userRow.id }),
 supabase.from('visited_islands').select('island_slug').eq('user_id', userRow.id),
 isProEnabled()
 ? supabase.from('subscriptions').select('status,current_period_end').eq('user_id', userRow.id).in('status', ['active','trialing']).maybeSingle()
 : Promise.resolve({ data: null }),
 supabase.from('trip_tags').select('trip_id').eq('tagged_user_id', userRow.id),
 supabase
 .from('forum_threads')
 .select('id, title, category_id, created_at, reply_count')
 .eq('user_id', userRow.id)
 .eq('in_spam_queue', false)
 // INGET is_deleted-filter: den kolumnen finns bara pa forum_posts, aldrig
 // pa forum_threads. Fragan gav darfor 400 "column forum_threads.is_deleted
 // does not exist", resultatet blev null, och `?? []` svalde felet tyst —
 // sa Forum-fliken har ALDRIG visats pa nagon profil. tsinordin har 14
 // tradar som varit dolda. Samma monster som users.updated_at, CLAUDE.md
 // punkt 14: en fraga mot en kolumn som inte finns, dold av en fallback.
 // Ovriga stallen som listar tradar filtrerar ocksa bara pa in_spam_queue.
 .order('created_at', { ascending: false })
 .limit(20),
 supabase
 .from('forum_posts')
 .select('id, body, created_at, thread_id, forum_threads(id, title, category_id)')
 .eq('user_id', userRow.id)
 .eq('in_spam_queue', false)
 .eq('is_deleted', false) // borttagna svar visades annars kvar här (2026-12-24)
 .order('created_at', { ascending: false })
 .limit(20),
 ])
 const tal = (Array.isArray(talRader) ? talRader[0] : talRader) as { foljare?: number; foljer?: number } | null
 const followersCount = Number(tal?.foljare ?? 0)
 const followingCount = Number(tal?.foljer ?? 0)

 // Fetch the actual trip data for tagged trips
 const taggedIds = (taggedTripIds ?? []).map((r: { trip_id: string }) => r.trip_id)
 const { data: rawTaggedTrips } = taggedIds.length
 ? await supabase
 .from('trips')
 .select('id, user_id, boat_type, distance, duration, average_speed_knots, image, location_name, caption, pinnar_rating, started_at, created_at, route_points')
 .in('id', taggedIds)
 .is('deleted_at', null)
 .order('created_at', { ascending: false })
 : { data: [] }
 const taggedTrips = (rawTaggedTrips ?? []) as Trip[]

 const isProUser = isProEnabled() && !!subRow && new Date((subRow as { current_period_end: string }).current_period_end) > new Date()

 // Forum-aktivitet
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const forumThreads = (forumThreadsRaw ?? []) as any[]
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const forumPosts = (forumPostsRaw ?? []) as any[]

 const trips = (rawTrips ?? []) as Trip[]
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const pub: string[] = (userRow as any).public_fields ?? []
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const u = userRow as any

 // Wrapped: senaste året med turer (i år eller förra året), från tre turer.
 const iAr = new Date().getFullYear()
 const antalAr = (ar: number) => trips.filter(t => new Date(t.started_at ?? t.created_at).getFullYear() === ar).length
 const ar = [iAr, iAr - 1].find(a => antalAr(a) > 0) ?? null

 // 2026-10-21: räknar öar, inte fastlandsorter; gamla slugs räknas som sin nya ö.
 const oarSlugs = new Set(OAR.map(o => o.slug))
 const oar = [...new Set((visitedIslandsData ?? []).map(r => GAMLA_SLUGS[r.island_slug] ?? r.island_slug))]
 .filter(slug => oarSlugs.has(slug))
 .flatMap(slug => { const o = getIsland(slug); return o ? [{ slug: o.slug, name: o.name }] : [] })

 const visas = <T,>(falt: string, varde: T): T | null => (pub.includes(falt) ? varde : null)

 return (
 <PublikProfil
 user={{
 id: userRow.id, username: userRow.username, avatar: u.avatar ?? null,
 bio: visas('bio', u.bio), website: visas('website', u.website), nationality: visas('nationality', u.nationality),
 experience_years: visas('experience_years', u.experience_years), vessel_name: visas('vessel_name', u.vessel_name),
 vessel_model: visas('vessel_name', u.vessel_model), home_port: visas('home_port', u.home_port),
 }}
 trips={trips}
 taggade={taggedTrips}
 foljare={followersCount}
 foljer={followingCount}
 annonser={activeListings}
 oar={oar}
 antalOar={ANTAL_OAR}
 ar={ar !== null && antalAr(ar) >= 3 ? ar : null}
 tradar={forumThreads.map(t => ({ id: t.id, href: `/forum/${t.category_id}/${t.id}`, rubrik: t.title, datum: t.created_at, svar: t.reply_count }))}
 svar={forumPosts.map(p => {
 const trad = Array.isArray(p.forum_threads) ? p.forum_threads[0] : p.forum_threads
 const text = String(p.body).replace(/\s+/g, ' ').trim()
 return {
 id: p.id, datum: p.created_at, text: text.length > 100 ? `${text.slice(0, 100)}…` : text,
 href: trad?.id && trad?.category_id ? `/forum/${trad.category_id}/${trad.id}#post-${p.id}` : '/forum',
 rubrik: trad ? tradrubrik(trad) : 'Okänd tråd',
 }
 })}
 pro={isProUser}
 />
 )
}
