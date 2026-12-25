import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/supabase-admin'
import { flodePa } from '@/lib/mailfloden'
import { personUrLank } from '@/lib/forumMejlText'

/**
 * POST: personen har öppnat diskussionen, så nästa svar får ge ett nytt mejl.
 * Vem det är kommer ur mejlets kod (m) eller inloggningen. Databasen ändrar bara en rad som redan
 * finns, så ett vanligt besök lämnar inget spår.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const klart = new NextResponse(null, { status: 204 })
  if (!flodePa('forum_svar')) return klart
  const { id } = await ctx.params
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Ogiltig tråd.' }, { status: 400 })
  const { m } = await req.json().catch(() => ({})) as { m?: unknown }
  let user = personUrLank(m, id)
  if (!user) {
    const supabase = await createServerSupabaseClient()
    user = (await supabase.auth.getUser()).data.user?.id ?? null
  }
  if (!user) return klart
  const { error } = await getAdminClient().rpc('forummejl_sedd', { p_user: user, p_thread: id })
  if (error) console.error('[forum/sedd]', error)
  return klart
}
