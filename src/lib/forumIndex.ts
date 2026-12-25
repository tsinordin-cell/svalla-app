/**
 * Forumets frågor som en lätt lista: rubrik, ö och om någon har svarat (Tom 2026-12-25). Därifrån kommer
 * "Läs vidare" i en diskussion, öarna på startsidan och frågorna som väntar på svar.
 * Bara servern. Databasfel kastas (CLAUDE.md p42), och frågorna är cookie-fria så att sidorna kan cachas.
 */
import { kastaVidDatabasfel } from './databasfel'
import { BORTTAGEN_TEXT } from './forumBorttagen'
import { oarForTrad } from './forumO'
import { rangordna } from './forumSok'
import { createPublicSupabaseClient } from './supabase-server'

export interface IndexTrad {
  id: string
  category_id: string
  title: string
  island_slug: string | null
  is_solved: boolean
  is_locked: boolean
  reply_count: number
  last_reply_user_id: string | null
}

const MAX_INDEX = 500

/** De senaste frågorna, utan Loppis: annonser är inte frågor. */
export async function hamtaIndex(supabase = createPublicSupabaseClient()): Promise<IndexTrad[]> {
  const { data, error } = await supabase
    .from('forum_threads')
    .select('id, category_id, title, island_slug, is_solved, is_locked, reply_count, last_reply_user_id')
    .eq('in_spam_queue', false)
    .neq('category_id', 'loppis')
    .neq('title', BORTTAGEN_TEXT)
    .order('last_reply_at', { ascending: false })
    .limit(MAX_INDEX)
  kastaVidDatabasfel(error, 'forum_threads')
  return (data ?? []) as IndexTrad[]
}

/** Räknaren går bara uppåt (forumAntal.ts), så noll betyder att ingen någonsin har svarat. */
export const vantarPaSvar = (t: Pick<IndexTrad, 'reply_count' | 'is_solved' | 'is_locked'>) =>
  t.reply_count === 0 && !t.is_solved && !t.is_locked

/** Öarna som det finns frågor om, flest först, och om någon fråga väntar på svar. */
export function oversikt(index: IndexTrad[]): { oar: string[]; vantar: boolean } {
  const antal = new Map<string, number>()
  for (const t of index) for (const o of oarForTrad(t)) antal.set(o, (antal.get(o) ?? 0) + 1)
  return {
    oar: [...antal].sort((a, b) => b[1] - a[1]).map(([slug]) => slug),
    vantar: index.some(vantarPaSvar),
  }
}

/** Frågor som ligger nära: samma ö först, sedan samma ord i rubriken, sedan samma kategori. */
export function lasVidare(index: IndexTrad[], trad: { id: string; title: string; category_id: string; island_slug?: string | null }, max = 3): IndexTrad[] {
  const andra = index.filter(t => t.id !== trad.id)
  const oar = new Set(oarForTrad(trad))
  // "Skärgården" och "båt" står i varannan rubrik och säger inget om vad frågan gäller
  const rubrik = trad.title.replace(/(?<!\p{L})(mellersta|skärgården|skärgård|egen|båt|båten|gång|första)(?!\p{L})/giu, ' ')
  const ord = new Map(rangordna(rubrik, andra.map(t => ({ id: t.id, titel: t.title, text: '', svar: [] }))).map(t => [t.id, t.poang]))
  const hogst = Math.max(1, ...ord.values())
  return andra
    .map((t, plats) => ({
      t, plats,
      poang: (oarForTrad(t).some(o => oar.has(o)) ? 3 : 0) + 2 * (ord.get(t.id) ?? 0) / hogst + (t.category_id === trad.category_id ? 1 : 0),
    }))
    .filter(x => x.poang >= 1)
    .sort((a, b) => b.poang - a.poang || a.plats - b.plats)
    .slice(0, max)
    .map(x => x.t)
}
