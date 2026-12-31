import { kortOrtnamnGemener } from './vaderOrtnamn'
import { smhiSymbol, type VaderIkon } from './smhiSymbol'
// Väder-/vindlayer för Upptäck-kartan.
// Hämtar aktuell vind + temperatur (från SMHI sedan 2026-12-05) i ett zoom-adaptivt rutnät
// och exponerar rena helpers för rendering (SVG-pilar, färger, Beaufort).
//
// Går via /api/vader, som hämtar från SMHI på servern (se src/app/api/vader/route.ts). In-memory cache 10 min per grid-punkt.

export interface WeatherPoint {
 lat: number
 lng: number
 temp: number // °C, avrundad
 windSpeed: number // m/s, 1 decimal
 windDir: number // grader (0-360), meteorologisk "från"-riktning
 weatherCode: number // SMHI:s vädersymbol 1–27 (2026-12-05; förut WMO)
 isDay: number // 0 eller 1
}

// ── Standardpunkt för väder ──────────────────────────────────────────────────
// 2026-11-23 (fixlistan nr 6): Flödet (utan GPS) och Utforska-kartans startvy
// visade väder för två olika punkter, ~25 km isär, som båda fick ortnamnet
// "VÄRMDÖ". Samma namn med olika siffror såg ut som ett fel. Nu används samma
// punkt på båda ställena: mitten av Utforska-kartans startvy.
export const STANDARD_VADERPUNKT = { lat: 59.35, lng: 18.95 } as const

// SMHI:s punktprognos (/api/vader) täcker bara Norden, lat 54–72 och lng 4–32.
export function inomSmhi(lat: number, lng: number): boolean {
 return lat >= 54 && lat <= 72 && lng >= 4 && lng <= 32
}

// ── Grid-storlek per zoomnivå ────────────────────────────────────────────────
// Tätt där användaren zoomar in, glest när man ser hela landet.
// Värdena är empiriskt valda så det alltid blir ~20-80 punkter i vyn.
export function gridSizeForZoom(zoom: number): number {
 if (zoom < 7) return 1.2 // hela Sverige
 if (zoom < 9) return 0.55 // region
 if (zoom < 11) return 0.22 // skärgård
 if (zoom < 13) return 0.09 // farled
 return 0.045 // detaljnivå — bland skären
}

// ── Sample grid inom bbox ─────────────────────────────────────────────────────
// Snap till grid-gränser så att cache-nycklar återanvänds mellan pans.
export function sampleGrid(
 south: number, west: number,
 north: number, east: number,
 zoom: number,
): Array<{ lat: number; lng: number }> {
 const step = gridSizeForZoom(zoom)
 const startLat = Math.floor(south / step) * step
 const startLng = Math.floor(west / step) * step
 const endLat = Math.ceil(north / step) * step
 const endLng = Math.ceil(east / step) * step

 const points: Array<{ lat: number; lng: number }> = []
 for (let lat = startLat; lat <= endLat + 1e-9; lat += step) {
 for (let lng = startLng; lng <= endLng + 1e-9; lng += step) {
 // Offset en halv cell så pilar hamnar mitt i rutan, inte på kanten
 const la = lat + step / 2
 const ln = lng + step / 2
 if (la >= south && la <= north && ln >= west && ln <= east) {
 points.push({
 lat: parseFloat(la.toFixed(4)),
 lng: parseFloat(ln.toFixed(4)),
 })
 }
 }
 }

 // Högst 100 punkter (förr Open-Meteos gräns). /api/vader tar sedan 2026-12-05 högst 20,
 // men rutnätet används inte i dag (ingen anropar fetchWeatherGrid).
 if (points.length > 100) {
 const stride = Math.ceil(points.length / 100)
 return points.filter((_, i) => i % stride === 0).slice(0, 100)
 }
 return points
}

// ── Beaufort-skala ────────────────────────────────────────────────────────────
// Returnerar 0-12.
export function beaufort(ms: number): number {
 if (ms < 0.3) return 0
 if (ms < 1.6) return 1
 if (ms < 3.4) return 2
 if (ms < 5.5) return 3
 if (ms < 8.0) return 4
 if (ms < 10.8) return 5
 if (ms < 13.9) return 6
 if (ms < 17.2) return 7
 if (ms < 20.8) return 8
 if (ms < 24.5) return 9
 if (ms < 28.5) return 10
 if (ms < 32.7) return 11
 return 12
}

export function beaufortLabel(ms: number): string {
 const labels = [
 'Lugnt', 'Svag bris', 'Lätt bris', 'God bris', 'Frisk bris',
 'Frisk vind', 'Hård vind', 'Styv kuling', 'Halv storm',
 'Kuling', 'Stark storm', 'Storm', 'Orkan',
 ]
 return labels[beaufort(ms)] ?? 'Okänt'
}

