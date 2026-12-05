import { openMeteoUrl } from '@/lib/openMeteo'
import { hamtaStationsvind } from '@/lib/smhiObs'
/**
 * Väder för en loggad tur.
 *
 * 2026-12-05 (Tom, "Ja, bygg det"): vinden är uppmätt vid närmaste SMHI-station
 * inom 40 km (src/lib/smhiObs.ts). Finns ingen sådan station med data för
 * turens timmar används Open-Meteo som förut, så att sidan inte blir tunnare.
 * Våghöjden kommer fortfarande från Open-Meteos Marine API.
 *
 * Används av tur-sidan för att visa vind/våg-förhållanden som rådde
 * vid turens tidpunkt.
 *
 * 2026-11-29: Tom valde Open-Meteos plan Standard, som saknar historik-API:et
 * (open-meteo.com/en/pricing, läst 2026-11-29: Historical Weather är inte med
 * i Standard). Vinden hämtas därför från prognos-API:et, som också ger de
 * senaste dagarna bakåt (past_days högst 92 enligt open-meteo.com/en/docs).
 * Turer som startade för mer än 92 dagar sedan får inget väder.
 * Vågor kommer som förut från Marine API, samma 92-dagarsgräns.
 */

/** Hur långt bakåt prognos- och våg-API:et har data, i dagar. */
export const VADER_DAGAR_BAKAT = 92

/** Sant om turen startade så nyligen att Open-Meteo har väder för den. */
export function harVaderData(startAt: string, nuMs: number = Date.now()): boolean {
  const t = new Date(startAt).getTime()
  if (!Number.isFinite(t)) return false
  // Marginal på ett dygn, så att första dagen i fönstret inte faller utanför.
  return t > nuMs - (VADER_DAGAR_BAKAT - 1) * 24 * 3600 * 1000
}

export type HourlyWind = {
  /** ISO-timestamp i UTC */
  timeIso: string
  /** Millisekunder sedan epoch (pre-parsed för snabb matching mot GPS-points) */
  timeMs: number
  speedMs: number
  directionDeg: number
}

export type TripWeather = {
  wind: {
    speedMs: number          // medel m/s över turens tidsspann
    speedKnots: number
    directionDeg: number     // 0-360, medelriktning
    gustMaxMs: number | null // maxgust om tillgängligt
    gustMaxKnots: number | null
  } | null
  wave: {
    heightM: number          // medel vågHöjd i meter
  } | null
  /** Per-timme-data mellan start och end — används av kartan för att rita vind-pilar. */
  hourly: HourlyWind[]
  /** Indikerar datakälla — för debug och UI-fallbacks */
  source: 'smhi' | 'smhi+marine' | 'forecast' | 'forecast+marine' | 'marine' | 'empty'
  /** Var vinden kommer ifrån, för källraden under rutan. */
  windKalla: { typ: 'smhi'; station: string; km: number } | { typ: 'open-meteo' } | null
  /** Var byvinden kommer ifrån. Alla stationer mäter inte byvind (Bromma gör det inte). */
  byvindKalla: 'smhi' | 'open-meteo' | null
}

// Shape av Open-Meteos hourly-block i prognos-svaret. Intern, exporteras inte.
type OpenMeteoHourlyResponse = {
  time: string[]
  wind_speed_10m: (number | null)[]
  wind_direction_10m: (number | null)[]
  wind_gusts_10m?: (number | null)[]
}

type MarineHourly = {
  time: string[]
  wave_height: (number | null)[]
}

/** Returnerar YYYY-MM-DD för en ISO-timestamp. */
function isoDate(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10)
}

/** Genomsnitt av non-null numbers, eller null om alla är null. */
function avg(xs: (number | null | undefined)[]): number | null {
  const valid = xs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
  if (valid.length === 0) return null
  return valid.reduce((a, b) => a + b, 0) / valid.length
}

