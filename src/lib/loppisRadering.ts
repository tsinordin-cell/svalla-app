/**
 * Loppisannonser när ett konto raderas (2026-12-24). Används bara på servern med admin-klienten.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { raknaAndrasSvar } from './forumRadering'

/** Så många id:n ryms i adressen till databasen. */
const PER_FRAGA = 50

/**
 * Tar bort personens annonser som ingen annan har svarat på. Svar från andra räknas även när
 * den som svarade har raderat sitt konto (user_id är då null). Går svaren inte att läsa kastas
 * ett fel och de annonserna rörs inte: rutten nollar ändå deras uppgifter.
 * Svarar med hur många som togs bort.
 */
export async function taBortObesvaradeAnnonser(db: Pick<SupabaseClient, 'from'>, userId: string): Promise<number> {
  const annonser: string[] = []
  for (let fran = 0; ; fran += 1000) {
    const { data, error } = await db.from('forum_threads').select('id')
      .eq('user_id', userId).not('listing_data', 'is', null).order('id').range(fran, fran + 999)
    if (error) throw new Error(`annonser: ${error.message}`)
    for (const r of data ?? []) annonser.push(r.id as string)
    if (!data || data.length < 1000) break
  }
  let borta = 0
  for (let i = 0; i < annonser.length; i += PER_FRAGA) {
    const del = annonser.slice(i, i + PER_FRAGA)
    const obesvarade: string[] = []
    for (const id of del) {
      if ((await raknaAndrasSvar(db, id, userId)) === 0) obesvarade.push(id)
    }
    if (obesvarade.length === 0) continue
    // Ägaren kontrolleras en gång till i själva raderingen.
    const { error } = await db.from('forum_threads').delete().eq('user_id', userId).in('id', obesvarade)
    if (error) throw new Error(`radera: ${error.message}`)
    borta += obesvarade.length
  }
  return borta
}
