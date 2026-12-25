/**
 * trafiklab.ts — server-side wrapper kring ResRobot Journey Planner v2.1.
 *
 * ResRobot är Trafiklabs nationella reseplanerare och täcker SL,
 * Waxholmsbolaget, Pendelbåten, SJ, Västtrafik m.fl. Vi använder
 * `/trip`-endpoint för att hämta hela resor (hem → ö) inklusive byten,
 * eftersom resa till skärgårds-öar nästan alltid kräver buss/t-bana
 * + båt. En ren `/departureBoard` på Strömkajen ger bara t-bana och
 * bussar — inte de båtar vi vill visa.
 *
 * API-nyckeln måste sättas i Vercel:
 *   TRAFIKLAB_RESROBOT_KEY=<din nyckel från trafiklab.se>
 *
 * Detta API:et används bara server-side (API-routes). Nyckeln läcker
 * aldrig till klienten.
 */

import { kombineraDit, kombineraHem, plusMinuter, BYTESMARGINAL_MIN } from './kollektivResa'
import {
  arNyckelFel,
  klassificeraResRobotFel,
  type TripFel,
} from './resrobotFel'

export type { TripFel }

const RESROBOT_BASE = 'https://api.resrobot.se/v2.1'
const KEY = process.env.TRAFIKLAB_RESROBOT_KEY

// In-memory cache. Räcker för Vercel serverless: varje warm function
// återanvänder Map:en, kalla starter ger ett extra anrop. För tyngre
// trafik byt mot Vercel KV / Upstash.
type CacheEntry<T> = { data: T; expiresAt: number }
const cache = new Map<string, CacheEntry<unknown>>()
const TTL_MS = 5 * 60 * 1000 // 5 min — tillräckligt fräscht för avgångstavla

/**
 * Hur länge ett ResRobot-svar återanvänds (sekunder), 2026-12-23. Var 60 överallt.
 * Rutan Sista båten ställer 8 till 12 frågor per hämtning och hämtar om varje minut.
 * Kvoten tog slut 2026-12-23.
 *
 * KÄLLA: https://www.trafiklab.se/api/our-apis/resrobot-v21/route-planner/ — "The static
 * data used for this API is updated when changes are made, at most once per day." (läst 2026-11-28)
 *
 * Dagens resor: 10 minuter, inte längre. Källan säger inget om inställda turer, och rutan
 * Sista båten visar "Inställd" när svaret säger det. 600 är också vad /farjor och /rutter
 * lovar; ett lägre tal här sänker hela sidans revalidate i Next.
 * Andra dagar: 30 minuter. Där är det bara tidtabellen som kan ändras.
 */
export const CACHE_IDAG_S = 10 * 60
export const CACHE_ANNAN_DAG_S = 30 * 60

export function cacheSekunder(date: string): number {
  return date === nuIStockholm().date ? CACHE_IDAG_S : CACHE_ANNAN_DAG_S
}

function cacheGet<T>(key: string): T | null {
  const hit = cache.get(key)
  if (!hit) return null
  if (hit.expiresAt < Date.now()) {
    cache.delete(key)
    return null
  }
  return hit.data as T
}

function cacheSet<T>(key: string, data: T, ttlMs = TTL_MS): void {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs })
}

// Spärr när ResRobot nyss sagt att kvoten är slut eller nyckeln nekas.
// Samma mönster som foto-API:t mot Google: ett nej gäller hela nyckeln, så
// nästa ö, färjerutt eller hälsokontroll ska inte hamra samma nej igen.
// API_QUOTA (månads- eller dygnskvot) vilar längre än 429 (tillfällig takt).
const KVOT_SPARR_MS = 10 * 60 * 1000
const TAKT_SPARR_MS = 60 * 1000
const NYCKEL_SPARR_MS = 5 * 60 * 1000
let sparrTill = 0
let sparrFel: TripFel | null = null
let sparrKod: string | null = null

/** Pågående identiska anrop delas, så två rutor på samma ö inte blir två ResRobot-frågor. */
const pagaendeTrip = new Map<string, Promise<TripResult>>()
const pagaendeAnkomst = new Map<string, Promise<BatHit[]>>()

export function nollstallResRobotSparr(): void {
  sparrTill = 0
  sparrFel = null
  sparrKod = null
}

export function resrobotSparrFel(): TripFel | null {
  if (Date.now() < sparrTill && sparrFel) return sparrFel
  return null
}

function sattSparr(fel: TripFel, status: number, errorCode: string | null): void {
  if (fel === 'kvot') {
    const takt = (status === 429 || errorCode === 'API_TOO_MANY_REQUESTS') && errorCode !== 'API_QUOTA'
    sparrTill = Date.now() + (takt ? TAKT_SPARR_MS : KVOT_SPARR_MS)
    sparrFel = 'kvot'
    sparrKod = errorCode
    return
  }
  if (arNyckelFel(status, errorCode)) {
    sparrTill = Date.now() + NYCKEL_SPARR_MS
    sparrFel = 'api_fel'
    sparrKod = errorCode
  }
}