/** Cirkulär medelriktning (vektor-medel) — så 359° + 1° → 0°, inte 180°. */
function avgDirection(dirs: (number | null | undefined)[]): number | null {
  const valid = dirs.filter((d): d is number => typeof d === 'number' && Number.isFinite(d))
  if (valid.length === 0) return null
  let sx = 0, sy = 0
  for (const d of valid) {
    const rad = (d * Math.PI) / 180
    sx += Math.cos(rad)
    sy += Math.sin(rad)
  }
  const avgRad = Math.atan2(sy / valid.length, sx / valid.length)
  const deg = (avgRad * 180) / Math.PI
  return (deg + 360) % 360
}

function maxOrNull(xs: (number | null | undefined)[]): number | null {
  const valid = xs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
  if (valid.length === 0) return null
  return Math.max(...valid)
}

/** Filtrera timmar inom [startIso, endIso] (inkl.). */
function filterByRange(times: string[], startIso: string, endIso: string): number[] {
  const startMs = new Date(startIso).getTime()
  const endMs = new Date(endIso).getTime()
  const indices: number[] = []
  for (let i = 0; i < times.length; i++) {
    // Open-Meteo returnerar ISO utan zon — antag UTC
    const t = new Date(times[i] + 'Z').getTime()
    if (t >= startMs && t <= endMs) indices.push(i)
  }
  return indices
}

/**
 * Index för timmen närmast turens mitt. Används när turen inte rymmer någon
 * hel timme. Tidigare togs mitten av hela dygnets serie (kl 12 UTC), vilket
 * gav fel timme för turer som gick på morgonen eller kvällen.
 */
function narmasteTimme(times: string[], startIso: string, endIso: string): number {
  const mitt = (new Date(startIso).getTime() + new Date(endIso).getTime()) / 2
  let best = 0
  let bestDelta = Infinity
  for (let i = 0; i < times.length; i++) {
    const d = Math.abs(new Date(times[i] + 'Z').getTime() - mitt)
    if (d < bestDelta) { best = i; bestDelta = d }
  }
  return best
}

type Vind = { wind: TripWeather['wind']; hourly: HourlyWind[] }

/** Medelvind, cirkulär medelriktning och maxby ur en serie. */
function sammanfatta(speeds: (number | null)[], dirs: (number | null)[], gusts: (number | null)[]): TripWeather['wind'] {
  const speedMs = avg(speeds)
  const directionDeg = avgDirection(dirs)
  const gustMaxMs = maxOrNull(gusts)
  if (speedMs == null || directionDeg == null) return null
  return {
    speedMs,
    speedKnots: speedMs * 1.94384,
    directionDeg,
    gustMaxMs,
    gustMaxKnots: gustMaxMs != null ? gustMaxMs * 1.94384 : null,
  }
}

/** Uppmätt vind vid närmaste SMHI-station, eller null. */
async function smhiVind(lat: number, lng: number, startAt: string, effectiveEnd: string): Promise<(Vind & { station: string; km: number }) | null> {
  const s = await hamtaStationsvind(lat, lng, new Date(startAt).getTime(), new Date(effectiveEnd).getTime())
  if (!s) return null
  const wind = sammanfatta(s.timmar.map(t => t.speedMs), s.timmar.map(t => t.directionDeg), s.timmar.map(t => t.gustMs))
  if (!wind) return null
  const hourly = s.timmar.map(t => ({
    timeIso: new Date(t.timeMs).toISOString(), timeMs: t.timeMs, speedMs: t.speedMs, directionDeg: t.directionDeg,
  }))
  return { wind, hourly, station: s.station.name, km: s.station.km }
}

