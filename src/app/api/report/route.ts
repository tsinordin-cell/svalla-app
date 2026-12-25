export const dynamic = 'force-dynamic'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse, after } from 'next/server'
import { createReport, TARGET_TYPE_LABELS } from '@/lib/moderation'
import type { ReportReason, ReportTargetType } from '@/lib/moderation'
import { checkRateLimit } from '@/lib/rateLimit'
import { getAdminClient } from '@/lib/supabase-admin'
import { anmalIForumet, mejlaOmAnmalan } from '@/lib/anmalan'

const VALID_TARGET_TYPES: ReportTargetType[] = [
  'trip', 'comment', 'user', 'message', 'review', 'story', 'checkin', 'forum_thread',
]
// 'conversation' är ingen egen typ i databasen: den anmäler den andra
// personen i tråden, med de senaste meddelandena som underlag. 'forum_post' är
// inte heller det: anmälan hör till tråden och pekar ut svaret (lib/anmalan.ts).
type InkommandeTyp = ReportTargetType | 'conversation' | 'forum_post'

const VALID_REASONS: ReportReason[] = [
  'spam', 'harassment', 'inappropriate', 'misinformation', 'underage', 'other',
]

export async function POST(req: Request) {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cs: { name: string; value: string; options?: object }[]) =>
          cs.forEach(({ name, value, options }) => cookieStore.set(name, value, options ?? {})),
      },
    },
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Rate limit: max 10 anmälningar per dygn per användare. Hindrar
  // grief-anmälningar mot specifika användare och spam-flöden mot moderatorerna.
  if (!(await checkRateLimit(`report:${user.id}`, 10, 24 * 60 * 60 * 1000))) {
    return NextResponse.json({ error: 'För många anmälningar idag. Försök imorgon.' }, { status: 429 })
  }

  let body: Record<string, unknown>
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Ogiltigt JSON' }, { status: 400 })
  }

  const { targetType, targetId, reason, note } = body as {
    targetType?: string
    targetId?: string
    reason?: string
    note?: string
  }

  if (!targetType || !(VALID_TARGET_TYPES as string[]).concat('conversation', 'forum_post').includes(targetType)) {
    return NextResponse.json({ error: 'Ogiltig måltyp' }, { status: 400 })
  }
  if (!targetId || typeof targetId !== 'string'
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId)) {
    return NextResponse.json({ error: 'targetId saknas' }, { status: 400 })
  }
  if (!reason || !VALID_REASONS.includes(reason as ReportReason)) {
    return NextResponse.json({ error: 'Ogiltig anledning' }, { status: 400 })
  }
  if (note && typeof note === 'string' && note.length > 500) {
    return NextResponse.json({ error: 'Notering för lång (max 500 tecken)' }, { status: 400 })
  }

  // Hindra användare från att anmäla sig själva (för user-target)
  if (targetType === 'user' && targetId === user.id) {
    return NextResponse.json({ error: 'Du kan inte anmäla dig själv' }, { status: 400 })
  }

  const typ = targetType as InkommandeTyp
  const notering = typeof note === 'string' ? note : undefined
  let result: string | null

  if (typ === 'message' || typ === 'conversation') {
    // Meddelanden och trådar anmäls via databasfunktioner. De kontrollerar att
    // du är deltagare och sparar underlaget som bara admin kan läsa.
    const { data, error } = typ === 'message'
      ? await supabase.rpc('anmal_meddelande', { p_message_id: targetId, p_anledning: reason, p_notering: notering ?? null })
      : await supabase.rpc('anmal_konversation', { p_conversation_id: targetId, p_anledning: reason, p_notering: notering ?? null })
    if (error) {
      if (error.code === '54000') {
        return NextResponse.json({ error: 'För många anmälningar idag. Försök imorgon.' }, { status: 429 })
      }
      if (error.code === 'P0002') {
        return NextResponse.json({ error: 'Hittade inte det du vill anmäla.' }, { status: 404 })
      }
      if (error.code === '22023') {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      return NextResponse.json({ error: 'Kunde inte spara anmälan' }, { status: 500 })
    }
    const svar = (data ?? {}) as { status?: string; id?: string }
    if (svar.status === 'redan') return NextResponse.json({ ok: true, already: true })
    result = svar.id ?? null
  } else if (typ === 'forum_thread' || typ === 'forum_post') {
    const utfall = await anmalIForumet(supabase, getAdminClient(), user.id, { typ, id: targetId, anledning: reason as ReportReason, notering })
    if ('fel' in utfall) return NextResponse.json({ error: utfall.fel }, { status: utfall.status })
    result = 'redan' in utfall ? 'already_reported' : utfall.id
  } else {
    result = await createReport(supabase, user.id, {
      targetType: typ,
      targetId,
      reason: reason as ReportReason,
      note: notering,
    })
  }

  if (result === 'already_reported') {
    return NextResponse.json({ ok: true, already: true })
  }
  if (!result) {
    return NextResponse.json({ error: 'Kunde inte spara anmälan' }, { status: 500 })
  }

  const id = result
  const typnamn = typ === 'conversation' ? 'Användare (från meddelanden)' : typ === 'forum_post' ? 'Forumsvar' : (TARGET_TYPE_LABELS[typ] ?? typ)
  // after(): ett löst löfte kan avbrytas när funktionen fryses, och då kommer mejlet aldrig fram.
  after(() => mejlaOmAnmalan({ typ: typnamn, anledning: reason as ReportReason, notering, id }))

  return NextResponse.json({ ok: true, id })
}