function sparrSvar(): TripResult | null {
  const fel = resrobotSparrFel()
  if (!fel) return null
  return { trips: [], fel, errorCode: sparrKod }
}


// ─── Tid i Stockholm ────────────────────────────────────────────────────────

/**
 * "Nu" i Europe/Stockholm, nedrundat till närmaste 5 minuter.
 *
 * Bakgrund 2026-09-21: /api/transit/departures?dest=moja svarade med resor
 * från 19 september på morgonen den 21:a. ResRobot-anropet gjordes utan
 * date/time, så URL:en var identisk varje gång och Next.js datacache
 * (revalidate 60) serverade ett två dagar gammalt svar när omhämtningen
 * misslyckats (ResRobot-timeout eller kvot). Ö-sidorna visade Möjabåten
 * "13:30" som nästa avgång — lördagens. Med datum och tid i anropet byts
 * cachenyckeln var femte minut och gammalt kan inte överleva.
 */
export function nuIStockholm(nu: Date = new Date()): { date: string; time: string } {
  const delar = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(nu)
  const v = (typ: string) => delar.find(d => d.type === typ)?.value ?? '00'
  const min = Math.floor(Number(v('minute')) / 5) * 5
  return { date: `${v('year')}-${v('month')}-${v('day')}`, time: `${v('hour')}:${String(min).padStart(2, '0')}` }
}

/** Sant om resan startar före dagens datum i Stockholm — gammal data, ska bort. */
export function arGammalResa(startDate: string, idag: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(startDate) && startDate < idag
}

// ─── Typer ──────────────────────────────────────────────────────────────────

export interface TripLeg {
  /** "Walk", "Länstrafik - Färja", "Länstrafik - Buss" osv. */
  category: string
  /** Operatör: "Waxholmsbolaget", "SL", "SJ" — null för walk-legs. */
  operator: string | null
  /** Linjenummer eller namn — null för walk-legs. */
  line: string | null
  /** Avgångshållplats (namn). */
  fromName: string
  /** Planerad HH:MM. */
  fromTime: string
  /** Ankomsthållplats (namn). */
  toName: string
  /** Planerad HH:MM. */
  toTime: string
  /** Sant om legen är promenad. Vi visar dem som "byte". */
  isWalk: boolean
  /** Realtid HH:MM (om operatören rapporterar — annars undefined). */
  rtFromTime?: string
  rtToTime?: string
  /** Försening i minuter beräknat från rtFromTime - fromTime (kan vara negativt om tidigare). */
  delayMin?: number
  /** Sant om operatören har markerat resan som inställd. */
  cancelled?: boolean
  /**
   * revision 2026-10-02: ResRobots kodfält för trafikslag, som strängar.
   * KÄLLA: trafiklab.se/api/our-apis/resrobot-v21/common/ (läst 2026-10-02):
   * catCode 8 = "Ferries"; cls har samma koder som `products` i frågan
   * (256 = färja). Dokumentationen kallar catCode Integer men exemplen har
   * strängar ("catCode": "4"), därför String(). Saknas på promenadben.
   */
  catCode?: string
  cls?: string
}

export interface TripSummary {
  /** Total restid i minuter. */
  durationMin: number
  /** Avgångstid HH:MM (första leg). */
  startTime: string
  /** Datum YYYY-MM-DD (för avgång). */
  startDate: string
  /** Ankomsttid HH:MM (sista leg). */
  endTime: string
  /**
   * Datum YYYY-MM-DD för ankomsten (sista benets Destination). Sista båten
   * 2026-11-03: en resa som kommer fram nästa morgon är ingen väg hem i dag.
   * Tom om ResRobot inte anger det.
   */
  endDate?: string
  /** Antal byten = legs - 1 (förenkling). */
  changes: number
  /** Endast transport-legs (utan walks) — det användaren bryr sig om. */
  legs: TripLeg[]
  /** Alla legs inkl. walks — för debugging. */
  allLegs: TripLeg[]
  /** Sant om någon leg är inställd. */
  cancelled?: boolean
  /** Sant om någon leg har försening >= 1 min. */
  hasDelay?: boolean
  /** Max försening bland alla transport-legs (min). */
  maxDelayMin?: number
}

// ─── ResRobot raw-typer (subset, det vi använder) ───────────────────────────

interface ResRobotProduct {
  operator?: string
  line?: string
  catOutL?: string
  name?: string
  // revision 2026-10-02: se TripLeg.catCode/cls.
  catCode?: string | number
  cls?: string | number
}

interface ResRobotPoint {
  name?: string
  time?: string
  date?: string
  /** Realtid om operatören rapporterar — annars undefined. */
  rtTime?: string
  rtDate?: string
}

interface ResRobotLeg {
  type?: string
  /** ResRobot sätter true om leg är inställd. */
  cancelled?: boolean
  Origin?: ResRobotPoint
  Destination?: ResRobotPoint
  Product?: ResRobotProduct[] | ResRobotProduct
}

interface ResRobotTrip {
  duration?: string // ISO 8601: "PT1H45M"
  LegList?: { Leg?: ResRobotLeg[] }
}

