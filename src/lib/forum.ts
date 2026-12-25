/**
 * Forum helpers — Svalla.se
 * Server-side helpers that talk to Supabase forum_* tables.
 * ⚠️  Importera INTE denna fil i 'use client'-komponenter — den använder next/headers.
 *     Använd '@/lib/forum-categories' för statisk data i klient-komponenter.
 */

import { kastaVidDatabasfel } from '@/lib/databasfel'
import { BORTTAGEN_TEXT } from '@/lib/forumBorttagen'
import { createPublicSupabaseClient, createServerSupabaseClient } from '@/lib/supabase-server'

// Re-exportera typer + statisk data från den client-säkra filen
export type { ForumCategory } from '@/lib/forum-categories'
export { STATIC_CATEGORIES } from '@/lib/forum-categories'
import type { ForumCategory } from '@/lib/forum-categories'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import { raknaSvar } from '@/lib/forumAntal'
import { oarForTrad } from '@/lib/forumO'
import { O_NAMN } from '@/lib/oNamn'

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ListingData {
  price?: number
  currency?: string
  condition?: string
  category?: string
  images?: string[]
  specs?: Array<{ label: string; value: string }>
  location?: string
  external_link?: string
  status?: 'aktiv' | 'reserverad' | 'sald'
  /** ISO-timestamp tills boostningen löper ut. När `Date.now() < new Date(boosted_until)` visas annonsen först i grid med Sponsored-badge. */
  boosted_until?: string | null
}

export interface ForumThread {
  id: string
  category_id: string
  user_id: string
  title: string
  body: string
  is_pinned: boolean
  is_locked: boolean
  view_count: number
  reply_count: number
  last_reply_at: string
  last_reply_user_id?: string | null
  in_spam_queue: boolean
  created_at: string
  best_post_id?: string | null
  is_solved?: boolean
  /** Öns slug om tråden är kopplad till en specifik ö, t.ex. "sandhamn". Null annars. */
  island_slug?: string | null
  /** Loppis-annons-data (bara för category_id='loppis'). Null annars. */
  listing_data?: ListingData | null
  // enriched
  author?: { username: string; avatar: string | null } | null
  last_reply_author?: { username: string } | null
}

export type ForumSort = 'nyast' | 'hjalpsamma' | 'aldst'

export interface ForumPost {
  id: string
  thread_id: string
  user_id: string
  body: string
  is_deleted: boolean
  in_spam_queue: boolean
  created_at: string
  // enriched
  author?: { username: string; avatar: string | null } | null
  like_count?: number
  liked_by_user?: boolean
}

// ─── Queries ─────────────────────────────────────────────────────────────────

/**
 * Slår ihop databasrad med statisk kategori-info.
 *
 * forum_categories-tabellen i Supabase saknar kolumnerna `iconName` och
 * `iconColor` — de finns bara i den statiska TS-listan. Det här hjälpfältet
 * tar Supabase-data (för senaste thread_count/post_count) och fyller på med
 * iconName + iconColor från STATIC_CATEGORIES så UI:n inte kraschar när den
 * läser cat.iconName.
 */
function mergeWithStatic(dbRow: Partial<ForumCategory> & { id: string }): ForumCategory | null {
  const staticCat = STATIC_CATEGORIES.find(c => c.id === dbRow.id)
  if (!staticCat) return null
  return {
    ...staticCat,
    ...dbRow,
    // Texterna skrivs i koden. Databasens är äldre och har tankstreck kvar.
    description: staticCat.description,
    // Säkerställ att icon-fälten alltid kommer från STATIC (DB:n har dem ej).
    iconName: staticCat.iconName,
    iconColor: staticCat.iconColor,
    icon: staticCat.icon,
  }
}

