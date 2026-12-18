// SMHI: väderprognosen på Svalla (aktuellt väder, ruttvind och helgprognosen i
// torsdagsbrevet).
//
// 2026-12-05 (Tom): Open-Meteos betalplan ryms inte i budgeten, och gratisplanen
// gäller bara icke-kommersiellt bruk. Prognosen hämtas därför från SMHI.
// Vinden på loggade turer kommer från SMHI:s stationer (src/lib/smhiObs.ts).
// Våghöjden ligger kvar på Open-Meteo (src/lib/weather.ts), eftersom SMHI:s
// öppna vågdata bara kommer från bojar långt ute till havs.
//
// KÄLLA: https://opendata.smhi.se/metfcst/snow1gv1/introduction (läst 2026-12-05):
// punktprognosen ligger på
//   /api/category/snow1g/version/1/geotype/point/lon/{lon}/lat/{lat}/data.json
// och alla tider är UTC.
// KÄLLA: https://opendata.smhi.se/metfcst/snow1gv1/examples (läst 2026-12-05):
// frågan tar ?timeseries=N&parameters=a,b,c.
// KÄLLA: https://opendata.smhi.se/metfcst/snow1gv1/parameters (läst 2026-12-05):
// parameternamn och enheter (air_temperature °C, wind_speed m/s,
// wind_from_direction grader, wind_speed_of_gust m/s,
// probability_of_precipitation %), symbol_code 1–27 och saknat värde 9999.
// SNOW1gv1 ersätter PMP3gv2 (SMHI:s nyhet 2025-09-12).
//
// Villkor: SMHI:s öppna data är fri att använda, även kommersiellt, med SMHI
// angivet som källa (CC BY 4.0). Därför visar varje väderruta "SMHI".

export { SMHI_KALLA, smhiSymbol, type VaderIkon } from './smhiSymbol'

const BAS = 'https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point'

export type SmhiData = Partial<Record<
  | 'air_temperature' | 'wind_speed' | 'wind_from_direction' | 'wind_speed_of_gust'
  | 'probability_of_precipitation' | 'symbol_code', number>>

export interface SmhiSteg {
  /** Giltig tid, UTC. */
  time: string
  data: SmhiData
}

/** Full adress till SMHI:s punktprognos. Koordinaterna avrundas till 0,01° (~1 km), så att cachen träffar oftare. */
export function smhiPunktUrl(lat: number, lng: number, parametrar: string[], tidssteg?: number): string {
  const q = new URLSearchParams({ parameters: parametrar.join(',') })
  if (tidssteg) q.set('timeseries', String(tidssteg))
  return `${BAS}/lon/${lng.toFixed(2)}/lat/${lat.toFixed(2)}/data.json?${q.toString().replace(/%2C/g, ',')}`
}

/** 9999 betyder att värdet saknas (parameters-sidan, missingValue). */
export function varde(v: number | undefined): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v !== 9999 ? v : null
}

/**
 * Hämtar punktprognosen. Returnerar null vid fel eller om svaret inte hinner
 * komma inom `maxMs`. Bara next.revalidate, ingen egen signal: de två
 * tillsammans tar fetchen ur Nexts cache (se src/lib/weatherServer.ts, 2026-08-05).
 *
 * 2026-12-11: Nexts cache lämnar ut det gamla svaret först och hämtar nytt i
 * bakgrunden. Har ingen frågat på länge kan det gamla svaret vara ett dygn
 * gammalt (uppmätt på en förhandsvisning: gårdagens vind och ingen vindremsa).
 * SMHI:s serie börjar på innevarande timme, så om första steget är mer än
 * GAMMAL_MS gammalt hämtas prognosen en gång till direkt från SMHI.
 */
export async function hamtaSmhi(
  lat: number, lng: number, parametrar: string[],
  { revalidate, tidssteg, maxMs = 4000 }: { revalidate: number; tidssteg?: number; maxMs?: number },
): Promise<SmhiSteg[] | null> {
  const url = smhiPunktUrl(lat, lng, parametrar, tidssteg)
  const serie = await hamtaSerie(url, { next: { revalidate } }, maxMs, lat, lng)
  if (!serie || !arGammal(serie)) return serie
  console.warn('[smhi] cachat svar var gammalt, hämtar nytt för', lat, lng)
  const farsk = await hamtaSerie(url, { cache: 'no-store' }, maxMs, lat, lng)
  // Går det inte att få ett nytt svar visas inget, hellre än gammal vind.
  return farsk && !arGammal(farsk) ? farsk : null
}

/** Första steget äldre än så här betyder att svaret kommer från en gammal cache. */
export const GAMMAL_MS = 3 * 3600 * 1000

export function arGammal(serie: SmhiSteg[], nuMs: number = Date.now()): boolean {
  const forsta = new Date(serie[0]?.time ?? '').getTime()
  return !Number.isFinite(forsta) || forsta < nuMs - GAMMAL_MS
}