interface ResRobotTripResponse {
  Trip?: ResRobotTrip[]
  /** revision 2026-10-02: t.ex. "SVC_NO_RESULT" (HTTP 200) när sökningen inte gav några resor. */
  errorCode?: string
}

// ─── Hjälpare ───────────────────────────────────────────────────────────────

/**
 * Restid mellan första transportlegets avgång och sista legets ankomst.
 * ResRobots `duration` räknar från sökpunkten och tar med gångtiden dit
 * (Strömkajen → Slussen ≈ 30 min), så "06:38 → 08:07" visades som 2 h 1 min
 * på ösidor, sista båten-panelen och i dagsplaneraren. Mätt 2026-09-29 mot
 * Grinda. Över midnatt räknas +24 h. Saknas tider används ResRobots värde.
 */
export function restidFranTider(startTime: string, endTime: string, fallbackMin: number): number {
  const m = /^(\d{1,2}):(\d{2})/
  const a = startTime.match(m), b = endTime.match(m)
  if (!a || !b) return fallbackMin
  let d = (Number(b[1]) * 60 + Number(b[2])) - (Number(a[1]) * 60 + Number(a[2]))
  if (d < 0) d += 24 * 60
  return d
}

function parseIsoDuration(iso: string | undefined): number {
  if (!iso) return 0
  // "PT1H45M" -> 105 min. Stödjer även "PT45M" och "PT2H".
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/)
  if (!match) return 0
  const h = match[1] ? parseInt(match[1], 10) : 0
  const m = match[2] ? parseInt(match[2], 10) : 0
  return h * 60 + m
}

function asProduct(p: ResRobotLeg['Product']): ResRobotProduct {
  if (Array.isArray(p)) return p[0] ?? {}
  return p ?? {}
}

/** Beräknar försening i minuter (rtTime - planned). Returnerar undefined om rtTime saknas. */
function calcDelayMin(planned: string, rt: string | undefined): number | undefined {
  if (!rt || !planned) return undefined
  const [ph, pm] = planned.split(':').map(Number)
  const [rh, rm] = rt.split(':').map(Number)
  if ([ph, pm, rh, rm].some(n => Number.isNaN(n))) return undefined
  // Använd minuter sedan midnatt. Hantera dygnsöverlapp grovt (om diff > 12h, anta cross-midnight).
  let diff = (rh! * 60 + rm!) - (ph! * 60 + pm!)
  if (diff > 12 * 60) diff -= 24 * 60
  if (diff < -12 * 60) diff += 24 * 60
  return diff
}

