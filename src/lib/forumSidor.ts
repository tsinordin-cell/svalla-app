/**
 * Det som händer efter att något i forumet tagits bort eller godkänts (2026-12-24): sidorna som
 * visar det byggs om direkt. Kategorilistan cachas i fem minuter, så utan det här stod tråden kvar
 * i listan när personen just hade tagit bort den. Bara servern. Ett fel här stoppar aldrig svaret,
 * för borttagningen är redan gjord.
 */
import { revalidatePath } from 'next/cache'
import { dangerouslyDeleteBySrcImage } from '@vercel/functions'
import * as Sentry from '@sentry/nextjs'
import { logger } from '@/lib/logger'
import { RaderingStoppad } from '@/lib/forumRadering'
import { oarForTrad } from '@/lib/forumO'

export function rapporteraForumfel(steg: string, fel: unknown, extra: Record<string, unknown> = {}) {
  const err = fel instanceof Error ? fel : new Error(String(fel))
  logger.error('forum-radering', `${steg} failed`, { e: err.message, ...extra })
  Sentry.captureException(err, { tags: { scope: 'forum-radering', steg }, extra })
}

export function fornyaForumsidor(trad: { id: string; category_id: string; title?: string; island_slug?: string | null }, anvandarnamn?: string | null) {
  const sidor = ['/forum', '/forum/alla', `/forum/${trad.category_id}`, `/forum/${trad.category_id}/${trad.id}`, `/api/og/forum/${trad.id}`]
  // Vald ö, eller öarna som står i rubriken
  const oar = trad.title ? oarForTrad({ ...trad, title: trad.title }) : trad.island_slug ? [trad.island_slug] : []
  for (const o of oar) sidor.push(`/forum/o/${o}`, `/o/${o}`)
  if (anvandarnamn) sidor.push(`/u/${encodeURIComponent(anvandarnamn)}`)
  try { for (const sida of sidor) revalidatePath(sida) } catch (fel) { rapporteraForumfel('sidcache', fel, { trad: trad.id }) }
}

/** Förminskade kopior sparas annars i 31 dagar på sin gamla adress (next.config: minimumCacheTTL). */
export async function tomBildcache(bilder: string[]): Promise<void> {
  for (const bild of bilder) {
    try { await dangerouslyDeleteBySrcImage(bild) } catch (fel) { rapporteraForumfel('bildcache', fel) }
  }
}

/** Säger som det är: vad som ligger kvar och vad personen kan göra. Aldrig ok. */
export function svarVidStopp(fel: unknown, vad: 'Tråden' | 'Annonsen' | 'Svaret'): { status: number; error: string } {
  const den = vad === 'Svaret' ? 'Det' : 'Den'
  if (fel instanceof RaderingStoppad) {
    if (fel.steg === 'borta') return { status: 404, error: `${vad} finns inte längre. Ladda om sidan.` }
    if (fel.steg === 'bilder') return { status: 503, error: `${vad} ligger kvar, för bilderna gick inte att ta bort just nu. Försök igen om en stund.` }
    if (fel.bilderBorta) return { status: 503, error: `Bilderna är borta, men ${vad.toLowerCase()} ligger kvar. Tryck på Ta bort en gång till.` }
  }
  return { status: 503, error: `${vad} gick inte att ta bort just nu. ${den} ligger kvar ${vad === 'Svaret' ? 'oförändrat' : 'oförändrad'}. Försök igen om en stund.` }
}