async function hamtaSerie(
  url: string, init: RequestInit & { next?: { revalidate: number } }, maxMs: number, lat: number, lng: number,
): Promise<SmhiSteg[] | null> {
  try {
    const res = await Promise.race([
      fetch(url, init),
      new Promise<null>(resolve => setTimeout(() => resolve(null), maxMs)),
    ])
    if (!res) {
      console.warn('[smhi] svarade inte inom', maxMs, 'ms för', lat, lng)
      return null
    }
    if (!res.ok) {
      console.warn('[smhi] svarade', res.status, 'för', lat, lng)
      return null
    }
    const json = await res.json() as { timeSeries?: SmhiSteg[] }
    const serie = json.timeSeries
    if (!Array.isArray(serie) || serie.length === 0) {
      console.warn('[smhi] oväntat svarsformat')
      return null
    }
    return serie
  } catch (e) {
    console.warn('[smhi] hämtning kastade:', String(e).slice(0, 120))
    return null
  }
}

/** Det steg som ligger närmast `malMs` (millisekunder sedan 1970). */
export function narmasteSteg(serie: SmhiSteg[], malMs: number): SmhiSteg | null {
  let bast: SmhiSteg | null = null
  let bastDiff = Infinity
  for (const s of serie) {
    const diff = Math.abs(new Date(s.time).getTime() - malMs)
    if (diff < bastDiff) { bastDiff = diff; bast = s }
  }
  return bast
}

/**
 * Solens höjd över horisonten i grader (NOAA:s förenklade formler). SMHI anger
 * inte dag eller natt, så det räknas fram här. Dag = solen över horisonten.
 */
export function solhojd(lat: number, lng: number, tid: Date): number {
  const rad = Math.PI / 180
  const dagNr = (Date.UTC(tid.getUTCFullYear(), tid.getUTCMonth(), tid.getUTCDate()) - Date.UTC(tid.getUTCFullYear(), 0, 0)) / 86_400_000
  const timme = tid.getUTCHours() + tid.getUTCMinutes() / 60
  const g = (2 * Math.PI / 365) * (dagNr - 1 + (timme - 12) / 24)
  const ekv = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const dekl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
    + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  const soltid = timme * 60 + ekv + 4 * lng
  const timvinkel = (soltid / 4 - 180) * rad
  const cosZenit = Math.sin(lat * rad) * Math.sin(dekl) + Math.cos(lat * rad) * Math.cos(dekl) * Math.cos(timvinkel)
  return 90 - Math.acos(Math.max(-1, Math.min(1, cosZenit))) / rad
}

export function arDag(lat: number, lng: number, tid: Date = new Date()): boolean {
  return solhojd(lat, lng, tid) > 0
}

export interface AktuelltVader {
  tempC: number
  windMs: number
  windDir: number
  /** SMHI:s vädersymbol 1–27. */
  symbol: number
  isDay: boolean
}

const AKTUELLT = ['air_temperature', 'wind_speed', 'wind_from_direction', 'symbol_code']

/** Vädret just nu: prognossteget närmast nu. Tre steg räcker, de första är timvisa. */
export async function hamtaAktuelltVader(lat: number, lng: number, revalidate: number, maxMs = 4000): Promise<AktuelltVader | null> {
  const serie = await hamtaSmhi(lat, lng, AKTUELLT, { revalidate, tidssteg: 3, maxMs })
  if (!serie) return null
  const steg = narmasteSteg(serie, Date.now())
  const d = steg?.data
  const temp = varde(d?.air_temperature)
  if (!d || temp === null) return null
  return {
    tempC: temp,
    windMs: varde(d.wind_speed) ?? 0,
    windDir: varde(d.wind_from_direction) ?? 0,
    symbol: varde(d.symbol_code) ?? 0,
    isDay: arDag(lat, lng),
  }
}

export interface DygnsPrognos {
  /** YYYY-MM-DD i svensk tid. */
  datum: string
  tempMax: number
  nederbordsrisk: number
  vindMax: number
}

/**
 * Prognosen per dygn i svensk tid: högsta temperatur, högsta nederbördsrisk och
 * starkaste medelvind bland dygnets steg. De första dygnen är timvisa, de
 * senare glesare, så senare dygn bygger på färre steg.
 */
export function dygnsPrognos(serie: SmhiSteg[]): DygnsPrognos[] {
  const fmt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' })
  const dygn = new Map<string, DygnsPrognos>()
  for (const s of serie) {
    const datum = fmt.format(new Date(s.time))
    const t = varde(s.data.air_temperature)
    const p = varde(s.data.probability_of_precipitation)
    const v = varde(s.data.wind_speed)
    const d = dygn.get(datum) ?? { datum, tempMax: -Infinity, nederbordsrisk: -Infinity, vindMax: -Infinity }
    if (t !== null) d.tempMax = Math.max(d.tempMax, t)
    if (p !== null) d.nederbordsrisk = Math.max(d.nederbordsrisk, p)
    if (v !== null) d.vindMax = Math.max(d.vindMax, v)
    dygn.set(datum, d)
  }
  return [...dygn.values()].filter(d => Number.isFinite(d.tempMax) && Number.isFinite(d.nederbordsrisk) && Number.isFinite(d.vindMax))
}
