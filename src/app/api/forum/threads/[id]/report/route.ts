/**
 * POST /api/forum/threads/[id]/report
 *
 * Rapporterar en forum-tråd (typiskt en Loppis-annons) som spam,
 * trakasserier, opassande, fake eller annat. Skapar entry i reports
 * som dyker upp på /admin/moderation.
 */
import { NextRequest, NextResponse, after } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/supabase-admin'
import { checkRateLimit } from '@/lib/rateLimit'
import { anmalIForumet, mejlaOmAnmalan } from '@/lib/anmalan'
import type { ReportReason } from '@/lib/moderation'

const ALLOWED_REASONS = ['spam', 'harassment', 'inappropriate', 'misinformation', 'other'] as const

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Inte inloggad.' }, { status: 401 })

  // Högst 10 anmälningar per dygn, som i /api/report (samma räknare): varje anmälan blir ett mejl.
  if (!(await checkRateLimit(`report:${user.id}`, 10, 24 * 60 * 60_000))) {
    return NextResponse.json({ error: 'För många rapporter. Försök igen senare.' }, { status: 429 })
  }

  let body: { reason?: unknown; note?: unknown }
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Ogiltig JSON.' }, { status: 400 })
  }

  const reason = typeof body.reason === 'string' ? body.reason : ''
  if (!ALLOWED_REASONS.includes(reason as typeof ALLOWED_REASONS[number])) {
    return NextResponse.json({
      error: `Ogiltig anledning. Tillåtna: ${ALLOWED_REASONS.join(', ')}.`,
    }, { status: 400 })
  }
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : ''

  const utfall = await anmalIForumet(supabase, getAdminClient(), user.id, {
    typ: 'forum_thread', id, anledning: reason as ReportReason, notering: note,
  })
  if ('fel' in utfall) return NextResponse.json({ error: utfall.fel }, { status: utfall.status })
  if ('redan' in utfall) return NextResponse.json({ ok: true, alreadyReported: true })

  // Samma mejl till admin som för andra anmälningar. Förut skickades inget härifrån (2026-12-24).
  after(() => mejlaOmAnmalan({ typ: 'Loppisannons', anledning: reason as ReportReason, notering: note, id: utfall.id }))
  return NextResponse.json({ ok: true })
}
