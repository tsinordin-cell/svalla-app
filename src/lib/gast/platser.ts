/**
 * Läser synliga platser från tabellen restaurants med den publika anon-nyckeln.
 * Bara SELECT. Dolda rader (hidden_at) tas bort. Inga skrivningar.
 */

import { hamtaAllaSidor } from '@/lib/hamtaAllaSidor'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import type { PlatsRad } from './typer'

const CACHE_MS = 10 * 60 * 1000
let cache: { vid: number; rader: PlatsRad[] } | null = null

export async function hamtaPublikaPlatser(): Promise<{ rader: PlatsRad[]; fel: string | null }> {
  if (cache && Date.now() - cache.vid < CACHE_MS) {
    return { rader: cache.rader, fel: null }
  }

  const supabase = createPublicSupabaseClient()
  const { data, error } = await hamtaAllaSidor((fran, till) => supabase
    .from('restaurants')
    .select('id, name, latitude, longitude, opening_hours, description, island, image_url, type, slug, archipelago_region, categories, facilities, seasonality, website, endast_medlemmar, hidden_at')
    .is('hidden_at', null)
    .not('latitude', 'is', null)
    .not('longitude', 'is', null)
    .order('id')
    .range(fran, till))

  if (error) return { rader: [], fel: error.message }
  const rader = ((data ?? []) as Array<PlatsRad & { hidden_at?: string | null }>)
    .filter(r => !r.hidden_at)
    .map(r => ({
      id: r.id,
      name: r.name,
      latitude: r.latitude,
      longitude: r.longitude,
      opening_hours: r.opening_hours,
      description: r.description,
      island: r.island,
      image_url: r.image_url,
      type: r.type,
      slug: r.slug,
      archipelago_region: r.archipelago_region,
      categories: r.categories,
      facilities: r.facilities,
      seasonality: r.seasonality,
      website: r.website,
      endast_medlemmar: r.endast_medlemmar,
    }))

  cache = { vid: Date.now(), rader }
  return { rader, fel: null }
}

export async function hamtaPublikPlats(idEllerSlug: string): Promise<{ plats: PlatsRad | null; fel: string | null }> {
  const { rader, fel } = await hamtaPublikaPlatser()
  if (fel) return { plats: null, fel }
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idEllerSlug)
  const plats = rader.find(r => uuid ? r.id === idEllerSlug : (r.slug === idEllerSlug || r.id === idEllerSlug)) ?? null
  return { plats, fel: null }
}

/** Bara för tester. */
export function nollstallPlatscache() {
  cache = null
}
