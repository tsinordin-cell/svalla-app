import { kastaVidDatabasfel } from '@/lib/databasfel'
import type { createPublicSupabaseClient } from '@/lib/supabase-server'

/**
 * Antal svar som besökaren kan läsa, per tråd. Räknas ur svaren och inte ur trådens räknare (reply_count):
 * den går inte ner när ett svar tas bort. En fråga per tråd som bara hämtar antalet.
 */
export async function raknaSvar(
  supabase: ReturnType<typeof createPublicSupabaseClient>,
  tradar: string[],
): Promise<Map<string, number>> {
  const antal = await Promise.all(tradar.map(id => supabase
    .from('forum_posts')
    .select('id', { count: 'exact', head: true })
    .eq('thread_id', id)
    .eq('in_spam_queue', false)
    .eq('is_deleted', false)))
  for (const a of antal) kastaVidDatabasfel(a.error, 'forum_posts')
  return new Map(tradar.map((id, i) => [id, antal[i]?.count ?? 0]))
}