/** Vind från Open-Meteos prognos-API, som också har de senaste 92 dagarna. */
async function openMeteoVind(lat: number, lng: number, startAt: string, effectiveEnd: string): Promise<Vind | null> {
  try {
    const url = new URLSearchParams()
    url.set('latitude', lat.toFixed(4))
    url.set('longitude', lng.toFixed(4))
    url.set('start_date', isoDate(startAt))
    url.set('end_date', isoDate(effectiveEnd))
    url.set('hourly', 'wind_speed_10m,wind_direction_10m,wind_gusts_10m')
    url.set('wind_speed_unit', 'ms')
    url.set('timezone', 'UTC')

    const res = await fetch(openMeteoUrl('forecast', url), { next: { revalidate: 24 * 3600 } })
    if (!res.ok) return null
    const data = (await res.json()) as { hourly?: OpenMeteoHourlyResponse }
    const h = data.hourly
    if (!h?.time || h.time.length === 0) return null
    const idx = filterByRange(h.time, startAt, effectiveEnd)
    // Ingen hel timme under turen (kort tur, eller endAt saknas) → timmen närmast turens mitt
    const use = idx.length > 0 ? idx : [narmasteTimme(h.time, startAt, effectiveEnd)]
    const gustsArr = h.wind_gusts_10m
    const wind = sammanfatta(
      use.map(i => h.wind_speed_10m[i] ?? null),
      use.map(i => h.wind_direction_10m[i] ?? null),
      gustsArr ? use.map(i => gustsArr[i] ?? null) : [],
    )
    // Per-timme-array för kart-pilarna (tomma timmar filtreras bort).
    const hourly = use
      .map((i): HourlyWind | null => {
        const s = h.wind_speed_10m[i]
        const d = h.wind_direction_10m[i]
        if (s == null || d == null) return null
        const t = h.time[i]!
        return { timeIso: t, timeMs: new Date(t + 'Z').getTime(), speedMs: s, directionDeg: d }
      })
      .filter((x): x is HourlyWind => x !== null)
    return wind ? { wind, hourly } : null
  } catch {
    return null // Tyst degradering — väder är garnering, inte kritiskt
  }
}

/** Våghöjd från Open-Meteos Marine API, samma 92 dagar. */
async function openMeteoVag(lat: number, lng: number, startAt: string, effectiveEnd: string): Promise<TripWeather['wave']> {
  try {
    const url = new URLSearchParams()
    url.set('latitude', lat.toFixed(4))
    url.set('longitude', lng.toFixed(4))
    url.set('start_date', isoDate(startAt))
    url.set('end_date', isoDate(effectiveEnd))
    url.set('hourly', 'wave_height')
    url.set('timezone', 'UTC')

    const res = await fetch(openMeteoUrl('marine', url), { next: { revalidate: 24 * 3600 } })
    if (!res.ok) return null
    const data = (await res.json()) as { hourly?: MarineHourly }
    const h = data.hourly
    if (!h?.time || h.time.length === 0) return null
    const idx = filterByRange(h.time, startAt, effectiveEnd)
    const use = idx.length > 0 ? idx : [narmasteTimme(h.time, startAt, effectiveEnd)]
    const heightM = avg(use.map(i => h.wave_height[i]))
    return heightM != null ? { heightM } : null
  } catch {
    return null
  }
}

