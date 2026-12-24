/**
 * Ändringar i egna trådar, annonser och svar. Rutten kontrollerar först med personens egen klient att
 * raden är deras och att värdena är giltiga. Sedan skriver servern, som för andra formulär (CLAUDE.md
 * p46). Ägaren jämförs en gång till i själva skrivningen, och ingen ändrad rad är ett fel, aldrig ok.
 */
import { getAdminClient } from '@/lib/supabase-admin'

export async function andraEgen(
  tabell: 'forum_threads' | 'forum_posts',
  id: string,
  agare: string,
  varden: Record<string, unknown>,
): Promise<{ error: { message: string } | null }> {
  const { data, error } = await getAdminClient().from(tabell).update(varden).eq('id', id).eq('user_id', agare).select('id')
  if (error) return { error }
  return { error: data?.length ? null : { message: 'ingen rad ändrades' } }
}