function normalizeLeg(raw: ResRobotLeg): TripLeg {
  const product = asProduct(raw.Product)
  // Promenad eller byte: typen säger det, eller benet saknar trafikslag helt.
  // Ett ben utan linjenummer men med trafikslag, till exempel en färja, är
  // inte promenad (P0 2026-11-02, Kontrollanten runda 5: annars hämtades
  // rubrik och tid i "Sista båten" från nästa färjeben).
  const typ = (raw.type ?? '').toUpperCase()
  const isWalk = typ === 'WALK' || typ === 'TRSF'
    || (!product.line && product.catCode == null && product.cls == null)
  const fromTime = (raw.Origin?.time ?? '').slice(0, 5)
  const toTime = (raw.Destination?.time ?? '').slice(0, 5)
  const rtFromTime = raw.Origin?.rtTime ? raw.Origin.rtTime.slice(0, 5) : undefined
  const rtToTime = raw.Destination?.rtTime ? raw.Destination.rtTime.slice(0, 5) : undefined
  const delayMin = calcDelayMin(fromTime, rtFromTime)
  return {
    category: product.catOutL ?? (isWalk ? 'Promenad' : 'Okänd'),
    operator: product.operator ?? null,
    line: product.line ?? null,
    fromName: raw.Origin?.name ?? '?',
    fromTime,
    toName: raw.Destination?.name ?? '?',
    toTime,
    isWalk,
    rtFromTime,
    rtToTime,
    delayMin,
    cancelled: raw.cancelled === true || undefined,
    catCode: product.catCode != null ? String(product.catCode) : undefined,
    cls: product.cls != null ? String(product.cls) : undefined,
  }
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Hämtar nästa N resor från `originId` till `destId`.
 *
 * Skiljer FEL från TOMT. Den gamla varianten returnerade [] i fem olika
 * lägen — saknad nyckel, HTTP-fel, 429 kvot, timeout och äkta noll resor —
 * vilket gjorde ett API-fel omöjligt att skilja från "inga båtar ikväll".
 *
 * 2026-08-11 kostade det oss ett felaktigt svar till användare: uppslaget för
 * Möja gav [] och Thorkel beskrev då en rutt ur minnet, via fel hamn. Utan
 * felorsaken kunde varken han eller UI:t säga vad som egentligen hänt.
 *
 * Med `departAfter` kan man fråga efter resor som startar EFTER ett specifikt
 * datum/tid — används för "sista båten"-feature: vi pingar sent på dagen.
 */
export type TripResult = {
  trips: TripSummary[]
  /** null = uppslaget lyckades. Tom trips + fel: null betyder ÄKTA inga avgångar. */
  fel: TripFel | null
  /**
   * revision 2026-10-02: ResRobots errorCode ur svarskroppen, när det fanns
   * en (t.ex. 'SVC_NO_RESULT', 'API_QUOTA'). 2026-12-23: `fel` följer samma
   * koder som färjelagret. API_QUOTA och API_TOO_MANY_REQUESTS blir kvot,
   * även när HTTP-koden är 400. 401/403 och API_AUTH blir api_fel.
   */
  errorCode?: string | null
}

/**
 * revision 2026-10-02: trafikslaget "färja" i ResRobots `products`-filter.
 * KÄLLA: trafiklab.se/api/our-apis/resrobot-v21/common/ (läst 2026-10-02):
 * produktklass 256 = "Ferries and international ferries". Parametern
 * `products` på /trip filtrerar resorna på trafikslag redan i sökningen
 * (trafiklab.se/api/our-apis/resrobot-v21/route-planner/). Promenadben är
 * inget trafikslag och påverkas inte.
 */
export const RESROBOT_PRODUKT_FARJA = 256

/**
 * Startpunkt som koordinat (2026-12-17, Färja och buss i Planera). ResRobot tar
 * originCoordLat/originCoordLong i stället för originId och räknar själv ut
 * promenaden till första hållplatsen.
 * KÄLLA: https://www.trafiklab.se/api/trafiklab-apis/resrobot-v21/route-planner — "Either originId or originCoordLat+originCoordLong are required", "Coordinates of the origin. ResRobot will calculate walking legs if needed" (läst 2026-12-16)
 */
export type TripPosition = { lat: number; lng: number }

/** Avrundar till tre decimaler (ungefär 100 m): räcker för resan och skickar inte exakt plats vidare. */
export function avrundaPosition(p: TripPosition): TripPosition {
  return { lat: Math.round(p.lat * 1000) / 1000, lng: Math.round(p.lng * 1000) / 1000 }
}

export async function fetchTripsResult(
  originId: string | TripPosition,
  destId: string,
  numTrips = 4,
  departAfter?: { date: string; time: string }, // YYYY-MM-DD + HH:MM
  // revision 2026-10-02: valfritt trafikslagsfilter (bitmask). Utelämnat =
  // alla trafikslag, precis som förut, så befintliga anropare påverkas inte.
  // cacheS: egen cachetid i sekunder, för listor som inte ska hämta om var tionde minut.
  opts?: { products?: number; cacheS?: number },
): Promise<TripResult> {
  if (!KEY) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[trafiklab] TRAFIKLAB_RESROBOT_KEY saknas')
    }
    return { trips: [], fel: 'ingen_nyckel' }
  }

  // Utan uttryckligt avgångsdatum: från nu (Stockholm-tid, 5-minutersrutor).
  // Se nuIStockholm för varför det inte får utelämnas.
  const fran = departAfter ?? nuIStockholm()
  const products = opts?.products
  const cacheS = opts?.cacheS ?? cacheSekunder(fran.date)
  // revision 2026-10-02: filtret ingår i cachenyckeln, annars kunde en
  // båtsökning få en allt-trafik-sökning ur cachen (och tvärtom).
  const pos = typeof originId === 'string' ? null : avrundaPosition(originId)
  const ursprung = pos ? `pos${pos.lat},${pos.lng}` : originId
  const cacheKey = `trip:${ursprung}:${destId}:${numTrips}:${fran.date}:${fran.time}${products ? `:p${products}` : ''}`
  const hit = cacheGet<TripSummary[]>(cacheKey)
  if (hit) return { trips: hit, fel: null }

  const sparrad = sparrSvar()
  if (sparrad) return sparrad

  const pagaende = pagaendeTrip.get(cacheKey)
  if (pagaende) return pagaende

  const jobb = hamtaTripsFranResRobot(originId, destId, numTrips, fran, products, pos, cacheKey, cacheS)
  pagaendeTrip.set(cacheKey, jobb)
  try {
    return await jobb
  } finally {
    if (pagaendeTrip.get(cacheKey) === jobb) pagaendeTrip.delete(cacheKey)
  }
}

