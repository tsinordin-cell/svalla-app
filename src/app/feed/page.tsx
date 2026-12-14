import type { Metadata } from 'next'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import FeedTabs from '@/components/FeedTabs'
import FlodeFlikar from '@/components/FlodeFlikar'
import StoriesStrip from '@/components/StoriesStrip'
import LoppisFeedBanner from '@/components/LoppisFeedBanner'
import NewsletterOptInBanner from '@/components/NewsletterOptInBanner'
import AppTopBar from '@/components/AppTopBar'
import { FLODE_TONING } from '@/lib/flodeToning'
import FlodeToppHojd from '@/components/FlodeToppHojd'
import AchievementFeedCard from '@/components/AchievementFeedCard'
import RealtimeFeedBanner from '@/components/RealtimeFeedBanner'
import FeedClientBoundary from '@/components/FeedClientBoundary'
import SeasonToolBanner from '@/components/SeasonToolBanner'
import JulkalenderFlodeKort from '@/components/JulkalenderFlodeKort'
import VinterIFlodet from '@/components/VinterIFlodet'
import Icon from '@/components/Icon'
import SilentBoundary from '@/components/SilentBoundary'
import FeedWeatherRow from '@/components/FeedWeatherRow'
import SuggestedUsers from '@/components/SuggestedUsers'
import { listRecentAchievementEvents } from '@/lib/achievementEvents'
import { fetchFeedTrips, enrichWithTags } from '@/lib/feed'
import { getViewerId } from '@/lib/authClaims'
import { timmeIStockholm } from '@/lib/svenskTid'
import { behoverGuiden } from '@/lib/guidenForst'

export const dynamic = 'force-dynamic'

// Fliktiteln var den generiska "Svalla | Skärgården börjar här" (granskningen 2026-11-23).
export const metadata: Metadata = { title: 'Flöde' }

// revision 2026-10-02: timmen räknas i Europe/Stockholm. Servern kör i UTC,
// så new Date().getHours() gav "God morgon" en till två timmar för sent.
function getGreeting(): string {
 const h = timmeIStockholm()
 if (h < 5) return 'God natt'
 if (h < 10) return 'God morgon'
 if (h < 13) return 'God förmiddag'
 if (h < 17) return 'God eftermiddag'
 if (h < 21) return 'God kväll'
 return 'God natt'
}

function getTimeLabel(): string {
 const h = timmeIStockholm()
 if (h >= 5 && h < 8) return 'GRYNING'
 if (h >= 8 && h < 12) return 'MORGON'
 if (h >= 12 && h < 17) return 'EFTERMIDDAG'
 if (h >= 17 && h < 20) return 'KVÄLL'
 return 'NATT'
}

/** Graciöst felmeddelande om servern kraschar (undviker error-boundary). */
function FeedServerError() {
 return (
 <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', textAlign: 'center' }}>
 <div style={{ marginBottom: 16 }}>
 <svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="var(--sea)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.5}>
 <path d="M2 12c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0"/>
 <path d="M2 17c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0"/>
 </svg>
 </div>
 <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--txt)', margin: '0 0 8px' }}>Kunde inte ladda feeden</h2>
 <p style={{ fontSize: 14, color: 'var(--txt3)', margin: '0 0 20px', lineHeight: 1.5 }}>
 Något gick fel på servern. Prova att ladda om sidan.
 </p>
 <a href="/feed" style={{
 padding: '12px 24px', borderRadius: 14, background: 'var(--grad-sea)',
 color: '#fff', fontSize: 14, fontWeight: 600, textDecoration: 'none',
 }}>
 Ladda om
 </a>
 </div>
 )
}

