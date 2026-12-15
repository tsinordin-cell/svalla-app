/**
 * Data för de tre förslagen på ett nytt utseende för Planera (2026-12-15, Tom:
 * "kolla vad du kan ge hela den sidan för grafiskt ansiktslyft. Tänk premium och
 * snyggt, användervänligt och proffsigt").
 *
 * Samma innehåll som /planera i dag: två riktiga sparade rutter (samma som
 * /designforslag/planera-lista) och vädret i Vaxholm från SMHI. Inget hittas på.
 * Finns bara i förhandsversioner.
 */
import { createServerSupabaseClient as createClient } from '@/lib/supabase-server'
import { tillRuttKort, type PlannedRoute, type RuttRad } from '@/app/planera/ruttkort'
import { fetchCurrentWeather, weatherDesc, windDirLabel, beaufort, type WeatherIcon } from '@/lib/weatherServer'
import { ISLAND_COORDS } from '@/lib/islandCoords'

const RUTTER = [
  '0306a769-acdf-4f3a-b9e5-b1a6758a60fd', // Frihamnen → Saltsjöbaden
  '1dc7a27b-eb90-47b2-869e-ac559b1ce34f', // Strömkajen → Rindö
]

export async function hamtaRutter(): Promise<PlannedRoute[]> {
  const supabase = await createClient()
  const ut: PlannedRoute[] = []
  for (const id of RUTTER) {
    const { data } = await supabase.rpc('planerad_rutt', { p_id: id }).maybeSingle()
    // Kvaliteten grid sätts som i /designforslag/planera-lista (planerad_rutt lämnar inte ut den).
    if (data) ut.push(tillRuttKort({ ...(data as RuttRad), cached_quality: 'grid' }))
  }
  return ut
}

export type Vader = { ort: string; tempC: number; windMs: number; vind: string; beaufort: string; text: string; icon: WeatherIcon }

export async function hamtaVader(): Promise<Vader | null> {
  const o = ISLAND_COORDS.find(c => c.slug === 'vaxholm') ?? { name: 'Vaxholm', lat: 59.4022, lng: 18.3520 }
  const v = await fetchCurrentWeather(o.lat, o.lng)
  if (!v) return null
  const d = weatherDesc(v.weatherCode, v.isDay)
  return { ort: o.name, tempC: v.tempC, windMs: v.windMs, vind: windDirLabel(v.windDir), beaufort: beaufort(v.windMs), text: d.text, icon: d.icon }
}

export { hamtaFardigaTurer, type FardigTur } from '@/app/planera/fardigaTurer'