async function hamtaTripsFranResRobot(
  originId: string | TripPosition,
  destId: string,
  numTrips: number,
  fran: { date: string; time: string },
  products: number | undefined,
  pos: TripPosition | null,
  cacheKey: string,
  cacheS: number,
): Promise<TripResult> {
  const url = new URL(`${RESROBOT_BASE}/trip`)
  if (pos) {
    url.searchParams.set('originCoordLat', String(pos.lat))
    url.searchParams.set('originCoordLong', String(pos.lng))
  } else {
    url.searchParams.set('originId', originId as string)
  }
  url.searchParams.set('destId', destId)
  url.searchParams.set('numF', String(numTrips))
  url.searchParams.set('format', 'json')
  url.searchParams.set('accessId', KEY ?? '')
  url.searchParams.set('date', fran.date)
  url.searchParams.set('time', fran.time)
  if (products) url.searchParams.set('products', String(products))

  try {
    const res = await fetch(url.toString(), {
      // ResRobot är inte alltid blixtsnabb — 8 sek timeout via AbortController
      signal: AbortSignal.timeout(8000),
      // Delad cache. Var 'no-store', vilket TYST gjorde varje sida som rör färjedata
      // dynamisk (uppmätt 2026-08-12: /farjor x-vercel-cache: MISS på varje anrop).
      // Tiderna: se cacheSekunder.
      next: { revalidate: cacheS },
    })
    if (!res.ok) {
      // revision 2026-10-02: errorCode läses ur kroppen. 2026-12-23: API_QUOTA
      // kommer som HTTP 400 med errorCode API_QUOTA, inte bara som 429.
      // 401/403 och API_AUTH förblir api_fel så nyckelfel syns skilt från kvot.
      const kropp = (await res.json().catch(() => null)) as { errorCode?: unknown } | null
      const errorCode = typeof kropp?.errorCode === 'string' ? kropp.errorCode : null
      const fel = klassificeraResRobotFel(res.status, errorCode)
      sattSparr(fel, res.status, errorCode)
      return { trips: [], fel, errorCode }
    }
    const data = (await res.json()) as ResRobotTripResponse
    const trips = (data.Trip ?? []).map<TripSummary>((t) => {
      const allLegs = (t.LegList?.Leg ?? []).map(normalizeLeg)
      const legs = allLegs.filter((l) => !l.isWalk)
      const first = legs[0] ?? allLegs[0]
      const last = legs[legs.length - 1] ?? allLegs[allLegs.length - 1]
      // Datum kommer från ResRobot's första Origin — det är där resan startar.
      const startDate = (t.LegList?.Leg?.[0]?.Origin?.date ?? '').slice(0, 10)
      const rawLegs = t.LegList?.Leg ?? []
      const endDate = (rawLegs[rawLegs.length - 1]?.Destination?.date ?? '').slice(0, 10)
      const cancelled = legs.some(l => l.cancelled)
      const maxDelayMin = legs.reduce((max, l) => {
        const d = l.delayMin ?? 0
        return d > max ? d : max
      }, 0)
      const startTime = first?.fromTime ?? ''
      const endTime = last?.toTime ?? ''
      return {
        durationMin: restidFranTider(startTime, endTime, parseIsoDuration(t.duration)),
        startTime,
        startDate,
        endTime,
        endDate: endDate || undefined,
        changes: Math.max(0, legs.length - 1),
        legs,
        allLegs,
        cancelled: cancelled || undefined,
        hasDelay: maxDelayMin >= 1 || undefined,
        maxDelayMin: maxDelayMin >= 1 ? maxDelayMin : undefined,
      }
    })
      .filter((t) => t.legs.length > 0)
      // Hängslen till livremmen ovan: en resa som startade i går är aldrig "nästa avgång".
      .filter((t) => !arGammalResa(t.startDate, fran.date))
    cacheSet(cacheKey, trips, cacheS * 1000)
    return { trips, fel: null, errorCode: typeof data.errorCode === 'string' ? data.errorCode : null }
  } catch {
    // AbortError (8 s timeout) eller nätverksfel.
    return { trips: [], fel: 'timeout' }
  }
}

/**
 * Bakåtkompatibel wrapper. Nya anropare bör använda fetchTripsResult och
 * skilja fel från tomt — se kommentaren vid TripResult.
 */
export async function fetchTrips(
  originId: string,
  destId: string,
  numTrips = 4,
  departAfter?: { date: string; time: string },
): Promise<TripSummary[]> {
  const { trips } = await fetchTripsResult(originId, destId, numTrips, departAfter)
  return trips
}

/**
 * Hämtar dagens SISTA avgång från `originId` till `destId`.
 *
 * Strategi: ResRobot v2.1 har max numF=6, så vi frågar från två start-tider
 * (14:00 + 19:00) och slår ihop. Det fångar både eftermiddagsavgångar och
 * sena kvällsturer — viktigt för öar med tät trafik där 6 trips från 14:00
 * inte sträcker sig till kvällens sista. Varje start-tid frågas både med
 * bara färjor och med alla trafikslag (se kommentaren vid fetchLastTripOfDayMedFel).
 *
 * Returnerar null om ingen kvarvarande avgång finns idag (sista båten har
 * redan gått, eller helt enkelt ingen ytterligare båt idag).
 *
 * Used by: /api/transit/last-departure för "sista båten tillbaka"-feature
 * på ösidor och Thorkel guide.
 */
export async function fetchLastTripOfDay(
  originId: string,
  destId: string,
  todayISO?: string, // YYYY-MM-DD — defaultar till idag i Europe/Stockholm
  /** Vilken ände av resan som är ön: 'start' för hemresan, 'slut' för resan dit. */
  on: 'start' | 'slut' = 'start',
): Promise<TripSummary | null> {
  const { trip } = await fetchLastTripOfDayMedFel(originId, destId, todayISO, on)
  return trip
}