// ── Vindfärg: lugn grön → bris blå → frisk guld → hård orange → storm röd ───
// Ligger i linje med svensk segelkonvention där Beaufort 0-3 är "njut",
// 4-5 "rätt fart", 6+ "hav och rev".
export function windColor(ms: number): string {
 if (ms < 1.6) return '#6ba88a' // lugnt — dämpad grön
 if (ms < 3.4) return '#4a9d8e' // svag — teal
 if (ms < 5.5) return '#3a7fb8' // bris — Svalla-blå
 if (ms < 8.0) return '#c9a032' // frisk bris — guld
 if (ms < 10.8) return '#d97a3a' // frisk vind — orange
 if (ms < 13.9) return '#c9562a' // hård vind — djup orange
 return '#a8301e' // kuling+ — röd
}

// ── Kompassriktning ──────────────────────────────────────────────────────────
export function windDirLabel(deg: number): string {
 const dirs = [
 'N', 'NNO', 'NO', 'ONO', 'O', 'OSO', 'SO', 'SSO',
 'S', 'SSV', 'SV', 'VSV', 'V', 'VNV', 'NV', 'NNV',
 ]
 return dirs[Math.round(deg / 22.5) % 16]!
}

// ── SMHI:s vädersymbol → emoji + svensk text ─────────────────────────────────
// 2026-12-05: vädret kommer från SMHI (src/lib/smhi.ts). Texten tas från
// smhiSymbol; emojin följer samma val som förut för samma sorts väder
// (halvklart gav tom emoji även förut, regnskurar ⛈️).
const EMOJI: Record<VaderIkon, string> = { sun: '', moon: '🌙', cloud: '☁️', fog: '🌫️', rain: '🌧️', snow: '❄️' }
export function weatherDesc(code: number, isDay: number): { emoji: string; text: string } {
 const { icon, text } = smhiSymbol(code, isDay === 1)
 if (code === 1) return { emoji: isDay ? '☀️' : '🌙', text }
 if (code >= 8 && code <= 10) return { emoji: '⛈️', text }
 if (code === 11 || code === 21) return { emoji: '⛈️', text }
 return { emoji: EMOJI[icon], text }
}

// ── In-memory cache (10 min TTL) ─────────────────────────────────────────────
interface CacheEntry { data: WeatherPoint; expires: number }
const cache = new Map<string, CacheEntry>()
const CACHE_TTL = 10 * 60 * 1000

function cacheKey(lat: number, lng: number): string {
 return `${lat.toFixed(2)},${lng.toFixed(2)}`
}

// ── Fetch via /api/vader (SMHI sedan 2026-12-05) ─────────────────────────────
// Hämtar bara punkter som saknar färsk cache; slår ihop cached + fresh innan
// retur. Hoppar tyst över fel; kastar bara AbortError vidare.
export async function fetchWeatherGrid(
 points: Array<{ lat: number; lng: number }>,
 signal?: AbortSignal,
): Promise<WeatherPoint[]> {
 if (points.length === 0) return []

 const now = Date.now()
 const cached: WeatherPoint[] = []
 const toFetch: Array<{ lat: number; lng: number }> = []

 for (const p of points) {
 const key = cacheKey(p.lat, p.lng)
 const entry = cache.get(key)
 if (entry && entry.expires > now) cached.push(entry.data)
 else toFetch.push(p)
 }

 if (toFetch.length === 0) return cached

 const lats = toFetch.map(p => p.lat.toFixed(3)).join(',')
 const lngs = toFetch.map(p => p.lng.toFixed(3)).join(',')
 const url =
 `/api/vader?latitude=${lats}&longitude=${lngs}&kalla=smhi`

 try {
 const res = await fetch(url, { signal })
 if (!res.ok) throw new Error(`HTTP ${res.status}`)
 const data = await res.json()

 // Single-point respons är ett objekt; multi-point är en array.
 const responses = Array.isArray(data) ? data : [data]
 const fresh: WeatherPoint[] = []

 for (let i = 0; i < toFetch.length; i++) {
 const p = toFetch[i]!
 const r = responses[i]
 const c = r?.current
 if (!c || typeof c.temperature_2m !== 'number') continue

 const wp: WeatherPoint = {
 lat: p.lat,
 lng: p.lng,
 temp: Math.round(c.temperature_2m),
 windSpeed: parseFloat(Number(c.wind_speed_10m).toFixed(1)),
 windDir: Number(c.wind_direction_10m),
 weatherCode: Number(c.weather_code ?? 0),
 isDay: Number(c.is_day ?? 1),
 }
 fresh.push(wp)
 cache.set(cacheKey(p.lat, p.lng), { data: wp, expires: now + CACHE_TTL })
 }
 return [...cached, ...fresh]
 } catch (e) {
 if ((e as Error).name === 'AbortError') throw e
 // Nätverksfel — returnera det vi har från cachen
 return cached
 }
}

