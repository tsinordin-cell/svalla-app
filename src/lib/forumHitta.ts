/**
 * Forumets sökning mot databasen (Tom 2026-12-25). Databasen letar brett efter orden i frågorna och svaren,
 * och forumSok.ts rangordnar. Har ingen fråga alla orden prövas rubrikerna en gång till, så att ett stavfel
 * ändå hittar rätt. Bara servern. Databasfel kastas.
 */
import { kastaVidDatabasfel } from './databasfel'
import { listtext } from './forum-utils'
import { raknaSvar } from './forumAntal'
import { BORTTAGEN_TEXT } from './forumBorttagen'
import { hamtaIndex } from './forumIndex'
import { oarForTrad, oarISokning } from './forumO'
import { monster, rangordna, sokord, utdragMedTraff, type SokDok, type Utdrag } from './forumSok'
import { STATIC_CATEGORIES } from './forum-categories'
import { O_NAMN } from './oNamn'
import { arRedaktionellt, svarFranOss } from './redaktionellt'
import type { createPublicSupabaseClient } from './supabase-server'

export interface Forumtraff {
  id: string
  category_id: string
  title: string
  excerpt: Utdrag
  reply_count: number
  author: string | null
  startinlagg: boolean
  svarFranOss: boolean
  lost: boolean
}
export interface Forumsvar {
  results: Forumtraff[]
  /** Ingen fråga har alla orden: det här är det som ligger närmast */
  narmast: boolean
  /** Öar i sökningen, så att öns forum kan visas */
  oar: string[]
}

type Klient = ReturnType<typeof createPublicSupabaseClient>
type Rad = {
  id: string; category_id: string; title: string; body: string; user_id: string | null
  island_slug: string | null; is_solved: boolean; last_reply_user_id: string | null
}
const FALT = 'id, category_id, title, body, user_id, island_slug, is_solved, last_reply_user_id'
const MAX = 20, MAX_NARMAST = 6, MAX_LIKNANDE = 3, KANDIDATER = 200

