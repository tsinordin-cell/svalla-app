'use client'
/**
 * UpptackExplorer — STF-style split discovery view.
 *
 * Vänster: filterbar lista med kort (foto + namn + plats + kategori).
 * Höger:  MapLibre-karta (Svallas egen kartstil) med klustrade nålar, alltid synlig på desktop.
 *
 * Två-vägs koppling:
 *   - Pannar/zoomar karta → listan filtreras till bbox
 *   - Klick på listrad → karta flyger dit + popup öppnas
 *   - Klick på pin → motsvarande kort scrollas in i listan + highlight
 *
 * URL-state (?typ=&q=&bbox=) synkas så delningar fungerar.
 *
 * Mobile: tab-toggle "Karta" / "Lista" — bottom-sheet kommer i v2.
 */

import { upptackRegion } from '@/lib/upptackRegion'
import 'maplibre-gl/dist/maplibre-gl.css'
import Supercluster from 'supercluster'
import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { SEAMARK_TILE } from '@/lib/map-tiles'
import { kartytaFor } from '@/lib/kartvy'
import { tagPlatssvar } from './platsdata'
import { hamtaMaplibre, tillMaplibreZoom, tillLeafletZoom, cirkelRing, aktuellKartstil, foljTema } from './maplibre'
import { bevakaKartfel, giltigtCentrum, kartanSitterKvar, webglFinns } from '@/lib/kartskydd'
import KartaUtanWebGL from '@/components/KartaUtanWebGL'
import type { Map as MLMap, Marker as MLMarker, Popup as MLPopup } from 'maplibre-gl'
import { WeatherPill } from '@/components/MapCornerPills'
import { STANDARD_VADERPUNKT, fetchPlaceName } from '@/lib/weatherGrid'
import { noteraPosition } from '@/lib/delatPosition'
import { samladVaderpunkt } from '@/lib/samladVaderpunkt'
import { track } from '@/lib/analytics-events'
import { platsKategori, platsKategorier, type PlatsKategori } from '@/lib/platskategori'
import { pinHtml } from '@/lib/kartnal'
import { minnsRutten } from '@/lib/franRutt'

// ── Types ────────────────────────────────────────────────────────────────
interface Poi {
  id: string
  name: string
  latitude: number
  longitude: number
  type: string | null
  categories: string[] | null
  description: string | null
  image_url: string | null
  slug: string | null
  island: string | null
  archipelago_region: string | null
  endast_medlemmar?: boolean
  /** Kontrollerad öppettid på en rad, se src/lib/oppettidKort.ts. */
  tider?: string
  stangt?: boolean
}

type Category = PlatsKategori
type RegionKey = 'stockholm' | 'goteborg' | 'bohuslan' | 'halland' | 'aland' | 'oland' | 'gotland'

interface Bounds {
  swLat: number; swLng: number; neLat: number; neLng: number
}

// ── Kategori-mapper ──────────────────────────────────────────────────────
// Platsens egen typ avgör först, se src/lib/platskategori.ts.
const categorize = (p: Poi): Category => platsKategori(p)
// Filtren: en krog med rum ska synas både under Boende och Krogar.
const iValdaKat = (p: Poi, valda: Set<Category>): boolean => platsKategorier(p).some(k => valda.has(k))

const CATEGORY_META: Record<Category, { label: string; color: string }> = {
  krog:       { label: 'Krogar',      color: '#c96e2a' },
  butik:      { label: 'Butiker',     color: '#b42318' },
  hamn:       { label: 'Gästhamnar',  color: '#1d4ed8' },
  naturhamn:  { label: 'Naturhamnar', color: '#0a7b3c' },
  brygga:     { label: 'Bryggor',     color: '#0f766e' },
  bastu:      { label: 'Bastu',       color: '#9d174d' },
  bensin:     { label: 'Bensin',      color: '#525252' },
  boende:     { label: 'Boende',      color: '#6d28d9' }, // lila — distinkt mot kategorierna ovan
  bad:        { label: 'Bad',         color: '#0a7b8c' }, // havsblå — passar strand/vatten
  sevardhet:  { label: 'Sevärdheter', color: '#86198f' },
  annat:      { label: 'Annat',       color: '#0891b2' },
}

// Lucide-paths per kategori (premium-standard, SVG 24×24 viewBox).
// Renderas inuti pin-droppen och som placeholder på list-kort.
// Path-data tagen direkt från lucide.dev — håll dem oförändrade.
const CATEGORY_ICONS: Record<Category, string> = {
  // utensils — bestick (kniv + gaffel)
  krog:      '<path d="M3 2v7c0 1.1.9 2 2 2h0a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  // shopping-bag — kasse (Lucide)
  butik:     '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  // anchor — ankare
  hamn:      '<path d="M12 22V8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><circle cx="12" cy="5" r="3"/>',
  // tree-pine — gran (klassisk skärgårds-symbol)
  naturhamn: '<path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z"/><path d="M12 22v-3"/>',
  // brygga: bryggdäck på pålar över vatten (egen, samma stil som nålen)
  brygga:    '<path d="M3.5 9h17"/><path d="M7 9v7.5"/><path d="M12 9v7.5"/><path d="M17 9v7.5"/><path d="M2.5 19.5c1.2 0 1.8-1 3.2-1s2 1 3.2 1 1.8-1 3.1-1 1.9 1 3.2 1 1.8-1 3.2-1 2 1 3.1 1"/>',
  // sevärdhet: byggnad med pelare (egen, samma stil som nålen)
  sevardhet: '<path d="M3 21h18"/><path d="M5.5 21V10.5"/><path d="M18.5 21V10.5"/><path d="M10 21V10.5"/><path d="M14 21V10.5"/><path d="M2.5 10.5 12 3.5l9.5 7Z"/>',
  // bastu — Lucide "thermometer" (universell värme-symbol, en path, läsbar på 20px)
  bastu:     '<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
  // fuel — bensinpump
  bensin:    '<line x1="3" x2="15" y1="22" y2="22"/><line x1="4" x2="14" y1="9" y2="9"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2 2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/>',
  // bed — säng (Lucide). Tydligt boende-symbol på avstånd.
  boende:    '<path d="M2 4v16"/><path d="M22 4v16"/><path d="M2 8h20"/><path d="M2 16h20"/><path d="M2 12h20"/><circle cx="7" cy="10" r="2"/><path d="M9 12h11v-2H9"/>',
  // umbrella-beach — paraply + vågor (egen, läsbar på 20px). Avgränsar bad
  // tydligt från generella "annat"-vågor.
  bad:       '<path d="M22 12a10 10 0 0 0-20 0"/><path d="M12 12V2"/><path d="M2 12h20"/><path d="M2 18c.5.4 1 .8 2.5.8s1.5-.8 3-.8 1.5.8 3 .8 1.5-.8 3-.8 1.5.8 3 .8 2-.4 2.5-.8"/>',
  // waves — vatten, passar skärgårdsappen perfekt
  annat:     '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
}

// Kartnålarna (formfamiljer) ligger i src/lib/kartnal.ts och delas med
// startsidans karta och minikartan på platssidan.

const FILTER_CHIPS: Array<{ id: 'all' | Category; label: string }> = [
  { id: 'all',       label: 'Allt' },
  { id: 'krog',      label: 'Krogar' },
  { id: 'butik',     label: 'Butiker' },
  { id: 'hamn',      label: 'Hamnar' },
  { id: 'naturhamn', label: 'Naturhamnar' },
  { id: 'brygga',    label: 'Bryggor' },
  { id: 'boende',    label: 'Boende' },
  { id: 'bad',       label: 'Bad' },
  { id: 'bastu',     label: 'Bastu' },
  { id: 'bensin',    label: 'Bensin' },
  { id: 'sevardhet', label: 'Sevärdheter' },
]

// Region-konfiguration med center-koordinater för zoom
const REGION_CONFIG = {
  stockholm: {
    label: 'Stockholm',
    center: [59.40, 18.70] as const,
    zoom: 9,
    archRegions: ['inner', 'middle', 'outer', 'south'] as const,
  },
  goteborg: {
    label: 'Göteborg',
    center: [57.66, 11.72] as const,
    zoom: 10,
    archRegions: ['goteborg'] as const,
  },
  bohuslan: {
    label: 'Bohuslän',
    center: [58.30, 11.40] as const,
    zoom: 9,
    archRegions: ['bohuslan'] as const,
  },
  // Bjärehalvön (Skåne) och Hallandskusten, steg 9 i omtaget 2026-11-28.
  halland: {
    label: 'Halland och Bjäre',
    center: [56.57, 12.78] as const,
    zoom: 9,
    archRegions: ['halland', 'bjare'] as const,
  },
  aland: {
    label: 'Åland',
    center: [60.10, 19.93] as const,
    zoom: 9,
    archRegions: ['aland'] as const,
  },
  oland: {
    label: 'Öland',
    center: [56.85, 16.65] as const,
    zoom: 9,
    archRegions: ['oland'] as const,
  },
  gotland: {
    label: 'Gotland',
    center: [57.64, 18.30] as const,
    zoom: 9,
    archRegions: ['gotland'] as const,
  },
} as const satisfies Record<RegionKey, { label: string; center: readonly [number, number]; zoom: number; archRegions: readonly string[] }>

// ── Kartnål (SVG som divIcon) ────────────────────────────────────────────
// 32×40, fylld form i kategorins färg med vit ikon direkt på färgen och
// vit kant. Aktiv nål (hover i listan) förstoras och får en halo i samma form.
// ── Initial map view (Stockholms skärgård som default) ───────────────────
// Samma punkt som flödets väderrad använder utan GPS (STANDARD_VADERPUNKT).
const INITIAL_CENTER: [number, number] = [STANDARD_VADERPUNKT.lat, STANDARD_VADERPUNKT.lng]
const INITIAL_ZOOM = 10

/** Kartans vy för en region, eller startvyn för "Alla". */
function vyFor(region: RegionKey | 'all'): { center: [number, number]; zoom: number } {
  if (region === 'all') return { center: INITIAL_CENTER, zoom: INITIAL_ZOOM }
  const c = REGION_CONFIG[region]
  return { center: [c.center[0], c.center[1]], zoom: c.zoom }
}

/** Popupens avstånd från nålen (40 px hög, spetsen nederst) åt varje håll MapLibre kan välja. */
const POPUP_FORSKJUTNING: { [k in 'center' | 'bottom' | 'bottom-left' | 'bottom-right' | 'top' | 'top-left' | 'top-right' | 'left' | 'right']: [number, number] } = {
  center: [0, -20],
  bottom: [0, -40], 'bottom-left': [0, -40], 'bottom-right': [0, -40],
  top: [0, 4], 'top-left': [0, 4], 'top-right': [0, 4],
  left: [16, -20], right: [-16, -20],
}

/** Platsnamn kommer från databasen och sätts i popupens HTML. */
function escapeHtml(t: string): string {
  return t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
}

/** Nominatim skriver ibland ortnamn i versaler (VÄRMDÖ). Som rubrik: Värmdö. */
function snyggtOrtnamn(n: string): string {
  const t = n.trim()
  if (t !== t.toUpperCase() || t === t.toLowerCase()) return t
  return t.toLowerCase().split(/([\s-]+)/).map(d => d.charAt(0).toUpperCase() + d.slice(1)).join('')
}

/** Grupper på kartan visar vilka sorters platser de innehåller (Glas, 2026-12-16).
 *  Toms regel 2026-12-10: nålar och grupper visar VAD platsen är, aldrig siffror. */
function klusterHtml(kategorier: Category[], antal: number): string {
  const d = antal < 8 ? 24 : antal < 25 ? 28 : 32
  const ikon = Math.round(d * 0.56)
  const mynt = kategorier.slice(0, 3).map((k, i) =>
    `<span class="upx-mynt" style="width:${d}px;height:${d}px;background:${CATEGORY_META[k].color};margin-left:${i ? Math.round(-d * 0.38) : 0}px;z-index:${3 - i}"><svg viewBox="0 0 24 24" width="${ikon}" height="${ikon}" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${CATEGORY_ICONS[k]}</svg></span>`,
  ).join('')
  return `<span class="upx-kluster-kapsel">${mynt}</span>`
}

/**
 * Lugnare kartfärger, bara på Utforska (Glas, 2026-12-16). Kartstilen
 * public/kartstil/svalla.json delas med sajtens andra kartor och ändras inte;
 * här byts färgerna efter att stilen laddats. Ljust tema bara: mörka stilen
 * står som den är. Ortnamn med gemener och rak stil i stället för VERSALER
 * i kursiv. Lager som saknas hoppas över.
 */