export async function getForumCategories(publik = false): Promise<ForumCategory[]> {
  try {
    // publik: cookie-fri klient så anropande sida kan cachas. /forum
    // deklarerade revalidate=300 men detta cookies()-anrop gjorde sidan
    // dynamisk ändå (x-vercel-cache: MISS på varje anrop, uppmätt
    // 2026-08-12). forum_categories har publik läspolicy — samma resonemang
    // och mönster som getThreadsByIsland/getCategoryById nedan.
    const supabase = publik ? createPublicSupabaseClient() : await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('forum_categories')
      .select('id, name, description, icon, sort_order, thread_count, post_count')
      .order('sort_order')
    if (error || !data) return STATIC_CATEGORIES
    const rader = data as Array<Partial<ForumCategory> & { id: string }>
    // Antalet trådar räknas ur trådarna. Databasens räknare går bara uppåt, och stod fel i tre av
    // nio kategorier (mätt 2026-12-24: Segling 6 mot 9, Nybörjare 1 mot 2, Loppis 7 mot 4).
    const antal = await Promise.all(rader.map(async r => {
      const { count, error: raknaFel } = await supabase
        .from('forum_threads')
        .select('id', { count: 'exact', head: true })
        .eq('category_id', r.id)
        .eq('in_spam_queue', false)
        .neq('title', BORTTAGEN_TEXT)
      return raknaFel || count === null ? r.thread_count : count
    }))
    const merged = rader
      .map((r, i) => mergeWithStatic({ ...r, thread_count: antal[i] }))
      .filter((c): c is ForumCategory => c !== null)
    return merged.length > 0 ? merged : STATIC_CATEGORIES
  } catch {
    return STATIC_CATEGORIES
  }
}

export async function getCategoryById(id: string, publik = false): Promise<ForumCategory | null> {
  try {
    // publik: cookie-fri klient så anropande sida kan cachas — se
    // getThreadsByIsland ovan för hela resonemanget.
    const supabase = publik ? createPublicSupabaseClient() : await createServerSupabaseClient()
    const { data } = await supabase
      .from('forum_categories')
      .select('id, name, description, icon, sort_order, thread_count, post_count')
      .eq('id', id)
      .single()
    if (data) {
      const merged = mergeWithStatic(data as Partial<ForumCategory> & { id: string })
      if (merged) return merged
    }
    return STATIC_CATEGORIES.find(c => c.id === id) ?? null
  } catch {
    return STATIC_CATEGORIES.find(c => c.id === id) ?? null
  }
}

const TRADFALT = 'id, category_id, user_id, title, body, is_pinned, is_locked, is_solved, view_count, reply_count, last_reply_at, last_reply_user_id, in_spam_queue, created_at'
const TRADAR_PER_SIDA = 30
const MAX_FLODE = 40

/**
 * Namn, bild och rätt antal svar på en lista med trådar. Databasfel kastas (CLAUDE.md p42): då behåller Next
 * den senaste fungerande sidan. Förut blev ett avbrott "Inga trådar ännu", och det cachades.
 */
async function medNamnOchSvar(
  supabase: ReturnType<typeof createPublicSupabaseClient>,
  data: Array<{ id: string; user_id: string | null; last_reply_user_id: string | null }>,
): Promise<ForumThread[]> {
  if (data.length === 0) return []
  // Raderade konton har user_id null, och null i .in() fäller hela frågan: då saknade alla namn.
  const personer = [...new Set(data.flatMap(t => [t.user_id, t.last_reply_user_id]))].filter((id): id is string => !!id)
  const [anvandare, svar] = await Promise.all([
    // Undvik .in('id', []) med tom array: PostgREST-beteendet är odefinierat.
    personer.length > 0
      ? supabase.from('users').select('id, username, avatar').in('id', personer)
      : Promise.resolve({ data: [], error: null }),
    raknaSvar(supabase, data.map(t => t.id)),
  ])
  kastaVidDatabasfel(anvandare.error, 'users')
  const vem = new Map((anvandare.data ?? []).map((u: { id: string; username: string; avatar: string | null }) => [u.id, u]))
  return data.map(t => {
    const senast = t.last_reply_user_id ? vem.get(t.last_reply_user_id) : undefined
    return {
      ...t,
      reply_count: svar.get(t.id) ?? 0,
      author: (t.user_id && vem.get(t.user_id)) || null,
      last_reply_author: senast ? { username: senast.username } : null,
    }
  }) as unknown as ForumThread[]
}