export default async function FeedPage(
 { searchParams }: { searchParams: Promise<{ safe?: string }> }
) {
 // ?safe=1 → diagnostik-läge: stäng av alla klient-komponenter utom feed-listan.
 // Används för att isolera vilken komponent som ev. kraschar under hydration.
 const sp = (await searchParams) ?? {}
 const SAFE = sp.safe === '1'

 let supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>
 let user: { id: string } | null = null

 try {
 supabase = await createServerSupabaseClient()
 // Lokal JWT-verifiering i stället för auth.getUser() — sparar ~620 ms på
 // varje inloggad rendering (nätverksanropet mot Auth-servern var kedjans
 // dyraste led OCH låg först, så allt annat väntade på det). /feed läser
 // bara — inga behörighetsbeslut — så getClaims-gränsen håller.
 // Se src/lib/authClaims.ts för hela resonemanget.
 const viewerId = await getViewerId(supabase)
 user = viewerId ? { id: viewerId } : null
 } catch (err) {
 console.error('[FeedPage] auth/client init error:', err)
 return <FeedServerError />
 }

 // Fetch feed trips — 20 rows per tab is enough for initial render.
 let allRes: { trips: Awaited<ReturnType<typeof fetchFeedTrips>>['trips']; error: string | null }
 let followRes: { trips: Awaited<ReturnType<typeof fetchFeedTrips>>['trips']; error: string | null }
 // Profil-uppslaget behöver bara user.id och körs därför i SAMMA våg som
 // flödesfrågorna — tidigare låg det som ett eget sekventiellt led mellan
 // auth och flödet (192 ms som allt annat väntade på).
 let feedUsername: string | null = null
 let shouldRedirectOnboarding = false
 let followsResult: { following_id: string }[] = []
 try {
 let profilRes: { data: { username: string | null; onboarded_at?: string | null; guide_version?: number | null } | null } = { data: null }
 // follows behöver också bara user.id — den låg tidigare i nästa våg och
 // gjorde att achievements (som behöver följlistan) startade ett helt led
 // senare. Nu: allt som bara kräver user.id går i EN våg.
 ;[allRes, followRes, profilRes, followsResult] = await Promise.all([
 fetchFeedTrips(supabase!, { viewerId: user?.id ?? null, limit: 20, followOnly: false }),
 user
 ? fetchFeedTrips(supabase!, { viewerId: user.id, limit: 20, followOnly: true })
 : Promise.resolve({ trips: [], error: null }),
 user
 ? supabase!.from('users').select('username, onboarded_at, guide_version').eq('id', user.id).single()
 : Promise.resolve({ data: null }),
 user
 ? supabase!.from('follows').select('following_id').eq('follower_id', user.id).then(r => r.data ?? [])
 : Promise.resolve([] as { following_id: string }[]),
 ])
 if (user && profilRes.data) {
 // Redirect till onboarding om inte slutfört (kolumn kan saknas tills migration kört)
 // 2026-11-28: alla konton som inte sett aktuell guide (lib/guidenForst.ts), även de som gick igenom den gamla.
 if (behoverGuiden(profilRes.data.guide_version)) shouldRedirectOnboarding = true
 else feedUsername = profilRes.data.username ?? null
 }
 } catch (err) {
 console.error('[FeedPage] fetchFeedTrips threw unexpectedly:', err)
 return <FeedServerError />
 }
 // Måste anropas utanför try-catch — redirect() kastar NEXT_REDIRECT internt
 // och fångas annars av catch-blocket ovan vilket renderar FeedServerError.
 if (shouldRedirectOnboarding) redirect('/onboarding')

 if (allRes.error) {
 return (
 <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', textAlign: 'center' }}>
 <div style={{ marginBottom: 16 }}>
 <svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="var(--sea)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.5}>
 <path d="M2 12c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0"/>
 <path d="M2 17c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0"/>
 </svg>
 </div>
 <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--txt)', margin: '0 0 8px' }}>Kunde inte ladda feeden</h2>
 <p style={{ fontSize: 14, color: 'var(--txt3)', margin: '0 0 20px', lineHeight: 1.5 }}>
 Kontrollera din anslutning och försök igen.
 </p>
 <Link href="/feed" style={{
 padding: '12px 24px', borderRadius: 14, background: 'var(--grad-sea)',
 color: '#fff', fontSize: 14, fontWeight: 600, textDecoration: 'none',
 }}>
 Försök igen
 </Link>
 </div>
 )
 }

 // Sista vågen: tag-berikningen och achievements är oberoende av varandra
 // (achievements behöver bara följlistan, som redan hämtades i våg ett) och
 // körs därför parallellt. Kedjan är nu tre vågor totalt: claims (~0 ms
 // lokal JWT) → [flöden + profil + follows] → [tags + achievements].
 const [tripsWithUsers, followingTrips, recentAchievements] = await Promise.all([
 enrichWithTags(supabase!, allRes.trips),
 enrichWithTags(supabase!, followRes.error ? [] : followRes.trips),
 (async () => {
 if (!user) return [] as Awaited<ReturnType<typeof listRecentAchievementEvents>>
 try {
 // Bara de man följer. Tidigare var man själv med, så det egna märket visades
 // som nyhet "i nätverket", också när turen bakom det var raderad.
 const networkIds = followsResult.map((f: { following_id: string }) => f.following_id)
 const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()
 return await listRecentAchievementEvents(supabase, networkIds, { since, limit: 6 })
 } catch (err) {
 console.error('[FeedPage] achievements failed (non-blocking):', err)
 return [] as Awaited<ReturnType<typeof listRecentAchievementEvents>>
 }
 })(),
 ])

 // Social proof — senaste 7 dagarna
 const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
 const thisWeek = tripsWithUsers.filter(t => t.created_at > weekAgo)
 const uniqueUsers = new Set(thisWeek.map((t: { user_id: string }) => t.user_id)).size
 const uniquePlaces = new Set(thisWeek.map((t: { location_name: string | null }) => t.location_name).filter(Boolean)).size


 return (
 <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
 {!SAFE && <SilentBoundary><RealtimeFeedBanner /></SilentBoundary>}

 {/* ── Ambient gradient — wraps header + top content ── */}
 {/* 2026-11-25 (Tom 20:52Z): som på Planera. Toppraden ligger fast överst och glider
     undan vid skroll nedåt (ToppradGom i AppTopBar); flikraden ligger i sidan och
     skrollar bort med innehållet. Raderna försvinner alltså strax efter varandra i
     stället för samtidigt. Vid skroll uppåt kommer toppraden tillbaka; flikraden syns
     igen när man skrollat upp till den. Den beige toningen går upp bakom båda raderna
     (FlodeToppHojd mäter dem, klassen flode-topp i globals.css). */}
 {/* ── Header ── 2026-11-23 (menyförslaget): gemensam topprad. Huset till startsidan
     är borta; loggan går till flödet. Från 1024 px döljs raden, sidomenyn har allt. */}
 <AppTopBar bakgrund="rgba(255,255,255,0.55)" doljPaDesktop />
 <div className="flode-topp">
 {/* 2026-11-24 (Tom): flikarna Flöde · Forum · Topplista direkt under toppraden, som på
     Forum och Topplista. Förut låg de under hälsningen och vinterkorten (i FeedTabs), så
     de bytte plats i höjdled när man gick mellan de tre sidorna. */}
 <FlodeFlikar aktiv="flode" bakgrund="var(--white)" />
 <FlodeToppHojd />
 </div>

 <div className="feed-ambient-top" style={{
 background: FLODE_TONING,
 backgroundAttachment: 'local',
 }}>

 {/* ── Greeting ── */}
 {feedUsername && (
 {/* 2026-12-14: 16 px i sidled, samma vänsterkant som "I vinter" och korten under (var 20). */}
 <div style={{ maxWidth: 640, margin: '0 auto', padding: '8px 16px 2px' }}>
 {/* 2026-11-27 (Tom): tätare topp. NATT 12 px högre upp (luft ovan 20 → 8), luften
     under hälsningen 8 → 2 och radhöjd 1.15 → 1.1 så väderraden kommer närmare. */}
 <div className="feed-time-label" style={{ fontSize: 10.5, fontWeight: 600, color: 'rgba(22,45,58,0.45)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 5 }}>
 {getTimeLabel()}
 </div>
 {/* 2026-11-24 (Tom): hälsningen 26 px (var 32). 2026-11-27 (Tom): ett steg mindre, 24 px.
     Tre rader som förut: tid på dygnet, hälsning, väder. */}
 <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--ink, #162d3a)', lineHeight: 1.1, letterSpacing: '-0.02em' }}>
 {getGreeting()}, {feedUsername}
 </div>
 </div>
 )}

 {/* ── Weather row — direkt under greeting ── */}
 {!SAFE && feedUsername && (
 <SilentBoundary><FeedWeatherRow /></SilentBoundary>
 )}

 {/* ── Stories strip — direkt under greeting ── */}
 {!SAFE && (
 <div style={{ paddingBottom: 4 }}>
 <SilentBoundary><StoriesStrip /></SilentBoundary>
 </div>
 )}
 </div>

 <div className="feed-layout-wrap">
 <div className="feed-main-col">

 {/* Vinterläge nov–mars: vintertrafik, planera sommaren, Thorkel (VinterIFlodet).
 Julkalendern 1–24 december ligger först i samma rad, för inloggade. */}
 <VinterIFlodet forst={user ? <SilentBoundary><JulkalenderFlodeKort /></SilentBoundary> : null} />

 {SAFE && (
 <div role="status" style={{
 background: 'rgba(201,110,42,0.12)',
 border: '1px solid rgba(201,110,42,0.35)',
 borderRadius: 12,
 padding: '10px 14px',
 marginBottom: 14,
 fontSize: 12,
 color: 'var(--txt)',
 lineHeight: 1.5,
 }}>
 <strong>Safe mode aktivt.</strong> Stories, SuggestedUsers och RealtimeFeedBanner är avstängda för diagnostik.
 Om feeden fungerar här men inte på <a href="/feed" style={{ color: 'var(--sea)' }}>/feed</a> är buggen i en av de klient-komponenterna.
 </div>
 )}

 {/* ── Social proof banner ── visas först när rörelsen är tydlig (≥3 turer) */}
 {thisWeek.length >= 3 && (
 <div style={{
 background: 'var(--grad-sea)',
 borderRadius: 18, padding: '14px 18px', marginBottom: 14,
 display: 'flex', alignItems: 'center', gap: 14,
 boxShadow: '0 4px 20px rgba(30,92,130,0.25)',
 }}>
 <div>
 <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>
 {thisWeek.length} {thisWeek.length === 1 ? 'tur' : 'turer'} loggades senaste veckan
 </div>
 <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
 {uniqueUsers} seglare · {uniquePlaces} {uniquePlaces === 1 ? 'unik plats' : 'unika platser'}
 </div>
 </div>
 </div>
 )}

 {/* ── Nya märken från nätverket ── */}
 {recentAchievements.length > 0 && (
 <div style={{ marginBottom: 16 }}>
 <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, fontWeight: 600, color: 'var(--acc)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 10 }}>
 <Icon name="trophy" size={12} stroke={2} />
 Nya märken i nätverket
 </div>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
 {recentAchievements.map(ev => (
 <AchievementFeedCard key={ev.id} ev={ev} />
 ))}
 </div>
 </div>
 )}

 {/* ── Divider ── */}
 {recentAchievements.length > 0 && tripsWithUsers.length > 0 && (
 <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 12 }}>
 Alla turer
 </div>
 )}

 {/* ── Loppis-banner (one-time announcement, dismissible) ── */}
 {!!user && <SilentBoundary><LoppisFeedBanner /></SilentBoundary>}

 {/* ── Frågan om månadsbrevet (samtycke, se NewsletterOptInBanner) ── */}
 {!!user && <SilentBoundary><NewsletterOptInBanner /></SilentBoundary>}

 {/* ── Säsong-driven verktygs-banner ── */}
 {!!user && <SeasonToolBanner />}

 {/* ── Main feed ── */}
 <FeedClientBoundary>
 <FeedTabs
 allTrips={tripsWithUsers}
 followingTrips={followingTrips}
 isLoggedIn={!!user}
 />
 </FeedClientBoundary>
 </div>{/* feed-main-col */}

 {/* ── Desktop right panel — visas bara vid ≥1280px via CSS ── */}
 {!!user && (
 <aside className="feed-desktop-panel">
 {/* SuggestedUsers har sin egen header, ingen extra label här */}
 <SilentBoundary><SuggestedUsers /></SilentBoundary>
 </aside>
 )}
 </div>{/* feed-layout-wrap */}
 </div>
 )
}