const LUGNA_FARGER: Array<[string, string, unknown]> = [
  ['background', 'background-color', '#f6f3ed'],
  ['park', 'fill-color', '#e3ecd8'],
  ['water', 'fill-color', '#bcdde8'],
  ['waterway', 'line-color', '#bcdde8'],
  ['kustlinje', 'line-color', '#94bfd0'],
  ['kustlinje', 'line-width', ['interpolate', ['linear'], ['zoom'], 7, 0.3, 12, 0.7, 16, 1.1]],
  ['landcover_wood', 'fill-color', '#dbe8cf'],
  ['landuse_residential', 'fill-color', 'rgba(238,233,224,0.7)'],
  ['batleder', 'line-color', 'rgba(74,127,168,0.55)'],
  ['reservat_kant', 'line-color', 'rgba(95,143,76,0.45)'],
  ['water_name_point_label', 'text-color', '#4a7d93'],
  ['water_name_line_label', 'text-color', '#4a7d93'],
  ['waterway_line_label', 'text-color', '#4a7d93'],
  ['label_other', 'text-color', '#3a4f5c'],
  ['label_village', 'text-color', '#3a4f5c'],
  ['label_town', 'text-color', '#3a4f5c'],
]
const HALO_LAGER = ['water_name_point_label', 'water_name_line_label', 'waterway_line_label', 'label_other', 'label_village', 'label_town', 'label_city', 'highway-name-path', 'highway-name-minor', 'highway-name-major']
function lugnaKartfarger(map: MLMap): void {
  if (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark') return
  for (const [lager, egenskap, varde] of LUGNA_FARGER) {
    try { if (map.getLayer(lager)) map.setPaintProperty(lager, egenskap, varde) } catch { /* lagret saknas */ }
  }
  for (const lager of HALO_LAGER) {
    try { if (map.getLayer(lager)) map.setPaintProperty(lager, 'text-halo-color', 'rgba(246,243,237,0.95)') } catch { /* lagret saknas */ }
  }
  try {
    if (map.getLayer('label_other')) {
      map.setLayoutProperty('label_other', 'text-transform', 'none')
      map.setLayoutProperty('label_other', 'text-font', ['Noto Sans Regular'])
    }
  } catch { /* lagret saknas */ }
}

// ── Komponent ────────────────────────────────────────────────────────────
/** Väntar tills listan glidit klart. På en långsam telefon tar det längre än någon fast tid,
 *  och mäts listan för tidigt hamnar träffarna bakom den. */
async function listanStilla(lista: HTMLElement | null): Promise<void> {
  await Promise.all((lista?.getAnimations?.() ?? []).map(a => a.finished.catch(() => undefined)))
}

/** Öppettiden i listan och på platskortet. Platser utan kontrollerad tid visar ingen rad. */
function Oppettid({ p }: { p: Poi }) {
  return (
    <div className={p.stangt ? 'upx-tid stangt' : 'upx-tid'}>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
      <span>{p.tider}</span>
    </div>
  )
}

export default function UpptackExplorer() {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Data state
  const [pois, setPois] = useState<Poi[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filter state — multi-select. Tom set = "Alla kategorier" (visa allt).
  // URL-format: ?typ=krog,hamn  ELLER  ?typ=all (bakåtkompat)
  const [activeCats, setActiveCats] = useState<Set<Category>>(() => {
    const raw = searchParams.get('typ')
    if (!raw || raw === 'all') return new Set()
    const validCats: Set<Category> = new Set(['krog', 'butik', 'hamn', 'naturhamn', 'brygga', 'bastu', 'bensin', 'boende', 'bad', 'sevardhet', 'annat'])
    const result = new Set<Category>()
    for (const part of raw.split(',')) {
      const t = part.trim() as Category
      if (validCats.has(t)) result.add(t)
    }
    return result
  })
  function toggleCat(cat: Category) {
    setActiveCats(prev => {
      const next = new Set(prev)
      const becameActive = !next.has(cat)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      // Analytics: filter_changed med kategori-namn + ny status
      track('filter_changed', {
        surface: 'upptack',
        filter: 'category',
        value: `${cat}:${becameActive ? 'on' : 'off'}`,
      })
      return next
    })
  }
  function clearCats() {
    setActiveCats(new Set())
    track('filter_changed', { surface: 'upptack', filter: 'category', value: 'clear' })
  }
  const isAllMode = activeCats.size === 0
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  // Glas (2026-12-16, Toms val A): sökfältet står alltid framme i en glaskapsel
  // överst på kartan och filtrerar kartan och listan på namn.
  const [regionOppen, setRegionOppen] = useState(false)
  const regionRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!regionOppen) return
    const utanfor = (e: MouseEvent) => { if (regionRef.current && !regionRef.current.contains(e.target as Node)) setRegionOppen(false) }
    const tangent = (e: KeyboardEvent) => { if (e.key === 'Escape') setRegionOppen(false) }
    document.addEventListener('mousedown', utanfor)
    document.addEventListener('keydown', tangent)
    return () => { document.removeEventListener('mousedown', utanfor); document.removeEventListener('keydown', tangent) }
  }, [regionOppen])

  // Region-filter state — sparas i URL som ?region=stockholm
  const [selectedRegion, setSelectedRegion] = useState<RegionKey | 'all'>(() => {
    const raw = searchParams.get('region')
    const validRegions: Set<RegionKey | 'all'> = new Set(['all', 'stockholm', 'goteborg', 'bohuslan', 'halland', 'aland', 'oland', 'gotland'])
    return (validRegions.has(raw as RegionKey | 'all') ? raw : 'all') as RegionKey | 'all'
  })

  // Map state — listan följer kartans bounds automatiskt vid varje pan/zoom
  const [bounds, setBounds] = useState<Bounds | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  // Platskortet i nederkanten på mobil (2026-12-14). Ett tryck på en nål visar
  // platsen som kort längst ned, i stället för en ruta ovanpå kartan. Korten går
  // att svepa mellan, närmaste platser först. Ordningen låses när kortet öppnas,
  // så att korten inte byter plats medan kartan följer med.
  const [kortLista, setKortLista] = useState<Poi[]>([])
  const [aktivKortId, setAktivKortId] = useState<string | null>(null)
  const kortradRef = useRef<HTMLDivElement>(null)
  const kortSvepRef = useRef<number | null>(null)
  const oppnaKortRef = useRef<(id: string | null) => void>(() => {})
  // Markeringen för kortet som visas (2026-12-14, Toms skärminspelning): utzoomat
  // låg platsen i en grupp och syntes inte. Den här nålen ritas alltid ovanpå,
  // med en ring runt, oavsett grupper.
  const valdMarkorRef = useRef<MLMarker | null>(null)
  // Startvyn följer regionen i adressen (?region=gotland). Tidigare startade
  // kartan alltid i Stockholm medan listan filtrerades på regionen, så en delad
  // eller omladdad regionlänk visade "0 platser i denna vy" (kontrollerat live
  // 2026-10-03): region-effekten nedan hoppar över monteringen eftersom kartan
  // inte finns än. Läses en gång, vid montering.
  const startVyRef = useRef(vyFor(selectedRegion))
  // Senaste valda region, för kartan som skapas asynkront (se init-effekten).
  const selectedRegionRef = useRef(selectedRegion)
  // Karta-center (debouncat) för WeatherPill
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(() => ({
    lat: startVyRef.current.center[0], lng: startVyRef.current.center[1],
  }))
  const mapCenterRef = useRef(mapCenter)
  mapCenterRef.current = mapCenter
  // Under en sökning visar vädret platsen där träffarna ligger, eller, för en
  // utspridd sökning ("bastu"), platsen det visade före sökningen. Annars
  // följer det kartans mitt, som efter en bred sökning kan hamna långt utanför
  // skärgården. Släpps när du själv flyttar kartan.
  const [vaderLas, setVaderLas] = useState<{ lat: number; lng: number } | null>(null)
  const vaderLasRef = useRef(vaderLas)
  vaderLasRef.current = vaderLas
  // Kartan flyttas av sökningen (true) eller av dig (false). Används för att
  // inte zooma om, och för att släppa vädret, när du själv flyttat kartan.
  const autoFlyttRef = useRef(false)
  const anvandarFlyttatRef = useRef(false)

  // GPS-state — "Visa min plats"
  const [gpsState, setGpsState] = useState<'idle' | 'loading' | 'active' | 'denied'>('idle')
  const gpsMarkerRef = useRef<MLMarker | null>(null)
  // Senaste GPS-cirkeln, så att den finns kvar när kartstilen byts vid temabyte.
  const gpsDataRef = useRef<GeoJSON.FeatureCollection>({ type: 'FeatureCollection', features: [] })

  // Mobile state
  const [mobileTab, setMobileTab] = useState<'list' | 'map'>('list')

  // Collapse-state (desktop): sidobaren kan gömmas så kartan får hela bredden.
  // Persisteras i localStorage så valet kommer ihåg mellan sessioner.
  const [listCollapsed, setListCollapsed] = useState<boolean>(false)
  useEffect(() => {
    if (typeof window === 'undefined') return
    setListCollapsed(window.localStorage.getItem('upx-list-collapsed') === '1')
  }, [])

  // ── Mobile bottom-sheet state ─────────────────────────────────────────────
  // 3 snap-points: 'min' (bara handle synlig), 'half' (~halva skärmen),
  // 'full' (täcker nästan hela kartan). Default 'min' sedan 2026-11-23 (Tom: mer
  // karta). Ny nyckel upx-sheet2 så att alla börjar minimerat en gång.
  // Klick på handle cyclar: min → half → full → min...
  type SheetState = 'min' | 'half' | 'full'
  const [sheetState, setSheetState] = useState<SheetState>('min')
  useEffect(() => {
    if (typeof window === 'undefined') return
    const saved = window.localStorage.getItem('upx-sheet2') as SheetState | null
    if (saved && (saved === 'min' || saved === 'half' || saved === 'full')) {
      setSheetState(saved)
    }
  }, [])
  function cycleSheet() {
    setSheetState(prev => {
      const next: SheetState = prev === 'half' ? 'full' : prev === 'full' ? 'min' : 'half'
      if (typeof window !== 'undefined') window.localStorage.setItem('upx-sheet2', next)
      return next
    })
  }
  // Gardinen följer fingret (2026-12-14). Förut gick den bara att öppna med ett
  // tryck på handtaget. Dra i handtaget eller rubriken; vid släpp hamnar den i
  // närmaste läge, eller i nästa läge åt det håll man svepte snabbt. Ett tryck
  // utan rörelse byter läge som förut. Listan inne i gardinen skrollar som vanligt.
  const draRef = useRef<{ y: number; h: number; t: number; senY: number; senT: number; flyttat: boolean; id: number } | null>(null)
  const ignoreraKlickRef = useRef(false)
  function gardinLagen() {
    const lista = listScrollRef.current
    const split = lista?.parentElement
    // Helskärm slutar under sök och kategorierna, som i CSS:en (Glas, 2026-12-16).
    const topp = toppRef.current?.getBoundingClientRect().height ?? 112
    const hel = (split?.clientHeight ?? window.innerHeight) - topp - 8
    // Gardinen går ned bakom bottenmenyn (glaskapseln, 2026-12-16); menyns del står
    // som padding nertill och räknas in i varje läge, som i CSS:en.
    const meny = lista ? parseFloat(getComputedStyle(lista).paddingBottom) || 0 : 0
    const halv = (window.visualViewport?.height ?? window.innerHeight) * 0.5 + meny
    // Hopfälld gardin 64 px (2026-12-16, Tom: mer karta). Samma som i CSS:en.
    return { min: 64 + meny, half: Math.min(halv, hel), full: hel }
  }
  function draStart(e: React.PointerEvent<HTMLElement>) {
    const lista = listScrollRef.current
    if (!lista || !window.matchMedia('(max-width: 900px)').matches) return
    draRef.current = { y: e.clientY, h: lista.getBoundingClientRect().height, t: e.timeStamp, senY: e.clientY, senT: e.timeStamp, flyttat: false, id: e.pointerId }
  }
  function draFlytt(e: React.PointerEvent<HTMLElement>) {
    const d = draRef.current
    const lista = listScrollRef.current
    if (!d || !lista || e.pointerId !== d.id) return
    const dy = e.clientY - d.y
    if (!d.flyttat && Math.abs(dy) < 6) return
    if (!d.flyttat) { d.flyttat = true; lista.parentElement?.classList.add('upx-drar'); try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) } catch { /* ok */ } }
    const l = gardinLagen()
    const h = Math.max(l.min, Math.min(l.full, d.h - dy))
    lista.style.transition = 'none'
    lista.style.height = `${h}px`
    d.senY = e.clientY; d.senT = e.timeStamp
  }
  function draSlut(e: React.PointerEvent<HTMLElement>) {
    const d = draRef.current
    const lista = listScrollRef.current
    draRef.current = null
    if (!d || !lista || !d.flyttat) return
    lista.parentElement?.classList.remove('upx-drar')
    ignoreraKlickRef.current = true
    window.setTimeout(() => { ignoreraKlickRef.current = false }, 350)
    const l = gardinLagen()
    const h = lista.getBoundingClientRect().height
    const fart = (e.clientY - d.senY) / Math.max(1, e.timeStamp - d.senT) // px/ms, positiv = nedåt
    const ordning: SheetState[] = ['min', 'half', 'full']
    let mal: SheetState = ordning.reduce((b, x) => Math.abs(l[x] - h) < Math.abs(l[b] - h) ? x : b, 'min' as SheetState)
    if (Math.abs(fart) > 0.5) {
      const under = ordning.filter(x => l[x] < h).pop() ?? 'min'
      const over = ordning.find(x => l[x] > h) ?? 'full'
      mal = fart > 0 ? under : over
    }
    lista.style.transition = ''
    // Lämna höjden kvar ett ögonblick så att CSS-övergången börjar från fingrets läge.
    requestAnimationFrame(() => { lista.style.height = '' })
    setSheetState(mal)
    window.localStorage.setItem('upx-sheet2', mal)
  }
  const gardinDra = { onPointerDown: draStart, onPointerMove: draFlytt, onPointerUp: draSlut, onPointerCancel: draSlut }
  // Halvöppen lista: kartan ligger kvar bakom glaset (2026-12-16, Tom: kartan ska synas
  // igenom), men får luft nertill så att kartans mitt är mitten av det du ser. Förut
  // kortades kartan, och då fanns ingen karta bakom gardinen. Gäller även när läget
  // läses in från förra besöket.
  useEffect(() => {
    let avbruten = false
    const id = setTimeout(async () => {
      await listanStilla(listScrollRef.current)
      const map = mapRef.current
      if (avbruten || !kartanSitterKvar(map)) return
      let nere = 0
      const lista = listScrollRef.current
      if (sheetState === 'half' && lista && window.matchMedia('(max-width: 900px)').matches) {
        nere = Math.max(0, Math.round(map.getContainer().getBoundingClientRect().bottom - lista.getBoundingClientRect().top - 24))
      }
      // Vår egen flytt, inte besökarens: annars passas en sökning inte in på nytt när listan öppnas (2026-12-23).
      autoFlyttRef.current = true
      map.setPadding({ top: 0, left: 0, right: 0, bottom: nere })
      autoFlyttRef.current = true // setPadding avslutar med moveend, som släpper flaggan
      map.resize()
      autoFlyttRef.current = false
    }, 320)
    return () => { avbruten = true; clearTimeout(id) }
  }, [sheetState])

  // Refs
  const mapDivRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MLMap | null>(null)
  const [utanWebgl, setUtanWebgl] = useState(false)
  // Klustringen räknas med supercluster i Leaflet-skala (samma radier som förut).
  const klusterRef = useRef<Supercluster<{ id: string; kat: Category }, Record<string, number>> | null>(null)
  // Synliga platser efter filter, i den ordning de lades in i klustret.
  const synligaRef = useRef<Map<string, Poi>>(new Map())
  // Nålar och kluster som ligger på kartan just nu, nyckel = plats-id eller "k<klusterid>".
  const markersRef = useRef<Map<string, { marker: MLMarker; el: HTMLElement; poi?: Poi }>>(new Map())
  const hoveredIdRef = useRef<string | null>(null)
  const ritaRef = useRef<() => void>(() => {})
  // revision 2026-10-02: kartan initieras asynkront. Kom datan före kartan
  // returnerade markör-effekten tidigt och kördes inte om när kartan blev klar,
  // så inga nålar ritades förrän ett filter ändrades. kartaKlar kör om den.
  const [kartaKlar, setKartaKlar] = useState(false)
  const listScrollRef = useRef<HTMLDivElement>(null)
  // Raderna skrollar i en egen ruta, så att gardinens handtag och rubrik står kvar överst (Glas).
  const radRef = useRef<HTMLDivElement>(null)
  // Google Places-fotona svarar 403 så länge nyckeln nekas (kort 08208bd8).
  // Ett trasigt foto visar i stället kategorins platshållare.
  const [trasigaBilder, setTrasigaBilder] = useState<Set<string>>(() => new Set())

  // ── Hämta POIs från API ────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    // Hämtningen startades redan i UpptackLoader (se platsdata.ts).
    tagPlatssvar()
      .then(svar => {
        // API:t är öppet för alla, så 401-grenen ("Logga in för att se") är borta.
        if (!svar.ok) throw new Error(`HTTP ${svar.status}`)
        return svar.data as Poi[]
      })
      .then((data: Poi[]) => {
        if (cancelled) return
        // Filtrera bort POIs utan eller med korrupta koordinater.
        // Skandinavien ligger ungefär i 54-70°N och 5-25°E. (0,0) är öppet
        // hav söder om Ghana — vanlig "default-koordinat" från trasig data.
        const valid = (data ?? []).filter(p =>
          typeof p.latitude === 'number' &&
          typeof p.longitude === 'number' &&
          Number.isFinite(p.latitude) &&
          Number.isFinite(p.longitude) &&
          p.latitude > 54 && p.latitude < 70 &&
          p.longitude > 5 && p.longitude < 25 &&
          // Google Places-importen gav poster som "not the public sauna" och
          // "sandstrand" — beskrivningar, inte namn. Egennamn börjar med versal.
          /^[^a-zåäö]/.test((p.name ?? '').trim())
        )
        setPois(valid)
        setLoading(false)
      })
      .catch(err => {
        if (cancelled) return
        // Vänligt meddelande i stället för "HTTP 500". Listan öppnas till
        // halvskärm på mobil så att meddelandet syns och inte bara en tom karta.
        console.warn('[upptack] platser kunde inte hämtas', err)
        setError('Vi kunde inte hämta platserna just nu.')
        setSheetState(prev => (prev === 'min' ? 'half' : prev))
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  // ── Sökträffar: EN regel för lista, antal, pinnar och kartflytt ─────────
  // Namn och ö först. Bara om inget namn matchar faller vi tillbaka på
  // beskrivningen (t.ex. "pizza"). Då visar listan, siffran och kartan
  // alltid samma platser.
  const sokTraffar = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return null
    const iNamn = pois.filter(p => `${p.name ?? ''} ${p.island ?? ''}`.toLowerCase().includes(q))
    if (iNamn.length > 0) return new Set(iNamn)
    return new Set(pois.filter(p => `${p.name ?? ''} ${p.island ?? ''} ${p.description ?? ''}`.toLowerCase().includes(q)))
  }, [pois, query])

  // ── Filtrerad lista (region + kategori + sök + bounds) ──────────────────────────
  // Listan följer kartans bounds AUTOMATISKT — så fort användaren panorerar
  // eller zoomar uppdateras vad som visas i listan.
  const filteredPois = useMemo(() => {
    return pois.filter(p => {
      // Region-filter
      if (selectedRegion !== 'all') {
        if (upptackRegion(p) !== selectedRegion) return false
      }
      // Multi-select: tomt set = visa allt; annars måste platsens kategori finnas i set
      if (!isAllMode && !iValdaKat(p, activeCats)) return false
      if (sokTraffar && !sokTraffar.has(p)) return false
      // Utan karta finns ingen yta att panorera. Listan följer region, kategori
      // och sök, inte en kartvy som aldrig blir till.
      if (!utanWebgl && bounds) {
        if (
          p.latitude < bounds.swLat || p.latitude > bounds.neLat ||
          p.longitude < bounds.swLng || p.longitude > bounds.neLng
        ) return false
      }
      return true
    })
  }, [pois, selectedRegion, isAllMode, activeCats, sokTraffar, bounds, utanWebgl])

  // Listan i ordning efter avstånd till kartans mitt (2026-11-28). Förut kom
  // platserna i databasens ordning, så det första kortet kunde ligga i kanten
  // av kartan. Räknat i grader med longituden krympt för latituden; det räcker
  // för att ordna platser inom en vy.
  const listaPois = useMemo(() => {
    if (!mapCenter) return filteredPois
    const k = Math.cos((mapCenter.lat * Math.PI) / 180)
    const avst = (p: { latitude: number; longitude: number }) => {
      const dy = p.latitude - mapCenter.lat
      const dx = (p.longitude - mapCenter.lng) * k
      return dy * dy + dx * dx
    }
    return [...filteredPois].sort((a, b) => avst(a) - avst(b))
  }, [filteredPois, mapCenter])

  // Rubriken i listan: "Runt Värmdö" (Glas, 2026-12-16). Ortnamnet för kartans
  // mitt från Nominatim, samma källa som vädret använde. Svarar den inte, eller
  // ger inget namn, tas den vanligaste ön bland de tolv närmaste platserna.
  const [ortnamn, setOrtnamn] = useState<string | null>(null)
  const ortPunkt = vaderLas ?? mapCenter
  useEffect(() => {
    if (utanWebgl) return
    const ctrl = new AbortController()
    const id = setTimeout(() => {
      fetchPlaceName(ortPunkt.lat, ortPunkt.lng, ctrl.signal)
        .then(n => { if (!ctrl.signal.aborted) setOrtnamn(n ? snyggtOrtnamn(n) : null) })
        .catch(() => { if (!ctrl.signal.aborted) setOrtnamn(null) })
    }, 700)
    return () => { clearTimeout(id); ctrl.abort() }
  }, [ortPunkt.lat, ortPunkt.lng, utanWebgl])
  const narmasteO = useMemo(() => {
    const antal = new Map<string, number>()
    for (const p of listaPois.slice(0, 12)) if (p.island) antal.set(p.island, (antal.get(p.island) ?? 0) + 1)
    let bast: string | null = null
    for (const [o, n] of antal) if (!bast || n > (antal.get(bast) ?? 0)) bast = o
    return bast
  }, [listaPois])
  const omrade = ortnamn ?? narmasteO
  // Tre foton bredvid rubriken, från de närmaste platserna som har ett.
  const bildstack = useMemo(
    () => listaPois.filter(p => p.image_url && !trasigaBilder.has(p.id)).slice(0, 3),
    [listaPois, trasigaBilder],
  )

  // Antal POIs per kategori (för chip-labels) — räknas på pois som matchar
  // region + sök + bounds, oavsett vald kategori
  const categoryCounts = useMemo(() => {
    const counts: Record<'all' | Category, number> = {
      all: 0, krog: 0, butik: 0, hamn: 0, naturhamn: 0, brygga: 0, bastu: 0, bensin: 0, boende: 0, bad: 0, sevardhet: 0, annat: 0,
    }
    for (const p of pois) {
      // Region-filter
      if (selectedRegion !== 'all') {
        if (upptackRegion(p) !== selectedRegion) continue
      }
      if (sokTraffar && !sokTraffar.has(p)) continue
      if (!utanWebgl && bounds) {
        if (
          p.latitude < bounds.swLat || p.latitude > bounds.neLat ||
          p.longitude < bounds.swLng || p.longitude > bounds.neLng
        ) continue
      }
      counts.all++
      for (const k of platsKategorier(p)) counts[k]++
    }
    return counts
  }, [pois, selectedRegion, sokTraffar, bounds, utanWebgl])

  // ── URL-sync (debounced så vi inte spammar history) ────────────────────
  // Multi-select: ?typ=krog,hamn  (alfabetisk för deterministisk URL)
  // Region: ?region=stockholm
  const activeCatsKey = useMemo(() => Array.from(activeCats).sort().join(','), [activeCats])
  useEffect(() => {
    const id = setTimeout(() => {
      const params = new URLSearchParams()
      if (selectedRegion !== 'all') params.set('region', selectedRegion)
      if (activeCatsKey) params.set('typ', activeCatsKey)
      if (query.trim()) params.set('q', query.trim())
      const qs = params.toString()
      router.replace(qs ? `/upptack?${qs}` : '/upptack', { scroll: false })
    }, 250)
    return () => clearTimeout(id)
  }, [selectedRegion, activeCatsKey, query, router])

  // ── Region-byte: zoom kartan till regionens center ────────────────────
  useEffect(() => {
    selectedRegionRef.current = selectedRegion
    if (!mapRef.current) return
    const map = mapRef.current
    if (selectedRegion !== 'all') {
      const regionConfig = REGION_CONFIG[selectedRegion]
      const lat = regionConfig.center[0]
      const lng = regionConfig.center[1]
      if (kartanSitterKvar(map) && giltigtCentrum(lng, lat)) {
        map.flyTo({ center: [lng, lat], zoom: tillMaplibreZoom(regionConfig.zoom), duration: 800 })
      }
    } else if (kartanSitterKvar(map) && giltigtCentrum(INITIAL_CENTER[1], INITIAL_CENTER[0])) {
      // "Alla": flyg tillbaka till initial view
      map.flyTo({ center: [INITIAL_CENTER[1], INITIAL_CENTER[0]], zoom: tillMaplibreZoom(INITIAL_ZOOM), duration: 800 })
    }
  }, [selectedRegion])

  // ── Init MapLibre ──────────────────────────────────────────────────────
  // 2026-11-28 (omtaget av /upptack, steg 6): Leaflet med rasterbilder från
  // tile.openstreetmap.org är utbytt mot MapLibre med vektorkartor från
  // OpenFreeMap och Svallas egen kartstil (public/kartstil/svalla.json).
  useEffect(() => {
    if (!mapDivRef.current || mapRef.current) return
    let cancelled = false
    // revision 2026-10-02 (P1-3): räkna ut kartans synliga yta redan nu, innan
    // kartmotorn laddats, så att listan inte först visar alla kort.
    const startVy = startVyRef.current
    {
      const r = mapDivRef.current.getBoundingClientRect()
      const yta = kartytaFor(startVy.center, startVy.zoom, r.width, r.height)
      if (yta) setBounds(prev => prev ?? yta)
    }
    // Ingen WebGL: rita ingen karta. new Map kastar annars ett ohanterat fel.
    if (!webglFinns()) {
      setUtanWebgl(true)
      return
    }
    ;(async () => {
      let skapad: MLMap | null = null
      try {
      const maplibregl = await hamtaMaplibre()
      if (cancelled || !mapDivRef.current) return

      // Hann besökaren välja en annan region medan kartan laddades? Då sätts vyn här.
      const vy = vyFor(selectedRegionRef.current)
      const centerLng = vy.center[1]
      const centerLat = vy.center[0]
      if (!giltigtCentrum(centerLng, centerLat)) {
        setUtanWebgl(true)
        return
      }
      let map: MLMap
      try {
        map = new maplibregl.Map({
          container: mapDivRef.current,
          style: aktuellKartstil(),
          center: [centerLng, centerLat],
          zoom: tillMaplibreZoom(vy.zoom),
          maxZoom: tillMaplibreZoom(18),
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
          locale: { 'NavigationControl.ZoomIn': 'Zooma in', 'NavigationControl.ZoomOut': 'Zooma ut' },
        })
      } catch {
        if (!cancelled) setUtanWebgl(true)
        return
      }
      skapad = map
      bevakaKartfel(map, () => {
        if (cancelled) return
        try { map.remove() } catch { /* redan borta */ }
        if (mapRef.current === map) mapRef.current = null
        setKartaKlar(false)
        setUtanWebgl(true)
      })
      map.touchZoomRotate.disableRotation()
      map.keyboard.disableRotation()
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
      foljTema(map)
      // 'style.load' körs också efter temabyte (ny kartstil), då läggs lagren om.
      map.on('style.load', () => {
        lugnaKartfarger(map)
        if (!kartanSitterKvar(map) || map.getSource('sjomarken')) return
        // Sjömärken från mellannivå: på översikten tog de fokus från nålarna.
        map.addSource('sjomarken', { type: 'raster', tiles: [SEAMARK_TILE], tileSize: 256, maxzoom: 18 })
        map.addLayer({ id: 'sjomarken', type: 'raster', source: 'sjomarken', minzoom: 10, paint: { 'raster-opacity': 0.6 } })
        map.addSource('gps-noggrannhet', { type: 'geojson', data: gpsDataRef.current })
        map.addLayer({ id: 'gps-noggrannhet', type: 'fill', source: 'gps-noggrannhet', paint: { 'fill-color': '#3b82f6', 'fill-opacity': 0.08, 'fill-outline-color': 'rgba(59,130,246,0.35)' } })
      })

      // Bounds tracking
      // Glas (2026-12-16): kartan går in under sök, kategorier och (på dator)
      // listpanelen. "N platser i denna vy", listans ordning, rubriken och vädret
      // räknas på den del av kartan som syns, inte på det som ligger bakom glaset.
      const updateBounds = () => {
        const behallare = map.getContainer()
        const w = behallare.clientWidth
        const h = behallare.clientHeight
        const ram = behallare.getBoundingClientRect()
        const topp = Math.max(0, Math.min(h - 40, (toppRef.current?.getBoundingClientRect().bottom ?? ram.top) - ram.top))
        let vanster = 0
        const lista = listScrollRef.current
        if (lista && !window.matchMedia('(max-width: 900px)').matches && !lista.closest('.list-collapsed')) {
          vanster = Math.max(0, Math.min(w - 40, lista.getBoundingClientRect().right - ram.left))
        }
        // Det som ligger under den halvöppna gardinen räknas inte (kartans luft nertill).
        const nere = map.getPadding?.().bottom ?? 0
        const synligH = Math.max(topp + 40, h - nere)
        const nv = map.unproject([vanster, topp])
        const so = map.unproject([w, synligH])
        setBounds({ swLat: so.lat, swLng: nv.lng, neLat: nv.lat, neLng: so.lng })
        const c = map.unproject([(vanster + w) / 2, (topp + synligH) / 2])
        setMapCenter({ lat: c.lat, lng: c.lng })
      }
      map.on('moveend', () => { updateBounds(); ritaRef.current() })
      map.on('resize', () => updateBounds())
      map.on('movestart', () => {
        if (autoFlyttRef.current) return
        anvandarFlyttatRef.current = true
        if (vaderLasRef.current) setVaderLas(null)
      })
      map.on('moveend', () => { autoFlyttRef.current = false })
      updateBounds()

      // Tryck på tom karta stänger platskortet i nederkanten.
      map.on('click', (e) => {
        const mal = e.originalEvent?.target as HTMLElement | null
        if (mal?.closest?.('.svalla-pin, .svalla-cluster')) return
        oppnaKortRef.current(null)
      })
      mapRef.current = map
      setKartaKlar(true)

      // Containern kan sakna storlek vid montering (mobilens lista visas först).
      const retries = [50, 200, 500, 1000]
      retries.forEach(ms => {
        setTimeout(() => {
          const karta = mapRef.current
          if (!kartanSitterKvar(karta)) return
          try { karta.resize() } catch { /* kartan borta */ }
        }, ms)
      })
      } catch {
        try { skapad?.remove() } catch { /* redan borta */ }
        if (mapRef.current === skapad) mapRef.current = null
        if (!cancelled) setUtanWebgl(true)
      }
    })()
    const markersMap = markersRef.current
    return () => {
      cancelled = true
      mapRef.current?.remove()
      mapRef.current = null
      klusterRef.current = null
      markersMap.clear()
      setKartaKlar(false)
    }
  }, [])

  // ── Rita nålar och kluster för det som syns ────────────────────────────
  // Klustringen räknas i Leaflet-skala med samma radier som förut och släpps
  // från zoomnivå 13 (Leaflet), så att besökaren ser samma sak som tidigare.
  const ritaNalar = useCallback(async () => {
    const map = mapRef.current
    const index = klusterRef.current
    if (!map || !index) return
    const maplibregl = await hamtaMaplibre()
    const b = map.getBounds()
    const z = Math.round(tillLeafletZoom(map.getZoom()))
    const delar = index.getClusters([b.getWest() - 0.2, b.getSouth() - 0.1, b.getEast() + 0.2, b.getNorth() + 0.1], Math.min(Math.max(z, 0), 20))
    const kvar = new Set<string>()
    for (const d of delar) {
      const [lng, lat] = d.geometry.coordinates as [number, number]
      if (!giltigtCentrum(lng, lat)) continue
      const props = d.properties as { cluster?: boolean; cluster_id?: number; point_count?: number; id?: string }
      if (props.cluster && props.cluster_id !== undefined) {
        const nyckel = `k${props.cluster_id}-${z}`
        kvar.add(nyckel)
        if (markersRef.current.has(nyckel)) continue
        const n = props.point_count ?? 0
        const rakning = d.properties as unknown as Record<string, number>
        const kategorier = (Object.keys(rakning).filter(k => k.startsWith('k_')) as string[])
          .sort((x, y) => (rakning[y] ?? 0) - (rakning[x] ?? 0))
          .map(k => k.slice(2) as Category)
          .filter(k => k in CATEGORY_META)
        const el = document.createElement('button')
        el.type = 'button'
        el.className = 'svalla-cluster'
        const namn = kategorier.slice(0, 3).map(k => CATEGORY_META[k].label.toLowerCase())
        const lista = namn.length > 1 ? `${namn.slice(0, -1).join(', ')} och ${namn[namn.length - 1]}` : (namn[0] ?? 'platser')
        el.setAttribute('aria-label', `Grupp med ${lista}, ${n} platser. Zooma in`)
        el.innerHTML = klusterHtml(kategorier.length ? kategorier : ['annat'], n)
        const klusterId = props.cluster_id
        el.addEventListener('click', (e) => {
          e.stopPropagation()
          const zIn = index.getClusterExpansionZoom(klusterId)
          if (!kartanSitterKvar(map) || !giltigtCentrum(lng, lat)) return
          map.easeTo({ center: [lng, lat], zoom: tillMaplibreZoom(Math.min(zIn, 13)), duration: 500 })
        })
        const marker = new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).addTo(map)
        markersRef.current.set(nyckel, { marker, el })
      } else if (props.id) {
        const p = synligaRef.current.get(props.id)
        if (!p) continue
        kvar.add(p.id)
        if (markersRef.current.has(p.id)) continue
        const cat = categorize(p)
        const aktiv = hoveredIdRef.current === p.id
        const el = document.createElement('div')
        el.className = aktiv ? 'svalla-pin svalla-pin-active' : 'svalla-pin'
        // Båda lägena ritas direkt och växlas med en klass. Byttes innehållet vid
        // klick försvann klickmålet innan kartan hann öppna popupen.
        el.innerHTML = `<div class="nal-vanlig">${pinHtml(cat, false)}</div><div class="nal-aktiv">${pinHtml(cat, true)}</div>`
        el.setAttribute('role', 'button')
        el.setAttribute('tabindex', '0')
        el.setAttribute('aria-label', `${p.name}, ${CATEGORY_META[cat].label}`)
        // Platskortet på kartan (2026-12-14, Tom: "ser inte alls premium ut").
        // Bild överst när platsen har en, kategori i nålens färg, hela knappen
        // som tryckyta. focusAfterOpen: false tar bort fokusramen som MapLibre
        // annars lägger på länken vid tryck; tangentbord får ramen via :focus-visible.
        const bild = p.image_url || null
        const popup: MLPopup = new maplibregl.Popup({ offset: POPUP_FORSKJUTNING, closeButton: true, maxWidth: '264px', focusAfterOpen: false, className: 'svalla-kort' }).setHTML(`
          ${bild ? `<div class="sk-bild"><img src="${escapeHtml(bild)}" alt="" loading="lazy" onerror="this.parentNode.remove()"></div>` : ''}
          <div class="sk-text">
            <div class="sk-kat"><span class="sk-prick" style="background:${CATEGORY_META[cat].color}"></span>${CATEGORY_META[cat].label}${p.island ? ' &middot; ' + escapeHtml(p.island) : ''}</div>
            <div class="sk-namn">${escapeHtml(p.name)}</div>
            ${p.slug ? `<a class="sk-knapp" href="/upptack/${p.slug}">Visa platsen</a>` : ''}
          </div>
        `)
        // Kortet är högre med bild. Hamnar det under filterraden flyttas kartan ned så hela kortet syns.
        popup.on('open', () => {
          try {
            const r = popup.getElement()?.getBoundingClientRect()
            const m = map.getContainer().getBoundingClientRect()
            if (r && r.top < m.top + 64) map.panBy([0, r.top - m.top - 64], { duration: 300 })
          } catch { /* kartan borta */ }
        })
        // Mobil: kortet i nederkanten i stället för rutan över kartan.
        const kortINederkant = window.matchMedia('(max-width: 900px)').matches
        const marker = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, 1] })
          .setLngLat([p.longitude, p.latitude])
        if (!kortINederkant) marker.setPopup(popup)
        marker.addTo(map)
        const klick = (e?: Event) => {
          if (kortINederkant) { e?.stopPropagation(); oppnaKortRef.current(p.id) }
          setHoveredId(p.id)
          const kort = document.getElementById(`upptack-card-${p.id}`)
          const lista = radRef.current
          if (kort && lista) {
            // Skrolla bara listan, inte sidan runt om.
            const top = kort.getBoundingClientRect().top - lista.getBoundingClientRect().top + lista.scrollTop
            lista.scrollTo({ top: top - lista.clientHeight / 2 + kort.clientHeight / 2, behavior: 'smooth' })
          }
        }
        el.addEventListener('click', klick)
        // Enter och mellanslag öppnar popupen via MapLibre; här skrollas listan.
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') klick()
        })
        markersRef.current.set(p.id, { marker, el, poi: p })
      }
    }
    for (const [nyckel, m] of markersRef.current) {
      if (!kvar.has(nyckel)) { m.marker.remove(); markersRef.current.delete(nyckel) }
    }
  }, [])
  ritaRef.current = () => { void ritaNalar() }

  // Höjden kortet tar längst ned; kartan förskjuts så att nålen syns ovanför.
  const KORT_HOJD = 132
  const visaPaKartan = useCallback((p: Poi, bara_om_dold: boolean) => {
    const map = mapRef.current
    if (!kartanSitterKvar(map) || !giltigtCentrum(p.longitude, p.latitude)) return
    if (bara_om_dold) {
      const pt = map.project([p.longitude, p.latitude])
      const h = map.getContainer().clientHeight
      const w = map.getContainer().clientWidth
      // Även i sidled: en nål i kanten syntes bara till hälften bredvid kortet.
      const topp = toppRef.current?.getBoundingClientRect().height ?? 56
      if (pt.y < h - KORT_HOJD - 48 && pt.y > topp + 16 && pt.x > 28 && pt.x < w - 28) return
    }
    map.easeTo({ center: [p.longitude, p.latitude], offset: [0, -KORT_HOJD / 2], duration: 450 })
  }, [])
  oppnaKortRef.current = (id) => {
    if (!id) { setKortLista([]); setAktivKortId(null); return }
    const a = pois.find(q => q.id === id)
    if (!a) return
    const k = Math.cos((a.latitude * Math.PI) / 180)
    const avst = (q: Poi) => { const dy = q.latitude - a.latitude; const dx = (q.longitude - a.longitude) * k; return dy * dy + dx * dx }
    const ovriga = filteredPois.filter(q => q.id !== a.id).sort((x, y) => avst(x) - avst(y)).slice(0, 19)
    setKortLista([a, ...ovriga])
    setAktivKortId(a.id)
    setHoveredId(a.id)
    requestAnimationFrame(() => kortradRef.current?.scrollTo({ left: 0 }))
    visaPaKartan(a, true)
  }
  const kortSvept = () => {
    if (kortSvepRef.current) window.clearTimeout(kortSvepRef.current)
    kortSvepRef.current = window.setTimeout(() => {
      const rad = kortradRef.current
      if (!rad) return
      const mitt = rad.scrollLeft + rad.clientWidth / 2
      let bast: { id: string; d: number } | null = null
      for (const el of Array.from(rad.children) as HTMLElement[]) {
        const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mitt)
        if (!bast || d < bast.d) bast = { id: el.dataset.id ?? '', d }
      }
      if (!bast || bast.id === aktivKortId) return
      const p = kortLista.find(q => q.id === bast!.id)
      if (!p) return
      setAktivKortId(p.id)
      setHoveredId(p.id)
      visaPaKartan(p, false)
    }, 120)
  }
  useEffect(() => {
    const p = aktivKortId ? kortLista.find(q => q.id === aktivKortId) : undefined
    const map = mapRef.current
    if (!p || !kartanSitterKvar(map) || !giltigtCentrum(p.longitude, p.latitude)) {
      valdMarkorRef.current?.remove()
      valdMarkorRef.current = null
      return
    }
    let avbruten = false
    void hamtaMaplibre().then((maplibregl) => {
      if (avbruten || !kartanSitterKvar(map)) return
      valdMarkorRef.current?.remove()
      const el = document.createElement('div')
      el.className = 'svalla-vald'
      el.setAttribute('aria-hidden', 'true')
      el.innerHTML = `<span class="svalla-vald-ring"></span>${pinHtml(categorize(p), true)}`
      valdMarkorRef.current = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, 1] })
        .setLngLat([p.longitude, p.latitude])
        .addTo(map)
    })
    return () => { avbruten = true }
  }, [aktivKortId, kortLista])
  useEffect(() => () => { valdMarkorRef.current?.remove() }, [])
  // "Tipsa oss" låg över kortets knapp (förhandsvisning 2026-12-14); den göms medan kortet visas.
  useEffect(() => {
    document.body.classList.toggle('upx-kort-oppet', kortLista.length > 0)
    return () => document.body.classList.remove('upx-kort-oppet')
  }, [kortLista.length])
  useEffect(() => {
    if (!kortLista.length) return
    const tangent = (e: KeyboardEvent) => { if (e.key === 'Escape') oppnaKortRef.current(null) }
    window.addEventListener('keydown', tangent)
    return () => window.removeEventListener('keydown', tangent)
  }, [kortLista.length])

  // ── Uppdatera markörer när data eller filter ändras ────────────────────
  useEffect(() => {
    if (!mapRef.current) return
    // Markörer på kartan följer ENDAST kategori + sök (inte bounds), så att
    // nålar i intilliggande områden syns när man panorerar.
    const visiblePois = pois.filter(p => {
      if (!isAllMode && !iValdaKat(p, activeCats)) return false
      if (sokTraffar && !sokTraffar.has(p)) return false
      return true
    })
    const index = new Supercluster<{ id: string; kat: Category }, Record<string, number>>({
      // Leaflet-klustrets radier var 55/35/25/18 px beroende på zoom, räknat på
      // 256 px rutor. extent 256 gör att radien räknas i samma pixlar.
      radius: 42,
      extent: 256,
      maxZoom: 12,
      // Varje grupp räknar sina kategorier (platta nycklar, så att kopiorna
      // supercluster gör inte delar objekt). Gruppen ritas med de vanligaste.
      map: (pr) => ({ [`k_${pr.kat}`]: 1 }),
      reduce: (acc, pr) => { for (const k in pr) acc[k] = (acc[k] ?? 0) + (pr[k] ?? 0) },
    })
    index.load(visiblePois.filter(p => giltigtCentrum(p.longitude, p.latitude)).map(p => ({
      type: 'Feature' as const,
      properties: { id: p.id, kat: categorize(p) },
      geometry: { type: 'Point' as const, coordinates: [p.longitude, p.latitude] },
    })))
    klusterRef.current = index
    synligaRef.current = new Map(visiblePois.map(p => [p.id, p]))
    for (const m of markersRef.current.values()) m.marker.remove()
    markersRef.current.clear()
    void ritaNalar()
  }, [pois, isAllMode, activeCats, sokTraffar, kartaKlar, ritaNalar])

  // ── Sök: visa ALLA träffar på kartan ───────────────────────────────────
  // Varje ny sökning (eller nytt kategorival under en sökning) zoomar kartan
  // så att alla träffar syns. Annars visar t.ex. "bastu" bara de 1–2 bastur
  // som råkar ligga i vyn, fast Svalla har fler. Bara när sökningen ändras,
  // aldrig när användaren själv panorerar efteråt.
  const senastZoomadRef = useRef<string>('')
  const senastSokRef = useRef<string>('')
  // Vädret under en sökning: ligger träffarna samlat (en ö, en ort) visas
  // vädret där. Annars står det kvar på platsen före sökningen. Släpps när
  // sökningen rensas. Körs om när platserna laddats, så att en direktlänk som
  // /upptack?q=Utö inte fastnar på startvyns väder.
  useEffect(() => {
    if (!sokTraffar) { if (vaderLasRef.current) setVaderLas(null); return }
    const traffar = pois.filter(p => sokTraffar.has(p) && (isAllMode || iValdaKat(p, activeCats)))
    const samlad = samladVaderpunkt(traffar)
    if (samlad) { setVaderLas(samlad); return }
    if (!vaderLasRef.current) setVaderLas(mapCenterRef.current)
  }, [sokTraffar, pois, isAllMode, activeCats])
  useEffect(() => {
    if (!sokTraffar) { senastZoomadRef.current = ''; senastSokRef.current = ''; return }
    if (!kartaKlar) return
    let avbruten = false
    const id = setTimeout(async () => {
      await listanStilla(listScrollRef.current)
      const map = mapRef.current
      if (avbruten || !kartanSitterKvar(map)) return
      // Samma träffar som listan och pinnarna (sokTraffar), inom valda kategorier.
      const traffar = pois.filter(p => sokTraffar.has(p) && (isAllMode || iValdaKat(p, activeCats)) && giltigtCentrum(p.longitude, p.latitude))
      if (traffar.length === 0) return
      // Mobil: listan ligger ovanpå kartans nedre del. Helskärmslistan döljer
      // kartan, så där zoomar vi inte (det görs när listan fälls ned igen).
      const mobil = typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches
      if (mobil && sheetState === 'full') return
      const sokNyckel = `${query.trim().toLowerCase()}|${isAllMode ? 'alla' : [...activeCats].sort().join(',')}|${traffar.length}`
      const nyckel = `${sokNyckel}|${mobil ? sheetState : 'dator'}`
      if (senastZoomadRef.current === nyckel) return
      const nySokning = senastSokRef.current !== sokNyckel
      if (nySokning) {
        anvandarFlyttatRef.current = false
      } else if (anvandarFlyttatRef.current) {
        // Bara listans läge ändrades, och du har själv flyttat kartan: stå kvar.
        return
      }
      senastZoomadRef.current = nyckel
      senastSokRef.current = sokNyckel
      // Hur mycket av kartans nederkant listan täcker, så att träffarna hamnar
      // i den synliga delen ovanför listan och inte under den.
      let tacktNere = 0
      const behallare = map.getContainer()
      if (mobil && behallare) {
        const lista = behallare.closest('.upx-split')?.querySelector('.upx-list')
        if (lista) {
          tacktNere = Math.max(0, behallare.getBoundingClientRect().bottom - lista.getBoundingClientRect().top)
        }
        // Kartans egen luft nertill räknas redan in av fitBounds.
        tacktNere = Math.max(0, tacktNere - (map.getPadding?.().bottom ?? 0))
      }
      const maplibregl = await hamtaMaplibre()
      const ram = new maplibregl.LngLatBounds()
      for (const p of traffar) ram.extend([p.longitude, p.latitude])
      if (!kartanSitterKvar(map)) return
      autoFlyttRef.current = true
      // 2026-12-23: sökfältet och kategorierna täcker kartans överkant och listan dess vänsterkant på dator.
      // Utan dem hamnade träffarna bakom glaset, och listan sa "0 platser" (sökning på Sandhamn i mobilen).
      const kartram = map.getContainer().getBoundingClientRect()
      const tacktUppe = Math.max(0, (toppRef.current?.getBoundingClientRect().bottom ?? kartram.top) - kartram.top)
      const listram = window.matchMedia('(max-width: 900px)').matches ? null : listScrollRef.current
      const tacktVanster = listram && !listram.closest('.list-collapsed') ? Math.max(0, listram.getBoundingClientRect().right - kartram.left) : 0
      // På en låg skärm får marginalerna inte äta upp hela kartan, då flyttar MapLibre den inte alls.
      const luft = Math.max(8, Math.min(48, (kartram.height - tacktUppe - tacktNere - (map.getPadding?.().bottom ?? 0)) / 4))
      map.fitBounds(ram, { padding: { top: luft + tacktUppe, left: 48 + tacktVanster, right: 48, bottom: luft + tacktNere }, maxZoom: tillMaplibreZoom(13), duration: 600 })
      // Om kartan redan stod rätt kommer ingen moveend; släpp flaggan ändå.
      setTimeout(() => { autoFlyttRef.current = false }, 1200)
    }, 450)
    return () => { avbruten = true; clearTimeout(id) }
  }, [sokTraffar, pois, isAllMode, activeCats, kartaKlar, query, sheetState])

  // ── Hover-state: byt nålens utseende för aktiv plats ──────────────────
  const lastHoveredRef = useRef<string | null>(null)
  useEffect(() => {
    hoveredIdRef.current = hoveredId
    const satt = (id: string | null, aktiv: boolean) => {
      if (!id) return
      const m = markersRef.current.get(id)
      if (!m?.poi) return
      // classList, inte className: MapLibre har egna klasser på elementet som styr placeringen.
      m.el.classList.toggle('svalla-pin-active', aktiv)
      m.el.style.zIndex = aktiv ? '10' : ''
    }
    const prev = lastHoveredRef.current
    if (prev && prev !== hoveredId) satt(prev, false)
    satt(hoveredId, true)
    lastHoveredRef.current = hoveredId
  }, [hoveredId])

  // ── Mobile tab-byte: vid switch till "map" måste Leaflet få veta att
  // dess container nu har storlek (var display:none innan). Annars
  // renderas pinnar på fel position eller kartan blir helt grå.
  const switchMobileTab = useCallback((tab: 'list' | 'map') => {
    setMobileTab(tab)
    if (tab === 'map') {
      // Vänta en tick så DOM hunnit uppdateras
      setTimeout(() => {
        const karta = mapRef.current
        if (kartanSitterKvar(karta)) {
          try { karta.resize() } catch { /* kartan borta */ }
        }
      }, 50)
    }
  }, [])

  // ── GPS: "Visa min plats" — centrera + blå punkt med noggrannhetscirkel ─
  const handleGps = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return
    if (gpsState === 'denied') return
    const map = mapRef.current
    if (!kartanSitterKvar(map)) return

    setGpsState('loading')
    const maplibregl = await hamtaMaplibre()

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords
        noteraPosition(lat, lng)
        if (!kartanSitterKvar(map) || !giltigtCentrum(lng, lat)) {
          setGpsState('idle')
          return
        }
        gpsMarkerRef.current?.remove()
        const kalla = map.getSource('gps-noggrannhet') as { setData?: (d: unknown) => void } | undefined
        gpsDataRef.current = {
          type: 'FeatureCollection',
          features: accuracy && accuracy < 2000
            ? [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [cirkelRing(lat, lng, accuracy)] } }]
            : [],
        }
        kalla?.setData?.(gpsDataRef.current)
        const prick = document.createElement('div')
        prick.style.cssText = 'width:14px;height:14px;border-radius:50%;background:#3b82f6;border:2.5px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.15)'
        prick.setAttribute('aria-hidden', 'true')
        gpsMarkerRef.current = new maplibregl.Marker({ element: prick }).setLngLat([lng, lat]).addTo(map)

        const z = tillLeafletZoom(map.getZoom())
        map.flyTo({ center: [lng, lat], zoom: tillMaplibreZoom(Math.max(z, 13)), duration: 900 })
        setGpsState('active')
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) setGpsState('denied')
        else setGpsState('idle')
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 }
    )
  }, [gpsState])

  // ── Toggle sidobar (desktop) — kartan behöver räkna om sin storlek ─────
  const toggleList = useCallback(() => {
    setListCollapsed(prev => {
      const next = !prev
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('upx-list-collapsed', next ? '1' : '0')
      }
      // Vänta tills CSS-transition börjat så kartan räknar om containern
      setTimeout(() => {
        const karta = mapRef.current
        if (kartanSitterKvar(karta)) {
          try { karta.resize() } catch { /* kartan borta */ }
        }
      }, 280) // matchar grid-transition-duration
      return next
    })
  }, [])

  // ── Klick på listrad → fly till plats ──────────────────────────────────
  const flyTo = useCallback(async (poi: Poi) => {
    const map = mapRef.current
    // Ingen karta att flyga till: kortet öppnar platsen.
    if (utanWebgl) {
      if (poi.slug) {
        // Pilen "‹ Utforska" på platssidan tar en tillbaka hit (Tom 2026-12-14).
        minnsRutten(`/upptack/${poi.slug}`)
        router.push(`/upptack/${poi.slug}`)
      }
      return
    }
    if (!kartanSitterKvar(map) || !giltigtCentrum(poi.longitude, poi.latitude)) return
    map.flyTo({ center: [poi.longitude, poi.latitude], zoom: tillMaplibreZoom(15), duration: 800 })
    setHoveredId(poi.id)
    // Öppna popup efter flygturen, när nålen ritats ur sitt kluster
    setTimeout(() => {
      const m = markersRef.current.get(poi.id)
      if (m && !m.marker.getPopup()?.isOpen()) m.marker.togglePopup()
    }, 900)
  }, [utanWebgl, router])

  // 2026-11-23 (menyförslaget): toppraden och upx-header mäts, så att kartans och
  // listans höjd på mobil räknas från den verkliga höjden. Förut stod en gissning
  // (130 px) som reserv, och variabeln sattes aldrig.
  const shellRef = useRef<HTMLDivElement>(null)
  const toppRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const shell = shellRef.current, topp = toppRef.current
    if (!shell || !topp || typeof ResizeObserver === 'undefined') return
    const satt = () => shell.style.setProperty('--upx-header-h', `${Math.round(topp.getBoundingClientRect().height)}px`)
    satt()
    const ro = new ResizeObserver(satt)
    ro.observe(topp)
    return () => ro.disconnect()
  }, [])

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    <div className="upx-shell" ref={shellRef}>
      <div ref={toppRef} className="upx-topp">
      {/* Glas (2026-12-16, Toms val A av tre förslag): sök, kategorier och region
          flyter i frostat glas ovanpå kartan, som kartan går kant i kant under.
          Samma funktioner som förut: sök filtrerar kartan och listan, kategorierna
          väljs flera åt gången med antal i filtret, regionerna utan platser göms. */}
      <header className="upx-header">
        <div className="upx-search">
          <svg className="upx-sok-ikon" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input
            type="search"
            enterKeyHint="search"
            placeholder="Sök plats, ö eller hamn"
            aria-label="Sök plats, ö eller hamn på kartan"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="upx-clear"
              onMouseDown={e => e.preventDefault()}
              onClick={() => setQuery('')}
              aria-label="Rensa sökningen"
            >×</button>
          )}
          <FilterDropdown
            chips={FILTER_CHIPS}
            counts={categoryCounts}
            activeIds={activeCats}
            onToggle={toggleCat}
            onClear={clearCats}
            ikonHtml={(k) => `<span style="background:${CATEGORY_META[k].color}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${CATEGORY_ICONS[k]}</svg></span>`}
          />
        </div>

        <div className="upx-chipsrad" ref={regionRef}>
          <div className="upx-chips">
            <button
              type="button"
              className={`upx-chip upx-chip-region ${selectedRegion !== 'all' ? 'vald' : ''}`}
              aria-haspopup="listbox"
              aria-expanded={regionOppen}
              onClick={() => setRegionOppen(o => !o)}
            >
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              {selectedRegion === 'all' ? 'Alla regioner' : REGION_CONFIG[selectedRegion].label}
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: regionOppen ? 'rotate(180deg)' : undefined, transition: 'transform 160ms ease' }}><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <span className="upx-chip-skilje" aria-hidden="true" />
            {FILTER_CHIPS.filter((c): c is { id: Category; label: string } => c.id !== 'all').map(c => {
              const vald = activeCats.has(c.id)
              const farg = CATEGORY_META[c.id].color
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`upx-chip ${vald ? 'vald' : ''}`}
                  style={vald ? { background: farg, borderColor: farg } : undefined}
                  aria-pressed={vald}
                  onClick={() => toggleCat(c.id)}
                >
                  <span
                    className="upx-chip-ikon"
                    style={{ background: vald ? 'rgba(255,255,255,0.22)' : farg }}
                    dangerouslySetInnerHTML={{ __html: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${CATEGORY_ICONS[c.id]}</svg>` }}
                  />
                  {c.label}
                </button>
              )
            })}
          </div>
          {regionOppen && (
            <div className="upx-regionmeny" role="listbox" aria-label="Region">
              <button
                type="button"
                role="option"
                aria-selected={selectedRegion === 'all'}
                className={selectedRegion === 'all' ? 'vald' : ''}
                onClick={() => {
                  setSelectedRegion('all')
                  setRegionOppen(false)
                  track('filter_changed', { surface: 'upptack', filter: 'region', value: 'all' })
                }}
              >Alla regioner</button>
              {(Object.entries(REGION_CONFIG) as Array<[RegionKey, typeof REGION_CONFIG['stockholm']]>).map(([key, config]) => {
                const count = pois.filter(p => upptackRegion(p) === key).length
                // En region utan platser leder till en tom karta. Visa den inte
                // förrän regionen har innehåll (kort 08208bd8).
                if (count === 0 && selectedRegion !== key) return null
                return (
                  <button
                    key={key}
                    type="button"
                    role="option"
                    aria-selected={selectedRegion === key}
                    className={selectedRegion === key ? 'vald' : ''}
                    onClick={() => {
                      setSelectedRegion(key)
                      setRegionOppen(false)
                      track('filter_changed', { surface: 'upptack', filter: 'region', value: key })
                    }}
                  >
                    <span>{config.label}</span>
                    <span className="upx-regionmeny-antal">{count}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Vägen till sajtens söksida, med sökordet med sig. */}
        {query.trim() && (
          <Link href={`/sok?q=${encodeURIComponent(query.trim())}`} className="upx-sok-hela">
            Sök efter ”{query.trim()}” på hela Svalla →
          </Link>
        )}
      </header>
      </div>

      {/* Mobile-tabs */}
      <div className="upx-mob-tabs">
        <button
          type="button"
          className={`upx-mob-tab ${mobileTab === 'list' ? 'active' : ''}`}
          onClick={() => switchMobileTab('list')}
        >Lista <span className="upx-count">{filteredPois.length}</span></button>
        <button
          type="button"
          className={`upx-mob-tab ${mobileTab === 'map' ? 'active' : ''}`}
          onClick={() => switchMobileTab('map')}
        >Karta</button>
      </div>

      {/* Split-layout */}
      <div className={`upx-split ${listCollapsed ? 'list-collapsed' : ''} sheet-${sheetState}${kortLista.length ? ' har-kort' : ''}`}>
        {/* Lista */}
        <aside
          className={`upx-list ${mobileTab === 'list' ? 'mob-show' : 'mob-hide'}`}
          ref={listScrollRef}
        >
          {/* Mobile bottom-sheet drag-handle. Klick cyclar genom snap-points. */}
          <button
            type="button"
            className="upx-sheet-handle"
            onClick={() => { if (!ignoreraKlickRef.current) cycleSheet() }}
            {...gardinDra}
            aria-label={`Lista (${sheetState === 'min' ? 'minimerad: visa mer' : sheetState === 'half' ? 'halvskärm: visa mer' : 'helskärm: minimera'})`}
          >
            <span className="upx-sheet-grip" aria-hidden />
          </button>

          {/* Gardinens rubrik (Glas): var på kartan du är och hur många platser som
              syns. Ett tryck öppnar gardinen på mobil, som handtaget. */}
          <div
            className="upx-list-meta"
            {...gardinDra}
            onClick={(e) => {
              if (ignoreraKlickRef.current) return
              if ((e.target as HTMLElement).closest('.upx-list-toggle')) return
              if (window.matchMedia('(max-width: 900px)').matches) cycleSheet()
            }}
          >
            {bildstack.length > 0 && !loading && !error && (
              <span className="upx-bildstack" aria-hidden="true">
                {bildstack.map(p => (
                  <Image
                    key={p.id}
                    src={p.image_url as string}
                    alt=""
                    width={40}
                    height={40}
                    sizes="40px"
                    onError={() => setTrasigaBilder(prev => new Set(prev).add(p.id))}
                    unoptimized={(p.image_url as string).startsWith('/api/places/photo/')}
                  />
                ))}
              </span>
            )}
            <span className="upx-list-titel">
              <h2 className="upx-list-rubrik">
                {query.trim() ? `”${query.trim()}”` : utanWebgl || !omrade ? 'Utforska' : `Runt ${omrade}`}
              </h2>
              <span className="upx-list-count">
                {loading ? 'Hämtar platser…' : error ? 'Inga platser hämtade' : utanWebgl ? `${filteredPois.length} platser` : <>{filteredPois.length} platser<span className="upx-list-vy"> i denna vy</span></>}
              </span>
            </span>
            <button
              type="button"
              className="upx-list-toggle"
              onClick={toggleList}
              aria-label="Göm listan"
              title="Göm listan"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m15 18-6-6 6-6"/>
              </svg>
            </button>
          </div>

          <div className="upx-rader" ref={radRef}>
          {loading && (
            <div className="upx-skeletons">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="upx-skeleton" />
              ))}
            </div>
          )}

          {error && (
            <div className="upx-empty">
              <p>{error}</p>
              <button type="button" className="upx-empty-cta" onClick={() => window.location.reload()}>
                Försök igen
              </button>
            </div>
          )}

          {!loading && !error && filteredPois.length === 0 && (
            <div className="upx-empty">
              {sokTraffar && sokTraffar.size === 0 ? (
                <>
                  <p>Ingen plats på kartan matchar ”{query.trim()}”.</p>
                  {/* Mobil har redan raden under sökrutan, så knappen visas bara på dator. */}
                  <Link href={`/sok?q=${encodeURIComponent(query.trim())}`} className="upx-empty-cta upx-empty-cta-dator">
                    Sök på hela Svalla
                  </Link>
                </>
              ) : (
                <p>{utanWebgl ? 'Inga platser med det här urvalet.' : 'Inga platser här. Panorera kartan eller justera filtret.'}</p>
              )}
            </div>
          )}

          {!loading && !error && listaPois.map(p => {
            const cat = categorize(p)
            const meta = CATEGORY_META[cat]
            return (
              <button
                key={p.id}
                id={`upptack-card-${p.id}`}
                type="button"
                onClick={() => flyTo(p)}
                onMouseEnter={() => setHoveredId(p.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`upx-card ${hoveredId === p.id ? 'hovered' : ''}`}
              >
                <div className="upx-card-img">
                  {p.image_url && !trasigaBilder.has(p.id) ? (
                    <Image
                      onError={() => setTrasigaBilder(prev => new Set(prev).add(p.id))}
                      src={p.image_url}
                      alt={p.name}
                      fill
                      sizes="120px"
                      style={{ objectFit: 'cover' }}
                      unoptimized={p.image_url.startsWith('/api/places/photo/')}
                    />
                  ) : (
                    <div
                      className="upx-card-placeholder"
                      style={{ background: meta.color }}
                      dangerouslySetInnerHTML={{
                        __html: `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${CATEGORY_ICONS[cat]}</svg>`,
                      }}
                    />
                  )}
                </div>
                <div className="upx-card-body">
                  <div className="upx-card-title">{p.name}</div>
                  <div className="upx-card-meta">
                    <span className="upx-card-cat" style={{ color: meta.color }}>{meta.label}</span>
                    {p.island && <span className="upx-card-island">· {p.island}</span>}
                    {p.endast_medlemmar && <span className="upx-card-medlem">Endast medlemmar</span>}
                  </div>
                  {p.tider ? <Oppettid p={p} /> : p.description && (
                    <div className="upx-card-desc">{p.description.slice(0, 80)}{p.description.length > 80 ? '…' : ''}</div>
                  )}
                </div>
              </button>
            )
          })}
          </div>
        </aside>

        {/* Karta */}
        <div className={`upx-map-wrap ${mobileTab === 'map' ? 'mob-show' : 'mob-hide'}`}>
          <div ref={mapDivRef} className="upx-map" />
          {kortLista.length > 0 && (
            <div className="upx-kortyta" role="region" aria-label="Platser på kartan">
              <div className="upx-kortrad" ref={kortradRef} onScroll={kortSvept}>
                {kortLista.map(p => {
                  const cat = categorize(p)
                  const meta = CATEGORY_META[cat]
                  return (
                    <article key={p.id} data-id={p.id} className={`upx-pk ${aktivKortId === p.id ? 'aktiv' : ''}`}>
                      <div className="upx-pk-bild">
                        {p.image_url && !trasigaBilder.has(p.id) ? (
                          <Image
                            onError={() => setTrasigaBilder(prev => new Set(prev).add(p.id))}
                            src={p.image_url}
                            alt=""
                            fill
                            sizes="104px"
                            style={{ objectFit: 'cover' }}
                            unoptimized={p.image_url.startsWith('/api/places/photo/')}
                          />
                        ) : (
                          <div
                            className="upx-pk-ikon"
                            style={{ background: meta.color }}
                            dangerouslySetInnerHTML={{
                              __html: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${CATEGORY_ICONS[cat]}</svg>`,
                            }}
                          />
                        )}
                      </div>
                      <div className="upx-pk-text">
                        <div className="upx-pk-kat"><span className="upx-pk-prick" style={{ background: meta.color }} />{meta.label}{p.island ? ` · ${p.island}` : ''}</div>
                        <div className="upx-pk-namn">{p.name}</div>
                        {p.tider && <Oppettid p={p} />}
                        {p.slug && <Link href={`/upptack/${p.slug}`} className="upx-pk-knapp">Visa platsen</Link>}
                      </div>
                    </article>
                  )
                })}
              </div>
              <button type="button" className="upx-pk-stang" onClick={() => oppnaKortRef.current(null)} aria-label="Stäng platskortet">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>
          )}
          {utanWebgl && (
            <div className="upx-map-reserv">
              <KartaUtanWebGL />
            </div>
          )}
          <a
            className="upx-attr"
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
          >
            © OpenStreetMap · OpenMapTiles · OpenFreeMap · OpenSeaMap
          </a>
          {/* Återöppna-flik (visas bara när lista collapsad) */}
          {listCollapsed && (
            <button
              type="button"
              className="upx-list-reopen"
              onClick={toggleList}
              aria-label="Visa lista"
              title="Visa lista"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m9 18 6-6-6-6"/>
              </svg>
              <span className="upx-list-reopen-label">Lista ({filteredPois.length})</span>
            </button>
          )}

          {/* "Visa min plats" — bottom-left på kartan */}
          <button
            type="button"
            className={`upx-locate ${gpsState}`}
            onClick={handleGps}
            disabled={gpsState === 'loading'}
            aria-label={gpsState === 'denied' ? 'GPS-åtkomst nekad' : 'Visa min position'}
            title={gpsState === 'denied' ? 'GPS nekad: aktivera i webbläsarens inställningar' : 'Visa min position'}
          >
            {gpsState === 'loading' ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'upxSpin 1s linear infinite' }}>
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
              </svg>
            ) : gpsState === 'denied' ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>
              </svg>
            )}
          </button>

          {/* Vädervisare — top-left på kartan */}
          <div className="upx-weather-wrap">
            <WeatherPill lat={(vaderLas ?? mapCenter).lat} lng={(vaderLas ?? mapCenter).lng} visaPlats={false} />
          </div>
        </div>
      </div>

      {/* Inline styles — Svalla design tokens */}
      <style dangerouslySetInnerHTML={{ __html: `
        /* ── Glas (2026-12-16, Toms val A) ─────────────────────────────────
           Kartan går kant i kant. Sök, kategorier, listan och kartknapparna
           flyter ovanpå i frostat glas. Mörkt läge: mörkt glas, se slutet. */
        .upx-shell {
          position: relative;
          display: flex;
          flex-direction: column;
          height: 100dvh;
          overflow: hidden;
          background: var(--bg);
          /* Bottenmenyn är en flytande glaskapsel (2026-12-16): kartan går ända ned bakom
             den, och allt som står längst ned lyfts upp med --upx-nav. */
          --upx-nav: calc(var(--nav-h, 64px) + env(safe-area-inset-bottom, 0px));
          /* Genomskinligare glas som i Apple Kartor (2026-12-16, Tom): kartan syns
             igenom, oskärpan gör texten läsbar. Listan och gardinen är lite tätare. */
          --upx-glas: rgba(255, 255, 255, 0.42);
          --upx-glas-tatt: rgba(255, 255, 255, 0.5);
          /* Måttlig oskärpa: kartans former syns igenom, inte bara dess färg (Tom på iPhone). */
          --upx-glas-sudd: blur(14px) saturate(180%);
          --upx-glas-sudd-tatt: blur(16px) saturate(180%);
          --upx-glas-kant: rgba(255, 255, 255, 0.75);
          /* Ingen skugga runt glaset (2026-12-16, Tom: "Skippa skuggorna runt menyerna"). */
          --upx-glas-skugga: none;
          --upx-text: #10212c;
          --upx-text2: #5f717c;
          --upx-linje: rgba(16, 42, 67, 0.08);
        }
        .upx-glas, .upx-search, .upx-chip, .upx-list, .upx-locate, .upx-list-reopen, .upx-regionmeny,
        .upx-map .maplibregl-ctrl-group {
          background: var(--upx-glas);
          -webkit-backdrop-filter: var(--upx-glas-sudd);
          backdrop-filter: var(--upx-glas-sudd);
          border: 1px solid var(--upx-glas-kant);
          box-shadow: var(--upx-glas-skugga);
        }
        .upx-topp {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          /* Över kartans rutor (400) och listan (500), under zoomknapparna (1000)
             och "Tipsa oss" (800). Kategorimenyn hör till det här lagret. */
          z-index: 640;
          pointer-events: none;
        }
        .upx-header {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px 76px 0 16px;
          pointer-events: none;
        }
        /* [data-theme="dark"] header i globals.css målar annars en mörk platta med hård kant över kartan. */
        [data-theme="dark"] .upx-header { background: transparent !important; }
        .upx-header > * { pointer-events: auto; }
        .upx-search {
          position: relative;
          flex: 0 0 372px;
          height: 50px;
          border-radius: 25px;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0 6px 0 16px;
        }
        .upx-sok-ikon { color: #5b6f7b; flex-shrink: 0; }
        .upx-search input {
          flex: 1;
          min-width: 0;
          height: 100%;
          background: transparent;
          border: 0;
          padding: 0;
          font-size: 16px;
          font-family: 'Inter', sans-serif;
          color: var(--upx-text);
          outline: none;
          -webkit-appearance: none;
          appearance: none;
        }
        /* Sajtens mörka tema ger fält en egen bakgrund; här är kapseln fältet. */
        .upx-search input[type="search"] { background: transparent !important; border: 0 !important; box-shadow: none !important; }
        .upx-search input::placeholder { color: #6b7d88; opacity: 1; }
        .upx-search input::-webkit-search-cancel-button { display: none; }
        .upx-search:focus-within { box-shadow: 0 0 0 3px rgba(30, 92, 130, 0.18); }
        .upx-clear {
          flex-shrink: 0;
          background: rgba(16, 42, 67, 0.08);
          border: none;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          font-size: 18px;
          line-height: 1;
          color: #4b5d68;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .upx-clear:hover { background: rgba(16, 42, 67, 0.14); }
        .upx-chipsrad { position: relative; flex: 1; min-width: 0; }
        .upx-chips {
          display: flex;
          align-items: center;
          gap: 8px;
          overflow-x: auto;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
          /* Skuggorna får plats inom raden. */
          padding: 8px 4px 12px;
          margin: -8px -4px -12px;
        }
        .upx-chips::-webkit-scrollbar { display: none; }
        .upx-chip {
          flex: 0 0 auto;
          height: 36px;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 0 13px 0 6px;
          border-radius: 18px;
          font: 600 13.5px/1 'Inter', sans-serif;
          letter-spacing: -0.1px;
          color: var(--upx-text);
          cursor: pointer;
          white-space: nowrap;
          -webkit-tap-highlight-color: transparent;
          transition: background 120ms ease, color 120ms ease;
        }
        .upx-chip.vald { color: #fff; }
        .upx-chip-ikon { width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .upx-chip-region { padding: 0 11px 0 12px; gap: 6px; color: #1e3a4c; }
        .upx-chip-region.vald { background: var(--sea, #1e5c82); border-color: var(--sea, #1e5c82); color: #fff; }
        .upx-chip-skilje { flex: 0 0 auto; width: 1px; height: 20px; background: rgba(16, 42, 67, 0.16); }
        .upx-regionmeny {
          position: absolute;
          left: 0;
          top: calc(100% + 10px);
          width: 240px;
          padding: 6px;
          border-radius: 18px;
          display: flex;
          flex-direction: column;
          background: rgba(255, 255, 255, 0.9);
          /* Utan skugga skiljer en tunn linje menyn från listan under. */
          border-color: rgba(16, 42, 67, 0.12);
          z-index: 2;
          animation: upxFddIn 140ms ease-out;
        }
        .upx-regionmeny button {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          text-align: left;
          padding: 11px 12px;
          border: 0;
          background: none;
          border-radius: 12px;
          font: 500 15px 'Inter', sans-serif;
          color: var(--upx-text);
          cursor: pointer;
        }
        .upx-regionmeny button:hover { background: rgba(16, 42, 67, 0.05); }
        .upx-regionmeny button.vald { background: rgba(30, 92, 130, 0.1); color: var(--sea, #1e5c82); font-weight: 650; }
        .upx-regionmeny-antal { color: #7a8a93; font-size: 13.5px; font-variant-numeric: tabular-nums; }
        .upx-sok-hela { display: none; }

        .upx-mob-tabs { display: none; }
        .upx-count { display: none; }

        .upx-split {
          position: relative;
          flex: 1;
          min-height: 0;
        }
        .upx-map-wrap { position: absolute; inset: 0; }
        .upx-list {
          position: absolute;
          z-index: 500;
          left: 16px;
          top: calc(var(--upx-header-h, 66px) + 12px);
          bottom: calc(16px + var(--upx-nav));
          width: 372px;
          border-radius: 22px;
          overflow: hidden;
          background: var(--upx-glas-tatt);
          -webkit-backdrop-filter: var(--upx-glas-sudd-tatt);
          backdrop-filter: var(--upx-glas-sudd-tatt);
          display: flex;
          flex-direction: column;
          transition: opacity 0.22s ease, transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .upx-rader {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          -webkit-overflow-scrolling: touch;
          padding-bottom: 12px;
        }
        .upx-split.list-collapsed .upx-list {
          opacity: 0;
          transform: translateX(-24px);
          pointer-events: none;
        }
        .upx-list-meta {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 18px 14px 12px 18px;
        }
        .upx-list-titel { flex: 1; min-width: 0; display: flex; flex-direction: column; }
        .upx-list-rubrik {
          margin: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font: 750 22px/1.15 'Inter', sans-serif;
          letter-spacing: -0.5px;
          color: #0d1d27;
        }
        .upx-list-count { margin-top: 4px; font: 500 13.5px/1.2 'Inter', sans-serif; color: var(--upx-text2); }
        .upx-bildstack { display: flex; flex: 0 0 auto; }
        .upx-bildstack img { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; box-shadow: 0 0 0 2.5px #fff, 0 3px 8px rgba(16, 42, 67, 0.18); background: #dfeaef; }
        .upx-bildstack img + img { margin-left: -14px; }
        .upx-list-toggle {
          flex-shrink: 0;
          background: rgba(16, 42, 67, 0.06);
          border: 0;
          color: #1e3a4c;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: 0.15s;
        }
        .upx-list-toggle:hover { background: var(--sea, #1e5c82); color: #fff; }

        .upx-list-reopen {
          position: absolute;
          top: calc(var(--upx-header-h, 66px) + 12px);
          left: 16px;
          z-index: 500;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: var(--sea, #1e5c82);
          padding: 10px 16px 10px 12px;
          border-radius: 22px;
          font-family: 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 650;
          cursor: pointer;
          transition: 0.18s ease;
        }
        .upx-list-reopen:hover { background: var(--sea, #1e5c82); color: #fff; }
        .upx-list-reopen-label { letter-spacing: 0.01em; }

        .upx-card {
          position: relative;
          display: flex;
          align-items: center;
          gap: 13px;
          width: 100%;
          flex-shrink: 0;
          background: transparent;
          border: 0;
          border-radius: 0;
          padding: 10px 18px;
          text-align: left;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
          color: var(--upx-text);
          transition: background 0.15s ease;
        }
        .upx-card + .upx-card::before { content: ''; position: absolute; top: 0; left: 87px; right: 0; height: 1px; background: var(--upx-linje); }
        .upx-card:hover, .upx-card.hovered { background: rgba(30, 92, 130, 0.07); }
        .upx-card:focus-visible { outline: 2px solid var(--sea, #1e5c82); outline-offset: -2px; }
        .upx-card-img {
          position: relative;
          width: 56px;
          height: 56px;
          flex-shrink: 0;
          border-radius: 12px;
          overflow: hidden;
          background: rgba(10, 123, 140, 0.08);
        }
        .upx-card-placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .upx-card-body {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .upx-card-title {
          font-size: 15.5px;
          font-weight: 650;
          letter-spacing: -0.2px;
          color: #0d1d27;
          line-height: 1.25;
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }
        .upx-card-meta {
          font-size: 13px;
          font-weight: 500;
          color: #66777f;
          display: flex;
          flex-wrap: wrap;
          gap: 3px 4px;
          align-items: center;
          min-width: 0;
        }
        .upx-card-cat { font-weight: 600; }
        .upx-card-island { color: #66777f; }
        /* Etiketten radbryts under kategorin när raden är full i stället för att gå ut över kortets kant (granskningen 2026-11-23). */
        .upx-card-medlem { margin-left: 2px; font-size: 10px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; color: var(--acc-d, #9e5318); background: rgba(201,110,42,0.14); border-radius: 999px; padding: 1px 7px; white-space: nowrap; max-width: 100%; }
        .upx-card-desc {
          font-size: 12.5px;
          color: #6b7d88;
          line-height: 1.4;
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;
        }

        .upx-tid { display: flex; gap: 6px; font-size: 14px; line-height: 1.35; font-weight: 500; color: var(--txt); }
        .upx-tid svg { flex: none; margin-top: 2px; color: var(--sea); }
        .upx-tid span { overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
        .upx-tid.stangt, .upx-tid.stangt svg { color: var(--acc-text); }
        .upx-pk-text .upx-tid { margin: 4px 0 10px; }
        /* Tryckytor på minst 44 px utan att knapparna ser större ut (2026-12-23). */
        .upx-chip { position: relative; }
        .upx-fdd-btn::after { content: ''; position: absolute; inset: -4px; }
        .upx-chip::after { content: ''; position: absolute; inset: -5px 0; }
        .upx-pk-stang::after { content: ''; position: absolute; inset: -8px; }

        .upx-skeletons {
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding: 0 18px;
        }
        .upx-skeleton {
          height: 64px;
          border-radius: 12px;
          background: linear-gradient(90deg, rgba(10,123,140,.06), rgba(10,123,140,.12), rgba(10,123,140,.06));
          background-size: 200% 100%;
          animation: upxShimmer 1.4s ease infinite;
        }
        @keyframes upxShimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .upx-empty {
          padding: 24px 18px;
          text-align: center;
          color: var(--upx-text2);
          font-size: 13.5px;
        }
        .upx-empty-cta {
          display: inline-block;
          margin-top: 10px;
          background: var(--sea, #1e5c82);
          color: #fff;
          padding: 10px 18px;
          border-radius: 999px;
          font-weight: 600;
          font-size: 14px;
          text-decoration: none;
          border: none;
          cursor: pointer;
          font-family: inherit;
        }

        .upx-map-wrap { background: rgba(10, 123, 140, 0.04); }
        .upx-map {
          width: 100%;
          height: 100%;
          background: #b8d4dc;
        }
        .upx-map-reserv { position: absolute; inset: 0; z-index: 3; }
        /* OSM-attribution. Liten rad i nederkanten, som på en vanlig karta.
           På dator sitter den till vänster om "Tipsa oss" och under vädret.
           Ingen kapsel och ingen skugga. */
        .svalla-pin .nal-aktiv { display: none; }
        .svalla-pin.svalla-pin-active .nal-vanlig { display: none; }
        .svalla-pin.svalla-pin-active .nal-aktiv { display: block; }
        .svalla-pin { cursor: pointer; }
        .svalla-kort .maplibregl-popup-content { padding: 0; border-radius: 16px; overflow: hidden; font-family: inherit; box-shadow: 0 10px 30px rgba(10,40,60,0.22), 0 2px 6px rgba(10,40,60,0.12); min-width: 220px; }
        .svalla-kort .sk-bild { aspect-ratio: 16 / 9; background: #dfeaef; }
        .svalla-kort .sk-bild img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .svalla-kort .sk-text { padding: 12px 14px 14px; }
        .svalla-kort .sk-kat { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: #5b7884; }
        .svalla-kort .sk-prick { width: 8px; height: 8px; border-radius: 50%; flex: none; }
        .svalla-kort .sk-namn { margin-top: 4px; font-size: 16px; font-weight: 700; line-height: 1.25; color: #162d3a; }
        .svalla-kort .sk-knapp { display: flex; align-items: center; justify-content: center; margin-top: 12px; min-height: 40px; border-radius: 999px; background: #1e5c82; color: #fff; font-size: 14px; font-weight: 600; text-decoration: none; }
        .svalla-kort .sk-knapp:focus { outline: none; }
        .svalla-kort .sk-knapp:focus-visible { outline: 2px solid #1e5c82; outline-offset: 2px; }
        .svalla-kort .maplibregl-popup-close-button { top: 8px; right: 8px; width: 28px; height: 28px; border-radius: 50%; background: rgba(255,255,255,0.92); color: #162d3a; font-size: 18px; line-height: 26px; box-shadow: 0 1px 4px rgba(0,0,0,0.18); }
        .svalla-kort .maplibregl-popup-close-button:focus { outline: none; }
        .svalla-kort .maplibregl-popup-close-button:focus-visible { outline: 2px solid #1e5c82; }
        [data-theme=dark] .svalla-kort .maplibregl-popup-content { background: #16232c; }
        [data-theme=dark] .svalla-kort .sk-namn { color: #eef4f7; }
        [data-theme=dark] .svalla-kort .sk-kat { color: #9db4bf; }
        [data-theme=dark] .svalla-kort .sk-knapp { background: #2f7fb0; }
        [data-theme=dark] .svalla-kort .maplibregl-popup-close-button { background: rgba(22,35,44,0.92); color: #eef4f7; }
        [data-theme=dark] .svalla-kort.maplibregl-popup-anchor-bottom .maplibregl-popup-tip, [data-theme=dark] .svalla-kort.maplibregl-popup-anchor-bottom-left .maplibregl-popup-tip, [data-theme=dark] .svalla-kort.maplibregl-popup-anchor-bottom-right .maplibregl-popup-tip { border-top-color: #16232c; }
        [data-theme=dark] .svalla-kort.maplibregl-popup-anchor-top .maplibregl-popup-tip, [data-theme=dark] .svalla-kort.maplibregl-popup-anchor-top-left .maplibregl-popup-tip, [data-theme=dark] .svalla-kort.maplibregl-popup-anchor-top-right .maplibregl-popup-tip { border-bottom-color: #16232c; }
        /* Grupper: en glaskapsel med upp till tre ikoner för de vanligaste sorterna. */
        .svalla-cluster { background: none; border: 0; padding: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
        .upx-kluster-kapsel {
          display: flex;
          align-items: center;
          padding: 4px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.92);
          -webkit-backdrop-filter: blur(10px);
          backdrop-filter: blur(10px);
          box-shadow: 0 1px 2px rgba(16, 42, 67, 0.12), 0 6px 16px rgba(16, 42, 67, 0.22);
          transition: transform 140ms ease;
        }
        .svalla-cluster:hover .upx-kluster-kapsel { transform: scale(1.06); }
        .svalla-cluster:focus-visible { outline: none; }
        .svalla-cluster:focus-visible .upx-kluster-kapsel { box-shadow: 0 0 0 3px var(--sea, #1e5c82), 0 6px 16px rgba(16, 42, 67, 0.22); }
        .upx-mynt { position: relative; display: flex; align-items: center; justify-content: center; border-radius: 50%; box-shadow: 0 0 0 2px #fff; flex-shrink: 0; }

        /* Kartans + och − i en glaskolumn överst till höger. */
        .upx-map .maplibregl-ctrl-top-right { top: 6px; right: 6px; }
        .upx-map .maplibregl-ctrl-group { border-radius: 14px; overflow: hidden; }
        .upx-map .maplibregl-ctrl-group:not(:empty) { box-shadow: var(--upx-glas-skugga); }
        .upx-map .maplibregl-ctrl-group button { width: 44px; height: 44px; background-color: transparent; }
        .upx-map .maplibregl-ctrl-group button + button { border-top: 1px solid rgba(16, 42, 67, 0.1); }
        .upx-map .maplibregl-ctrl-group button:hover { background-color: rgba(16, 42, 67, 0.05); }

        /* OSM-attribution. Liten rad i nederkanten, som på en vanlig karta.
           "Tipsa oss" finns inte på kartan (2026-12-16), så raden står i hörnet. */
        .upx-attr {
          position: absolute;
          z-index: 500;
          right: 12px;
          bottom: calc(6px + var(--upx-nav));
          padding: 0 3px;
          border-radius: 3px;
          background: rgba(255, 253, 248, 0.5);
          color: rgba(30, 48, 58, 0.62);
          font-family: 'Inter', sans-serif;
          font-size: 10px;
          font-weight: 500;
          line-height: 1.3;
          text-decoration: none;
          white-space: nowrap;
        }
        .upx-attr:hover { color: rgba(30, 48, 58, 0.88); }

        .upx-sokknapp { display: none; }

        /* Visa min plats: under + och −. */
        .upx-locate {
          position: absolute;
          top: 115px;
          right: 16px;
          z-index: 500;
          width: 44px;
          height: 44px;
          border-radius: 14px;
          color: #1e3a4c;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: background 0.15s ease, color 0.15s ease;
          -webkit-tap-highlight-color: transparent;
        }
        .upx-locate:hover:not(:disabled) { background: rgba(255, 255, 255, 0.95); }
        .upx-locate.active { background: var(--sea, #1e5c82); border-color: var(--sea, #1e5c82); color: #fff; }
        .upx-locate.denied { background: #cc3d3d; border-color: #cc3d3d; color: #fff; cursor: not-allowed; }
        .upx-locate.loading { color: var(--sea, #1e5c82); cursor: wait; }
        @keyframes upxSpin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }

        /* Vädret: nere till vänster, bredvid listan. "Tipsa oss" står till höger. */
        .upx-weather-wrap {
          position: absolute;
          left: 404px;
          bottom: calc(16px + var(--upx-nav));
          z-index: 500;
          pointer-events: auto;
          transition: left 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .upx-split.list-collapsed .upx-weather-wrap { left: 16px; }
        .upx-weather-wrap > * {
          background: var(--upx-glas) !important;
          -webkit-backdrop-filter: var(--upx-glas-sudd) !important;
          backdrop-filter: var(--upx-glas-sudd) !important;
          border: 1px solid var(--upx-glas-kant) !important;
          box-shadow: var(--upx-glas-skugga) !important;
          padding-left: 12px !important;
          padding-right: 12px !important;
        }

        .upx-sheet-handle { display: none; }

        @media (max-width: 900px) {
          .upx-header {
            flex-direction: column;
            align-items: stretch;
            gap: 0;
            padding: calc(env(safe-area-inset-top, 0px) + 10px) 0 0;
          }
          .upx-search { flex: 0 0 auto; margin: 0 12px; }
          .upx-chipsrad { flex: 0 0 auto; }
          .upx-chips { padding: 10px 12px 12px; margin: 0 0 -6px; }
          .upx-regionmeny { left: 12px; top: calc(100% + 2px); }
          .upx-sok-hela {
            display: block;
            align-self: flex-start;
            max-width: calc(100% - 24px);
            margin: 6px 12px 0;
            padding: 7px 12px;
            border-radius: 16px;
            background: var(--upx-glas);
            -webkit-backdrop-filter: var(--upx-glas-sudd);
            backdrop-filter: var(--upx-glas-sudd);
            box-shadow: var(--upx-glas-skugga);
            font-size: 13px;
            font-weight: 600;
            color: var(--sea, #1e5c82);
            text-decoration: none;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .upx-empty-cta-dator { display: none; }

          /* Kartans knappar i en kolumn till höger, under sök och kategorier. */
          .upx-map .maplibregl-ctrl-top-right { top: calc(var(--upx-header-h, 112px) - 4px); right: 2px; }
          .upx-map .maplibregl-ctrl-group button { width: 44px; height: 44px; }
          .upx-locate { top: calc(var(--upx-header-h, 112px) + 105px); right: 12px; width: 44px; height: 44px; border-radius: 13px; }

          /* Gardinen: glas längst ned. Tre lägen: rubriken, halv skärm, hela vägen upp till sök. */
          .upx-list,
          .upx-split.list-collapsed .upx-list {
            opacity: 1 !important;
            pointer-events: auto !important;
            transform: none !important;
            left: 0;
            right: 0;
            top: auto;
            bottom: 0;
            width: auto;
            border-radius: 24px 24px 0 0;
            /* Gardinen går ned bakom menyn; innehållet står ovanför den. */
            padding-bottom: var(--upx-nav);
            box-sizing: border-box;
            border-width: 1px 0 0;
            transition: height 280ms cubic-bezier(0.32, 0.72, 0, 1);
          }
          .upx-split.sheet-min  .upx-list { height: calc(64px + var(--upx-nav)); }
          .upx-split.sheet-half .upx-list { height: calc(50vh + var(--upx-nav)); height: calc(50dvh + var(--upx-nav)); }
          /* Helskärm räknas från listans egen ruta: överkanten hamnar under sök och kategorier. */
          .upx-split.sheet-full .upx-list { height: calc(100% - var(--upx-header-h, 112px) - 8px); }
          /* Halvöppen lista: kartan ligger kvar bakom glaset och får luft nertill i koden
             (setPadding), så att kartans mitt är mitten av det du ser. */
          /* Rubriken står kvar när gardinen är nere; raderna göms. */
          .upx-split.sheet-min:not(.upx-drar) .upx-rader { display: none !important; }
          /* Gardinen dras med fingret i handtaget och rubriken (2026-12-14). */
          .upx-split .upx-sheet-handle, .upx-split .upx-list-meta { touch-action: none; user-select: none; -webkit-user-select: none; }
          .upx-list-meta { padding: 2px 18px 12px 18px; cursor: pointer; }
          .upx-list-toggle { display: none; }
          .upx-list-reopen { display: none; }
          /* Under draget göms vädret, positionsknappen och källraden så att de inte hamnar på gardinen. */
          .upx-split.upx-drar .upx-weather-wrap, .upx-split.upx-drar .upx-locate, .upx-split.upx-drar .upx-attr { opacity: 0; pointer-events: none; }

          .upx-sheet-handle {
            display: flex !important;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            width: 100%;
            height: 22px;
            background: transparent;
            border: none;
            padding: 0;
            cursor: pointer;
            touch-action: manipulation;
          }
          .upx-sheet-grip {
            display: block;
            width: 38px;
            height: 5px;
            border-radius: 999px;
            background: rgba(16, 42, 67, 0.2);
            transition: background 120ms ease, width 120ms ease;
          }
          .upx-sheet-handle:hover .upx-sheet-grip,
          .upx-sheet-handle:active .upx-sheet-grip { background: rgba(16, 42, 67, 0.36); width: 46px; }
          /* Raderna får luft under sig, så att den sista inte hamnar under "Tipsa oss". */
          .upx-rader { padding-bottom: 64px; }
          .upx-split.sheet-min .upx-bildstack { display: flex; }
          .upx-split:not(.sheet-min) .upx-bildstack { display: none; }
          /* Hopfälld gardin (2026-12-16, Tom: "tar för mycket", mer karta): en rad med
             bilder, ortnamn och antal, 64 px hög som före Glas. Raden står ovanför
             bottenmenyns dyning och Logga tur-knappen; "Tipsa oss" står till höger. */
          .upx-split.sheet-min .upx-sheet-handle { height: 13px; }
          .upx-split.sheet-min .upx-list-meta { padding: 0 16px; gap: 10px; }
          .upx-split.sheet-min .upx-list-titel { flex-direction: row; align-items: baseline; gap: 8px; }
          .upx-split.sheet-min .upx-list-rubrik { flex: 0 1 auto; min-width: 0; font-size: 16px; letter-spacing: -0.3px; }
          .upx-split.sheet-min .upx-list-count { flex: 0 0 auto; margin-top: 0; font-size: 13px; white-space: nowrap; }
          .upx-split.sheet-min .upx-list-vy { display: none; }
          .upx-split.sheet-min .upx-bildstack img { width: 28px; height: 28px; box-shadow: 0 0 0 2px #fff, 0 2px 5px rgba(16, 42, 67, 0.18); }
          .upx-split.sheet-min .upx-bildstack img + img { margin-left: -10px; }

          /* Väder och källrad nere till vänster ovanför gardinen. "Tipsa oss" står till höger. */
          .upx-weather-wrap { left: 12px; right: auto; bottom: calc(86px + var(--upx-nav)); }
          .upx-split.list-collapsed .upx-weather-wrap { left: 12px; }
          .upx-attr { left: 12px; right: auto; bottom: calc(68px + var(--upx-nav)); top: auto; font-size: 9px; }
          .upx-split.sheet-half .upx-weather-wrap { bottom: calc(50vh + 22px + var(--upx-nav)); bottom: calc(50dvh + 22px + var(--upx-nav)); }
          .upx-split.sheet-half .upx-attr { bottom: calc(50vh + 4px + var(--upx-nav)); bottom: calc(50dvh + 4px + var(--upx-nav)); }
          .upx-split.sheet-half .upx-locate { top: auto; bottom: calc(50vh + 12px + var(--upx-nav)); bottom: calc(50dvh + 12px + var(--upx-nav)); }
          /* Helskärm: kartan syns inte, så dess knappar göms. */
          .upx-split.sheet-full .upx-locate,
          .upx-split.sheet-full .upx-weather-wrap,
          .upx-split.sheet-full .upx-attr,
          .upx-split.sheet-full .maplibregl-ctrl-group { display: none; }
          /* Platskortet i nederkanten (2026-12-14): listan och pillren göms medan kortet visas. */
          .upx-split.har-kort .upx-list,
          .upx-split.har-kort .upx-weather-wrap,
          .upx-split.har-kort .upx-attr,
          .upx-split.har-kort .upx-locate { display: none !important; }
          /* Med sökraden framme är kartan för låg för både zoom och min plats. */
          .upx-shell:has(.upx-sok-hela) .upx-split.sheet-half .upx-locate { display: none; }
        }

        /* Mörkt läge: mörkt glas. Kartan har sin egen mörka stil (svalla-mork.json). */
        [data-theme="dark"] .upx-shell {
          --upx-glas: rgba(22, 35, 44, 0.42);
          --upx-glas-tatt: rgba(22, 35, 44, 0.52);
          --upx-glas-kant: rgba(255, 255, 255, 0.14);
          --upx-glas-skugga: none;
          --upx-text: #e6eef3;
          --upx-text2: #9db4bf;
          --upx-linje: rgba(255, 255, 255, 0.08);
        }
        [data-theme="dark"] .upx-sok-ikon, [data-theme="dark"] .upx-search input::placeholder { color: #93a7b2; }
        [data-theme="dark"] .upx-clear { background: rgba(255, 255, 255, 0.12); color: #e6eef3; }
        [data-theme="dark"] .upx-chip-region, [data-theme="dark"] .upx-locate, [data-theme="dark"] .upx-list-toggle { color: #e6eef3; }
        [data-theme="dark"] .upx-chip-skilje { background: rgba(255, 255, 255, 0.18); }
        [data-theme="dark"] .upx-regionmeny { background: rgba(22, 35, 44, 0.94); border-color: rgba(255, 255, 255, 0.08); }
        [data-theme="dark"] .upx-regionmeny button.vald { background: rgba(47, 127, 176, 0.22); color: #9fd0ee; }
        [data-theme="dark"] .upx-regionmeny-antal { color: #93a7b2; }
        [data-theme="dark"] .upx-list-rubrik, [data-theme="dark"] .upx-card-title { color: #eef4f7; }
        /* Kategorins färg är mörk; ljusare i mörkt läge så att den går att läsa. */
        [data-theme="dark"] .upx-card-cat { filter: brightness(1.7) saturate(0.85); }
        [data-theme="dark"] .upx-card-meta, [data-theme="dark"] .upx-card-island, [data-theme="dark"] .upx-card-desc { color: #9db4bf; }
        [data-theme="dark"] .upx-card:hover, [data-theme="dark"] .upx-card.hovered { background: rgba(255, 255, 255, 0.06); }
        [data-theme="dark"] .upx-bildstack img { box-shadow: 0 0 0 2.5px #16232c, 0 3px 8px rgba(0, 0, 0, 0.3); }
        @media (max-width: 900px) {
          [data-theme="dark"] .upx-split.sheet-min .upx-bildstack img { box-shadow: 0 0 0 2px #16232c, 0 2px 5px rgba(0, 0, 0, 0.3); }
        }
        [data-theme="dark"] .upx-list-toggle { background: rgba(255, 255, 255, 0.1); }
        [data-theme="dark"] .upx-sheet-grip { background: rgba(255, 255, 255, 0.28); }
        [data-theme="dark"] .upx-list-reopen { color: #9fd0ee; }
        [data-theme="dark"] .upx-sok-hela { color: #9fd0ee; }
        [data-theme="dark"] .upx-kluster-kapsel { background: rgba(22, 35, 44, 0.92); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3), 0 6px 16px rgba(0, 0, 0, 0.45); }
        [data-theme="dark"] .upx-mynt { box-shadow: 0 0 0 2px #16232c; }
        [data-theme="dark"] .upx-map .maplibregl-ctrl-group button + button { border-top-color: rgba(255, 255, 255, 0.1); }
        [data-theme="dark"] .upx-map .maplibregl-ctrl-icon { filter: invert(1) brightness(1.4); }
        [data-theme="dark"] .upx-attr { background: rgba(8, 16, 24, 0.4); color: rgba(236, 244, 250, 0.82); }
        [data-theme="dark"] .upx-attr:hover { color: rgba(255, 255, 255, 0.92); }
        body.upx-kort-oppet .fb-flytande { display: none !important; }
        .svalla-vald { pointer-events: none; z-index: 20; }
        .svalla-vald-ring { position: absolute; left: 50%; bottom: -10px; width: 34px; height: 14px; margin-left: -17px; border-radius: 50%; background: rgba(30,92,130,0.35); box-shadow: 0 0 0 2px rgba(255,255,255,0.9); animation: svalla-vald-puls 1.6s ease-out infinite; }
        @keyframes svalla-vald-puls { 0% { transform: scale(0.7); opacity: 0.9; } 100% { transform: scale(1.8); opacity: 0; } }
        @media (prefers-reduced-motion: reduce) { .svalla-vald-ring { animation: none; opacity: 0.8; } }
        .upx-kortyta { position: absolute; left: 0; right: 0; bottom: calc(10px + var(--upx-nav)); z-index: 600; }
        .upx-kortrad { display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 4px 20px 6px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
        .upx-kortrad::-webkit-scrollbar { display: none; }
        .upx-pk { flex: 0 0 calc(100% - 40px); scroll-snap-align: center; display: flex; gap: 12px; padding: 12px; min-height: 128px; box-sizing: border-box; background: rgba(255,255,255,0.94); -webkit-backdrop-filter: blur(22px) saturate(180%); backdrop-filter: blur(22px) saturate(180%); border-radius: 22px; box-shadow: 0 1px 2px rgba(16,42,67,0.08), 0 12px 32px rgba(16,42,67,0.2); transition: transform 200ms ease, opacity 200ms ease; opacity: 0.92; transform: scale(0.97); }
        .upx-pk.aktiv { opacity: 1; transform: none; }
        .upx-pk-bild { position: relative; flex: 0 0 104px; height: 104px; border-radius: 14px; overflow: hidden; background: #dfeaef; }
        .upx-pk-ikon { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
        .upx-pk-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
        .upx-pk-kat { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: #5b7884; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-right: 26px; }
        .upx-pk-prick { width: 8px; height: 8px; border-radius: 50%; flex: none; }
        .upx-pk-namn { margin-top: 4px; font-size: 16px; font-weight: 700; line-height: 1.25; color: #162d3a; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .upx-pk-knapp { margin-top: auto; display: flex; align-items: center; justify-content: center; min-height: 44px; border-radius: 999px; background: #1e5c82; color: #fff; font-size: 14px; font-weight: 600; text-decoration: none; }
        .upx-pk-knapp:focus { outline: none; }
        .upx-pk-knapp:focus-visible { outline: 2px solid #1e5c82; outline-offset: 2px; }
        .upx-pk-stang { position: absolute; top: 12px; right: 28px; width: 28px; height: 28px; border-radius: 50%; border: none; display: flex; align-items: center; justify-content: center; background: rgba(22,45,58,0.08); color: #162d3a; cursor: pointer; }
        [data-theme=dark] .upx-pk { background: rgba(22,35,44,0.94); }
        [data-theme=dark] .upx-pk-namn { color: #eef4f7; }
        [data-theme=dark] .upx-pk-kat { color: #9db4bf; }
        [data-theme=dark] .upx-pk-knapp { background: #2f7fb0; }
        [data-theme=dark] .upx-pk-stang { background: rgba(255,255,255,0.10); color: #eef4f7; }
      ` }} />
    </div>
  )
}

