'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect, useRef, Suspense } from 'react'
import SuggestedUsers from '@/components/SuggestedUsers'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { analytics } from '@/lib/analytics'
import { track } from '@/lib/analytics-events'
import Link from 'next/link'
import Image from 'next/image'
import Icon, { type IconName } from '@/components/Icon'
import { O_SOK } from '@/lib/oSok'
import { OBILDER } from '../o/obilder.generated'
import { commonsThumb } from '@/lib/commonsBild'
import { ACTIVITY_LIST } from '../aktivitet/activity-data'
import { valjOar, aktivitetMatchar, hashtagMatchar, delaOrd, ordFilter } from '@/lib/sok-traff'
import { utf8TillBas64url } from '@/lib/bas64url'
import { turTitel } from '@/lib/turTitel'
import { sparaLagrat, taBortLagrat } from '@/lib/lagring'

/** Lägger ett or-filter per sökord på frågan, så att alla ord måste träffa (2026-11-23). */
function medOrd<Q extends { or: (filters: string) => Q }>(q: Q, kolumner: readonly string[], ord: readonly string[]): Q {
 let r = q
 for (const f of ordFilter(kolumner, ord)) r = r.or(f)
 return r
}

type ResultType = 'tur' | 'rutt' | 'plats' | 'seglare' | 'hashtag' | 'o' | 'aktivitet'
type FilterTab = 'alla' | ResultType

type Result = {
 type: ResultType
 id: string
 title: string
 subtitle?: string
 image?: string
 href: string
}

// Granskningen 2026-11-22: rubrikerna stod i singular ("Ö · 3", "Plats · 8"),
// tomläget blev "Inga logg hittades" och emoji-kartan hade tomma värden och ett
// ensamt variant-tecken som gav ett osynligt tecken före "Rutt". Nu: etikett i
// singular på märket, plural i rubriker och tomlägen, och riktiga ikoner.
const TYPE_LABEL: Record<ResultType, string> = { tur: 'Tur', rutt: 'Rutt', plats: 'Plats', seglare: 'Seglare', hashtag: 'Tagg', o: 'Ö', aktivitet: 'Aktivitet' }
const TYPE_PLURAL: Record<ResultType, string> = { tur: 'Turer', rutt: 'Rutter', plats: 'Platser', seglare: 'Seglare', hashtag: 'Taggar', o: 'Öar', aktivitet: 'Aktiviteter' }
const TYPE_ICON: Record<ResultType, IconName | null> = { tur: 'sailboat', rutt: 'navigation', plats: 'pin', seglare: 'user', hashtag: null, o: 'island', aktivitet: 'sparkles' }
const TYPE_COLOR: Record<ResultType, string> = {
 tur: 'rgba(30,92,130,0.09)',
 rutt: 'rgba(34,197,94,0.10)',
 plats: 'rgba(201,110,42,0.10)',
 seglare: 'rgba(124,77,30,0.10)',
 hashtag: 'rgba(168,85,247,0.10)',
 o: 'rgba(10,123,140,0.10)',
 aktivitet: 'rgba(45,125,138,0.10)',
}
const TYPE_TEXT: Record<ResultType, string> = { tur: 'var(--sea)', rutt: '#16a34a', plats: '#c96e2a', seglare: '#7c4d1e', hashtag: '#7c3aed', o: '#0a7b8c', aktivitet: '#2d7d8a' }

const HINTS = ['Sandhamn', 'Grinda', 'Utö', 'Vaxholm', 'Fjäderholmarna', 'Arholma', 'Nynäshamn']
const HASHTAG_HINTS = ['#sandhamn', '#skärgård', '#segling', '#magisk', '#solnedgång']

const FILTER_TABS: { value: FilterTab; label: string }[] = [
 { value: 'alla', label: 'Alla' },
 { value: 'o', label: 'Öar' },
 { value: 'aktivitet', label: 'Aktiviteter' },
 { value: 'seglare', label: 'Seglare' },
 { value: 'tur', label: 'Turer' },
 { value: 'plats', label: 'Platser' },
 { value: 'rutt', label: 'Rutter' },
 { value: 'hashtag', label: 'Taggar' },
]