/** liknande: frågor som redan finns, medan någon skriver sin. Hellre ingen än en som handlar om något annat. */
export async function hittaIForumet(supabase: Klient, q: string, liknande = false): Promise<Forumsvar> {
  const ord = sokord(q)
  const oar = oarISokning(q)
  if (ord.length === 0) return { results: [], narmast: false, oar }

  const synliga = () => supabase.from('forum_threads').select(FALT).eq('in_spam_queue', false).neq('title', BORTTAGEN_TEXT)
  // monster() släpper bara igenom bokstäver, siffror, _ och %, så att sökningen inte kan lägga till egna filter
  const villkor = (o: string) => monster(o).flatMap(m => [`title.ilike.${m}`, `body.ilike.${m}`]).join(',')
  const allaOrden = () => ord.reduce((f, o) => f.or(villkor(o)), synliga())
  const [nagot, alla, svar] = await Promise.all([
    synliga().or(ord.map(villkor).join(',')).order('last_reply_at', { ascending: false }).limit(KANDIDATER),
    ord.length > 1 ? allaOrden().order('last_reply_at', { ascending: false }).limit(KANDIDATER) : Promise.resolve({ data: [], error: null }),
    supabase.from('forum_posts').select('thread_id, body').eq('in_spam_queue', false).eq('is_deleted', false)
      .or(ord.flatMap(monster).map(m => `body.ilike.${m}`).join(',')).order('created_at', { ascending: false }).limit(KANDIDATER),
  ])
  kastaVidDatabasfel(nagot.error ?? alla.error, 'forum_threads')
  kastaVidDatabasfel(svar.error, 'forum_posts')

  const rader = new Map([...(nagot.data ?? []), ...(alla.data ?? [])].map(t => [(t as Rad).id, t as Rad]))
  const svarPer = new Map<string, string[]>()
  for (const s of (svar.data ?? []) as Array<{ thread_id: string; body: string }>) {
    svarPer.set(s.thread_id, [...(svarPer.get(s.thread_id) ?? []), listtext(s.body)])
  }
  const hamta = async (id: string[]) => {
    const saknas = id.filter(i => !rader.has(i))
    if (saknas.length === 0) return
    const { data, error } = await synliga().in('id', saknas)
    kastaVidDatabasfel(error, 'forum_threads')
    for (const t of (data ?? []) as Rad[]) rader.set(t.id, t)
  }
  await hamta([...svarPer.keys()])

  const rakna = () => rangordna(q, [...rader.values()].filter(t => !liknande || t.category_id !== 'loppis').map((t): SokDok => ({
    id: t.id, titel: t.title, text: listtext(t.body), svar: svarPer.get(t.id) ?? [], taggar: taggar(t),
  })))
  let traffar = rakna()
  if (!traffar.some(t => t.alla)) {
    // Kanske felstavat: mönstren ovan ser inga stavfel, men rangordningen gör det
    const index = await hamtaIndex(supabase)
    const nara = rangordna(q, index.map(t => ({ id: t.id, titel: t.title, text: '', svar: [], taggar: taggar(t) }))).slice(0, MAX)
    await hamta(nara.map(t => t.id))
    traffar = rakna()
  }

  const narmast = !traffar.some(t => t.alla)
  // Ett enda ord räcker när det står i rubriken: "vinterförvaring kostnad göteborg" ska visa frågan om vinterförvaring
  let visas = narmast ? traffar.filter(t => (t.antalOrd * 2 >= ord.length || t.iRubrik > 0) && t.poang * 2 >= traffar[0]!.poang).slice(0, MAX_NARMAST) : traffar.filter(t => t.alla).slice(0, MAX)
  if (liknande) {
    visas = traffar.filter(t => t.iRubrik > 0 && (t.alla || t.antalOrd >= 2) && sammaO(oar, oarForTrad(rader.get(t.id)!))).slice(0, MAX_LIKNANDE)
  }
  const valda = visas.map(t => rader.get(t.id)!)
  if (valda.length === 0) return { results: [], narmast: false, oar }

  // Raderade konton har user_id null, och null i .in() fäller hela frågan.
  const personer = [...new Set(valda.map(t => t.user_id))].filter((id): id is string => !!id)
  const [vilka, antal] = await Promise.all([
    personer.length > 0 ? supabase.from('users').select('id, username').in('id', personer) : Promise.resolve({ data: [], error: null }),
    raknaSvar(supabase, valda.map(t => t.id)),
  ])
  kastaVidDatabasfel(vilka.error, 'users')
  const namn = new Map<string, string>((vilka.data ?? []).map((u: { id: string; username: string }): [string, string] => [u.id, u.username]))
  return {
    narmast, oar,
    results: valda.map(t => ({
      id: t.id,
      category_id: t.category_id,
      title: t.title,
      excerpt: utdragMedTraff([listtext(t.body), ...(svarPer.get(t.id) ?? [])], q),
      reply_count: antal.get(t.id) ?? 0,
      author: (t.user_id && namn.get(t.user_id)) || null,
      startinlagg: arRedaktionellt(t.user_id),
      svarFranOss: svarFranOss({ user_id: t.user_id, last_reply_user_id: t.last_reply_user_id, svar: antal.get(t.id) ?? 0 }),
      lost: !!t.is_solved,
    })),
  }
}

function taggar(t: { title: string; category_id: string; island_slug: string | null }): string[] {
  return [...oarForTrad(t).map(s => O_NAMN[s] ?? ''), STATIC_CATEGORIES.find(k => k.id === t.category_id)?.name ?? '']
}

/** En fråga om en annan ö än den man skriver om är inte samma fråga. */
function sammaO(fragade: string[], tradens: string[]): boolean {
  return fragade.length === 0 || tradens.length === 0 || tradens.some(o => fragade.includes(o))
}
