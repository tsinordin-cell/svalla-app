/**
 * Företagens bilder och loggor till publika sidor (2026-12-28). Bara på servern.
 *
 * Läses med serverns klient, för tabellen är stängd för besökare: den bär datumet för
 * företagets ja och vem i teamet som laddade upp. Ut på sidan går bara det som kortet visar.
 */
import { unstable_cache } from 'next/cache'
import { getAdminClient } from '@/lib/supabase-admin'
import { logger } from '@/lib/logger'
import { senaste, tillPost, type Bildpost, type Bildrad, type Bildtyp } from '@/lib/hantverkarBildRegler'

export const HANTVERKARBILDER_TAG = 'hantverkarbilder'
export type Bilder = Map<string, Partial<Record<Bildtyp, Bildpost>>>

const SAKNAS = 'hantverkarbilder: tabellen saknas'

export async function lasBildrader(): Promise<Bildrad[]> {
  const { data, error } = await getAdminClient()
    .from('hantverkarbilder')
    .select('id, slug, typ, sokvag, alt, foto, fokus, ja_datum, dold_at, skapad_at')
    .order('skapad_at', { ascending: false })
    .limit(1000)
  if (error) throw new Error(error.code === '42P01' || error.code === 'PGRST205' ? SAKNAS : `hantverkarbilder: ${error.message}`)
  return (data ?? []) as Bildrad[]
}

const cachade = unstable_cache(lasBildrader, ['hantverkarbilder-v1'], { tags: [HANTVERKARBILDER_TAG], revalidate: 86400 })

/**
 * Går läsningen fel medan en färdig sida förnyas kastas felet, och Next behåller den sida som
 * redan ligger ute. Under bygget finns ingen sådan, och då ska ett databasfel inte stoppa hela
 * sajten: korten visar yrkesikonen tills sidan förnyas. Samma sak om tabellen saknas.
 */
export async function hamtaBilder(): Promise<Bilder> {
  try {
    return senaste((await cachade()).map(tillPost))
  } catch (e) {
    const saknas = e instanceof Error && e.message === SAKNAS
    if (!saknas && process.env.NEXT_PHASE !== 'phase-production-build') throw e
    logger.warn('hantverkarbilder', saknas ? 'tabellen saknas' : 'kunde inte läsas under bygget', { fel: String(e) })
    return new Map()
  }
}
