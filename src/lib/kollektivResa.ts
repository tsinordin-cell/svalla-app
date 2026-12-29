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
  hemresaObs?: string | null
  reseplanerare?: { namn: string; url: string }
  trips?: TripSummary[]
  hem?: TripSummary | null
  fel?: 'ingen_nyckel' | 'api_fel' | 'kvot' | 'timeout' | null
  felKod?: string | null
  /** Båtar som lägger till vid ön den dagen, när ingen hel resa hittades (2026-12-17). */
  batarHit?: BatHit[]
  /** Första hela resan de närmaste dagarna, när den valda dagen saknar resor. */
  nastaResa?: { date: string; startTime: string; endTime: string } | null
  /** Hur många dagar efter den valda som söktes. */
  nastaSokt?: number
  /**
   * Bryggan där resan är ihopsatt (2026-12-17, Gräskö): reseplaneraren hittar ingen hel
   * resa, så resan till bryggan och båten därifrån har sökts var för sig. null annars.
   */
  bytesVid?: string | null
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

/**
 * Minsta tid mellan att man är framme vid bryggan och att båten går, och mellan att
 * båten är framme och att resan vidare startar, när en resa sätts ihop av två sökningar
 * (2026-12-17). Vårt eget val, inte operatörens: reseplaneraren räknar bytet annars själv.
 */
export const BYTESMARGINAL_MIN = 5

const tidSomText = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** HH:MM plus minuter, samma dag. null om tiden är fel eller passerar midnatt. */
export function plusMinuter(hhmm: string, min: number): string | null {
  const m = minuter(hhmm)
  if (m === null || m + min >= 24 * 60) return null
  return tidSomText(m + min)
}

/** När man är framme: sista benet, promenaden sist medräknad. */
export function framVid(t: TripSummary): string {
  const ben = t.allLegs?.length ? t.allLegs : t.legs
  return ben[ben.length - 1]?.toTime || t.endTime
}

/** När man lämnar bryggan: första benet, promenaden därifrån medräknad. */
function lamnar(t: TripSummary): string {
  const ben = t.allLegs?.length ? t.allLegs : t.legs
  return ben[0]?.fromTime || t.startTime
}

function lagIhop(a: TripSummary, b: TripSummary): TripSummary {
  const start = minuter(a.startTime), slut = minuter(b.endTime)
  const legs = [...a.legs, ...b.legs]
  return {
    durationMin: start !== null && slut !== null ? slut - start : a.durationMin + b.durationMin,
    startTime: a.startTime,
    startDate: a.startDate,
    endTime: b.endTime,
    endDate: b.endDate,
    changes: Math.max(0, legs.length - 1),
    legs,
    allLegs: [...(a.allLegs?.length ? a.allLegs : a.legs), ...(b.allLegs?.length ? b.allLegs : b.legs)],
    cancelled: a.cancelled || b.cancelled || undefined,
  }
}

const sammaDag = (t: TripSummary, date: string) => t.startDate === date && (!t.endDate || t.endDate === date)

/**
 * Resor dit som två sökningar (2026-12-17, Gräskö): resan till bryggan och båten därifrån.
 * Varje båt får den resa till bryggan som är framme senast, minst BYTESMARGINAL_MIN före
 * avgång. Båtar man inte hinner till samma dag tas bort. I tidsordning.
 */
export function kombineraDit(tillBrygga: TripSummary[], batar: TripSummary[], date: string): TripSummary[] {
  const ut = new Map<string, TripSummary>()
  for (const b of batar) {
    if (!sammaDag(b, date)) continue
    const avgar = minuter(lamnar(b))
    if (avgar === null) continue
    let basta: TripSummary | null = null
    for (const t of tillBrygga) {
      if (!sammaDag(t, date)) continue
      const framme = minuter(framVid(t))
      if (framme === null || framme + BYTESMARGINAL_MIN > avgar) continue
      if (!basta || framVid(t) > framVid(basta) || (framVid(t) === framVid(basta) && t.startTime > basta.startTime)) basta = t
    }
    if (!basta) continue
    // Samma resa till bryggan används bara för den första båten den hinner till:
    // ingen väntar på bryggan till en senare båt när en tidigare går.
    const nyckel = `${basta.startTime}|${framVid(basta)}`
    const forra = ut.get(nyckel)
    if (!forra || b.endTime < forra.endTime) ut.set(nyckel, lagIhop(basta, b))
  }
  // Bara resor som ingen annan slår: en resa som startar tidigare och kommer fram
  // senare än en annan visas inte (granskningen 2026-12-17: 15:04→17:25 och 15:04→18:50).
  return utanSlagna([...ut.values()])
}