export type LastTripResult = { trip: TripSummary | null; fel: TripFel | null }

/**
 * Samma sökning som fetchLastTripOfDay, men med felorsaken kvar. Används av
 * /api/transit/last-departure så att kvot inte ser ut som "sista båten har gått".
 *
 * Två söktider: 14:00 fångar eftermiddag, 19:00 fångar sena kvällsturer.
 * ResRobot max numF=6. Söktiderna är startpunkter mot ResRobot, inte visade tider.
 * Varje söktid frågas två gånger:
 *  - bara färjor (produkt 256). P0 2026-11-02 (faktagranskningen,
 *    vaxholm-0078): utan filter blev "sista båten" från Vaxholm en resa med
 *    buss och tunnelbana som gick senare än båten.
 *  - alla trafikslag. Sista båten 2026-11-03: med bara färjor gav sökningen
 *    ingen resa alls för 34 av 50 öar, till exempel Sandhamn och Utö.
 */
export async function fetchLastTripOfDayMedFel(
  originId: string,
  destId: string,
  todayISO?: string,
  on: 'start' | 'slut' = 'start',
): Promise<LastTripResult> {
  const date = todayISO ?? new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
  const sok = (tider: string[]) => Promise.all([
    ...tider.map(time => fetchTripsResult(originId, destId, 6, { date, time }, { products: RESROBOT_PRODUKT_FARJA })),
    ...tider.map(time => fetchTripsResult(originId, destId, 6, { date, time })),
  ])
  // Söktiderna är startpunkter för frågan mot ResRobot, inte avgångstider som
  // visas för någon. Valda i första versionen (uppmätt mot ResRobot: numF=6
  // per anrop räcker från 14:00 respektive 19:00 till dagens sista tur).
  const svar = await sok(['14:00', '19:00'])
  const sista = valjSistaBaten(svar.flatMap(r => r.trips), date, on)
  if (sista) return { trip: sista, fel: null }
  const fel = svar.find(r => r.fel)?.fel ?? null
  // Kvoten eller nyckeln gäller hela ResRobot. Förmiddagssökningen skulle bara
  // ge samma nej och bränna mer kvot (2026-12-23).
  if (fel === 'kvot' || fel === 'api_fel' || fel === 'ingen_nyckel') return { trip: null, fel }
  // Färja och buss-granskningen 2026-12-17 (MÄTT, Arholma tisdag 22 december): båten
  // från ön efter 14:00 når Stockholm först nästa morgon. Söktid, ingen visad tid,
  // uppmätt mot ResRobot 2026-12-17.
  const tidigare = await sok(['09:00'])
  const trip = valjSistaBaten([...svar, ...tidigare].flatMap(r => r.trips), date, on)
  return { trip, fel: trip ? null : (tidigare.find(r => r.fel)?.fel ?? fel) }
}

/**
 * Dagens sista resa utan krav på båt (2026-12-17): för mål som nås med buss, till
 * exempel Furusund och Gräddö (MÄTT i granskningen tisdag 22 december: bussar hem fanns,
 * men kortet sa "Ingen båt hem hittad" eftersom sista båten måste vara en färja).
 * Den resa som startar senast och kommer fram samma dag vinner.
 */
export async function fetchSistaResan(originId: string, destId: string, date: string): Promise<TripSummary | null> {
  // Söktider, inga visade tider (uppmätt mot ResRobot 2026-12-17).
  const sok = (tider: string[]) => Promise.all(tider.map(time => fetchTripsResult(originId, destId, 6, { date, time })))
  const valj = (resor: TripSummary[]) => {
    const giltiga = resor.filter(t => t.startDate === date && (!t.endDate || t.endDate === date) && t.legs.length > 0)
    giltiga.sort((a, b) => a.startTime.localeCompare(b.startTime) || b.endTime.localeCompare(a.endTime))
    return giltiga[giltiga.length - 1] ?? null
  }
  // Söktider, inga visade tider (uppmätt mot ResRobot 2026-12-17).
  const forsta = await sok(['14:00', '19:00'])
  const svar = forsta.flatMap(r => r.trips)
  const hittad = valj(svar)
  if (hittad) return hittad
  if (forsta.some(r => r.fel === 'kvot' || r.fel === 'api_fel' || r.fel === 'ingen_nyckel')) return null
  // Som fetchLastTripOfDay: från förmiddagen bara när inget hittats (julafton 2026-12-24, MÄTT:
  // sista bussen från Muskö gick före 14:00).
  // Söktid 09:00, ingen visad tid (uppmätt mot ResRobot 2026-12-24).
  return valj([...svar, ...(await sok(['09:00'])).flatMap(r => r.trips)])
}

