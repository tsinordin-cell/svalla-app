/**
 * Data för ruttkorten under Mina rutter på /planera (2026-12-10).
 *
 * Utflyttat ur page.tsx så att förhandsvisningen (/designforslag/planera-lista)
 * ritar korten med samma uträkningar som den riktiga sidan.
 * Körs bara på servern: hela vägen stannar här, kortet får bara det som visas.
 */
import { haversineKm, INTEREST_LABELS, type Interest, type ScoredStop } from '@/lib/planner'
import { naraLeden } from '@/lib/stoppNara'
import { islandsAlongRoute, sjoledFor } from '@/lib/islandsAlongRoute'
import { ruttPath, ruttStartSlut } from '@/lib/dela-klistermarken'
import type { BoatProfile } from '@/lib/routeTime'
import { platsKategori } from '@/lib/platskategori'
import type { KartnalKategori } from '@/lib/kartnal'

/** Ett stopp längs rutten som nål på kartan överst på /planera (2026-12-15). */
export type KartStopp = { id: string; namn: string; lat: number; lng: number; kat: KartnalKategori }

export type PlannedRoute = {
  id: string
  start_name: string
  end_name: string
  interests: string[]
  status: string
  created_at: string
  /** Sjövägen i km, samma tal som ruttsidan visar. null när den inte är känd. */
  langdKm: number | null
  /** Sjövägens form för minikartan på kortet, i en ruta på KARTRUTA px. null när längden är okänd. */
  karta: { d: string; start: [number, number]; slut: [number, number] } | null
  /**
   * Vägen förenklad till högst 80 punkter [lat, lng], för kartbilden på kortet
   * (RuttMiniatyr). null när kortet inte visar längd, samma villkor som karta.
   */
  punkter: [number, number][] | null
  /** Samma antal som rubriken Längs vägen på ruttsidan: öar längs linjen plus stoppen. */
  langsVagen: number
  /** De slags stopp som faktiskt hittades längs rutten, i den ordning man valde intressena. */
  hittat: Interest[]
  /** Start och mål [lat, lng], för kartan överst på sidan. */
  start: [number, number]
  slut: [number, number]
  /**
   * Stoppen längs leden (samma urval som ruttsidan: högst 2 km från leden), som
   * nålar med kategorins ikon. page.tsx tar bort platser som dolts sedan rutten
   * sparades, som ruttsidan gör.
   */
  stopp: KartStopp[]
}

export type RuttRad = Omit<PlannedRoute, 'langdKm' | 'karta' | 'punkter' | 'langsVagen' | 'hittat' | 'start' | 'slut' | 'stopp'> & {
  suggested_stops: ScoredStop[] | null
  start_lat: number; start_lng: number; end_lat: number; end_lng: number
  cached_path: [number, number][] | null
  cached_quality: string | null
}

/** Samma uträkning som ruttsidan (PlaneraRouteSection.tsx): summan av vägens delsträckor. */
function vagKm(path: [number, number][]): number {
  let d = 0
  for (let i = 1; i < path.length; i++) {
    d += haversineKm(path[i - 1]![0], path[i - 1]![1], path[i]![0], path[i]![1])
  }
  return d
}

/**
 * 2026-12-09 (Tom, "Kör 1–3"): längd på ruttkortet. Bara från vägen som redan
 * är beräknad och sparad (cached_path), ingen ny uträkning eller gissning.
 * Ingen längd när vägen saknas, när ingen vattenväg finns, eller när vägen är
 * mer än 2,5 gånger fågelvägen: då varnar ruttsidan för orimlig omväg, och
 * kortet ska inte visa en siffra utan den varningen (OMVAG_TROSKEL där).
 */
function sjovagKm(r: RuttRad): number | null {
  const path = Array.isArray(r.cached_path) ? r.cached_path : null
  if (!path || path.length < 2) return null
  if (!r.cached_quality || r.cached_quality === 'unavailable') return null
  const km = Math.round(vagKm(path))
  if (km <= 0) return null
  const fagel = Math.round(haversineKm(r.start_lat, r.start_lng, r.end_lat, r.end_lng))
  if (fagel > 0.5 && km / fagel > 2.5 && (r.cached_quality === 'precomputed' || r.cached_quality === 'grid')) return null
  return km
}

/**
 * 2026-12-10 (Tom, "Gör förhandsvisning"): liten karta av sjövägen på ruttkortet.
 * Ritas bara när kortet också visar längd (samma villkor som sjovagKm), så en
 * väg som ruttsidan varnar för aldrig ritas. Samma projektion som delningskorten
 * (dela-klistermarken.ts). Bara formen skickas till webbläsaren, inte vägen.
 */