// ── SVG-pil som Leaflet-divIcon HTML ─────────────────────────────────────────
// Design:
// • Tunn skaftlinje med triangulärt huvud
// • Färg styrs av vindstyrka (Beaufort-grupp)
// • Pilen roteras så den "flyger med" vinden (windDir + 180°)
// • Liten pill under pilen med m/s för snabb avläsning
// • Drop-shadow för läsbarhet över både ljusa och mörka tiles
//
// Öppen HTML-sträng (Leaflet L.divIcon kräver html som string).
export function windArrowHTML(w: WeatherPoint): string {
 const color = windColor(w.windSpeed)
 const b = beaufort(w.windSpeed)

 // Pil-längd skalar med Beaufort (14-26 px) så hårt väder syns tydligt
 const len = Math.min(26, 14 + b * 1.1)
 const rotation = (w.windDir + 180) % 360

 // SVG pekar NORR i default-state — rotationen sköter riktningen.
 const stemTopY = 16 - len / 2
 const stemBotY = 16 + len / 2

 return `
 <div role="img"
 aria-label="Vind ${w.windSpeed} m/s från ${windDirLabel(w.windDir)}"
 style="display:flex;flex-direction:column;align-items:center;gap:2px;pointer-events:auto;cursor:pointer;">
 <svg width="30" height="30" viewBox="0 0 32 32"
 style="overflow:visible;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.32));transform:rotate(${rotation}deg);transition:transform 500ms ease;">
 <line x1="16" y1="${stemBotY}" x2="16" y2="${stemTopY + 3}"
 stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>
 <path d="M 16 ${stemTopY - 1} L 10.5 ${stemTopY + 7} L 16 ${stemTopY + 4} L 21.5 ${stemTopY + 7} Z"
 fill="${color}" stroke="${color}" stroke-width="1" stroke-linejoin="round"/>
 </svg>
 <span style="background:${color};color:#fff;font-size:10px;font-weight:700;line-height:1.2;padding:1px 6px;border-radius:7px;box-shadow:0 1px 2px rgba(0,0,0,0.18);white-space:nowrap;font-family:system-ui,-apple-system,sans-serif;letter-spacing:.2px;">
 ${w.windSpeed.toFixed(1).replace('.', ',')}
 </span>
 </div>
 `
}

// ── Single-point fetch (för corner-pill) ─────────────────────────────────────
// Samma cache som gridden — nyckel är avrundad 0.01°.
export async function fetchWeatherAt(
 lat: number, lng: number,
 signal?: AbortSignal,
): Promise<WeatherPoint | null> {
 const key = cacheKey(lat, lng)
 const entry = cache.get(key)
 if (entry && entry.expires > Date.now()) return entry.data

 const url =
 `/api/vader?latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}&kalla=smhi`

 try {
 const res = await fetch(url, { signal })
 if (!res.ok) return null
 const data = await res.json()
 const c = data?.current
 if (!c || typeof c.temperature_2m !== 'number') return null
 const wp: WeatherPoint = {
 lat, lng,
 temp: Math.round(c.temperature_2m),
 windSpeed: parseFloat(Number(c.wind_speed_10m).toFixed(1)),
 windDir: Number(c.wind_direction_10m),
 weatherCode: Number(c.weather_code ?? 0),
 isDay: Number(c.is_day ?? 1),
 }
 cache.set(key, { data: wp, expires: Date.now() + CACHE_TTL })
 return wp
 } catch (e) {
 if ((e as Error).name === 'AbortError') throw e
 return null
 }
}

// ── Reverse-geocode via Nominatim (gratis, OSM) ──────────────────────────────
// Returnerar kort, svenskt platsnamn för visning i pill.
// Prioritet: suburb > village > town > island > municipality > county.
type Ortsvar = { name: string; baraLan: boolean }
const placeCache = new Map<string, Ortsvar & { expires: number }>()
const PLACE_TTL = 30 * 60 * 1000 // platsnamn byts sällan — 30 min
const PLACE_BACKOFF_MS = 1500 // Nominatim kräver ≤1 req/s

let lastPlaceCall = 0

/** Ortnamnet i versaler (Flöde och Utforska). */
export async function fetchPlaceName(
 lat: number, lng: number,
 signal?: AbortSignal,
): Promise<string | null> {
 return (await slaUppOrt(lat, lng, signal))?.name.toUpperCase() ?? null
}

