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
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import { hamnMedId } from '@/lib/planner-client'
import { OBILDER } from '@/app/o/obilder.generated'
import { commonsThumb } from '@/lib/commonsBild'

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

// ── Färdiga turer för den tomma sidan (2026-12-15, Tom: "Kör" på punkt 1) ──────
// Tre av turerna under Utvalda turer (tabellen tours), med start och mål som
// finns i ruttplaneraren. Tidsangivelsen är turens egen. Fotot är målöns bild
// från Wikimedia Commons, med fotograf och licens.

const FARDIGA: { slug: string; fran: string; till: string; o: string }[] = [
  { slug: 'stockholm-vaxholm', fran: 'stromkajen', till: 'vaxholm', o: 'vaxholm' },
  { slug: 'stockholm-sandhamn', fran: 'stromkajen', till: 'sandhamn', o: 'sandhamn' },
  { slug: 'nynäshamn-utö', fran: 'nynashamn', till: 'uto', o: 'uto' },
]

export type FardigTur = {
  slug: string
  fran: string
  till: string
  franNamn: string
  tillNamn: string
  tid: string | null
  bild: { url: string; url2x: string; fotograf: string; licens: string } | null
}

export async function hamtaFardigaTurer(): Promise<FardigTur[]> {
  const supabase = createPublicSupabaseClient()
  const { data } = await supabase.from('tours').select('slug, duration_label').in('slug', FARDIGA.map(f => f.slug))
  const tider = new Map((data ?? []).map((t: { slug: string; duration_label: string | null }) => [t.slug, t.duration_label]))
  return FARDIGA.flatMap(f => {
    const a = hamnMedId(f.fran), b = hamnMedId(f.till)
    if (!a || !b) return []
    const o = OBILDER[f.o]
    return [{
      slug: f.slug, fran: f.fran, till: f.till, franNamn: a.name, tillNamn: b.name,
      tid: tider.get(f.slug) ?? null,
      bild: o ? { url: commonsThumb(o.url, 500), url2x: commonsThumb(o.url, 960), fotograf: o.fotograf, licens: o.licens } : null,
    }]
  })
}