// ─── FilterDropdown ────────────────────────────────────────────────────────
/**
 * Multi-select dropdown för kategori-filter.
 *
 * Tom set = "Alla kategorier" (visa allt). Klick på en kategori togglar
 * dess närvaro i set:et. Panelen stängs INTE vid val — användaren kan
 * markera flera och stänger genom click utanför eller Esc.
 *
 * "Allt"-raden i panelen är specialfall: visar checkmark när set är tom
 * och klick anropar onClear (rensar alla val).
 */
function FilterDropdown<T extends string>({
  chips, counts, activeIds, onToggle, onClear, ikonHtml,
}: {
  chips: ReadonlyArray<{ id: 'all' | T; label: string }>
  /** Kategorins ikon i sin färg, som på kartan (Glas, 2026-12-16). */
  ikonHtml?: (id: T) => string
  counts: Record<'all' | T, number>
  activeIds: Set<T>
  onToggle: (id: T) => void
  onClear: () => void
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  // Click utanför → stäng
  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // ── Knapp-label ──
  // Tom = "Alla kategorier". 1 vald = labelen. 2+ = "X kategorier".
  const isAll = activeIds.size === 0
  let buttonLabel: string
  let buttonCount: number
  if (isAll) {
    buttonLabel = 'Alla kategorier'
    buttonCount = counts.all ?? 0
  } else if (activeIds.size === 1) {
    const onlyId = Array.from(activeIds)[0]
    const chip = chips.find(c => c.id === onlyId)
    buttonLabel = chip?.label ?? 'Filter'
    buttonCount = counts[onlyId as 'all' | T] ?? 0
  } else {
    buttonLabel = `${activeIds.size} kategorier`
    // Summa över valda kategorier
    let sum = 0
    activeIds.forEach(id => { sum += counts[id as 'all' | T] ?? 0 })
    buttonCount = sum
  }

  return (
    <div className="upx-fdd" ref={wrapRef}>
      {/* Glas (2026-12-16): en rund filterknapp i sökkapseln. Antalet valda
          kategorier står i en bricka; listan med antal per kategori öppnas här. */}
      <button
        type="button"
        className={`upx-fdd-btn ${!isAll ? 'has-filter' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={isAll ? `Kategorier: alla, ${buttonCount} platser` : `Kategorier: ${buttonLabel}, ${buttonCount} platser`}
        title="Kategorier"
        onClick={() => setOpen(o => !o)}
      >
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none"
          stroke="currentColor" strokeWidth={2.1}
          strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <line x1="3" y1="6" x2="21" y2="6"/>
          <line x1="6" y1="12" x2="18" y2="12"/>
          <line x1="9" y1="18" x2="15" y2="18"/>
        </svg>
        {!isAll && <span className="upx-fdd-bricka">{activeIds.size}</span>}
      </button>

      {open && (
        <div className="upx-fdd-panel" role="listbox" aria-multiselectable="true" aria-label="Kategorier">
          <div className="upx-fdd-rubrik">Kategorier</div>
          {chips.map(c => {
            const count = counts[c.id] ?? 0
            const isAllRow = c.id === 'all'
            const selected = isAllRow ? isAll : activeIds.has(c.id as T)
            return (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`upx-fdd-item ${selected ? 'selected' : ''}`}
                onClick={() => {
                  if (isAllRow) onClear()
                  else onToggle(c.id as T)
                  // Stäng INTE — multi-select pattern. Bara "Allt" stänger.
                  if (isAllRow) setOpen(false)
                }}
              >
                {/* Checkbox-ruta (eller radio för Allt) */}
                <span className={`upx-fdd-check ${selected ? 'on' : ''} ${isAllRow ? 'radio' : ''}`} aria-hidden>
                  {selected && (
                    <svg viewBox="0 0 24 24" width="11" height="11" fill="none"
                      stroke="#fff" strokeWidth={3.5}
                      strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  )}
                </span>
                {ikonHtml && !isAllRow && <span className="upx-fdd-ikon" aria-hidden dangerouslySetInnerHTML={{ __html: ikonHtml(c.id as T) }} />}
                <span className="upx-fdd-item-label">{c.label}</span>
                <span className="upx-fdd-item-count">{count}</span>
              </button>
            )
          })}

          {/* Footer med "Rensa alla" — bara om något är valt */}
          {!isAll && (
            <div className="upx-fdd-footer">
              <button type="button" className="upx-fdd-clear" onClick={() => { onClear(); setOpen(false) }}>
                Rensa alla
              </button>
            </div>
          )}
        </div>
      )}

      <style>{`
        .upx-fdd { position: relative; flex-shrink: 0; }
        .upx-fdd-btn {
          position: relative;
          width: 38px; height: 38px; border-radius: 50%; border: 0;
          background: rgba(16, 42, 67, 0.06); color: #1e3a4c;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; -webkit-tap-highlight-color: transparent;
          transition: background 120ms ease, color 120ms ease;
        }
        .upx-fdd-btn:hover { background: rgba(16, 42, 67, 0.11); }
        .upx-fdd-btn.has-filter { background: var(--sea, #1e5c82); color: #fff; }
        .upx-fdd-bricka {
          position: absolute; top: -3px; right: -3px; min-width: 17px; height: 17px; padding: 0 4px;
          border-radius: 9px; background: #c2410c; color: #fff; font: 700 10.5px/17px 'Inter', sans-serif;
          text-align: center; box-shadow: 0 0 0 2px #fff;
        }
        .upx-fdd-panel {
          position: absolute;
          top: calc(100% + 12px);
          right: -6px;
          width: 280px;
          max-height: min(78dvh, 640px);
          overflow-y: auto;
          /* Nästan helt täckande: menyn ligger i sökkapselns glas, och glas i glas
             suddar inte det som ligger under, så listans text syntes igenom. */
          background: rgba(255, 255, 255, 0.98);
          -webkit-backdrop-filter: blur(26px) saturate(180%);
          backdrop-filter: blur(26px) saturate(180%);
          border-radius: 20px;
          border: 1px solid rgba(16, 42, 67, 0.12);
          padding: 8px;
          z-index: 1000;
          display: flex;
          flex-direction: column;
          gap: 1px;
          animation: upxFddIn 140ms ease-out;
        }
        .upx-fdd-rubrik { padding: 6px 10px 8px; font: 750 17px 'Inter', sans-serif; letter-spacing: -0.3px; color: #0d1d27; }
        @keyframes upxFddIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .upx-fdd-item {
          display: flex; align-items: center; gap: 11px;
          padding: 10px 10px; border-radius: 12px; background: transparent; border: none;
          color: #10212c; font-family: 'Inter', sans-serif; font-size: 15px; font-weight: 500;
          text-align: left; cursor: pointer; transition: background 100ms ease;
        }
        .upx-fdd-item:hover { background: rgba(16, 42, 67, 0.05); }
        .upx-fdd-item.selected { background: rgba(30, 92, 130, 0.09); color: var(--sea, #1e5c82); font-weight: 650; }
        .upx-fdd-item-label { flex: 1; }
        .upx-fdd-ikon { display: inline-flex; flex-shrink: 0; }
        .upx-fdd-ikon > span { width: 28px; height: 28px; border-radius: 9px; display: flex; align-items: center; justify-content: center; }
        .upx-fdd-item-count { color: #7a8a93; font-size: 13.5px; font-variant-numeric: tabular-nums; }
        .upx-fdd-item.selected .upx-fdd-item-count { color: var(--sea, #1e5c82); }
        .upx-fdd-check {
          width: 20px; height: 20px; flex-shrink: 0; border-radius: 6px;
          border: 1.6px solid rgba(16, 42, 67, 0.24); background: rgba(255, 255, 255, 0.7);
          display: inline-flex; align-items: center; justify-content: center;
          transition: background 100ms ease, border-color 100ms ease;
        }
        .upx-fdd-check.radio { border-radius: 50%; }
        .upx-fdd-check.on { background: var(--sea, #1e5c82); border-color: var(--sea, #1e5c82); }
        .upx-fdd-footer { margin-top: 4px; padding-top: 6px; border-top: 1px solid rgba(16, 42, 67, 0.08); display: flex; justify-content: flex-end; }
        .upx-fdd-clear {
          background: transparent; border: none; color: var(--sea, #1e5c82);
          font-family: 'Inter', sans-serif; font-size: 14px; font-weight: 650;
          padding: 8px 10px; border-radius: 10px; cursor: pointer;
        }
        .upx-fdd-clear:hover { background: rgba(30, 92, 130, 0.08); }
        [data-theme="dark"] .upx-fdd-btn { background: rgba(255, 255, 255, 0.1); color: #e6eef3; }
        [data-theme="dark"] .upx-fdd-btn.has-filter { background: #2f7fb0; color: #fff; }
        [data-theme="dark"] .upx-fdd-bricka { box-shadow: 0 0 0 2px #16232c; }
        [data-theme="dark"] .upx-fdd-panel { background: rgba(22, 35, 44, 0.98); border-color: rgba(255, 255, 255, 0.08); }
        [data-theme="dark"] .upx-fdd-rubrik, [data-theme="dark"] .upx-fdd-item { color: #e6eef3; }
        [data-theme="dark"] .upx-fdd-item.selected { background: rgba(47, 127, 176, 0.22); color: #9fd0ee; }
        [data-theme="dark"] .upx-fdd-item-count { color: #93a7b2; }
        [data-theme="dark"] .upx-fdd-check { background: transparent; border-color: rgba(255, 255, 255, 0.28); }
        @media (max-width: 900px) {
          .upx-fdd-panel { width: min(300px, calc(100vw - 24px)); }
        }
      `}</style>
    </div>
  )
}
