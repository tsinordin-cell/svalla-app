/**
 * Data för de tre förslagen på en ny Planera-sida (2026-12-15, Tom: "Tänk om helt ...
 * ge mig tre olika förhandsvisningar"). Allt är riktig data från sajten:
 *  - två sparade rutter (samma som /designforslag/planera-lista) med sina stopp
 *  - SMHI-väder för fyra orter (samma källa som vädret på /planera)
 *  - de utvalda turerna ur tabellen tours, med öbilderna från Wikimedia Commons
 * Inget hittas på. Finns bara i förhandsversioner.
 */
import { createServerSupabaseClient as createClient } from '@/lib/supabase-server'
import { tillRuttKort, type PlannedRoute, type RuttRad } from '@/app/planera/ruttkort'
import { naraLeden } from '@/lib/stoppNara'
import { platsKategori } from '@/lib/platskategori'
import type { KartnalKategori } from '@/lib/kartnal'
import { fetchCurrentWeather, weatherDesc, windDirLabel, beaufort } from '@/lib/weatherServer'
import { ISLAND_COORDS } from '@/lib/islandCoords'
import { OBILDER } from '@/app/o/obilder.generated'
import { commonsThumb } from '@/lib/commonsBild'
import type { ScoredStop } from '@/lib/planner'

export const RUTTER = [
  '1dc7a27b-eb90-47b2-869e-ac559b1ce34f', // Strömkajen → Rindö
  '0306a769-acdf-4f3a-b9e5-b1a6758a60fd', // Frihamnen → Saltsjöbaden
]

export type Stopp = { id: string; namn: string; lat: number; lng: number; kat: KartnalKategori; skal: string }
export type Rutt = PlannedRoute & {
  start: [number, number]
  slut: [number, number]
  stopp: Stopp[]
}

export async function hamtaRutter(): Promise<Rutt[]> {
  const supabase = await createClient()
  const ut: Rutt[] = []
  for (const id of RUTTER) {
    const { data } = await supabase.rpc('planerad_rutt', { p_id: id }).maybeSingle()
    if (!data) continue
    const rad = { ...(data as RuttRad), cached_quality: 'grid' }
    const kort = tillRuttKort(rad)
    const stopp = (Array.isArray(rad.suggested_stops) ? naraLeden(rad.suggested_stops as ScoredStop[]) : [])
      .filter(s => Number.isFinite(s.lat) && Number.isFinite(s.lng))
      .map(s => ({
        id: String(s.id), namn: s.name, lat: s.lat, lng: s.lng,
        kat: platsKategori({ name: s.name, type: s.type, categories: s.categories }) as KartnalKategori,
        skal: s.reason,
      }))
    ut.push({ ...kort, start: [rad.start_lat, rad.start_lng], slut: [rad.end_lat, rad.end_lng], stopp })
  }
  return ut
}

export type Vader = { ort: string; tempC: number; windMs: number; vind: string; beaufort: string; text: string; icon: string }

const VADERORTER = ['vaxholm', 'moja', 'sandhamn', 'uto']

export async function hamtaVader(): Promise<Vader[]> {
  const orter = VADERORTER.map(s => ISLAND_COORDS.find(o => o.slug === s)).filter((o): o is NonNullable<typeof o> => !!o)
  const svar = await Promise.all(orter.map(async o => {
    const v = await fetchCurrentWeather(o.lat, o.lng)
    if (!v) return null
    const d = weatherDesc(v.weatherCode, v.isDay)
    return { ort: o.name, tempC: v.tempC, windMs: v.windMs, vind: windDirLabel(v.windDir), beaufort: beaufort(v.windMs), text: d.text, icon: d.icon as string }
  }))
  return svar.filter((v): v is Vader => !!v)
}

/** Turernas mål-ö, samma koppling som /rutter (TUR_MALO i src/app/rutter/page.tsx). */
const TUR_MALO: Record<string, string> = {
  'dalarö-ornö': 'orno',
  'furusund-singö-weekend': 'singo',
  'ingarö-kajak-rundtur': 'runmaro',
  'norrtälje-arholma': 'arholma',
  'nynäshamn-utö': 'uto',
  'stavsnäs-bullerö': 'bullero',
  'stavsnäs-grinda': 'grinda',
  'stavsnäs-möja-rundtur': 'moja',
  'stockholm-fjaderholmarna': 'fjaderholmarna',
  'stockholm-sandhamn': 'sandhamn',
  'stockholm-vaxholm': 'vaxholm',
}

export type Tur = {
  id: string; slug: string; titel: string; start: string; mal: string
  transport: string[]; tid: string
  bild: { url: string; url2x: string; fotograf: string; licens: string; kalla: string; ort: string } | null
}

export async function hamtaTurer(): Promise<{ turer: Tur[]; antal: number }> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('tours')
    .select('id, slug, title, start_location, destination, transport_types, duration_label')
    .order('title', { ascending: true })
    .limit(200)
  const rader = (data ?? []) as { id: string; slug: string; title: string; start_location: string; destination: string; transport_types: string[]; duration_label: string }[]
  const turer = rader.map(t => {
    const o = TUR_MALO[t.slug]
    const b = o ? OBILDER[o] : undefined
    const ort = o ? (ISLAND_COORDS.find(c => c.slug === o)?.name ?? o) : ''
    return {
      id: t.id, slug: t.slug, titel: t.title, start: t.start_location, mal: t.destination,
      transport: t.transport_types ?? [], tid: t.duration_label,
      bild: b ? { url: commonsThumb(b.url, 500), url2x: commonsThumb(b.url, 960), fotograf: b.fotograf, licens: b.licens, kalla: b.kalla, ort } : null,
    }
  })
  return { turer, antal: rader.length }
}
