export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/supabase-admin'
import { logger } from '@/lib/logger'
import { checkRateLimit } from '@/lib/rateLimit'
import { epostAdresser } from '@/lib/kontoRadering'
// TODO: wrap handlers with withSentrySimple(handler, 'account/export') — se src/lib/api-handler.ts

/**
 * GET /api/account/export
 *
 * Dataportabilitet och rätt till tillgång (GDPR art. 15 och 20), granskningskort
 * cf891314 (2026-11-29). Den inloggade användaren laddar ner sina egna
 * uppgifter som en JSON-fil. Länken finns under /profil/installningar.
 *
 * Klienter:
 *  - Sessionsklienten (RLS gäller) för allt som användaren själv får läsa.
 *  - Admin-klienten bara där RLS stänger ute användaren från egna rader
 *    (nyhetsbrevet via e-post, mejllogg, skickade meddelanden i samtal hen
 *    har lämnat, feedback och statistik). Där filtreras alltid strikt på
 *    användarens id eller kontots e-postadress.
 *
 * Andras uppgifter tas inte med: följare, blockeringar och taggningar visas
 * bara som id. Från meddelanden tas bara det användaren själv skickat.
 *
 * Tabeller som saknas eller inte går att läsa hoppas över och listas under
 * "kunde_inte_lasas" i filen, så att exporten ändå blir av.
 */

type Rad = Record<string, unknown>
type Svar = PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>
// `object` i stället för SupabaseClient, samma skäl som i lib/gpsRows.ts.
type Fraga = {
  select(kolumner: string): {
    eq(kolumn: string, varde: string): Filtrerad
    in(kolumn: string, varden: string[]): Filtrerad
    or(filter: string): Filtrerad
  }
}
type Filtrerad = {
  order(kolumn: string, opts?: { ascending?: boolean }): Filtrerad
  range(fran: number, till: number): Svar
}
type Klient = { from(tabell: string): Fraga }

/** PostgREST lämnar högst 1000 rader per anrop. */
const SIDA = 1000
const MAX_SIDOR = 100
/** Antal tur-id per .in()-anrop för rader som hör till turerna. */
const TURER_PER_ANROP = 50

async function allaRader(
  klient: Klient,
  tabell: string,
  kolumner: string,
  filtrera: (q: ReturnType<Fraga['select']>) => Filtrerad,
  ordning: string[],
): Promise<Rad[]> {
  const ut: Rad[] = []
  for (let sida = 0; sida < MAX_SIDOR; sida++) {
    let q = filtrera(klient.from(tabell).select(kolumner))
    for (const kolumn of ordning) q = q.order(kolumn, { ascending: true })
    const fran = sida * SIDA
    const { data, error } = await q.range(fran, fran + SIDA - 1)
    if (error) throw new Error(`${tabell}: ${error.message}`)
    const rader = (data ?? []) as Rad[]
    ut.push(...rader)
    if (rader.length < SIDA) break
  }
  return ut
}

function bitar<T>(lista: T[], storlek: number): T[][] {
  const ut: T[][] = []
  for (let i = 0; i < lista.length; i += storlek) ut.push(lista.slice(i, i + storlek))
  return ut
}

