/**
 * Mejl när någon svarar i forumet (Tom 2026-12-25: "Bygg mejlet").
 *
 * Skickar ingenting förrän forum_svar står i EMAIL_AUTOMATIK, se mailfloden.ts.
 * Reglerna ligger i databasens funktion forummejl_ta, som avgör och reserverar i samma steg:
 *  - högst ett mejl per diskussion tills personen har varit inne igen,
 *  - aldrig till den som stängt av, avregistrerat sig eller inte bekräftat sin adress,
 *  - högst FORUM_TAK mejl per dygn, och inget alls när ALLA_TAK mejl redan gått ut.
 * Mejltjänsten tar 100 per dygn, och inloggning och nytt lösenord går samma väg (mätt 2026-12-25).
 * Taket gör att de alltid får plats. Den som inte får sitt mejl får notisen på Svalla som vanligt,
 * och mejlet dagen efter om svaret fortfarande är oläst.
 */
import { getAdminClient } from './supabase-admin'
import { sendEmail } from './email'
import { flodePa } from './mailfloden'
import { arRedaktionellt } from './redaktionellt'
import { arTomd } from './forumBorttagen'
import { lasLank, stangLank, svarsmejlVariabler } from './forumMejlText'

export const FORUM_TAK = 40
export const ALLA_TAK = 80

type Db = ReturnType<typeof getAdminClient>
type Trad = { id: string; title: string; category_id: string; user_id: string | null }
export interface Svarsmejl { svarId: string; text: string; namn: string; trad: Trad }

/** Mejlar en person om ett svar, om reglerna tillåter det. */
async function mejlaEn(db: Db, user: string, m: Svarsmejl): Promise<string> {
  const nyckel = process.env.UNSUBSCRIBE_SECRET
  if (!nyckel) return 'nyckel saknas' // utan den går mejlet inte att stänga av, och då ska det inte skickas
  const { data, error } = await db.rpc('forummejl_ta', {
    p_user: user, p_thread: m.trad.id, p_post: m.svarId, p_tak: FORUM_TAK, p_tak_alla: ALLA_TAK,
  })
  if (error) throw new Error(`forummejl_ta: ${error.message}`)
  const svar = (Array.isArray(data) ? data[0] : data) as { resultat: string; epost: string | null; logg: string | null } | undefined
  if (svar?.resultat !== 'skicka' || !svar.epost) return svar?.resultat ?? 'inget svar'

  const roll = user !== m.trad.user_id ? 'foljer' : m.trad.category_id === 'loppis' ? 'annons' : 'fraga'
  const stang = stangLank(user, m.trad.id, nyckel)
  const vars = svarsmejlVariabler({
    namn: m.namn, rubrik: m.trad.title, svar: m.text, roll, lank: lasLank(user, m.trad, m.svarId, nyckel),
  })
  const r = await sendEmail({ template: 'forum_svar', to: svar.epost, vars, stang: { lank: stang, skal: vars.skal } })
  if (r.ok) {
    if (r.id) await db.from('email_log').update({ resend_id: r.id }).eq('id', svar.logg)
    return 'skickat'
  }
  await db.rpc('forummejl_misslyckades', {
    p_user: user, p_thread: m.trad.id, p_post: m.svarId, p_logg: svar.logg, p_fel: r.error ?? null,
  })
  return `fel: ${r.error ?? 'okänt'}`
}

/** Mejlar dem som svaret gäller. Körs efter att svaret har sparats, och kastar aldrig. */
export async function mejlaOmSvar(db: Db, mottagare: Iterable<string>, m: Svarsmejl): Promise<void> {
  if (!flodePa('forum_svar')) return
  for (const id of new Set(mottagare)) {
    if (arRedaktionellt(id)) continue // Svallas egna startkonton läser inga mejl
    try {
      const vad = await mejlaEn(db, id, m)
      if (vad.startsWith('fel') || vad === 'nyckel saknas') console.error('[forumMejl]', vad)
    } catch (fel) {
      console.error('[forumMejl]', fel)
    }
  }
}

/** Dagens körning: skickar det som fick vänta när taket nåddes. Ett svar som tagits bort skickas aldrig. */
export async function skickaVantande(db: Db): Promise<{ sent: number; errors: number; skipped?: string }> {
  if (!flodePa('forum_svar')) return { sent: 0, errors: 0, skipped: 'avstängt' }
  const { data: ko, error } = await db.rpc('forummejl_ko', { p_max: FORUM_TAK })
  if (error) return { sent: 0, errors: 1, skipped: 'kunde inte läsa kön' }
  let sent = 0, errors = 0
  for (const rad of (ko ?? []) as { user_id: string; thread_id: string; post_id: string }[]) {
    try {
      const { data: post } = await db.from('forum_posts').select('id, body, user_id')
        .eq('id', rad.post_id).eq('is_deleted', false).eq('in_spam_queue', false).maybeSingle()
      const { data: trad } = await db.from('forum_threads').select('id, title, category_id, user_id')
        .eq('id', rad.thread_id).eq('in_spam_queue', false).maybeSingle()
      const { data: konto } = post?.user_id
        ? await db.from('users').select('username').eq('id', post.user_id).maybeSingle()
        : { data: null }
      const blockerad = post?.user_id ? await blockeradeMed(db, post.user_id, [rad.user_id]) : null
      if (!post || !trad || !konto?.username || arTomd(trad) || !blockerad || blockerad.has(rad.user_id)) {
        await db.rpc('forummejl_slapp', { p_user: rad.user_id, p_thread: rad.thread_id })
        continue
      }
      const vad = await mejlaEn(db, rad.user_id, { svarId: post.id, text: post.body, namn: konto.username, trad: trad as Trad })
      if (vad === 'skickat') sent++
      else if (vad.startsWith('fel')) errors++
    } catch (fel) {
      errors++
      console.error('[forumMejl] kön:', fel)
    }
  }
  return { sent, errors }
}

/** Forumets mejl hittills i dag, så att utskicken i samma körning lämnar plats. */
export async function skickadeIDag(db: Db, nu: Date): Promise<number> {
  const { count } = await db.from('email_log').select('id', { count: 'exact', head: true })
    .eq('template', 'forum_svar').gte('sent_at', `${nu.toISOString().slice(0, 10)}T00:00:00.000Z`)
  return count ?? 0
}

/** De av `andra` som har blockerat personen, eller som personen har blockerat. null om det inte gick att läsa. */
export async function blockeradeMed(db: Db, person: string, andra: string[]): Promise<Set<string> | null> {
  if (andra.length === 0) return new Set()
  const [a, b] = await Promise.all([
    db.from('user_blocks').select('blocker_id').eq('blocked_id', person).in('blocker_id', andra),
    db.from('user_blocks').select('blocked_id').eq('blocker_id', person).in('blocked_id', andra),
  ])
  if (a.error || b.error) return null
  return new Set([...(a.data ?? []).map(r => r.blocker_id as string), ...(b.data ?? []).map(r => r.blocked_id as string)])
}
