/**
 * Diskussionerna på forumets startsida (Tom 2026-12-24: riktning B Havet).
 * Fästa trådar överst och sedan de senaste, utan Loppis: annonser är inte diskussioner och har en egen sida.
 * Cookie-fri klient, så att /forum kan cachas. Databasfel kastas (CLAUDE.md p42): då behåller Next
 * den senaste fungerande sidan i stället för att cacha en tom.
 */
import { kastaVidDatabasfel } from '@/lib/databasfel'
import { BORTTAGEN_TEXT } from '@/lib/forumBorttagen'
import { raknaSvar } from '@/lib/forumAntal'
import { arRedaktionellt, svarFranOss } from '@/lib/redaktionellt'
import { createPublicSupabaseClient } from '@/lib/supabase-server'

export const MAX_FASTA = 6
export const MAX_SENASTE = 5

export interface Starttrad {
  id: string
  kategori: string
  titel: string
  /** Antal svar som besökaren kan läsa. */
  svar: number
  /** null när kontot är raderat */
  namn: string | null
  bild: string | null
  startinlagg: boolean
  /** Både frågan och det enda svaret är våra */
  svarFranOss: boolean
}

type Rad = { id: string; category_id: string; title: string; user_id: string | null; last_reply_user_id?: string | null }

export async function getForumStart(): Promise<{ fasta: Starttrad[]; senaste: Starttrad[] }> {
  const supabase = createPublicSupabaseClient()
  const tradar = (fasta: boolean, max: number) => supabase
    .from('forum_threads')
    .select('id, category_id, title, user_id, last_reply_user_id')
    .eq('is_pinned', fasta)
    .eq('in_spam_queue', false)
    .neq('category_id', 'loppis')
    .neq('title', BORTTAGEN_TEXT)
    .order('last_reply_at', { ascending: false })
    .limit(max)

  const [f, s] = await Promise.all([tradar(true, MAX_FASTA), tradar(false, MAX_SENASTE)])
  kastaVidDatabasfel(f.error, 'forum_threads')
  kastaVidDatabasfel(s.error, 'forum_threads')
  const fasta = (f.data ?? []) as Rad[]
  const senaste = (s.data ?? []) as Rad[]
  const alla = [...fasta, ...senaste]
  if (alla.length === 0) return { fasta: [], senaste: [] }

  // Raderade konton har user_id null, och null i .in() fäller hela frågan.
  const skribenter = [...new Set(alla.map(t => t.user_id))].filter((id): id is string => !!id)
  const [anvandare, antal] = await Promise.all([
    skribenter.length > 0
      ? supabase.from('users').select('id, username, avatar').in('id', skribenter)
      : Promise.resolve({ data: [], error: null }),
    raknaSvar(supabase, alla.map(t => t.id)),
  ])
  kastaVidDatabasfel(anvandare.error, 'users')

  const vem = new Map((anvandare.data ?? []).map((u: { id: string; username: string; avatar: string | null }) => [u.id, u]))
  const tillStart = (t: Rad): Starttrad => {
    const u = t.user_id ? vem.get(t.user_id) : undefined
    return {
      id: t.id,
      kategori: t.category_id,
      titel: t.title,
      svar: antal.get(t.id) ?? 0,
      namn: u?.username ?? null,
      bild: u?.avatar ?? null,
      startinlagg: arRedaktionellt(t.user_id),
      svarFranOss: svarFranOss({ ...t, svar: antal.get(t.id) ?? 0 }),
    }
  }
  return {
    fasta: fasta.map(tillStart),
    senaste: senaste.map(tillStart),
  }
}

export { antalSvar } from '@/lib/forum-utils'