const KARTRUTA = 60
/**
 * 2026-12-10 (Tom, "Gör 1–3"): kortet visade de intressen man valde som om de
 * fanns längs rutten, och "N stopp" räknade bara stoppen medan ruttsidan
 * räknar öar plus stopp. Nu räknas båda på samma sätt som ruttsidan
 * ([id]/page.tsx): islandsAlongRoute + suggested_stops, och taggarna är bara
 * de slags stopp som faktiskt finns bland stoppen.
 */
const INTRESSE_FOR_SKAL = Object.fromEntries(
  (Object.entries(INTEREST_LABELS) as [Interest, string][]).map(([k, v]) => [v, k]),
) as Record<string, Interest>

function langsVagenFor(r: RuttRad): { langsVagen: number; hittat: Interest[] } {
  const stopp = Array.isArray(r.suggested_stops) ? naraLeden(r.suggested_stops) : []
  const oar = islandsAlongRoute(r.start_lat, r.start_lng, r.end_lat, r.end_lng, { path: sjoledFor(r, { rakna: false }) })
  const funna = new Set<Interest>()
  for (const s of stopp) {
    const k = INTRESSE_FOR_SKAL[s.reason]
    if (k) funna.add(k)
  }
  const valda = Array.isArray(r.interests) ? r.interests : []
  const hittat = [
    ...valda.filter((k): k is Interest => funna.has(k as Interest)),
    ...[...funna].filter(k => !valda.includes(k)),
  ]
  return { langsVagen: oar.length + stopp.length, hittat: [...new Set(hittat)] }
}

function minikarta(r: RuttRad, km: number | null): PlannedRoute['karta'] {
  if (km === null || !Array.isArray(r.cached_path)) return null
  const pts = r.cached_path
    .filter((p): p is [number, number] => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
    .map(([lat, lng]) => ({ lat, lng }))
  if (pts.length < 2) return null
  const d = ruttPath(pts, KARTRUTA, KARTRUTA, 0.18, 60)
  const ss = ruttStartSlut(pts, KARTRUTA, KARTRUTA, 0.18)
  if (!d || !ss) return null
  return { d, start: ss.start, slut: ss.slut }
}

const MAX_KARTPUNKTER = 80

function kartpunkter(r: RuttRad, km: number | null): [number, number][] | null {
  if (km === null || !Array.isArray(r.cached_path)) return null
  const pts = r.cached_path.filter((p): p is [number, number] =>
    Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
  if (pts.length < 2) return null
  const steg = Math.max(1, Math.ceil(pts.length / MAX_KARTPUNKTER))
  const ut = pts.filter((_, i) => i % steg === 0)
  if (ut[ut.length - 1] !== pts[pts.length - 1]) ut.push(pts[pts.length - 1]!)
  const avrunda = (x: number) => Math.round(x * 1e5) / 1e5
  return ut.map(([lat, lng]) => [avrunda(lat), avrunda(lng)])
}

/** En sparad rutt som ett kort i listan. */
export function tillRuttKort(r: RuttRad): PlannedRoute {
  const km = sjovagKm(r)
  return {
    id: r.id, start_name: r.start_name, end_name: r.end_name,
    interests: r.interests,
    status: r.status, created_at: r.created_at,
    langdKm: km,
    karta: minikarta(r, km),
    punkter: kartpunkter(r, km),
    ...langsVagenFor(r),
    start: [r.start_lat, r.start_lng],
    slut: [r.end_lat, r.end_lng],
    stopp: kartStopp(r),
  }
}

function kartStopp(r: RuttRad): KartStopp[] {
  const stopp = Array.isArray(r.suggested_stops) ? naraLeden(r.suggested_stops) : []
  return stopp
    .filter(s => Number.isFinite(s.lat) && Number.isFinite(s.lng))
    .map(s => ({
      id: String(s.id), namn: s.name,
      lat: Math.round(s.lat * 1e5) / 1e5, lng: Math.round(s.lng * 1e5) / 1e5,
      kat: platsKategori({ name: s.name, type: s.type, categories: s.categories }),
    }))
}

/**
 * Båttypen i profilen (users.vessel_type, t.ex. "Segelbåt") som restidens
 * profil. null när den saknas eller inte går att tolka (t.ex. "Hyrbåt"):
 * då räknas segelbåt, som ruttsidan börjar med.
 */
export function battFranProfil(v: string | null | undefined): BoatProfile | null {
  const t = (v ?? '').toLowerCase()
  if (t.includes('segel')) return 'segel'
  if (t.includes('motor')) return 'motor'
  if (t.includes('kajak') || t.includes('paddel') || t.includes('sup')) return 'kajak'
  return null
}
