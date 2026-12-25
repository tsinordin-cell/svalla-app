import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/supabase-admin'

/** POST { pa: boolean }: mejl om svar i forumet, från Inställningar. Gäller bara den inloggade själv. */
export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Du måste vara inloggad.' }, { status: 401 })
  const { pa } = await req.json().catch(() => ({})) as { pa?: unknown }
  if (typeof pa !== 'boolean') return NextResponse.json({ error: 'Ogiltigt val.' }, { status: 400 })
  const { error } = await getAdminClient().rpc('forummejl_val', { p_user: user.id, p_thread: null, p_pa: pa })
  if (error) {
    console.error('[forum/mejlval]', error)
    return NextResponse.json({ error: 'Valet gick inte att spara.' }, { status: 500 })
  }
  return NextResponse.json({ pa })
}
