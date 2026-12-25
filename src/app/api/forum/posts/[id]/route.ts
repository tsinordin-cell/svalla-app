import { NextRequest, NextResponse, after } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { andraEgen } from '@/lib/forumSkriv'
import { stoppadAndring } from '@/lib/forumRegel'
import { getAdminClient } from '@/lib/supabase-admin'
import { arDatabasfel } from '@/lib/databasfel'
import { raknaOmTrad, taBortSvar } from '@/lib/forumRadering'
import { fornyaForumsidor, rapporteraForumfel, svarVidStopp, tomBildcache } from '@/lib/forumSidor'

/** PATCH /api/forum/posts/[id] — redigera eget svar */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const supabase = await createServerSupabaseClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Du måste vara inloggad.' }, { status: 401 })

    const { body } = await req.json()
    const trimBody = (body ?? '').trim()
    if (trimBody.length < 1 || trimBody.length > 10000) {
      return NextResponse.json({ error: 'Ogiltigt svar (1 till 10 000 tecken).' }, { status: 400 })
    }

    // Verifiera att posten tillhör inloggad användare
    const { data: post } = await supabase
      .from('forum_posts')
      .select('user_id, is_deleted, body')
      .eq('id', id)
      .single()

    if (!post || post.is_deleted) {
      return NextResponse.json({ error: 'Svaret hittades inte.' }, { status: 404 })
    }
    if (post.user_id !== user.id) {
      return NextResponse.json({ error: 'Inte behörig.' }, { status: 403 })
    }

    const stopp = await stoppadAndring(supabase, user.id, { texter: [trimBody] }, { texter: [post.body] })
    if (stopp) return NextResponse.json({ error: stopp }, { status: 400 })

    const { error } = await andraEgen('forum_posts', id, user.id, { body: trimBody })

    if (error) {
      console.error('[forum/posts/[id]] patch error:', error)
      return NextResponse.json({ error: 'Kunde inte spara ändringen.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[forum/posts/[id]] unexpected error:', err)
    return NextResponse.json({ error: 'Serverfel.' }, { status: 500 })
  }
}

/**
 * DELETE /api/forum/posts/[id]: ta bort eget svar (lib/forumRadering.ts).
 * Raden märks som borttagen och texten skrivs över. Trådens antal svar räknas om med admin-klienten:
 * personens egen klient får bara ändra sina egna trådar, så i andras trådar stod siffran förut kvar.
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const supabase = await createServerSupabaseClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Du är utloggad. Logga in igen och försök på nytt.' }, { status: 401 })

    const { data: svar, error: lasFel } = await supabase
      .from('forum_posts')
      .select('id, user_id, thread_id, body, is_deleted')
      .eq('id', id)
      .maybeSingle()
    if (arDatabasfel(lasFel)) throw new Error(lasFel!.message)
    if (!svar) return NextResponse.json({ error: 'Svaret hittades inte.' }, { status: 404 })
    if (svar.user_id !== user.id) return NextResponse.json({ error: 'Inte behörig.' }, { status: 403 })
    if (svar.is_deleted) return NextResponse.json({ error: 'Svaret är redan borttaget.' }, { status: 404 })

    const db = getAdminClient()
    const bilder = await taBortSvar(db, svar)

    // Härifrån är det gjort. Städningen efteråt får inte göra om svaret till ett fel.
    await raknaOmTrad(db, svar.thread_id).catch(fel => rapporteraForumfel('räkna om', fel, { trad: svar.thread_id }))
    const [{ data: trad }, { data: konto }] = await Promise.all([
      db.from('forum_threads').select('id, category_id, island_slug').eq('id', svar.thread_id).maybeSingle(),
      db.from('users').select('username').eq('id', user.id).maybeSingle(),
    ])
    if (trad) fornyaForumsidor(trad, konto?.username as string | undefined)
    after(() => tomBildcache(bilder))
    return NextResponse.json({ ok: true })
  } catch (fel) {
    rapporteraForumfel('svar', fel)
    const { status, error } = svarVidStopp(fel, 'Svaret')
    return NextResponse.json({ error }, { status })
  }
}