export async function GET() {
  // Auth (samma kontroll som /api/account/delete)
  const supabase = await createServerSupabaseClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Inte inloggad' }, { status: 401 })
  }

  // Rate limit: exporten gör många anrop mot databasen. Fem per timme räcker.
  if (!(await checkRateLimit(`account-export:${user.id}`, 5, 60 * 60 * 1000))) {
    return NextResponse.json({ error: 'För många försök. Försök igen om en stund.' }, { status: 429 })
  }

  const userId = user.id
  const adresser = epostAdresser(user.email)
  const db = supabase as unknown as Klient
  const admin = getAdminClient() as unknown as Klient

  const data: Record<string, unknown> = {}
  const kunde_inte_lasas: string[] = []

  async function hamta(nyckel: string, kor: () => Promise<unknown>): Promise<void> {
    try {
      data[nyckel] = await kor()
    } catch (e) {
      kunde_inte_lasas.push(nyckel)
      logger.warn('account-export', `${nyckel} failed`, { e: String(e), userId })
    }
  }

  const egna = (tabell: string, kolumner: string, ordning: string[], klient: Klient = db) =>
    allaRader(klient, tabell, kolumner, q => q.eq('user_id', userId), ordning)

  // ─── Profil ────────────────────────────────────────────────────────────
  await hamta('profil', async () => {
    const rader = await allaRader(db, 'users', '*', q => q.eq('id', userId), ['id'])
    return rader[0] ?? null
  })

  // ─── Turer och det som hör till dem ────────────────────────────────────
  let turId: string[] = []
  await hamta('turer', async () => {
    const turer = await egna('trips', '*', ['created_at', 'id'])
    turId = turer.map(t => t.id as string)
    return turer
  })
  await hamta('gps_punkter', async () => {
    const ut: Rad[] = []
    for (const del of bitar(turId, TURER_PER_ANROP)) {
      ut.push(...await allaRader(db, 'gps_points', '*', q => q.in('trip_id', del), ['trip_id', 'recorded_at', 'id']))
    }
    return ut
  })
  await hamta('stopp', async () => {
    const ut: Rad[] = []
    for (const del of bitar(turId, TURER_PER_ANROP)) {
      ut.push(...await allaRader(db, 'stops', '*', q => q.in('trip_id', del), ['trip_id', 'started_at', 'id']))
    }
    return ut
  })
  await hamta('turhojdpunkter', () => egna('trip_highlights', '*', ['created_at', 'id']))
  await hamta('taggningar', () => allaRader(
    db, 'trip_tags', 'trip_id, tagged_user_id, tagged_by_user_id, confirmed, created_at',
    q => q.or(`tagged_user_id.eq.${userId},tagged_by_user_id.eq.${userId}`),
    ['created_at', 'trip_id'],
  ))
  await hamta('besokta_oar', () => egna('visited_islands', '*', ['visited_at', 'id']))
  await hamta('passerade_oar', () => egna('passerade_oar', '*', ['passerad_at', 'island_slug']))
  await hamta('planerade_rutter', () => egna('planned_routes', '*', ['created_at', 'id']))

  // ─── Sparat ────────────────────────────────────────────────────────────
  await hamta('sparade_platser', () => egna('place_saves', '*', ['created_at', 'id']))
  await hamta('sparade_oar', () => egna('saved_islands', '*', ['created_at', 'id']))
  await hamta('bokmarken', () => egna('bookmarks', '*', ['created_at', 'id']))
  await hamta('sparade_loppisannonser', () => egna('loppis_saves', '*', ['saved_at', 'thread_id']))

  // ─── Forum ─────────────────────────────────────────────────────────────
  await hamta('forumtradar', () => egna('forum_threads', '*', ['created_at', 'id']))
  await hamta('foruminlagg', () => egna('forum_posts', '*', ['created_at', 'id']))
  await hamta('forumgillningar', () => egna('forum_post_likes', '*', ['created_at', 'post_id']))
  await hamta('forummejl', () => egna('forum_mejl', '*', ['thread_id'], admin))
  await hamta('mejlval', () => egna('mejlval', '*', ['user_id'], admin))
  await hamta('forumbevakningar', () => egna('forum_subscriptions', '*', ['created_at', 'thread_id']))

  // ─── Kommentarer, gillningar och omdömen ───────────────────────────────
  await hamta('kommentarer', () => egna('comments', '*', ['created_at', 'id']))
  await hamta('gillningar', () => egna('likes', '*', ['created_at', 'id']))
  await hamta('omdomen', () => egna('reviews', '*', ['created_at', 'id']))

  // ─── Följer och blockeringar (bara id för andra) ──────────────────────
  await hamta('foljer', async () => {
    const rader = await allaRader(db, 'follows', 'following_id, created_at', q => q.eq('follower_id', userId), ['created_at', 'following_id'])
    return rader.map(r => ({ user_id: r.following_id, sedan: r.created_at }))
  })
  await hamta('foljare', async () => {
    const rader = await allaRader(db, 'follows', 'follower_id, created_at', q => q.eq('following_id', userId), ['created_at', 'follower_id'])
    return rader.map(r => ({ user_id: r.follower_id, sedan: r.created_at }))
  })
  await hamta('foljda_taggar', () => egna('tag_follows', '*', ['created_at', 'tag']))
  await hamta('blockerade', async () => {
    const rader = await allaRader(db, 'user_blocks', 'blocked_id, created_at', q => q.eq('blocker_id', userId), ['created_at', 'blocked_id'])
    return rader.map(r => ({ user_id: r.blocked_id, sedan: r.created_at }))
  })

  // ─── Meddelanden (bara det användaren själv skickat) ──────────────────
  // Admin-klienten: RLS visar bara samtal hen är med i, men det hen skickat
  // i ett samtal hen lämnat är också hens uppgifter. Filtret är user_id.
  await hamta('skickade_meddelanden', () => egna(
    'messages',
    'id, conversation_id, content, attachment_type, attachment_url, attachment_meta, reply_to_id, created_at',
    ['created_at', 'id'], admin,
  ))
  await hamta('reaktioner_pa_meddelanden', () => egna(
    'message_reactions', 'id, message_id, conversation_id, emoji, created_at', ['created_at', 'id'], admin,
  ))
  await hamta('samtal', () => egna(
    'conversation_participants', 'conversation_id, role, joined_at, last_read_at, muted', ['joined_at', 'conversation_id'],
  ))

  // ─── Notiser, utmärkelser och påminnelser ──────────────────────────────
  await hamta('notiser', () => egna('notifications', '*', ['created_at', 'id']))
  await hamta('utmarkelser', () => egna('achievement_events', '*', ['awarded_at', 'id']))
  await hamta('julkalender_paminnelse', () => egna('julkalender_paminnelser', '*', ['created_at']))
  // Nycklarna till pushprenumerationen lämnas ute: de ger åtkomst att skicka notiser.
  await hamta('pushenheter', () => egna('push_subscriptions', 'id, created_at', ['created_at', 'id']))

  // ─── Nyhetsbrev och mejl (admin, filtrerat på konto och e-post) ───────
  await hamta('nyhetsbrev', async () => {
    const rader = await egna('email_subscribers', '*', ['created_at', 'id'], admin)
    if (adresser.length > 0) {
      const viaEpost = await allaRader(admin, 'email_subscribers', '*', q => q.in('email', adresser), ['created_at', 'id'])
      const sedda = new Set(rader.map(r => r.id))
      for (const r of viaEpost) if (!sedda.has(r.id)) rader.push(r)
    }
    return rader
  })
  await hamta('avregistreringar', () => adresser.length === 0
    ? Promise.resolve([])
    : allaRader(admin, 'email_unsubscribes', '*', q => q.in('email', adresser), ['unsubscribed_at', 'email']))
  await hamta('skickade_mejl', async () => {
    const kolumner = 'id, email, template, sent_at, last_event, event_at'
    const rader = await egna('email_log', kolumner, ['sent_at', 'id'], admin)
    if (adresser.length > 0) {
      const viaEpost = await allaRader(admin, 'email_log', kolumner, q => q.in('email', adresser), ['sent_at', 'id'])
      const sedda = new Set(rader.map(r => r.id))
      for (const r of viaEpost) if (!sedda.has(r.id)) rader.push(r)
    }
    return rader
  })

  // ─── Anmälningar och feedback som användaren skickat ──────────────────
  await hamta('anmalningar', () => allaRader(
    db, 'reports', 'id, target_type, target_id, reason, note, status, created_at',
    q => q.eq('reporter_id', userId), ['created_at', 'id'],
  ))
  await hamta('feedback', () => egna(
    'site_feedback', 'id, feedback_type, message, page_url, resolved, created_at', ['created_at', 'id'], admin,
  ))
  await hamta('ruttfeedback', () => egna(
    'route_feedback', 'id, route_id, start_name, end_name, issue_type, comment, resolved, created_at', ['created_at', 'id'], admin,
  ))
  await hamta('ruttanmalningar', () => egna(
    'route_reports', 'id, route_id, reason, status, created_at', ['created_at', 'id'], admin,
  ))

  // ─── Statistik knuten till kontot (se integritetspolicyn, Analys) ─────
  await hamta('statistik', () => egna(
    'analytics_events', 'event_name, path, props, country_code, user_agent, referer, created_at', ['created_at', 'id'], admin,
  ))

  const nu = new Date()
  const datum = nu.toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
  const fil = {
    exporterad: nu.toISOString(),
    konto: {
      id: userId,
      email: user.email ?? null,
      skapad: user.created_at ?? null,
      senast_inloggad: user.last_sign_in_at ?? null,
      inloggningssatt: (user.app_metadata?.providers as string[] | undefined) ?? [],
    },
    ...data,
    kunde_inte_lasas,
  }

  logger.info('account-export', 'completed', { userId, saknas: kunde_inte_lasas.length })

  return new Response(JSON.stringify(fil, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="svalla-mina-uppgifter-${datum}.json"`,
      'Cache-Control': 'no-store',
    },
  })
}