export async function getThreadsByCategory(categoryId: string, page = 0, publik = false): Promise<ForumThread[]> {
  // publik: cookie-fri klient så kategorisidan kan cachas (rester efter revisionen, 2026-10-07). Policyn
  // forum_threads_public_read ger utloggade alla trådar utom spamkön, och spamkön filtreras bort här ändå.
  const supabase = publik ? createPublicSupabaseClient() : await createServerSupabaseClient()
  const { data, error } = await supabase
    .from('forum_threads')
    .select(`${TRADFALT}, listing_data`)
    .eq('category_id', categoryId)
    .eq('in_spam_queue', false)
    .neq('title', BORTTAGEN_TEXT) // tömda trådar nås med länk men listas inte
    .order('is_pinned', { ascending: false })
    .order('last_reply_at', { ascending: false })
    .range(page * TRADAR_PER_SIDA, (page + 1) * TRADAR_PER_SIDA - 1)
  kastaVidDatabasfel(error, 'forum_threads')
  return medNamnOchSvar(supabase, data ?? [])
}

/** Alla diskussioner i ett flöde, och de som ingen har svarat på. Annonserna i Loppis är inte diskussioner. */
export async function getAllaDiskussioner(): Promise<{ senaste: ForumThread[]; obesvarade: ForumThread[] }> {
  const supabase = createPublicSupabaseClient()
  const flode = () => supabase
    .from('forum_threads')
    .select(TRADFALT)
    .eq('in_spam_queue', false)
    .neq('category_id', 'loppis')
    .neq('title', BORTTAGEN_TEXT)
    .order('last_reply_at', { ascending: false })
  const [senaste, obesvarade] = await Promise.all([
    flode().limit(MAX_FLODE),
    // Räknaren går bara uppåt (forumAntal.ts), så noll betyder att ingen någonsin har svarat
    flode().eq('reply_count', 0).limit(TRADAR_PER_SIDA),
  ])
  kastaVidDatabasfel(senaste.error ?? obesvarade.error, 'forum_threads')
  const [a, b] = await Promise.all([medNamnOchSvar(supabase, senaste.data ?? []), medNamnOchSvar(supabase, obesvarade.data ?? [])])
  return { senaste: a, obesvarade: b }
}

/**
 * @param publik  Läs med den cookie-fria klienten i stället för auth-klienten.
 *
 * Varför: `createServerSupabaseClient()` anropar `cookies()`, vilket gör den
 * anropande sidan dynamisk i Next.js — då kan den aldrig cachas, oavsett vad
 * `revalidate` säger (samma fälla som beskrivs i CLAUDE.md punkt 18). Öppna
 * ö-sidan (/o/[slug], 824 sidor) läser bara publik data och behöver alltså
 * inte veta vem som är inloggad.
 *
 * Både `forum_threads` och `users` har publik läspolicy — verifierat mot
 * produktionsdatabasen med anon-nyckeln 2026-08-02, inte mot
 * migrationsfilerna (de beskriver inte databasen, se CLAUDE.md punkt 21).
 * Resultatet blir därför identiskt; det enda som skiljer är att cookies inte
 * läses. Default är oförändrat beteende för alla befintliga anropare.
 *
 * 2026-12-25: en fråga utan vald ö räknas till ön som står i rubriken, se forumO.ts. Öns forum var tomt
 * fast frågan "Ankra vid Möja" fanns.
 */
export async function getThreadsByIsland(
  islandSlug: string,
  page = 0,
  publik = false,
): Promise<ForumThread[]> {
  const supabase = publik ? createPublicSupabaseClient() : await createServerSupabaseClient()
  const { data, error } = await supabase
    .from('forum_threads')
    .select(`${TRADFALT}, island_slug`)
    .or([`island_slug.eq.${islandSlug}`, ...oDelar(islandSlug).map(n => `and(island_slug.is.null,title.ilike."%${n}%")`)].join(','))
    .eq('in_spam_queue', false)
    .neq('title', BORTTAGEN_TEXT)
    .order('last_reply_at', { ascending: false })
    .range(page * TRADAR_PER_SIDA, (page + 1) * TRADAR_PER_SIDA - 1)
  kastaVidDatabasfel(error, 'forum_threads')
  return medNamnOchSvar(supabase, (data ?? []).filter(t => t.island_slug === islandSlug || oarForTrad(t).includes(islandSlug)))
}

