/** Vad en anmälan i forumet gäller, för /admin/moderation: tråden, eller svaren som noteringen pekar ut. */
import type { SupabaseClient } from '@supabase/supabase-js'
import { lasNotering } from './anmalan'
import { BORTTAGEN_TEXT, arTomd } from './forumBorttagen'

export interface AnmaltInlagg { id: string; vad: string; namn: string | null; utdrag: string; href: string | null }
/** etikett: ordet på kortet. Anmälan hör alltid till tråden i databasen, så ordet tas från vad som faktiskt pekas ut. */
export interface Anmalt { text: string; etikett: string; inlagg: AnmaltInlagg[] }
type Trad = { id: string; title: string; body: string; category_id: string; user_id: string | null }
type Svar = { id: string; thread_id: string; body: string; user_id: string | null; is_deleted: boolean }

const ORD: Record<string, string> = { Svar: 'Forumsvar', Annons: 'Loppisannons', Tråd: 'Forumtråd' }
const kort = (t: string) => (t.length > 300 ? `${t.slice(0, 300).trimEnd()} …` : t)

export async function hamtaAnmaltIForumet(
  db: Pick<SupabaseClient, 'from'>,
  anmalningar: { id: string; target_id: string; note: string | null }[],
): Promise<Map<string, Anmalt>> {
  const ut = new Map<string, Anmalt>()
  if (!anmalningar.length) return ut
  const lasta = anmalningar.map(a => ({ ...a, ...lasNotering(a.note), hela: !a.note?.includes('[svar:') || a.note.includes('[tråden]') }))
  const svarsid = [...new Set(lasta.flatMap(a => a.svar))]
  const [t, s] = await Promise.all([
    db.from('forum_threads').select('id, title, body, category_id, user_id').in('id', [...new Set(lasta.map(a => a.target_id))]),
    svarsid.length ? db.from('forum_posts').select('id, thread_id, body, user_id, is_deleted').in('id', svarsid) : Promise.resolve({ data: [] }),
  ])
  const tradar = new Map(((t.data ?? []) as Trad[]).map(r => [r.id, r]))
  const svar = new Map(((s.data ?? []) as Svar[]).map(r => [r.id, r]))
  const vem = [...new Set([...tradar.values(), ...svar.values()].map(r => r.user_id).filter((x): x is string => !!x))]
  const { data: konton } = vem.length ? await db.from('users').select('id, username').in('id', vem) : { data: [] }
  const namn = new Map(((konton ?? []) as { id: string; username: string }[]).map(k => [k.id, k.username]))

  for (const a of lasta) {
    const trad = tradar.get(a.target_id)
    const inlagg: AnmaltInlagg[] = []
    const borta = (id: string, vad: string): AnmaltInlagg => ({ id, vad, namn: null, utdrag: 'Redan borttaget', href: null })
    if (a.hela) {
      const vad = trad?.category_id === 'loppis' ? 'Annons' : 'Tråd'
      inlagg.push(!trad || arTomd(trad) ? borta(a.target_id, vad) : {
        id: trad.id, vad, namn: namn.get(trad.user_id ?? '') ?? null, utdrag: kort(`${trad.title}\n${trad.body}`), href: `/forum/${trad.category_id}/${trad.id}`,
      })
    }
    for (const id of a.svar) {
      const r = svar.get(id)
      // Noteringen skrivs av den som anmäler: ett svar i en annan tråd hör inte hit
      if (r && r.thread_id !== a.target_id) continue
      inlagg.push(!r || !trad || r.is_deleted || r.body === BORTTAGEN_TEXT ? borta(id, 'Svar') : {
        id, vad: 'Svar', namn: namn.get(r.user_id ?? '') ?? null, utdrag: kort(r.body), href: `/forum/${trad.category_id}/${trad.id}#post-${id}`,
      })
    }
    const ord = [...new Set(inlagg.map(i => ORD[i.vad]!))]
    ut.set(a.id, { text: a.text, etikett: ord.join(' och ').replace(' och Forumsvar', ' och forumsvar') || ORD.Tråd!, inlagg })
  }
  return ut
}
