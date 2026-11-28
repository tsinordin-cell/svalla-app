export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createHash } from 'crypto'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { clearSupabaseAuthCookies } from '@/lib/authCookies'
import { getAdminClient } from '@/lib/supabase-admin'
import Stripe from 'stripe'
import { logger } from '@/lib/logger'
import { arDmBildSokvag } from '@/lib/dmBilder'
import { taBortDmBilder, rensaBilderForRaderadeSamtal } from '@/lib/dmBilderRensning'
import { checkRateLimit } from '@/lib/rateLimit'
import { harLosenord, farskInloggning, raderingBekraftad } from '@/lib/kontoBekraftelse'
import { rapporteraRaderingsfel, stadaPersonuppgifter } from '@/lib/kontoRadering'
// TODO: wrap handlers with withSentrySimple(handler, 'account/delete') — se src/lib/api-handler.ts

/**
 * POST /api/account/delete
 * Body: { confirm: "RADERA", password?: string }
 *
 * GDPR-flöde för permanent kontoradering. Kräver:
 *  - Inloggad session
 *  - Bekräftelse-text "RADERA" (för att förhindra UI-misstag)
 *  - Lösenord-verifiering (för att förhindra session-hijack). Konton utan
 *    lösenord (Google) bekräftar i stället med en inloggning som är högst tio
 *    minuter gammal, se lib/kontoBekraftelse.ts.
 *
 * Steg (i ordning):
 *  1. Cancel Stripe-subscription om aktiv
 *  2. Anonymisera forum-content till "[Borttagen användare]"
 *  3. Cascade-delete användarspecifik data (likes, follows, bookmarks, etc.)
 *  4. Skicka bekräftelse-email
 *  5. Radera auth-user via service-role
 *
 * Returnerar { ok: true } vid success — klient ska redirecta till /goodbye.
 */

