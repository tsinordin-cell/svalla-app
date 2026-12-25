/**
 * Notiser om ett nytt svar i forumet: samma notiser när svaret syns direkt (api/forum/posts) och
 * när en admin godkänner ett köat svar (api/admin/forum). Mejlen: src/lib/forumMejl.ts. Förut skickades inget i det andra fallet,
 * så trådens ägare fick aldrig veta att någon hade svarat (2026-12-24).
 *
 * Läser med admin-klienten: en användares egen klient ser bara sina egna bevakningar, så de som
 * följde tråden fick aldrig någon push. Körs i after() och kastar aldrig.
 */
import { getAdminClient } from '@/lib/supabase-admin'
import { sendPushToUsers } from '@/lib/push-server'
import { extractMentions } from '@/lib/forum-mentions'
import { hittaOmnamnda } from '@/lib/omnamnanden'
import { arTomd } from '@/lib/forumBorttagen'
import { blockeradeMed, mejlaOmSvar } from '@/lib/forumMejl'

export interface NyttSvar {
  /** Den som skrev svaret. */
  skribent: string
  text: string
  /** Svarets id, för länken i mejlet. */
  svarId: string
  trad: { id: string; title: string; category_id: string; /** null: kontot är raderat */ user_id: string | null }
}

export async function notifieraOmSvar({ skribent, text, svarId, trad }: NyttSvar): Promise<void> {
  // En borttagen tråd är stängd, och rubriken finns inte kvar att visa i notisen.
  if (arTomd(trad)) return
  try {
    const db = getAdminClient()
    const url = `/forum/${trad.category_id}/${trad.id}`
    const rubrik = trad.title.length > 55 ? `${trad.title.slice(0, 55)}…` : trad.title

    const { data: konto } = await db.from('users').select('username').eq('id', skribent).maybeSingle()
    const namn = (konto?.username as string | undefined) ?? 'Någon'

    // De omnämnda först: de får en egen notis i stället för den om ett nytt svar.
    const omnamnda = new Set<string>()
    const namnITexten = extractMentions(text)
    if (namnITexten.length > 0) {
      for (const u of await hittaOmnamnda(db, namnITexten)) {
        if (u.id === skribent) continue
        // Blockerade får inte pingas via forumet heller (2026-10-11).
        const { data: blockerad } = await db.rpc('ar_blockerad', { a: skribent, b: u.id })
        if (blockerad !== true) omnamnda.add(u.id)
      }
      if (omnamnda.size > 0) {
        const { error } = await db.from('notifications').insert([...omnamnda].map(id => ({
          user_id: id, actor_id: skribent, type: 'forum_mention', reference_id: trad.id,
        })))
        if (error) console.error('[forumNotiser] omnämnande:', error)
        await sendPushToUsers([...omnamnda], { title: `${namn} taggade dig`, body: `i "${rubrik}"`, url })
      }
    }

    const [{ data: svar }, { data: bevakar }] = await Promise.all([
      db.from('forum_posts').select('user_id').eq('thread_id', trad.id).eq('in_spam_queue', false).neq('user_id', skribent),
      db.from('forum_subscriptions').select('user_id').eq('thread_id', trad.id).neq('user_id', skribent),
    ])
    const foljare = (bevakar ?? []).map(b => b.user_id as string | null)
    const berorda = [trad.user_id, ...foljare, ...(svar ?? []).map(p => p.user_id as string | null)]
      .filter((id): id is string => !!id && id !== skribent)
    // Den som har blockerat skribenten, eller tvärtom, får varken notis, push eller mejl.
    const blockerade = await blockeradeMed(db, skribent, [...new Set(berorda)])
    const far = (id: string | null): id is string => !!id && id !== skribent && !blockerade?.has(id)
    const med = (id: string | null): id is string => far(id) && !omnamnda.has(id)
    const agare = med(trad.user_id) ? trad.user_id : null
    const deltagare = [...new Set((svar ?? []).map(p => p.user_id as string | null))]
      .filter(med).filter(id => id !== agare).slice(0, 19)
    const mottagare = new Set<string>([
      ...(agare ? [agare] : []),
      ...foljare.filter(med),
      ...deltagare,
    ])
    // Notisen på Svalla: ägaren och de som följer. Förut fick bara ägaren den (2026-12-25).
    const iKlockan = [...new Set([...(agare ? [agare] : []), ...foljare.filter(med)])]
    if (iKlockan.length > 0) {
      const { error } = await db.from('notifications').insert(iKlockan.map(id => ({
        user_id: id, actor_id: skribent, type: 'forum_reply', reference_id: trad.id,
      })))
      if (error) console.error('[forumNotiser] nytt svar:', error)
    }
    if (mottagare.size > 0) await sendPushToUsers([...mottagare], { title: 'Nytt svar i forumet', body: `${namn} svarade i "${rubrik}"`, url })

    // Mejlet går till ägaren först, sedan till dem som följer, också den som nämns i svaret.
    // Gick blockeringarna inte att läsa skickas inget mejl.
    if (blockerade) await mejlaOmSvar(db, [trad.user_id, ...foljare].filter(far), { svarId, text, namn, trad })
  } catch (fel) {
    console.error('[forumNotiser] fel:', fel)
  }
}