/** Namnen att leta efter i rubriken. Bara bokstäver, mellanslag och bindestreck, så att de är ofarliga i or(). */
function oDelar(slug: string): string[] {
  return (O_NAMN[slug] ?? '').split(/ och |, /).filter(n => /^[\p{L} -]{2,}$/u.test(n))
}

export async function getThreadById(id: string, publik = false): Promise<ForumThread | null> {
  // Databasfel kastas vidare (2026-11-08). Förut fångades allt och gav null, så trådsidan
  // blev 404 under ett avbrott och ersatte den cachade sidan. Saknad tråd ger fortfarande null.
  const supabase = publik ? createPublicSupabaseClient() : await createServerSupabaseClient()
  const { data: thread, error } = await supabase
    .from('forum_threads')
    .select('*')
    .eq('id', id)
    .eq('in_spam_queue', false)
    .single()
  kastaVidDatabasfel(error, 'forum_threads')
  if (!thread) return null

  const { data: author } = await supabase
    .from('users')
    .select('id, username, avatar')
    .eq('id', thread.user_id)
    .single()

  return { ...thread, author } as ForumThread
}

export async function getPostsByThread(
  threadId: string,
  userId?: string | null,
  opts?: { sort?: ForumSort; bestPostId?: string | null },
  publik = false,
): Promise<ForumPost[]> {
  const sort: ForumSort = opts?.sort ?? 'aldst'
  const bestPostId = opts?.bestPostId ?? null
  try {
    const supabase = publik ? createPublicSupabaseClient() : await createServerSupabaseClient()
    const { data } = await supabase
      .from('forum_posts')
      .select('id, thread_id, user_id, body, is_deleted, in_spam_queue, created_at')
      .eq('thread_id', threadId)
      .eq('in_spam_queue', false)
      .eq('is_deleted', false)
      .order('created_at', { ascending: sort !== 'nyast' })

    if (!data) return []

    const postIds = data.map(p => p.id)
    const userIds = [...new Set(data.map(p => p.user_id))].filter((id): id is string => !!id)

    // Batch: authors + like counts + user-liked
    const [usersResult, likeCountsResult, userLikedResult] = await Promise.all([
      supabase.from('users').select('id, username, avatar').in('id', userIds),
      postIds.length > 0
        ? supabase.from('forum_post_likes').select('post_id').in('post_id', postIds)
        : Promise.resolve({ data: [] }),
      userId && postIds.length > 0
        ? supabase.from('forum_post_likes').select('post_id').in('post_id', postIds).eq('user_id', userId)
        : Promise.resolve({ data: [] }),
    ])

    const userMap = new Map((usersResult.data ?? []).map((u: { id: string; username: string; avatar: string | null }) => [u.id, u]))

    // Count likes per post
    const likeCountMap = new Map<string, number>()
    for (const row of (likeCountsResult.data ?? [])) {
      likeCountMap.set(row.post_id, (likeCountMap.get(row.post_id) ?? 0) + 1)
    }

    // Set of posts liked by current user
    const likedByUser = new Set((userLikedResult.data ?? []).map((r: { post_id: string }) => r.post_id))

    let posts = data.map(p => ({
      ...p,
      author: userMap.get(p.user_id) ?? null,
      like_count: likeCountMap.get(p.id) ?? 0,
      liked_by_user: likedByUser.has(p.id),
    })) as ForumPost[]

    // Mest hjälpsamma: sortera efter like_count desc, sen tid
    if (sort === 'hjalpsamma') {
      posts.sort((a, b) => (b.like_count ?? 0) - (a.like_count ?? 0) || a.created_at.localeCompare(b.created_at))
    }

    // Bästa svar alltid först (om markerat och vi inte sorterar by hjälpsamma — där den ändå hamnar topp pga likes oftast)
    if (bestPostId) {
      const idx = posts.findIndex(p => p.id === bestPostId)
      if (idx > 0) {
        const [best] = posts.splice(idx, 1)
        if (best) posts = [best, ...posts]
      }
    }

    return posts
  } catch {
    return []
  }
}

// ─── Formatters ──────────────────────────────────────────────────────────────
// Re-exporterat från forum-utils.ts för bakåtkompatibilitet (server-imports).
// 'use client'-komponenter ska importera direkt från '@/lib/forum-utils'.
export { formatForumDate } from './forum-utils'
