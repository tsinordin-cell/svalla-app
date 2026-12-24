export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createHash } from 'crypto'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { clearSupabaseAuthCookies } from '@/lib/authCookies'
import { getAdminClient } from '@/lib/supabase-admin'
import Stripe from 'stripe'
import { taBortObesvaradeAnnonser } from '@/lib/loppisRadering'
import { BORTTAGEN_TEXT, TOMD_TRAD } from '@/lib/forumBorttagen'
import { logger } from '@/lib/logger'
import { arDmBildSokvag } from '@/lib/dmBilder'
import { taBortDmBilder, rensaBilderForRaderadeSamtal } from '@/lib/dmBilderRensning'
import { checkRateLimit } from '@/lib/rateLimit'
import { harLosenord, farskInloggning, raderingBekraftad } from '@/lib/kontoBekraftelse'
import { raderaPublikaBilder, rapporteraRaderingsfel, raderingsbekraftelse, saknas, stadaPersonuppgifter, type RaderingsDb } from '@/lib/kontoRadering'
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
 *  0. Ta bort personens publika bilder. Går det inte raderas inget annat.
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

  // ─── Steg 0: Publika bilder ───────────────────────────────────────────
  // Först av allt (2026-12-24). Förut togs de sist och ett fel syntes inte: personen fick
  // "raderat" medan bilderna låg kvar öppet, utan konto att försöka igen med. Nu är inget
  // annat raderat när det tar stopp här, och nästa försök tar vid där det slutade.
  const kvar = await raderaPublikaBilder(s as unknown as RaderingsDb, userId, (steg, fel) => {
    rapporteraRaderingsfel(steg, fel, userId)
  })
  if (kvar.length > 0) {
    return NextResponse.json(
      { error: 'Kontot är inte raderat än. Alla dina bilder gick inte att ta bort just nu. Försök igen om en stund.' },
      { status: 503 },
    )
  }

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
    .update({ body: BORTTAGEN_TEXT })
    .eq('user_id', userId)
  // Loppisannonser (2026-12-24): en annons som ingen annan har svarat på tas bort helt, för där
  // finns inget sammanhang att bevara. Har någon svarat ligger tråden kvar som i forumet, men
  // annonsens uppgifter (pris, plats, länk, skick, bildadresser) nollas. Samma tömning som när
  // någon tar bort en enskild tråd (lib/forumBorttagen.ts).
  await taBortObesvaradeAnnonser(s, userId).catch((e: unknown) => rapporteraRaderingsfel('loppisannonser', e, userId))
  const { error: maskFel } = await s.from('forum_threads')
    .update({ ...TOMD_TRAD })
    .eq('user_id', userId)
  if (maskFel) {
    // Som i steg 0: utan konto går det inte att försöka igen, så raderingen stannar här.
    rapporteraRaderingsfel('forumtrådar', new Error(maskFel.message), userId)
    return NextResponse.json(
      { error: 'Kontot är inte raderat än. Dina annonser och forumtrådar gick inte att ta bort just nu. Försök igen om en stund.' },
      { status: 503 },
    )
  }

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
    // partner_inquiries har e-post men ingen user_id. Städas i lib/kontoRadering.
    // reports, trip_tags, push_log och place_photos saknar user_id och städas där.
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
    'place_reviews',
    'invites',
    'reposts',
    'tag_follows',
    'club_members',
    'event_attendees',
    'follow_prefs',
    'user_presence',
    // Saknar främmande nyckel till users, så user_id låg kvar efter raderingen (2026-11-29).
    'route_metrics',
    'route_reports',
    // Finns i appen och i exporten, med user_id, men saknades i listan.
    'place_saves',
    'saved_islands',
    'reviews',
    'passerade_oar',
    'julkalender_paminnelser',
  ]

  // Funktioner som är gömda eller inte byggda: tabellerna finns inte i databasen, och varje
  // radering skrev elva falska fel som dolde de riktiga (mätt i körloggen 2026-12-24). Namnen
  // står kvar ovan så att raderna töms om en funktion kommer tillbaka. För alla andra tabeller
  // är "finns inte" ett riktigt fel och ska synas.
  const finnsInteAn = new Set([
    'trip_likes', 'trip_comments', 'stories', 'story_views', 'check_ins', 'place_reviews',
    'invites', 'reposts', 'club_members', 'event_attendees', 'follow_prefs',
  ])

  // user_blocks har blocker_id/blocked_id, inte user_id (tabellen finns sedan 2026-10-11).
  await s.from('user_blocks').delete().or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`)

  for (const table of tablesToClear) {
    const { error } = await s.from(table).delete().eq('user_id', userId)
    if (error && !(finnsInteAn.has(table) && saknas(error.message))) {
      logger.error('account-delete', `clear ${table} failed`, { e: error.message, userId })
    }
  }

  // Follows kan ha user som follower ELLER following — rensa båda
  await s.from('follows').delete().or(`follower_id.eq.${userId},following_id.eq.${userId}`).then(
    () => null,
    (e: unknown) => logger.error('account-delete', 'follows clear failed', { e: String(e), userId })
  )

  // GPS och stopp har ingen user_id. De hör till turen och ska bort innan
  // turen själv, även om en främmande nyckel saknas i databasen.
  const turId: string[] = []
  try {
    for (let fran = 0; ; fran += 1000) {
      const { data, error } = await s.from('trips').select('id').eq('user_id', userId).range(fran, fran + 999)
      if (error) {
        logger.error('account-delete', 'trips lookup failed', { e: error.message, userId })
        break
      }
      for (const r of data ?? []) {
        const id = (r as { id?: unknown }).id
        if (typeof id === 'string') turId.push(id)
      }
      if (!data || data.length < 1000) break
    }
  } catch (e) {
    logger.error('account-delete', 'trips lookup failed', { e: String(e), userId })
  }
  for (const tur of turId) {
    for (const tabell of ['gps_points', 'stops'] as const) {
      const { error } = await s.from(tabell).delete().eq('trip_id', tur)
      if (error && !error.message.includes('does not exist')) {
        logger.error('account-delete', `clear ${tabell} failed`, { e: error.message, userId })
      }
    }
  }

  // Trips raderas helt (inkluderar route_points + bilder)
  await s.from('trips').delete().eq('user_id', userId)

  // Subscriptions
  await s.from('subscriptions').delete().eq('user_id', userId)

  // Egen users-rad (om finns)
  await s.from('users').delete().eq('id', userId)

  // ─── Steg 3b: Rensa Storage-filer ─────────────────────────────────────
  // Profilbild, turbilder och forumbilder togs bort i steg 0.

  // Hinken trip-images finns inte i Storage (kontrollerat 2026-11-29), så
  // det finns inga incheckningsbilder att städa där. Steget är borttaget.

  // Bilder i direktmeddelanden: dm-bilder, sökväg {konversation}/{userId}/{fil}.jpg.
  // Anmälda bilder ligger kvar som underlag för admin (2026-11-26).
  try {
    await taBortDmBilder(s, dmBildSokvagar)
    await rensaBilderForRaderadeSamtal(s, dmSamtal)
  } catch (e) {
    logger.error('account-delete', 'dm-bilder storage cleanup failed', { e: String(e), userId })
  }

  // ─── Steg 3c: Det som inte har user_id, plus bildmappar ──────────────
  // Mejllogg och nyhetsbrev (även rader utan user_id), partnerförfrågan,
  // ägarbidrag, anmälningar, taggar, push-logg, statistik, platsfoton,
  // feedback och forum-images/{id}. Ett steg som fallerar stoppar inte raderingen.
  await stadaPersonuppgifter(s as unknown as RaderingsDb, userId, userEmail ?? null, (steg, fel) => {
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
          ...raderingsbekraftelse(),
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
      { error: 'Mycket är redan borta, men inloggningen finns kvar. Försök igen om en stund.' },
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

  // Bara konto-id i loggen, aldrig e-postadressen (granskningskort 71d388b8).
  logger.info('account-delete', 'completed', { userId })
  return res
}