/** Ortnamnet med gemener. Känner Nominatim bara till länet ges null: ett län är ingen ort. */
export async function fetchOrtnamn(
 lat: number, lng: number,
 signal?: AbortSignal,
): Promise<string | null> {
 const ort = await slaUppOrt(lat, lng, signal)
 return ort && !ort.baraLan ? ort.name : null
}

async function slaUppOrt(
 lat: number, lng: number,
 signal?: AbortSignal,
): Promise<Ortsvar | null> {
 const key = `${lat.toFixed(2)},${lng.toFixed(2)}`
 const entry = placeCache.get(key)
 if (entry && entry.expires > Date.now()) return entry

 // Respektera Nominatim rate-limit: vänta om senaste anrop var < 1.5 s sedan
 const wait = Math.max(0, PLACE_BACKOFF_MS - (Date.now() - lastPlaceCall))
 if (wait > 0) {
 await new Promise(r => setTimeout(r, wait))
 if (signal?.aborted) throw new DOMException('aborted', 'AbortError')
 }
 lastPlaceCall = Date.now()

 const url =
 `https://nominatim.openstreetmap.org/reverse` +
 `?lat=${lat.toFixed(4)}&lon=${lng.toFixed(4)}` +
 `&format=jsonv2&accept-language=sv&zoom=11&addressdetails=1`

 try {
 const res = await fetch(url, {
 signal,
 headers: { 'Accept': 'application/json' },
 })
 if (!res.ok) return null
 const data = await res.json()
 const a = data?.address ?? {}
 const ort: string | null =
 a.island || a.suburb || a.village || a.town || a.hamlet ||
 a.municipality || a.city || null
 const name: string | null = ort || a.county || data?.name || null
 if (!name) return null

 // Nominatim returnerar ibland långa namn i genitiv ("Kungälvs kommun") — korta ner
 const svar: Ortsvar = { name: kortOrtnamnGemener(name), baraLan: !ort }

 placeCache.set(key, { ...svar, expires: Date.now() + PLACE_TTL })
 return svar
 } catch (e) {
 if ((e as Error).name === 'AbortError') throw e
 return null
 }
}

// ── Haversine-avstånd (nautiska mil) ─────────────────────────────────────────
export function haversineNM(
 a: { lat: number; lng: number },
 b: { lat: number; lng: number },
): number {
 const R_NM = 3440.065 // jordradie i NM
 const toRad = (d: number) => (d * Math.PI) / 180
 const dLat = toRad(b.lat - a.lat)
 const dLng = toRad(b.lng - a.lng)
 const lat1 = toRad(a.lat), lat2 = toRad(b.lat)
 const h =
 Math.sin(dLat / 2) ** 2 +
 Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
 return 2 * R_NM * Math.asin(Math.min(1, Math.sqrt(h)))
}

// ── Bäring (grader från A till B, 0 = norr) ─────────────────────────────────
export function bearingDeg(
 a: { lat: number; lng: number },
 b: { lat: number; lng: number },
): number {
 const toRad = (d: number) => (d * Math.PI) / 180
 const toDeg = (r: number) => (r * 180) / Math.PI
 const lat1 = toRad(a.lat), lat2 = toRad(b.lat)
 const dLng = toRad(b.lng - a.lng)
 const y = Math.sin(dLng) * Math.cos(lat2)
 const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng)
 return (toDeg(Math.atan2(y, x)) + 360) % 360
}

// ── Popup-HTML (Leaflet bindPopup) ───────────────────────────────────────────
export function windPopupHTML(w: WeatherPoint): string {
 const desc = weatherDesc(w.weatherCode, w.isDay)
 const color = windColor(w.windSpeed)
 return `
 <div style="min-width:196px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;padding:2px 0;">
 <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
 <span style="font-size:26px;line-height:1;">${desc.emoji}</span>
 <div>
 <div style="font-size:22px;font-weight:700;color:#0a2d3c;line-height:1;">${w.temp}°</div>
 <div style="font-size:11px;color:#5a7a8a;margin-top:3px;letter-spacing:.2px;">${desc.text}</div>
 </div>
 </div>
 <div style="padding:8px 10px;border-radius:10px;background:${color};color:#fff;">
 <div style="font-size:13px;font-weight:700;letter-spacing:.2px;">
 ${w.windSpeed.toFixed(1).replace('.', ',')} m/s · ${windDirLabel(w.windDir)}
 </div>
 <div style="font-size:11px;opacity:.92;margin-top:2px;font-weight:600;">
 ${beaufortLabel(w.windSpeed)}
 </div>
 </div>
 <div style="font-size:10px;color:#8a9aa7;margin-top:8px;letter-spacing:.2px;">
 Källa: SMHI · uppdateras var 10:e min
 </div>
 </div>
 `
}