/**
 * Väljer dagens sista båt ur ResRobots resor (exporteras för tester).
 *
 * En resa räknas när den startar och kommer fram samma dag, och när benet
 * som rör ön är en färja: första transportbenet på hemresan ('start'),
 * sista på resan dit ('slut'). Övriga ben får vara buss eller tåg. Ben med
 * trafikslag räknas aldrig som promenad (normalizeLeg), så ett bussben kan
 * inte gömma sig bakom en promenad.
 *
 * Bland giltiga resor vinner den senaste båten (benet som rör ön). Går
 * flera resor med samma båt väljs den som kommer fram först på hemresan och
 * den som startar senast på resan dit.
 */
export function valjSistaBaten(resor: TripSummary[], date: string, on: 'start' | 'slut'): TripSummary | null {
  const arFarja = (l: TripLeg | undefined) => !!l && (l.catCode === '8' || l.cls === String(RESROBOT_PRODUKT_FARJA))
  const oBen = (t: TripSummary) => (on === 'start' ? t.legs[0] : t.legs[t.legs.length - 1])
  const giltiga = resor.filter(t => t.startDate === date
    && (!t.endDate || t.endDate === date)
    && t.legs.length > 0
    && arFarja(oBen(t)))
  if (giltiga.length === 0) return null
  const batTid = (t: TripSummary) => (on === 'start' ? oBen(t)!.fromTime : oBen(t)!.toTime)
  giltiga.sort((a, b) => batTid(a).localeCompare(batTid(b))
    || (on === 'start' ? b.endTime.localeCompare(a.endTime) : a.startTime.localeCompare(b.startTime)))
  return giltiga[giltiga.length - 1] ?? null
}

// ─── Båtar som lägger till vid en brygga (2026-12-17) ─────────────────────────

/**
 * En båt som lägger till vid bryggan en viss dag, ur ResRobots ankomsttavla.
 * Färja och buss (Toms fråga 2026-12-17, Gräskö): när reseplaneraren inte hittar
 * någon hel resa från avgångshamnen kan båten ändå gå. Exempel MÄTT 2026-12-17:
 * Stockholm C till Gräskö gav inga resor fredag 18 december, men en sökning från
 * Furusund brygga gav linje 28 06:30, 07:45, 10:03 och 15:35, samma tider som
 * Waxholmsbolagets tabell 28 (https://kund.printhuset-sthlm.se/wa/w28.pdf, "GÄLLER
 * 13 DECEMBER 2026 – 11 APRIL 2027", läst 2026-12-17).
 */
export interface BatHit {
  /** Linjen, t.ex. "28". */
  line: string | null
  operator: string | null
  /** Bryggan där båtens tur börjar, om ResRobot anger den. */
  fromName: string | null
  /** Bryggans hållplats-id i Trafiklab, om ResRobot anger det. */
  fromId: string | null
  /** Båtens avgång från den bryggan, HH:MM. */
  fromTime: string | null
  /** När båten lägger till vid ön, HH:MM. */
  toTime: string
}

interface ResRobotStop {
  name?: string
  depTime?: string
  arrTime?: string
  extId?: string
}

interface ResRobotArrival {
  time?: string
  date?: string
  origin?: string
  stopExtId?: string
  Product?: ResRobotProduct[] | ResRobotProduct
  ProductAtStop?: ResRobotProduct
  Stops?: { Stop?: ResRobotStop[] }
}

/**
 * Ankomsttavlan vid ön för en dag, bara färjor (products 256), med turens hållplatser
 * (passlist) så att bryggan där båten börjar kan visas. Parametrarna id, date, time,
 * duration, products, passlist, format och accessId enligt Trafiklab:
 * KÄLLA: https://www.trafiklab.se/api/trafiklab-apis/resrobot-v21/timetables/ — "Stop id",
 * "duration", "products", "passlist" (läst 2026-12-17).
 * Tomt resultat vid fel: rutan ska aldrig hitta på en båt.
 */
export async function fetchBatarTill(stopId: string, date: string, fromTime = '00:00'): Promise<BatHit[]> {
  if (!KEY) return []
  if (resrobotSparrFel()) return []
  const startMin = Number(fromTime.slice(0, 2)) * 60 + Number(fromTime.slice(3, 5))
  const duration = Math.max(1, 24 * 60 - 1 - (Number.isFinite(startMin) ? startMin : 0))
  const cacheKey = `arr:${stopId}:${date}:${fromTime}`
  const cached = cacheGet<BatHit[]>(cacheKey)
  if (cached) return cached
  const pagaende = pagaendeAnkomst.get(cacheKey)
  if (pagaende) return pagaende
  const jobb = hamtaAnkomsterFranResRobot(stopId, date, fromTime, duration, cacheKey)
  pagaendeAnkomst.set(cacheKey, jobb)
  try {
    return await jobb
  } finally {
    if (pagaendeAnkomst.get(cacheKey) === jobb) pagaendeAnkomst.delete(cacheKey)
  }
}

