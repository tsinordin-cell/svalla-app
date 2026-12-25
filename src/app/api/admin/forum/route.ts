import { NextRequest, NextResponse, after } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/supabase-admin'
import { adminRad } from '@/lib/adminRad'
import { arTomd } from '@/lib/forumBorttagen'
import { raknaOmTrad, taBortSvar, taBortTrad, taBortTradnotiser } from '@/lib/forumRadering'
import { notifieraOmSvar } from '@/lib/forumNotiser'
import { fornyaForumsidor, rapporteraForumfel, svarVidStopp, tomBildcache } from '@/lib/forumSidor'

const FINNS_INTE = 'Inlägget är redan borttaget. Ladda om sidan.'
const UTE_UR_KON = 'Inlägget väntar inte längre på granskning. Ladda om sidan.'

/**
 * PATCH /api/admin/forum: godkänn (approve) eller ta bort (delete) ett inlägg som väntar på granskning,
 * eller ta bort ett publicerat inlägg (remove). Alltid bara den enda rad som id:t pekar ut.
 *
 * Admin kontrolleras med personens egen session. Sedan används admin-klienten, för databasens
 * regler låter även en admin bara läsa och ändra sina egna köade rader. Förut gav andras inlägg
 * 0 rader och svaret ok. approve och delete tar bara rader som fortfarande ligger i kön, och remove
 * bara publicerade, så ett gammalt klick kan aldrig träffa fel läge.
 */
export async function PATCH(req: NextRequest) {
  let vad: 'Tråden' | 'Svaret' = 'Tråden'
  try {
    const supabase = await createServerSupabaseClient()

    // Auth + admin guard
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Du är utloggad. Logga in igen.' }, { status: 401 })
    const { data: userRow } = await adminRad(supabase)
    if (!userRow?.is_admin) return NextResponse.json({ error: 'Inte behörig.' }, { status: 403 })

    const { id, type, action } = (await req.json().catch(() => ({}))) as { id?: string; type?: string; action?: string }
    if (!id || (type !== 'thread' && type !== 'post') || (action !== 'approve' && action !== 'delete' && action !== 'remove')) {
      return NextResponse.json({ error: 'Ogiltigt anrop.' }, { status: 400 })
    }

    const db = getAdminClient()
    const arTrad = type === 'thread'
    if (!arTrad) vad = 'Svaret'
    const iKon = action !== 'remove'

    const lasning = arTrad
      ? await db.from('forum_threads').select('id, title, user_id, body, listing_data').eq('id', id).eq('in_spam_queue', iKon).maybeSingle()
      : await db.from('forum_posts').select('id, user_id, body, thread_id').eq('id', id).eq('in_spam_queue', iKon).eq('is_deleted', false).maybeSingle()
    if (lasning.error) {
      rapporteraForumfel('kön', new Error(lasning.error.message), { id })
      return NextResponse.json({ error: 'Inlägget gick inte att läsa just nu. Inget är ändrat. Försök igen om en stund.' }, { status: 503 })
    }
    if (!lasning.data) return NextResponse.json({ error: iKon ? UTE_UR_KON : FINNS_INTE }, { status: 404 })
    const rad = lasning.data as { id: string; title?: string; user_id: string | null; body: string; listing_data?: unknown; thread_id?: string }
    if (arTrad && arTomd({ title: rad.title ?? '' })) return NextResponse.json({ error: FINNS_INTE }, { status: 404 })
    const tradId = arTrad ? id : rad.thread_id!

    // Lästs före ändringen: en borttagen tråd går inte att slå upp efteråt.
    const { data: trad } = await db.from('forum_threads').select('id, title, user_id, category_id, island_slug').eq('id', tradId).maybeSingle()

    if (action === 'approve') {
      const { data, error } = await db.from(arTrad ? 'forum_threads' : 'forum_posts')
        .update({ in_spam_queue: false }).eq('id', id).eq('in_spam_queue', true).select('id')
      if (error) {
        rapporteraForumfel('godkänn', new Error(error.message), { id })
        return NextResponse.json({ error: `${vad} gick inte att godkänna just nu. Försök igen om en stund.` }, { status: 503 })
      }
      if (!data?.length) return NextResponse.json({ error: UTE_UR_KON }, { status: 404 })
      // Svaret syns först nu, så nu får trådens ägare och de som följer den veta det. Raden lämnar
      // kön en enda gång, så notisen skickas också en enda gång.
      const skribent = rad.user_id
      if (!arTrad && trad && skribent) after(() => notifieraOmSvar({ skribent, text: rad.body, svarId: id, trad }))
    } else if (arTrad) {
      const { bilder } = await taBortTrad(db, rad)
      await taBortTradnotiser(db, id).catch(fel => rapporteraForumfel('notiser', fel, { trad: id }))
      after(() => tomBildcache(bilder))
    } else {
      const bilder = await taBortSvar(db, { ...rad, thread_id: tradId })
      after(() => tomBildcache(bilder))
    }

    // Härifrån är det gjort. Städningen efteråt får inte göra om svaret till ett fel.
    if (!arTrad) await raknaOmTrad(db, tradId).catch(fel => rapporteraForumfel('räkna om', fel, { trad: tradId }))
    if (trad) fornyaForumsidor(trad)
    return NextResponse.json({ ok: true })
  } catch (fel) {
    rapporteraForumfel('kön', fel)
    const { status, error } = svarVidStopp(fel, vad)
    return NextResponse.json({ error }, { status })
  }
}