export async function POST(req: NextRequest) {
  // Auth
  const supabase = await createServerSupabaseClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Inte inloggad' }, { status: 401 })
  }

  // Rate limit: max 3 försök per timme (förebygger trial-and-error)
  if (!(await checkRateLimit(`account-delete:${user.id}`, 3, 60 * 60 * 1000))) {
    return NextResponse.json({ error: 'För många försök. Försök igen om en stund.' }, { status: 429 })
  }

  // Body-validering
  let body: { confirm?: string; password?: string }
  try { body = await req.json() }
  catch { return NextResponse.json({ error: 'Ogiltig JSON' }, { status: 400 }) }

  if (body.confirm !== 'RADERA') {
    return NextResponse.json({ error: 'Bekräftelse-text matchar inte' }, { status: 400 })
  }
  // Bekräftelse (2026-11-22, lib/kontoBekraftelse.ts): en färsk inloggning
  // räcker alltid; annars krävs rätt lösenord. Förut krävdes lösenordet av
  // alla konton med lösenord, även när de också hade Google och nyss loggat in
  // med det. getUser() ovan har redan låtit Supabase kontrollera beviset, så
  // tiden i det går att lita på.
  const medLosenord = harLosenord(user.identities, user.app_metadata?.providers as string[] | undefined)
  const { data: { session } } = await supabase.auth.getSession()
  const nyssInloggad = farskInloggning(session?.access_token)

  let losenordRatt = false
  if (!nyssInloggad && medLosenord && typeof body.password === 'string' && body.password.length >= 6 && user.email) {
    // Verifiera lösenord genom att försöka logga in (bypass session-hijack)
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: body.password,
    })
    if (signInError) {
      return NextResponse.json({ error: 'Fel lösenord' }, { status: 401 })
    }
    losenordRatt = true
  }

  if (!raderingBekraftad({ nyssInloggad, medLosenord, losenordRatt })) {
    return NextResponse.json(
      { error: 'Bekräfta att det är du: logga in igen eller skriv ditt lösenord.', kravNyInloggning: true },
      { status: 401 },
    )
  }

  const userId = user.id
  const userEmail = user.email
  const s = getAdminClient()

  // ─── Steg 1: Cancel Stripe-subscription ────────────────────────────────
  try {
    const { data: subRow } = await s
      .from('subscriptions')
      .select('stripe_subscription_id, stripe_customer_id, status')
      .eq('user_id', userId)
      .maybeSingle()

    if (subRow?.stripe_subscription_id && subRow.status !== 'canceled') {
      const stripeKey = process.env.STRIPE_SECRET_KEY
      if (stripeKey) {
        const stripe = new Stripe(stripeKey)
        await stripe.subscriptions.cancel(subRow.stripe_subscription_id).catch((e: unknown) => {
          logger.error('account-delete', 'stripe cancel failed', { e: String(e), userId })
        })
      }
    }
  } catch (e) {
    logger.error('account-delete', 'stripe lookup failed', { e: String(e), userId })
    // Fortsätt ändå — Stripe-fel ska inte blockera GDPR-radering
  }

  // ─── Steg 2: Anonymisera forum-content ────────────────────────────────
  // Vi raderar inte forum-trådar/inlägg — andra users har svarat på dem
  // och kontexten ska bevaras. Strategi: maskera text-content nu, låt
  // user_id sättas till NULL automatiskt via FK ON DELETE SET NULL när
  // users-raden tas bort i steg 5.
  //
  // Förutsätter migration 20260506000002_forum_anonymize_on_delete.sql
  // körd i Supabase. Innan den fanns var FK CASCADE och user_id NOT NULL
  // — texterna maskerades men hela raderna cascade-deletades vid steg 5.
  //
  // Mentions/@-länkar parsas vid render-tid från body, så när body byts
  // ut försvinner de automatiskt. Inga user-identifierande metadata-fält
  // ligger kvar (last_reply_user_id var redan SET NULL).
  await s.from('forum_posts')
    .update({ body: '[Borttaget av användare]' })
    .eq('user_id', userId)
  await s.from('forum_threads')
    .update({ body: '[Borttaget av användare]', title: '[Borttaget av användare]' })
    .eq('user_id', userId)

  // Användarens bilder och röstmeddelanden i direktmeddelanden (privata hinken dm-bilder), lästa
  // ur messages innan raderna tas bort. Täcker även samtal hen redan lämnat.
  const dmBildSokvagar: string[] = []
  for (let fran = 0; ; fran += 1000) {
    const { data: rader } = await s.from('messages')
      .select('conversation_id, attachment_url')
      .eq('user_id', userId).in('attachment_type', ['image', 'audio'])
      .range(fran, fran + 999)
    for (const r of rader ?? []) {
      const url = r.attachment_url as string | null
      if (!arDmBildSokvag(url)) continue
      // Bara filer i hens egen mapp i samma samtal: attachment_url skrivs av
      // klienten och får inte kunna peka ut någon annans bild.
      const [samtal, avsandare] = url!.split('/')
      if (samtal === r.conversation_id && avsandare === userId) dmBildSokvagar.push(url!)
    }
    if (!rader || rader.length < 1000) break
  }
  // Samtalen hen är med i. Är hen den sista som lämnar ett samtal raderar
  // databasen samtalet (2026-11-26); då tas även den andras bilder bort nedan.
  const dmSamtal: string[] = []
  for (let fran = 0; ; fran += 1000) {
    const { data: rader } = await s.from('conversation_participants')
      .select('conversation_id').eq('user_id', userId).range(fran, fran + 999)
    for (const r of rader ?? []) dmSamtal.push(r.conversation_id as string)
    if (!rader || rader.length < 1000) break
  }

  // ─── Steg 3: Cascade-delete user-specific data ────────────────────────
  // Tabeller som ska tömmas helt för denna user. Body-content (forum) hanteras ovan.
  // GDPR Art. 17: alla user-rader ska bort. Listan utvidgad i 2026-05 audit
  // (P1-1) — tidigare saknades 17 tabeller med user_id-kolumner.
  const tablesToClear = [
    // Existerande
    'forum_post_likes',
    'forum_subscriptions',
    'trip_likes',
    'trip_comments',
    'bookmarks',
    'visited_islands',
    'push_subscriptions',
    'partner_inquiries',
    'reports',
    // Reaktioner på meddelanden (2026-11-26). Försvinner även via on delete cascade.
    'message_reactions',
    'messages',
    'conversation_participants',
    'planned_routes',
    // Tillagda i 2026-05 audit (GDPR-komplettering)
    'notifications',
    'loppis_saves',
    'stories',
    'story_views',
    'check_ins',
    'likes',
    'comments',
    'achievement_events',
    'trip_highlights',
    'trip_tags',
    'place_photos',
    'place_reviews',
    'gps_points',
    'invites',
    'reposts',
    'tag_follows',
    'club_members',
    'event_attendees',
    'follow_prefs',
    'user_presence',
    'push_log',
  ]

  // user_blocks har blocker_id/blocked_id, inte user_id (tabellen finns sedan 2026-10-11).
  await s.from('user_blocks').delete().or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`)

  for (const table of tablesToClear) {
    const { error } = await s.from(table).delete().eq('user_id', userId)
    if (error && !error.message.includes('does not exist')) {
      logger.error('account-delete', `clear ${table} failed`, { e: error.message, userId })
    }
  }

  // Follows kan ha user som follower ELLER following — rensa båda
  await s.from('follows').delete().or(`follower_id.eq.${userId},following_id.eq.${userId}`).then(
    () => null,
    (e: unknown) => logger.error('account-delete', 'follows clear failed', { e: String(e), userId })
  )

  // Trips raderas helt (inkluderar route_points + bilder)
  await s.from('trips').delete().eq('user_id', userId)

  // Subscriptions
  await s.from('subscriptions').delete().eq('user_id', userId)

  // Egen users-rad (om finns)
  await s.from('users').delete().eq('id', userId)

  // ─── Steg 3b: Rensa Storage-filer ─────────────────────────────────────
  // Avatar: images-bucket, path avatars/{userId}.{ext}
  try {
    const { data: avatarFiles } = await s.storage.from('images').list('avatars', {
      search: userId,
    })
    if (avatarFiles && avatarFiles.length > 0) {
      const paths = avatarFiles.map(f => `avatars/${f.name}`)
      await s.storage.from('images').remove(paths)
    }
  } catch (e) {
    logger.error('account-delete', 'avatar storage cleanup failed', { e: String(e), userId })
  }

  // Trip-bilder: trip-images-bucket, prefix checkin/{userId}/
  try {
    const { data: checkinFiles } = await s.storage.from('trip-images').list(`checkin/${userId}`)
    if (checkinFiles && checkinFiles.length > 0) {
      const paths = checkinFiles.map(f => `checkin/${userId}/${f.name}`)
      await s.storage.from('trip-images').remove(paths)
    }
  } catch (e) {
    logger.error('account-delete', 'trip-images storage cleanup failed', { e: String(e), userId })
  }

  // Bilder i direktmeddelanden: dm-bilder, sökväg {konversation}/{userId}/{fil}.jpg.
  // Anmälda bilder ligger kvar som underlag för admin (2026-11-26).
  try {
    await taBortDmBilder(s, dmBildSokvagar)
    await rensaBilderForRaderadeSamtal(s, dmSamtal)
  } catch (e) {
    logger.error('account-delete', 'dm-bilder storage cleanup failed', { e: String(e), userId })
  }

  // Trip-bilder: trips-bucket, prefix {userId}-
  try {
    const { data: tripFiles } = await s.storage.from('trips').list('', {
      search: userId,
    })
    if (tripFiles && tripFiles.length > 0) {
      const paths = tripFiles.map(f => f.name)
      await s.storage.from('trips').remove(paths)
    }
  } catch (e) {
    logger.error('account-delete', 'trips storage cleanup failed', { e: String(e), userId })
  }

  // ─── Steg 3c: Mejllogg, nyhetsbrev och användarens bildmappar ─────────
  // email_log (konto och adress), email_subscribers, forum-images/{id}
  // och trip-images/stories/{id}. Ett steg som fallerar stoppar inte
  // raderingen. Felet går till Sentry. PostHog-personen tas inte bort:
  // ingen personlig API-nyckel finns i koden eller i env-exemplet.
  await stadaPersonuppgifter(s, userId, userEmail ?? null, (steg, fel) => {
    rapporteraRaderingsfel(steg, fel, userId)
  })

  // ─── Steg 4: Skicka bekräftelse-email ─────────────────────────────────
  if (userEmail && process.env.RESEND_API_KEY) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM ?? 'hello@svalla.se',
          to: userEmail,
          subject: 'Ditt Svallakonto har raderats',
          text: 'Hej,\n\nDitt Svallakonto har raderats permanent. All din personliga data har tagits bort enligt GDPR.\n\nTack för tiden hos oss. Du är välkommen tillbaka när som helst.\n\n— Svalla',
        }),
      })
    } catch (e) {
      logger.error('account-delete', 'confirmation email failed', { e: String(e) })
    }
  }

  // ─── Steg 5: Radera auth-user (sista, irreversibelt) ──────────────────
  const { error: authDelErr } = await s.auth.admin.deleteUser(userId)
  if (authDelErr) {
    logger.error('account-delete', 'auth deleteUser failed', { e: authDelErr.message, userId })
    // revision 2026-11-28 (granskningskort f946efef): datat är raderat men
    // inloggningen finns kvar. Förut svarade rutten ok ändå, så användaren
    // fick "kontot raderat" och kunde sedan logga in på ett tomt konto.
    // Nu svarar rutten med fel och behåller sessionen, så att ett nytt
    // försök kan ta bort inloggningen. Felet går även till Sentry.
    rapporteraRaderingsfel('auth', authDelErr, userId)
    return NextResponse.json(
      { error: 'Din data är borttagen, men kontot kunde inte tas bort helt. Försök igen om en stund.' },
      { status: 500 },
    )
  }

  // ─── Steg 6: GDPR-audit log (ingen PII — bara hash + tidstämpel) ──────
  try {
    const userIdHash = createHash('sha256').update(userId).digest('hex')
    await s.from('account_deletions').insert({
      user_id_hash: userIdHash,
      deleted_at: new Date().toISOString(),
    })
  } catch (e) {
    logger.error('account-delete', 'audit log failed', { e: String(e) })
    // Icke-kritiskt — fortsätt ändå
  }

  // Logga ut session.
  // revision 2026-10-02: sessionen ligger i @supabase/ssr:s cookie
  // sb-<projekt>-auth-token (ev. delad i .0, .1 …). De tidigare namnen
  // sb-access-token/sb-refresh-token används inte, så sessionen låg kvar i
  // webbläsaren efter raderingen. Cookies tas nu bort utan nätverksanrop
  // (signOut() anropar Auth-servern och behåller sessionen om det anropet
  // fallerar), så det fungerar även när användaren redan är raderad. Namnen
  // tas från förfrågan och från cookies(), eftersom lösenordskontrollen ovan
  // (signInWithPassword) kan ha satt nya sessionscookies under förfrågan.
  const res = NextResponse.json({ ok: true })
  const cookieNames = req.cookies.getAll().map((c) => c.name)
  try {
    cookieNames.push(...(await cookies()).getAll().map((c) => c.name))
  } catch {
    // Förfrågans cookies räcker som underlag.
  }
  clearSupabaseAuthCookies(res, cookieNames, process.env.NEXT_PUBLIC_SUPABASE_URL)

  logger.info('account-delete', 'completed', { userId, email: userEmail })
  return res
}