async function hamtaAnkomsterFranResRobot(
  stopId: string,
  date: string,
  fromTime: string,
  duration: number,
  cacheKey: string,
): Promise<BatHit[]> {
  const url = new URL(`${RESROBOT_BASE}/arrivalBoard`)
  url.searchParams.set('id', stopId)
  url.searchParams.set('date', date)
  url.searchParams.set('time', fromTime)
  url.searchParams.set('duration', String(duration))
  url.searchParams.set('products', String(RESROBOT_PRODUKT_FARJA))
  url.searchParams.set('passlist', '1')
  url.searchParams.set('format', 'json')
  url.searchParams.set('accessId', KEY ?? '')
  try {
    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000), next: { revalidate: cacheSekunder(date) } })
    if (!res.ok) {
      const kropp = (await res.json().catch(() => null)) as { errorCode?: unknown } | null
      const errorCode = typeof kropp?.errorCode === 'string' ? kropp.errorCode : null
      sattSparr(klassificeraResRobotFel(res.status, errorCode), res.status, errorCode)
      return []
    }
    const data = (await res.json()) as { Arrival?: ResRobotArrival[] }
    const hits = tolkaAnkomster(data.Arrival ?? [], stopId, date)
    cacheSet(cacheKey, hits)
    return hits
  } catch {
    return []
  }
}

/** Exporteras för tester. Sorterar på tid och tar bort dubbletter (samma linje och tid). */
export function tolkaAnkomster(ankomster: ResRobotArrival[], stopId: string, date: string): BatHit[] {
  const sett = new Set<string>()
  const ut: BatHit[] = []
  for (const a of ankomster) {
    if (a.date && a.date.slice(0, 10) !== date) continue
    const toTime = (a.time ?? '').slice(0, 5)
    if (!/^\d{2}:\d{2}$/.test(toTime)) continue
    const p = Array.isArray(a.Product) ? a.Product[0] : (a.Product ?? a.ProductAtStop)
    const line = p?.line ? String(p.line) : null
    const operator = p?.operator ?? null
    // Första hållplatsen före ön där båten avgår. Ön själv räknas inte.
    const stopp = (a.Stops?.Stop ?? []).filter(s => s.extId !== stopId)
    const forsta = stopp.find(s => s.depTime)
    const fromName = forsta?.name ?? a.origin ?? null
    const fromId = forsta?.extId ?? null
    const fromTime = forsta?.depTime ? forsta.depTime.slice(0, 5) : null
    const nyckel = `${line ?? ''}|${toTime}`
    if (sett.has(nyckel)) continue
    sett.add(nyckel)
    ut.push({ line, operator, fromName, fromId, fromTime, toTime })
  }
  return ut.sort((x, y) => x.toTime.localeCompare(y.toTime))
}

// ─── Resa ihopsatt vid bryggan (2026-12-17) ─────────────────────────────────

/**
 * Färja och buss (Toms fråga 2026-12-17, Gräskö: "Här bör en annan rutt föreslås").
 * MÄTT 2026-12-17 i förhandsvisningen: Trafiklab hittar resor från Stockholm C till
 * Furusund brygga (buss 676 och 634) och båtar från Furusund brygga till Gräskö (linje
 * 28), men ingen resa hela vägen. Den här funktionen söker de två delarna var för sig
 * och sätter ihop dem (kombineraDit och kombineraHem i kollektivResa.ts).
 * Söker resan till bryggan från starttiden och, om den är före middag, även från
 * middag, så att eftermiddagens båtar får en anslutning (numF är högst 6).
 */
export async function resaViaBrygga(
  start: string | TripPosition,
  destId: string,
  bryggaId: string,
  hemTill: string,
  date: string,
  fromTime: string,
): Promise<{ trips: TripSummary[]; hem: TripSummary | null }> {
  // Andra söktiden mitt på dagen är ingen visad tid, bara var den andra sökningen börjar.
  // Räcker för eftermiddagens båtar, uppmätt mot ResRobot 2026-12-17 (Gräskö, 15.35).
  const mitt = '12:00'
  const andra = fromTime < mitt ? mitt : null
  const [t1, t2, b1, b2, sistaBat] = await Promise.all([
    fetchTripsResult(start, bryggaId, 6, { date, time: fromTime }),
    andra ? fetchTripsResult(start, bryggaId, 6, { date, time: andra }) : Promise.resolve(null),
    fetchTripsResult(bryggaId, destId, 6, { date, time: fromTime }, { products: RESROBOT_PRODUKT_FARJA }),
    andra ? fetchTripsResult(bryggaId, destId, 6, { date, time: andra }, { products: RESROBOT_PRODUKT_FARJA }) : Promise.resolve(null),
    fetchLastTripOfDay(destId, bryggaId, date, 'start'),
  ])
  const trips = kombineraDit([...t1.trips, ...(t2?.trips ?? [])], [...b1.trips, ...(b2?.trips ?? [])], date)
  let hem: TripSummary | null = null
  const framme = sistaBat ? plusMinuter(sistaBat.allLegs?.[sistaBat.allLegs.length - 1]?.toTime || sistaBat.endTime, BYTESMARGINAL_MIN) : null
  if (sistaBat && framme) {
    const vidare = await fetchTripsResult(bryggaId, hemTill, 3, { date, time: framme })
    hem = kombineraHem(sistaBat, vidare.trips, date)
  }
  return { trips, hem }
}
