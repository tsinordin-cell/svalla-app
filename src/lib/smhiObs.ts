// SMHI:s observationer: uppmätt vind vid närmaste station, för loggade turer.
//
// 2026-12-05 (Tom, "Ja, bygg det"): vinden på loggade turer hämtas från SMHI:s
// stationer i stället för Open-Meteo. Våghöjden ligger kvar på Open-Meteo,
// eftersom SMHI:s öppna vågdata bara kommer från bojar långt ute till havs.
//
// KÄLLA (läst 2026-12-05 via opendata-download-metobs.smhi.se):
//   /api/version/1.0/parameter/4.json  → stationslistan för vindhastighet
//     (fälten id, name, latitude, longitude, active)
//   parameter 4 = vindhastighet, medelvärde 10 min, 1 gång/tim, m/s
//   parameter 3 = vindriktning, medelvärde 10 min, 1 gång/tim, grader
//   parameter 21 = byvind, max, 1 gång/tim, m/s
//   /parameter/{p}/station/{id}/period/latest-day/data.json   → senaste dygnet
//   /parameter/{p}/station/{id}/period/latest-months/data.json → senaste fyra
//     månaderna (Skarpö A gav 28 jul–5 dec 2026, 130 dagar, timvärden)
//   Svaret har value: [{ date: ms, value: "3.2", quality: "G" }].
//   Data från latest-day och latest-months är ogranskade.
//
// Villkor (smhi.se/data/om-smhis-data/villkor-for-anvandning, läst 2026-12-05):
// CC BY 4.0, SMHI ska anges som källa, och data ska sparas i stället för att
// hämtas om och om igen. Därför cachas allt i Nexts fetch-cache: stationslistan
// en vecka, fyramånadersserien sex timmar och dygnsserien en timme.

const OBS_BAS = 'https://opendata-download-metobs.smhi.se/api/version/1.0'

/** Längre bort än så räknas en station inte som turens. Resonerat, inte mätt. */
export const MAX_STATIONSAVSTAND_KM = 40

/** En turs timmar räknas med en halvtimmes marginal, eftersom SMHI mäter en gång i timmen. */
const MARGINAL_MS = 30 * 60 * 1000

export interface VindStation {
  id: number
  name: string
  latitude: number
  longitude: number
  active: boolean
}

export interface ObsTimme {
  timeMs: number
  speedMs: number
  directionDeg: number
  gustMs: number | null
}

export interface StationsVind {
  station: { id: number; name: string; km: number }
  timmar: ObsTimme[]
}

/** Avstånd i km mellan två punkter (haversine). */
export function avstandKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(lat2 - lat1)
  const dLng = rad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

/** Aktiva stationer inom maxKm, närmast först, högst `antal`. */
export function narmasteStationer(
  stationer: VindStation[], lat: number, lng: number,
  antal = 3, maxKm = MAX_STATIONSAVSTAND_KM,
): { station: VindStation; km: number }[] {
  return stationer
    .filter(s => s.active && Number.isFinite(s.latitude) && Number.isFinite(s.longitude))
    .map(s => ({ station: s, km: avstandKm(lat, lng, s.latitude, s.longitude) }))
    .filter(x => x.km <= maxKm)
    .sort((a, b) => a.km - b.km)
    .slice(0, antal)
}

async function hamtaJson<T>(url: string, revalidate: number, maxMs: number): Promise<T | null> {
  try {
    const res = await Promise.race([
      fetch(url, { next: { revalidate } }),
      new Promise<null>(resolve => setTimeout(() => resolve(null), maxMs)),
    ])
    if (!res) { console.warn('[smhi-obs] svarade inte inom', maxMs, 'ms'); return null }
    if (!res.ok) { console.warn('[smhi-obs] svarade', res.status); return null }
    return await res.json() as T
  } catch (e) {
    console.warn('[smhi-obs] hämtning kastade:', String(e).slice(0, 120))
    return null
  }
}

/** Stationerna som mäter vindhastighet. Cachas en vecka. */
export async function hamtaVindstationer(maxMs = 4000): Promise<VindStation[] | null> {
  const json = await hamtaJson<{ station?: VindStation[] }>(`${OBS_BAS}/parameter/4.json`, 7 * 24 * 3600, maxMs)
  return Array.isArray(json?.station) ? json!.station : null
}

type Period = 'latest-day' | 'latest-months'

export function obsUrl(parameter: number, stationId: number, period: Period): string {
  return `${OBS_BAS}/parameter/${parameter}/station/${stationId}/period/${period}/data.json`
}

/** Godkända (G) och misstänkta eller aggregerade (Y) värden tas med, enligt SMHI:s kvalitetskoder. */
function tolkaSerie(json: { value?: { date: number; value: string; quality?: string }[] } | null): Map<number, number> {
  const ut = new Map<number, number>()
  for (const v of json?.value ?? []) {
    const n = Number(v.value)
    if (typeof v.date === 'number' && Number.isFinite(n) && (v.quality === 'G' || v.quality === 'Y')) ut.set(v.date, n)
  }
  return ut
}

/**
 * Uppmätt vind vid närmaste station under turen. Prövar upp till tre stationer
 * inom MAX_STATIONSAVSTAND_KM, närmast först, och tar den första som har
 * vindhastighet och vindriktning för turens timmar. Returnerar null om ingen har det.
 */
export async function hamtaStationsvind(
  lat: number, lng: number, startMs: number, endMs: number,
  { nuMs = Date.now(), maxMs = 4000 }: { nuMs?: number; maxMs?: number } = {},
): Promise<StationsVind | null> {
  if (![lat, lng, startMs, endMs].every(Number.isFinite)) return null
  const stationer = await hamtaVindstationer(maxMs)
  if (!stationer) return null

  // Senaste dygnet finns i en liten fil som uppdateras varje timme. Äldre turer
  // läses ur fyramånadersfilen, som sparas i sex timmar.
  const period: Period = startMs > nuMs - 23 * 3600 * 1000 ? 'latest-day' : 'latest-months'
  const revalidate = period === 'latest-day' ? 3600 : 6 * 3600
  const fran = startMs - MARGINAL_MS
  const till = endMs + MARGINAL_MS

  for (const { station, km } of narmasteStationer(stationer, lat, lng)) {
    const fart = tolkaSerie(await hamtaJson(obsUrl(4, station.id, period), revalidate, maxMs))
    const timmar = [...fart.keys()].filter(t => t >= fran && t <= till).sort((a, b) => a - b)
    if (timmar.length === 0) continue

    const [riktJson, byJson] = await Promise.all([
      hamtaJson<Parameters<typeof tolkaSerie>[0]>(obsUrl(3, station.id, period), revalidate, maxMs),
      hamtaJson<Parameters<typeof tolkaSerie>[0]>(obsUrl(21, station.id, period), revalidate, maxMs),
    ])
    const rikt = tolkaSerie(riktJson)
    const by = tolkaSerie(byJson)

    const ut: ObsTimme[] = []
    for (const t of timmar) {
      const r = rikt.get(t)
      if (r == null) continue
      ut.push({ timeMs: t, speedMs: fart.get(t)!, directionDeg: r, gustMs: by.get(t) ?? null })
    }
    if (ut.length === 0) continue
    return { station: { id: station.id, name: station.name, km }, timmar: ut }
  }
  return null
}
