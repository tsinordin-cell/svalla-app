import { NextRequest, NextResponse, after } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { andraEgen } from '@/lib/forumSkriv'
import { stoppadAndring } from '@/lib/forumRegel'
import { getAdminClient } from '@/lib/supabase-admin'
import { arDatabasfel } from '@/lib/databasfel'
import { taBortTrad, taBortTradnotiser } from '@/lib/forumRadering'
import { fornyaForumsidor, rapporteraForumfel, svarVidStopp, tomBildcache } from '@/lib/forumSidor'

/** PATCH /api/forum/threads/[id] — redigera egen tråd */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const supabase = await createServerSupabaseClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Du måste vara inloggad.' }, { status: 401 })

    const { title, body } = await req.json()
    const trimTitle = (title ?? '').trim()
    const trimBody  = (body  ?? '').trim()

    if (trimTitle.length < 5 || trimTitle.length > 200) {
      return NextResponse.json({ error: 'Ogiltig rubrik (5 till 200 tecken).' }, { status: 400 })
    }
    if (trimBody.length < 10 || trimBody.length > 10000) {
      return NextResponse.json({ error: 'Ogiltig text (10 till 10 000 tecken).' }, { status: 400 })
    }

    // Verifiera ägarskap
    const { data: thread } = await supabase
      .from('forum_threads')
      .select('user_id, title, body')
      .eq('id', id)
      .single()

    if (!thread) {
      return NextResponse.json({ error: 'Tråden hittades inte.' }, { status: 404 })
    }
    if (thread.user_id !== user.id) {
      return NextResponse.json({ error: 'Inte behörig.' }, { status: 403 })
    }

    const stopp = await stoppadAndring(supabase, user.id, { texter: [trimTitle, trimBody] }, { texter: [thread.title, thread.body] })
    if (stopp) return NextResponse.json({ error: stopp }, { status: 400 })

    const { error } = await andraEgen('forum_threads', id, user.id, { title: trimTitle, body: trimBody })

    if (error) {
      console.error('[forum/threads/[id]] patch error:', error)
      return NextResponse.json({ error: 'Kunde inte spara ändringen.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[forum/threads/[id]] unexpected error:', err)
    return NextResponse.json({ error: 'Serverfel.' }, { status: 500 })
  }
}

/**
 * DELETE /api/forum/threads/[id]: ta bort egen tråd eller annons (lib/forumRadering.ts).
 *
 * Ägaren kontrolleras med personens egen klient. Raderingen görs med admin-klienten, för databasen
 * har ingen regel som låter en användare radera: förut togs 0 rader och svaret blev ändå ok.
 *
 * 200 { ok, utfall: 'borta' }   ingen annan hade svarat, allt är raderat
 * 200 { ok, utfall: 'tomd' }    andras svar står kvar, rubrik, text, uppgifter, bilder och namn är borta
 * 4xx/503 { error }             texten säger vad som ligger kvar
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  let vad: 'Tråden' | 'Annonsen' = 'Tråden'
  try {
    const { id } = await params
    const supabase = await createServerSupabaseClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Du är utloggad. Logga in igen och försök på nytt.' }, { status: 401 })

    const { data: trad, error: lasFel } = await supabase
      .from('forum_threads')
      .select('id, user_id, category_id, island_slug, body, listing_data')
      .eq('id', id)
      .maybeSingle()
    if (arDatabasfel(lasFel)) throw new Error(lasFel!.message)
    if (!trad) return NextResponse.json({ error: 'Tråden hittades inte.' }, { status: 404 })
    if (trad.user_id !== user.id) return NextResponse.json({ error: 'Inte behörig.' }, { status: 403 })
    if (trad.listing_data) vad = 'Annonsen'

    const db = getAdminClient()
    const { utfall, bilder } = await taBortTrad(db, trad)

    // Härifrån är det gjort. Städningen efteråt får inte göra om svaret till ett fel.
    if (utfall === 'borta') {
      await taBortTradnotiser(db, id).catch(fel => rapporteraForumfel('notiser', fel, { trad: id }))
    }
    const { data: konto } = await db.from('users').select('username').eq('id', user.id).maybeSingle()
    fornyaForumsidor(trad, konto?.username as string | undefined)
    after(() => tomBildcache(bilder))
    return NextResponse.json({ ok: true, utfall })
  } catch (fel) {
    rapporteraForumfel('tråd', fel)
    const { status, error } = svarVidStopp(fel, vad)
    return NextResponse.json({ error }, { status })
  }
}
