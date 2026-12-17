/**
 * Hjälpare för Färja och buss i Planera (2026-12-17, upplägg A). Rena
 * funktioner utan serverberoenden, så att både API:t och sidan kan använda dem.
 */
import type { BatHit, TripLeg, TripSummary } from './trafiklab'

export type ResaSvar = {
  error?: 'missing_dest' | 'invalid_date' | 'invalid_position' | 'no_transit' | 'unknown_destination' | 'stangd'
  skal?: string
  stangd?: string
  slug?: string
  destName?: string
  originName?: string
  fran?: 'hamn' | 'position'
  date?: string | null
  note?: string | null
  bestallning?: string | null
  bestallningTabell?: string | null
  tidsObs?: string | null
  reseplanerare?: { namn: string; url: string }
  trips?: TripSummary[]
  hem?: TripSummary | null
  fel?: 'ingen_nyckel' | 'api_fel' | 'kvot' | 'timeout' | null
  /** Båtar som lägger till vid ön den dagen, när ingen hel resa hittades (2026-12-17). */
  batarHit?: BatHit[]
  /** Första hela resan de närmaste dagarna, när den valda dagen saknar resor. */
  nastaResa?: { date: string; startTime: string; endTime: string } | null
  /** Hur många dagar efter den valda som söktes. */
  nastaSokt?: number
}

/**
 * Dagarna att söka nästa resa på (2026-12-17): dagarna efter den valda, till och med
 * en vecka från i dag, samma dagar som sidans dagknappar visar. Tom lista om den
 * valda dagen redan är den sista.
 */
export function nastaSokdagar(dag: string, idag: string, sistaOffset = 7): string[] {
  const dagMs = Date.parse(`${dag}T12:00:00Z`), idagMs = Date.parse(`${idag}T12:00:00Z`)
  if (Number.isNaN(dagMs) || Number.isNaN(idagMs)) return []
  const ut: string[] = []
  for (let ms = dagMs + 86_400_000; ms <= idagMs + sistaOffset * 86_400_000; ms += 86_400_000) {
    ut.push(new Date(ms).toISOString().slice(0, 10))
  }
  return ut
}

/** Sverige med marginal. Allt annat avvisas, så att en felaktig position inte ger en konstig resa. */
export function giltigPosition(p: { lat: number; lng: number }): boolean {
  return Number.isFinite(p.lat) && Number.isFinite(p.lng)
    && p.lat >= 55 && p.lat <= 69.2 && p.lng >= 10.5 && p.lng <= 24.3
}

function minuter(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/**
 * Hur länge man hinner vara på ön: från att resan dit kommer fram till att
 * sista båten hem lämnar ön. null när någon tid saknas eller resorna gäller
 * olika dagar. Negativt eller noll betyder att sista båten går innan man är framme.
 */
export function tidPaOn(dit: Pick<TripSummary, 'endTime' | 'endDate' | 'startDate'>, hem: Pick<TripSummary, 'startDate' | 'legs'> | null): number | null {
  if (!hem || hem.legs.length === 0) return null
  const framme = minuter(dit.endTime)
  const avgar = minuter(hem.legs[0]!.fromTime)
  if (framme === null || avgar === null) return null
  const ditDag = dit.endDate || dit.startDate
  if (ditDag && hem.startDate && ditDag !== hem.startDate) return null
  return avgar - framme
}

export function fmtMin(min: number): string {
  const h = Math.floor(min / 60), m = min % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

export type BenSlag = 'bat' | 'buss' | 'tag' | 'tunnelbana' | 'sparvagn' | 'ovrigt'

/**
 * Trafikslaget för ett ben. Båt känns igen på catCode 8 (färja, se TripLeg.catCode
 * i trafiklab.ts) eller kategoritexten; övriga bara på kategoritexten från
 * ResRobot (t.ex. "Länstrafik - Buss"), eftersom bara färjans kod är belagd här.
 */
export function benSlag(l: Pick<TripLeg, 'category' | 'catCode' | 'cls'>): BenSlag {
  const k = (l.category ?? '').toLowerCase()
  if (l.catCode === '8' || l.cls === '256' || k.includes('färja') || k.includes('båt')) return 'bat'
  if (k.includes('tunnelbana')) return 'tunnelbana'
  if (k.includes('spårvagn') || k.includes('lokalbana')) return 'sparvagn'
  if (k.includes('buss')) return 'buss'
  if (k.includes('tåg')) return 'tag'
  return 'ovrigt'
}

/** ISO-datum i dag och de närmaste dagarna, i svensk tid. */
export function kommandeDagar(idag: string, antal: number): string[] {
  const ut: string[] = []
  for (let i = 0; i < antal; i++) {
    const d = new Date(`${idag}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() + i)
    ut.push(d.toISOString().slice(0, 10))
  }
  return ut
}

/** "I dag", "I morgon" eller "Lör 19 dec". */
export function dagEtikett(iso: string, idag: string): string {
  if (iso === idag) return 'I dag'
  if (iso === kommandeDagar(idag, 2)[1]) return 'I morgon'
  const d = new Date(`${iso}T12:00:00Z`)
  const s = d.toLocaleDateString('sv-SE', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(/\./g, '')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/**
 * "Stockholm Strömkajen" → "Strömkajen" och "Göteborg Saltholmen" → "Saltholmen", där
 * kajen är känd utan stadens namn, och "Stockholm Centralstation" → "Stockholm C". Övriga lämnas hela.
 */
export function kortHamn(namn: string): string {
  return namn.replace(/^Stockholm (Strömkajen)$/, '$1').replace(/^Göteborg (Saltholmen)$/, '$1')
    // "Stockholm C" är det namn stationen har på skyltar och biljetter.
    .replace(/^(Stockholm|Göteborg) Centralstation$/, '$1 C')
}

/** "Grinda Södra bryggan (Värmdö kn)" → "Grinda Södra bryggan": kommunen i Trafiklabs namn hjälper ingen på bryggan. */
export function rensaHallplats(namn: string): string {
  return namn.replace(/\s*\([^()]*\bkn\)\s*$/, '').trim()
}