// Extrahera hashtags från en text (max 20 tecken per tagg, ASCII + nordiska)
function extractHashtags(text: string | null | undefined): string[] {
 if (!text) return []
 const matches = text.match(/#[a-zA-ZåäöÅÄÖ0-9_]{2,20}/g) ?? []
 return matches.map(m => m.toLowerCase())
}

export default function SokPage() {
 return (
 <Suspense fallback={null}>
 <SokPageInner />
 </Suspense>
 )
}

const RECENT_KEY = 'svalla_recent_searches'
const MAX_RECENT = 5

function loadRecent(): string[] {
 try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') } catch { return [] }
}
function saveRecent(term: string) {
 const prev = loadRecent().filter(s => s !== term)
 sparaLagrat('local', RECENT_KEY, JSON.stringify([term, ...prev].slice(0, MAX_RECENT)))
}
function removeRecent(term: string) {
 sparaLagrat('local', RECENT_KEY, JSON.stringify(loadRecent().filter(s => s !== term)))
}

function SokPageInner() {
 const sp = useSearchParams()
 const [supabase] = useState(() => createClient())
 const [query, setQuery] = useState(() => sp?.get('q') ?? '')
 const [results, setResults] = useState<Result[]>([])
 const [loading, setLoading] = useState(false)
 const [searched, setSearched] = useState(false)
 const [activeTab, setActiveTab] = useState<FilterTab>('alla')
 const [activeSailors, setActiveSailors] = useState<{ id: string; username: string; avatar: string | null; tripCount: number }[]>([])
 const [recentSearches, setRecentSearches] = useState<string[]>([])
 const inputRef = useRef<HTMLInputElement>(null)
 const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
 // Race-skydd: gamla söksvar ska inte överskriva nyare resultat
 const latestSearchIdRef = useRef(0)

 useEffect(() => { setRecentSearches(loadRecent()) }, [])

 useEffect(() => { inputRef.current?.focus() }, [])

 // Synka query med URL-parameter (vid hashtag-klick eller delad länk)
 useEffect(() => {
 const urlQ = sp?.get('q') ?? ''
 if (urlQ && urlQ !== query) setQuery(urlQ)
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [sp])

 // Hämta aktiva seglare (senaste 7 dagarna) för empty state
 useEffect(() => {
 const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
 supabase
 .from('trips')
 .select('user_id')
 .gte('created_at', weekAgo)
 .then(async ({ data: recentTrips }) => {
 if (!recentTrips || recentTrips.length === 0) return
 const countMap: Record<string, number> = {}
 for (const t of recentTrips) { countMap[t.user_id] = (countMap[t.user_id] ?? 0) + 1 }
 const topIds = Object.entries(countMap).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => id)
 const { data: users } = await supabase.from('users').select('id, username, avatar').in('id', topIds)
 if (!users) return
 setActiveSailors(users.map(u => ({ ...u, tripCount: countMap[u.id] ?? 0 })))
 })
 }, [supabase])

 useEffect(() => {
 function onKey(e: KeyboardEvent) { if (e.key === 'Escape') setQuery('') }
 window.addEventListener('keydown', onKey)
 return () => window.removeEventListener('keydown', onKey)
 }, [])

 useEffect(() => {
 if (timerRef.current) clearTimeout(timerRef.current)
 const q = query.trim()
 if (!q) { setResults([]); setSearched(false); return }
 timerRef.current = setTimeout(() => search(q), 280)
 return () => { if (timerRef.current) clearTimeout(timerRef.current) }
 }, [query]) // eslint-disable-line react-hooks/exhaustive-deps

 async function search(q: string) {
 const searchId = ++latestSearchIdRef.current
 setLoading(true)
 try {
 await korSok(q, searchId)
 } catch {
 if (searchId !== latestSearchIdRef.current) return
 setSearched(true)
 } finally {
 if (searchId === latestSearchIdRef.current) setLoading(false)
 }
 }

 async function korSok(q: string, searchId: number) {
 saveRecent(q.trim())
 setRecentSearches(loadRecent())
 // Sanitera söktermen. Strippa PostgREST-specialtecken för att undvika query injection.
 const safe = q.replace(/[()%_,]/g, '').trim().slice(0, 100)
 if (!safe) { setResults([]); setSearched(true); return }
 // Varje ord för sig, så att "gästhamn Utö" hittar "Gästhamn Sandudden Utö" (2026-11-23).
 const ord = delaOrd(safe)

 // Hashtag-läge: query börjar med # → sök bara trips som matchar taggen i caption
 const isHashtagQuery = safe.startsWith('#')
 const hashtagTerm = isHashtagQuery ? safe.slice(1).toLowerCase() : null
 const hashtagPattern = hashtagTerm ? `%#${hashtagTerm.replace(/[()%_,]/g, '')}%` : null

 type AnyRes<T> = { data: T[] | null }
 const empty = <T,>(): Promise<AnyRes<T>> => Promise.resolve({ data: [] as T[] })

 const tripsBas = supabase
 .from('trips')
 .select('id, location_name, caption, boat_type, image, created_at')
 .is('deleted_at', null) // mjukraderade turer ska inte hittas (länkkontroll 2026-09-03)
 const tripsPromise = (hashtagPattern
 ? tripsBas.or(`caption.ilike.${hashtagPattern}`)
 : medOrd(tripsBas, ['location_name', 'caption', 'boat_type'], ord))
 .limit(20) as unknown as Promise<AnyRes<{ id: string; location_name: string | null; caption: string | null; boat_type: string | null; image: string | null; created_at: string }>>

 const toursPromise = isHashtagQuery
 ? empty<{ id: string; title: string; start_location: string; destination: string }>()
 : (medOrd(supabase
 .from('tours')
 .select('id, title, start_location, destination'), ['title', 'start_location', 'destination'], ord)
 .limit(8) as unknown as Promise<AnyRes<{ id: string; title: string; start_location: string; destination: string }>>)

 const placesPromise = isHashtagQuery
 ? empty<{ id: string; name: string; island: string | null; image_url: string | null; google_photo_refs: { reference: string }[] | null }>()
 : (medOrd(supabase
 .from('restaurants')
 .select('id, name, island, image_url, google_photo_refs'), ['name', 'island'], ord)
 .limit(8) as unknown as Promise<AnyRes<{ id: string; name: string; island: string | null; image_url: string | null; google_photo_refs: { reference: string }[] | null }>>)

 type UserRow = { id: string; username: string; avatar: string | null; home_port: string | null; sailing_region: string | null; nationality: string | null; vessel_model: string | null; vessel_name: string | null; vessel_type: string | null }
 const usersPromise = isHashtagQuery
 ? empty<UserRow>()
 : (medOrd(supabase
 // users_publik: sökningen träffar bara fält som personen valt att visa (2026-11-20).
 .from('users_publik')
 .select('id, username, avatar, home_port, sailing_region, nationality, vessel_model, vessel_name, vessel_type'),
 ['username', 'vessel_model', 'vessel_name', 'vessel_type', 'home_port'], ord)
 .limit(10) as unknown as Promise<AnyRes<UserRow>>)

 const hashtagTripsPromise = isHashtagQuery
 ? empty<{ caption: string | null }>()
 : (supabase
 .from('trips')
 .select('caption')
 .ilike('caption', `%#${safe.replace(/[()%_,]/g, '')}%`)
 .limit(40) as unknown as Promise<AnyRes<{ caption: string | null }>>)

 const [tripsRes, toursRes, placesRes, usersRes, tripsForHashtagsRes] = await Promise.all([
 tripsPromise, toursPromise, placesPromise, usersPromise, hashtagTripsPromise,
 ])

 // Bygg unika hashtag-resultat (fritextläge): räkna upp förekomster av matchande taggar
 const hashtagAgg: Record<string, number> = {}
 if (!isHashtagQuery) {
 const sources = [...(tripsRes.data ?? []), ...(tripsForHashtagsRes.data ?? [])]
 for (const t of sources) {
 for (const tag of extractHashtags(t.caption)) {
 if (hashtagMatchar(tag, safe)) {
 hashtagAgg[tag] = (hashtagAgg[tag] ?? 0) + 1
 }
 }
 }
 }
 const hashtagResults: Result[] = Object.entries(hashtagAgg)
 .sort((a, b) => b[1] - a[1])
 .slice(0, 5)
 .map(([tag, count]) => ({
 type: 'hashtag' as const,
 id: tag,
 title: tag,
 subtitle: `${count} ${count === 1 ? 'tur' : 'turer'} med denna tagg`,
 href: `/sok?q=${encodeURIComponent(tag)}`,
 }))

 // Lokal sökning över öar + aktiviteter (statiskt data, ingen DB-fråga).
 // foldSok gör att "gallno" träffar Gällnö. Exakt namn sorteras först.
 const islandResults: Result[] = isHashtagQuery ? [] : valjOar(O_SOK, safe)
 .map(i => ({
 type: 'o' as const,
 id: i.slug,
 title: i.name,
 // 2026-10-21: typetiketten säger "Ö"; för fastlandsorter och Kosterhavet står det i undertiteln vad posten är
 subtitle: `${i.slag === 'ort' ? 'Ort · ' : i.slag === 'nationalpark' ? 'Nationalpark · ' : i.slag === 'naturreservat' ? 'Naturreservat · ' : ''}${i.regionLabel ?? ''} · ${i.tagline.slice(0, 50)}${i.tagline.length > 50 ? '…' : ''}`,
 href: `/o/${i.slug}`,
 // Öns Commons-bild som miniatyr (120 px räcker för rutan på 46 px).
 image: OBILDER[i.slug] ? commonsThumb(OBILDER[i.slug]!.url, 120) : undefined,
 }))

 const activityResults: Result[] = isHashtagQuery ? [] : ACTIVITY_LIST
 .filter(a => aktivitetMatchar(a, safe))
 .map(a => ({
 type: 'aktivitet' as const,
 id: a.slug,
 title: a.name,
 subtitle: a.hero,
 href: `/aktivitet/${a.slug}`,
 }))

 const merged: Result[] = [
 ...islandResults,
 ...activityResults,
 ...(usersRes.data ?? []).map(u => {
 const vesselBits = [u.vessel_name, u.vessel_model].filter(Boolean).join(' · ')
 const subtitle = vesselBits
 || [u.home_port, u.sailing_region, u.nationality].filter(Boolean).join(' · ')
 || 'Seglare'
 return {
 type: 'seglare' as const,
 id: u.id,
 title: u.username,
 subtitle,
 image: u.avatar ?? undefined,
 href: `/u/${encodeURIComponent(u.username)}`,
 }
 }),
 ...hashtagResults,
 ...(toursRes.data ?? []).map(t => ({
 type: 'rutt' as const,
 id: t.id,
 title: turTitel(t.title),
 subtitle: `${t.start_location} → ${t.destination}`,
 href: `/rutter/${t.id}`,
 })),
 ...(placesRes.data ?? []).map(r => {
 // Samma ordning som Upptäck (api/discovery): platsens egen bild först.
 // Alla platser med Google-referens har en kopia i vår lagring, så Googles
 // bildtjänst behöver bara frågas när ingen egen bild finns.
 const ref = r.image_url ? null : r.google_photo_refs?.[0]?.reference
 // Inte Buffer#toString('base64url'): polyfillen i webbläsaren kastar
 // "Unknown encoding: base64url" och då fastnar hela träfflistan på snurran.
 const googleImg = ref ? `/api/places/photo/${utf8TillBas64url(ref)}?w=400` : null
 return {
 type: 'plats' as const,
 id: r.id,
 title: r.name,
 subtitle: r.island ?? '',
 image: r.image_url ?? googleImg ?? undefined,
 href: `/upptack/${r.id}`,
 }
 }),
 ...(tripsRes.data ?? []).map(t => ({
 type: 'tur' as const,
 id: t.id,
 title: t.location_name ?? 'Okänd plats',
 subtitle: t.caption ? t.caption.slice(0, 60) + (t.caption.length > 60 ? '…' : '') : t.boat_type ?? '',
 image: t.image ?? undefined,
 href: `/tur/${t.id}`,
 })),
 ]

 // Race-skydd: ignorera resultat om en nyare sökning redan startat
 if (searchId !== latestSearchIdRef.current) return
 setResults(merged)
 setSearched(true)
 analytics.searchPerformed({
   query: safe,
   results_count: merged.length,
 })
 // Egen analytics-pipeline för admin-dashboard på /admin/insikter
 track('search_performed', {
   query: safe,
   query_length: safe.length,
   results: merged.length,
   surface: 'sok',
 })
 }

 const filtered = activeTab === 'alla' ? results : results.filter(r => r.type === activeTab)

 // Group for display
 const grouped: { type: ResultType; items: Result[] }[] = []
 if (activeTab === 'alla') {
 for (const type of ['o', 'aktivitet', 'seglare', 'hashtag', 'rutt', 'plats', 'tur'] as ResultType[]) {
 const items = results.filter(r => r.type === type)
 if (items.length > 0) grouped.push({ type, items })
 }
 }

 return (
 <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 100 }}>

 {/* ── Header ── */}
 <div style={{
 background: 'var(--header-bg, var(--glass-96))',
 backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
 borderBottom: '1px solid rgba(10,123,140,0.10)',
 padding: '12px 16px',
 position: 'sticky', top: 'env(safe-area-inset-top, 0px)', zIndex: 50,
 }}>
 <div style={{ display: 'flex', alignItems: 'center', gap: 10, maxWidth: 520, margin: '0 auto' }}>
 <Link href="/feed" prefetch={false} aria-label="Tillbaka till flödet" style={{
 width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
 background: 'rgba(10,123,140,0.07)',
 display: 'flex', alignItems: 'center', justifyContent: 'center',
 }}>
 <svg viewBox="0 0 24 24" fill="none" stroke="var(--sea)" strokeWidth={2.5} style={{ width: 17, height: 17 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
 </svg>
 </Link>

 <div style={{ flex: 1, position: 'relative' }}>
 <svg viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2}
 style={{ width: 16, height: 16, position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
 <circle cx="11" cy="11" r="8" /><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
 </svg>
 <input
 ref={inputRef}
 value={query}
 onChange={e => { setQuery(e.target.value); setActiveTab('alla') }}
 placeholder="Sök personer, platser, båtmodeller, #taggar…"
 style={{
 width: '100%', padding: '10px 36px 10px 38px',
 borderRadius: 20, border: '1.5px solid rgba(10,123,140,0.18)',
 background: 'rgba(10,123,140,0.04)', fontSize: 14,
 outline: 'none', color: 'var(--txt)', boxSizing: 'border-box',
 }}
 />
 {query && (
 <button onClick={() => setQuery('')} aria-label="Rensa sökning" className="press-feedback" style={{
 position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
 background: 'none', border: 'none', cursor: 'pointer', padding: 4,
 color: 'var(--txt3)', fontSize: 16, lineHeight: 1,
 WebkitTapHighlightColor: 'transparent',
 }}><Icon name="x" size={16} stroke={2} /></button>
 )}
 </div>
 </div>

 {/* ── Filter tabs (only when results exist) ── */}
 {/* sok-filter: på dator bryts raden i stället för att skrollas i sidled (globals.css), annars klipptes Rutter och Taggar utan synlig skrollist. */}
 {results.length > 0 && !loading && (
 <div className="sok-filter chiprad-kant-520" style={{ display: 'flex', gap: 5, overflowX: 'auto', paddingTop: 10, maxWidth: 520, margin: '0 auto', scrollbarWidth: 'none' }}>
 {FILTER_TABS.map(tab => (
 <button
 key={tab.value}
 onClick={() => setActiveTab(tab.value)}
 aria-pressed={activeTab === tab.value}
 style={{
 flexShrink: 0, padding: '5px 12px', borderRadius: 20, border: 'none', cursor: 'pointer',
 background: activeTab === tab.value ? 'var(--sea-knapp)' : 'rgba(10,123,140,0.07)',
 color: activeTab === tab.value ? '#fff' : '#3a6a80',
 fontSize: 11, fontWeight: 700, transition: 'all .15s',
 WebkitTapHighlightColor: 'transparent',
 }}
 >
 {tab.label}
 {tab.value !== 'alla' && results.filter(r => r.type === tab.value).length > 0 && ' '}
 {tab.value !== 'alla' && results.filter(r => r.type === tab.value).length > 0 && (
 <span style={{
 marginLeft: 5, background: activeTab === tab.value ? 'rgba(255,255,255,0.25)' : 'rgba(10,123,140,0.12)',
 borderRadius: 8, padding: '0 5px', fontSize: 10,
 }}>
 {results.filter(r => r.type === tab.value).length}
 </span>
 )}
 </button>
 ))}
 </div>
 )}
 </div>

 <div style={{ maxWidth: 520, margin: '0 auto', padding: '16px 14px' }}>

 {/* ── Empty state ── */}
 {!query && (
 <div style={{ padding: '24px 0 20px' }}>

 {/* Personer att följa: alla konton, med orsak och Följ-knapp (2026-11-16). Visas bara inloggad. Fyra förslag sedan 2026-11-27 (Tom). */}
 <div style={{ marginBottom: 28 }}>
 <SuggestedUsers variant="lista" max={4} />
 </div>

 {/* Aktiva personer */}
 {activeSailors.length > 0 && (
 <div style={{ marginBottom: 28 }}>
 <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 12 }}>
 Aktiva personer denna vecka
 </div>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
 {activeSailors.map(s => (
 <Link key={s.id} href={`/u/${encodeURIComponent(s.username)}`} style={{ textDecoration: 'none' }}>
 <div style={{
 display: 'flex', alignItems: 'center', gap: 12,
 background: 'var(--white)', borderRadius: 16, padding: '11px 14px',
 border: '1px solid rgba(10,123,140,0.09)',
 boxShadow: '0 1px 4px rgba(0,45,60,0.05)',
 WebkitTapHighlightColor: 'transparent',
 }}>
 <div style={{
 width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
 background: 'var(--grad-sea)',
 display: 'flex', alignItems: 'center', justifyContent: 'center',
 fontSize: 16, fontWeight: 600, color: '#fff', overflow: 'hidden',
 }}>
 {s.avatar
 ? <Image src={s.avatar} alt={s.username} width={42} height={42} style={{ objectFit: 'cover', width: '100%', height: '100%' }} />
 : s.username[0]?.toUpperCase()
 }
 </div>
 <div style={{ flex: 1, minWidth: 0 }}>
 <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
 {s.username}
 </div>
 <div style={{ fontSize: 12, color: 'var(--txt3)', marginTop: 1 }}>
 {s.tripCount} {s.tripCount === 1 ? 'tur' : 'turer'} denna vecka
 </div>
 </div>
 <svg viewBox="0 0 24 24" fill="none" stroke="#c0d4dc" strokeWidth={2} style={{ width: 14, height: 14, flexShrink: 0 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
 </svg>
 </div>
 </Link>
 ))}
 </div>
 </div>
 )}

 {/* Senaste sökningar */}
 {recentSearches.length > 0 && (
 <div style={{ marginBottom: 24 }}>
 <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
 <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
 Senaste sökningar
 </div>
 <button
 onClick={() => { taBortLagrat('local', RECENT_KEY); setRecentSearches([]) }}
 style={{ background: 'none', border: 'none', fontSize: 11, color: 'var(--txt3)', cursor: 'pointer', padding: '2px 4px' }}
 >
 Rensa
 </button>
 </div>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
 {recentSearches.map(term => (
 <div key={term} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
 <button
 onClick={() => { setQuery(term); setActiveTab('alla') }}
 style={{
 flex: 1, display: 'flex', alignItems: 'center', gap: 10,
 background: 'var(--white)', border: '1px solid rgba(10,123,140,0.09)',
 borderRadius: 14, padding: '10px 14px', cursor: 'pointer', textAlign: 'left',
 boxShadow: '0 1px 4px rgba(0,45,60,0.04)',
 WebkitTapHighlightColor: 'transparent',
 }}
 >
 <svg viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2} style={{ width: 14, height: 14, flexShrink: 0 }}>
 <circle cx="11" cy="11" r="8" /><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
 </svg>
 <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--txt)', flex: 1 }}>{term}</span>
 </button>
 <button
 onClick={() => { removeRecent(term); setRecentSearches(loadRecent()) }}
 aria-label={`Ta bort ${term}`}
 style={{
 background: 'none', border: 'none', cursor: 'pointer', padding: '8px',
 color: 'var(--txt3)', fontSize: 14, lineHeight: 1, flexShrink: 0,
 WebkitTapHighlightColor: 'transparent',
 display: 'flex', alignItems: 'center',
 }}
 ><Icon name="x" size={14} stroke={2} /></button>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Populära platser */}
 <div style={{ marginBottom: 18 }}>
 <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
 Populära platser
 </div>
 <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
 {HINTS.map(hint => (
 <button
 key={hint}
 onClick={() => setQuery(hint)}
 style={{
 padding: '7px 16px', borderRadius: 20,
 background: 'var(--white)', border: '1.5px solid rgba(10,123,140,0.15)',
 fontSize: 13, color: 'var(--sea)', cursor: 'pointer', fontWeight: 600,
 WebkitTapHighlightColor: 'transparent',
 display: 'inline-flex', alignItems: 'center', gap: 5,
 }}
 >
 <Icon name="pin" size={13} stroke={2} />{hint}
 </button>
 ))}
 </div>
 </div>

 {/* Trendiga hashtags */}
 <div style={{ marginBottom: 16 }}>
 <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
 Trendiga taggar
 </div>
 <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
 {HASHTAG_HINTS.map(tag => (
 <button
 key={tag}
 onClick={() => setQuery(tag)}
 style={{
 padding: '7px 14px', borderRadius: 20,
 background: 'rgba(168,85,247,0.08)', border: '1.5px solid rgba(168,85,247,0.20)',
 fontSize: 13, color: '#7c3aed', cursor: 'pointer', fontWeight: 700,
 WebkitTapHighlightColor: 'transparent',
 }}
 >
 {tag}
 </button>
 ))}
 </div>
 </div>
 </div>
 )}

 {/* ── Loading ── */}
 {loading && (
 <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
 <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2.5px solid #1e5c82', borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} />
 </div>
 )}

 {/* ── No results ── */}
 {searched && !loading && results.length === 0 && (
 <div style={{ textAlign: 'center', padding: '60px 0' }}>
 <div style={{ marginBottom: 12, color: 'var(--txt3)', display: 'flex', justifyContent: 'center' }}><Icon name="binoculars" size={36} /></div>
 <p style={{ fontSize: 14, color: 'var(--txt3)', marginBottom: 16 }}>Inga resultat för &ldquo;{query}&rdquo;</p>
 <p style={{ fontSize: 12, color: 'var(--txt3)', lineHeight: 1.5 }}>
 Prova att söka på en plats, ett användarnamn eller ett fartygsnamn
 </p>
 </div>
 )}

 {/* ── Results — grouped (Alla-flik) ── */}
 {activeTab === 'alla' && grouped.length > 0 && !loading && (
 <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
 {grouped.map(({ type, items }) => (
 <section key={type}>
 <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
 {TYPE_ICON[type] && <Icon name={TYPE_ICON[type]!} size={12} stroke={2} />}{TYPE_PLURAL[type]} · {items.length}
 </div>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
 {items.map(r => <ResultRow key={`${r.type}-${r.id}`} r={r} />)}
 </div>
 </section>
 ))}
 </div>
 )}

 {/* ── Results — flat (specific tab) ── */}
 {activeTab !== 'alla' && filtered.length > 0 && !loading && (
 <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
 <p style={{ fontSize: 11, color: 'var(--txt3)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 8px 2px' }}>
 {filtered.length} träff{filtered.length !== 1 ? 'ar' : ''}
 </p>
 {filtered.map(r => <ResultRow key={`${r.type}-${r.id}`} r={r} />)}
 </div>
 )}

 {/* ── Empty tab ── */}
 {activeTab !== 'alla' && !loading && searched && filtered.length === 0 && results.length > 0 && (
 <div style={{ textAlign: 'center', padding: '40px 0' }}>
 <p style={{ fontSize: 13, color: 'var(--txt3)' }}>
 Inga {TYPE_PLURAL[activeTab as ResultType].toLowerCase()} hittades för &ldquo;{query}&rdquo;
 </p>
 <button onClick={() => setActiveTab('alla')} style={{
 marginTop: 12, padding: '8px 20px', borderRadius: 12, border: 'none',
 background: 'var(--sea-knapp)', color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer',
 }}>
 Visa alla träffar
 </button>
 </div>
 )}
 </div>

 <style>{`
 @keyframes spin { to { transform: rotate(360deg); } }
 `}</style>
 </div>
 )
}

function ResultRow({ r }: { r: Result }) {
 // Bild som inte gick att ladda (t.ex. när Googles bildkvot är slut): visa typens ikon i stället för en tom ruta.
 const [bildTrasig, setBildTrasig] = useState(false)
 return (
 <Link href={r.href} style={{ textDecoration: 'none' }}>
 <div style={{
 display: 'flex', alignItems: 'center', gap: 12,
 background: 'var(--white)', borderRadius: 16, padding: '11px 14px',
 border: '1px solid rgba(10,123,140,0.09)',
 boxShadow: '0 1px 4px rgba(0,45,60,0.05)',
 transition: 'transform 0.1s',
 WebkitTapHighlightColor: 'transparent',
 }}>
 {/* Thumbnail */}
 <div style={{
 width: 46, height: 46,
 borderRadius: r.type === 'seglare' ? '50%' : 12,
 flexShrink: 0,
 background: r.type === 'seglare'
 ? 'var(--grad-sea)'
 : TYPE_COLOR[r.type],
 overflow: 'hidden',
 display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
 }}>
 {r.image && !bildTrasig
 ? <Image src={r.image} alt="" width={46} height={46} unoptimized={r.image.includes('wikimedia.org')} onError={() => setBildTrasig(true)} style={{ objectFit: 'cover', width: '100%', height: '100%' }} />
 : r.type === 'seglare'
 ? <span style={{ fontSize: 18, fontWeight: 600, color: '#fff' }}>{r.title[0]?.toUpperCase()}</span>
 : TYPE_ICON[r.type]
 ? <span style={{ color: TYPE_TEXT[r.type], display: 'flex' }}><Icon name={TYPE_ICON[r.type]!} size={20} /></span>
 : <span style={{ fontSize: 18, fontWeight: 700, color: TYPE_TEXT[r.type] }}>#</span>
 }
 </div>

 {/* Text */}
 <div style={{ flex: 1, minWidth: 0 }}>
 <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
 {r.title}
 </div>
 {r.subtitle && (
 <div style={{ fontSize: 12, color: 'var(--txt3)', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
 {r.subtitle}
 </div>
 )}
 </div>

 {/* Type badge */}
 <span style={{
 fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 20,
 background: TYPE_COLOR[r.type], color: TYPE_TEXT[r.type],
 flexShrink: 0,
 }}>
 {TYPE_LABEL[r.type]}
 </span>

 <svg viewBox="0 0 24 24" fill="none" stroke="#c0d4dc" strokeWidth={2} style={{ width: 14, height: 14, flexShrink: 0 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
 </svg>
 </div>
 </Link>
 )
}