/**
 * Tar bort resor som en annan resa samma dag slår: startar senare eller samtidigt och
 * är framme tidigare eller samtidigt (granskningen 2026-12-17: Finnhamn 06:33 och 06:46
 * var båda framme 09:15, och då behövs bara 06:46). Lika resor behåller den första.
 * I tidsordning.
 */
export function utanSlagna<T extends Pick<TripSummary, 'startTime' | 'endTime' | 'startDate'>>(resor: T[]): T[] {
  const slar = (u: T, t: T) => (u.startDate ?? '') === (t.startDate ?? '') && u.startTime >= t.startTime && u.endTime <= t.endTime
  return resor
    .filter((t, i) => !resor.some((u, j) => j !== i && slar(u, t) && (u.startTime > t.startTime || u.endTime < t.endTime || j < i)))
    .sort((x, y) => x.startTime.localeCompare(y.startTime))
}

/** Sant om någon resa i listan har ett båtben (granskningen 2026-12-17: mål som nås med buss). */
export function harBat(resor: Pick<TripSummary, 'legs'>[]): boolean {
  return resor.some(t => t.legs.some(l => l.catCode === '8' || l.cls === '256'))
}

/**
 * Hemresan som två sökningar: dagens sista båt till bryggan och den första resan
 * därifrån som startar minst BYTESMARGINAL_MIN efter att båten är framme. null om
 * någon del saknas.
 */
export function kombineraHem(bat: TripSummary | null, franBrygga: TripSummary[], date: string): TripSummary | null {
  if (!bat || !sammaDag(bat, date)) return null
  const framme = minuter(framVid(bat))
  if (framme === null) return null
  const vidare = franBrygga
    .filter(t => sammaDag(t, date))
    .filter(t => { const m = minuter(lamnar(t)); return m !== null && m >= framme + BYTESMARGINAL_MIN })
    .sort((x, y) => lamnar(x).localeCompare(lamnar(y)) || x.endTime.localeCompare(y.endTime))[0]
  return vidare ? lagIhop(bat, vidare) : null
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
 * kajen är känd utan stadens namn, och "Stockholm Centralstation" → "Stockholm C".
 * Samma sak för knutpunkterna i FRÅN-väljaren. Övriga lämnas hela.
 */
export function kortHamn(namn: string): string {
  return namn.replace(/^Stockholm (Strömkajen)$/, '$1').replace(/^Göteborg (Saltholmen)$/, '$1')
    // "Stockholm C" är det namn stationen har på skyltar och biljetter.
    .replace(/^(Stockholm|Göteborg) Centralstation$/, '$1 C')
    .replace(/^Karlskrona Centralstation$/, 'Karlskrona C')
    .replace(/^Slussen bussterminal$/, 'Slussen')
    .replace(/^Nynäshamn färjeterminal$/, 'Nynäshamn')
    .replace(/^Dalarö Hotellbryggan$/, 'Dalarö')
    .replace(/^Åsättra \(Ljusterö\) brygga$/, 'Åsättra')
    .replace(/^Furusund brygga$/, 'Furusund')
}

/**
 * Var resan räknas från, i rubriken och texterna (putsen 2026-12-17, Toms "Ja, putsa
 * först"): från Stockholm C börjar resan oftast med en promenad till T-Centralen eller
 * Cityterminalen, så "Från Stockholm C" stämde inte med första avgången. Centralstationerna
 * blir "centrala Stockholm" och "centrala Göteborg"; bryggorna heter som i kortHamn.
 */
export function startEtikett(namn: string): string {
  const m = /^(Stockholm|Göteborg|Karlskrona) (Centralstation|C)$/.exec(namn.trim())
  return m ? `centrala ${m[1]}` : kortHamn(namn)
}

/** "Grinda Södra bryggan (Värmdö kn)" → "Grinda Södra bryggan": kommunen i Trafiklabs namn hjälper ingen på bryggan. */
export function rensaHallplats(namn: string): string {
  return namn.replace(/\s*\([^()]*\bkn\)\s*$/, '').trim()
}