export async function getTripWeather(
  lat: number,
  lng: number,
  startAt: string,
  endAt?: string | null,
): Promise<TripWeather> {
  const tom: TripWeather = { wind: null, wave: null, hourly: [], source: 'empty', windKalla: null, byvindKalla: null }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return tom

  // Äldre turer: varken SMHI:s fyramånadersfil eller Open-Meteo räcker så långt bakåt.
  if (!harVaderData(startAt)) return tom

  const effectiveEnd = endAt ?? startAt

  const [smhi, wave] = await Promise.all([
    smhiVind(lat, lng, startAt, effectiveEnd),
    openMeteoVag(lat, lng, startAt, effectiveEnd),
  ])
  // Open-Meteo hämtas när ingen station har mätt vinden, eller när stationen
  // saknar byvind, så att rutan inte tappar byvinden (sidan får inte bli tunnare).
  const behoverOm = !smhi || smhi.wind?.gustMaxMs == null
  const om = behoverOm ? await openMeteoVind(lat, lng, startAt, effectiveEnd) : null
  let vind: Vind | null = smhi ?? om
  let byvindKalla: TripWeather['byvindKalla'] = vind?.wind?.gustMaxMs != null ? (smhi ? 'smhi' : 'open-meteo') : null
  if (smhi?.wind && smhi.wind.gustMaxMs == null && om?.wind?.gustMaxMs != null) {
    const g = om.wind.gustMaxMs
    vind = { ...smhi, wind: { ...smhi.wind, gustMaxMs: g, gustMaxKnots: g * 1.94384 } }
    byvindKalla = 'open-meteo'
  }

  const windKalla: TripWeather['windKalla'] =
    smhi ? { typ: 'smhi', station: smhi.station, km: smhi.km }
    : om ? { typ: 'open-meteo' }
    : null

  const source: TripWeather['source'] =
    smhi ? (wave ? 'smhi+marine' : 'smhi')
    : om ? (wave ? 'forecast+marine' : 'forecast')
    : wave ? 'marine'
    : 'empty'

  return { wind: vind?.wind ?? null, wave, hourly: vind?.hourly ?? [], source, windKalla, byvindKalla }
}

/**
 * Plocka ~N jämnt fördelade punkter längs en rutt och matcha dem mot
 * hourly-vinddata. Returnerar en sampel-array med lat/lng + närmaste timmes
 * vind, redo att renderas som pilar på kartan.
 *
 * Antagande: vind varierar lite över en typisk 5-20 NM skärgårdstur, så vi
 * använder samma hourly-data (från startpunkten) för alla sampel. Mer
 * exakt modell skulle kräva en fetch per sampel — oacceptabelt för skala.
 */
export type WindArrowSample = {
  lat: number
  lng: number
  timeMs: number
  speedMs: number
  directionDeg: number
}

export function buildWindArrowSamples<T extends { lat: number; lng: number; recordedAt?: string }>(
  points: T[],
  hourly: HourlyWind[],
  targetCount = 10,
): WindArrowSample[] {
  if (points.length === 0 || hourly.length === 0) return []

  // Antal sampel: minst 3, max targetCount, beroende på ruttens längd.
  const n = Math.min(targetCount, Math.max(3, Math.floor(points.length / 8)))
  if (points.length < n) return []

  const samples: WindArrowSample[] = []
  for (let i = 0; i < n; i++) {
    const frac = n === 1 ? 0.5 : i / (n - 1)
    const idx = Math.floor(frac * (points.length - 1))
    const p = points[idx]!
    const pointMs = p.recordedAt ? new Date(p.recordedAt).getTime() : hourly[0]!.timeMs

    // Hitta närmaste timme i hourly-arrayen
    let best = hourly[0]!
    let bestDelta = Math.abs(best.timeMs - pointMs)
    for (let j = 1; j < hourly.length; j++) {
      const d = Math.abs(hourly[j]!.timeMs - pointMs)
      if (d < bestDelta) { best = hourly[j]!; bestDelta = d }
    }

    samples.push({
      lat: p.lat,
      lng: p.lng,
      timeMs: best.timeMs,
      speedMs: best.speedMs,
      directionDeg: best.directionDeg,
    })
  }
  return samples
}

/** Svensk Beaufort-liknande färgkodning av vindstyrka för kartpilar. */
export function windColor(speedMs: number): string {
  if (speedMs < 5)  return '#16a34a'  // grön — stiltje/lätt
  if (speedMs < 10) return '#eab308'  // gul — frisk
  if (speedMs < 15) return '#ea580c'  // orange — hård
  return '#dc2626'                     // röd — storm
}

/** Konvertera grader till svensk kompass-förkortning (N, NO, O, ...) */
export function windDirectionLabel(deg: number): string {
  const dirs = ['N', 'NO', 'O', 'SO', 'S', 'SV', 'V', 'NV']
  const idx = Math.round(deg / 45) % 8
  return dirs[idx]!
}
