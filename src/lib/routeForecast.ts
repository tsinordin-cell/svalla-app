import { hamtaSmhi, narmasteSteg, varde, type SmhiSteg } from '@/lib/smhi'
/**
 * routeForecast.ts — vindprognos för en planerad rutt.
 *
 * Hämtar SMHI:s punktprognos (sedan 2026-12-05, förut Open-Meteo; se
 * src/lib/smhi.ts) för 3 strategiska waypoints (start, mid, end) och
 * returnerar aggregerad data om vad seglaren möter under rutten.
 *
 * Cachas 30 min via Next.js fetch revalidation.
 */

export type WindForecast = {
  /** ISO-timestamp för prognosen */
  timeIso: string
  /** Vindstyrka i m/s vid 10 m höjd */
  speedMs: number
  /** Vindstyrka konverterad till knop */
  speedKnots: number
  /** Vindriktning 0–360° (där vinden kommer ifrån) */
  directionDeg: number
  /** Vindriktning som kompass: N, NO, O, SO, S, SV, V, NV */
  directionCompass: string
  /** Maximala byar i m/s om tillgängliga */
  gustMs: number | null
  gustKnots: number | null
}

export type RouteForecast = {
  /** Timestamp då prognosen hämtades */
  fetchedAt: string
  /** En prognos per waypoint (start, mid, end) */
  waypoints: Array<{
    name: string
    lat: number
    lng: number
    /** Förväntad vind ~6 timmar fram */
    forecast: WindForecast | null
  }>
  /**
   * Vinden över dagen mitt på rutten (2026-12-10): SMHI:s timvisa steg från
   * nu och ungefär tolv timmar fram, så att man ser om det blåser upp under
   * turen. Tom lista om SMHI inte svarade.
   */
  overDagen: Array<{ timeIso: string; speedMs: number; gustMs: number | null; directionDeg: number }>
  /** Sammanfattning över hela rutten — medelvind, värsta byar */
  summary: {
    avgSpeedMs: number
    avgSpeedKnots: number
    maxGustMs: number | null
    maxGustKnots: number | null
    /** "Lugnt", "Måttligt", "Friskt", "Hårt" — för UI-färg */
    band: 'calm' | 'moderate' | 'fresh' | 'strong' | 'unknown'
  }
}

const COMPASS = ['N', 'NO', 'O', 'SO', 'S', 'SV', 'V', 'NV']

function degToCompass(deg: number): string {
  const idx = Math.round(((deg % 360) / 45)) % 8
  return COMPASS[idx]!
}

export function classifyBand(ms: number): 'calm' | 'moderate' | 'fresh' | 'strong' {
  // Beaufort-inspirerad indelning för fritidssjöfart:
  // 0–4 m/s: lugnt (Beaufort 0–2)
  // 4–8 m/s: måttligt (Beaufort 3–4)
  // 8–13 m/s: friskt (Beaufort 5–6)
  // 13+ m/s: hårt (Beaufort 7+)
  if (ms < 4) return 'calm'
  if (ms < 8) return 'moderate'
  if (ms < 13) return 'fresh'
  return 'strong'
}

/**
 * Hämta vindprognos för en koordinat. Returnerar prognosen ~6 timmar fram
 * (ungefär halvvägs in i en typisk dagstur), eller den första tillgängliga.
 */
async function fetchPointForecast(lat: number, lng: number): Promise<{ fc: WindForecast | null; serie: SmhiSteg[] | null }> {
  // De första stegen i SMHI:s prognos är timvisa; 13 steg räcker till ~12 h fram.
  const serie = await hamtaSmhi(lat, lng, ['wind_speed', 'wind_from_direction', 'wind_speed_of_gust'], { revalidate: 1800, tidssteg: 13 })
  if (!serie) return { fc: null, serie: null }
  const steg = narmasteSteg(serie, Date.now() + 6 * 3600 * 1000)
  if (!steg) return { fc: null, serie }

  const speedMs = varde(steg.data.wind_speed) ?? 0
  const directionDeg = varde(steg.data.wind_from_direction) ?? 0
  const gustMs = varde(steg.data.wind_speed_of_gust)

  return {
    fc: {
      timeIso: steg.time,
      speedMs: Math.round(speedMs * 10) / 10,
      speedKnots: Math.round(speedMs * 1.94384 * 10) / 10,
      directionDeg: Math.round(directionDeg),
      directionCompass: degToCompass(directionDeg),
      gustMs: gustMs !== null ? Math.round(gustMs * 10) / 10 : null,
      gustKnots: gustMs !== null ? Math.round(gustMs * 1.94384 * 10) / 10 : null,
    },
    serie,
  }
}

/** SMHI:s steg från den pågående timmen och framåt, med vind och riktning. */
export function vindOverDagen(serie: SmhiSteg[] | null, nuMs: number = Date.now()): RouteForecast['overDagen'] {
  if (!serie) return []
  const ut: RouteForecast['overDagen'] = []
  for (const s of serie) {
    if (new Date(s.time).getTime() < nuMs - 30 * 60 * 1000) continue
    const ms = varde(s.data.wind_speed)
    const grad = varde(s.data.wind_from_direction)
    if (ms === null || grad === null) continue
    const by = varde(s.data.wind_speed_of_gust)
    ut.push({
      timeIso: s.time,
      speedMs: Math.round(ms * 10) / 10,
      gustMs: by !== null ? Math.round(by * 10) / 10 : null,
      directionDeg: Math.round(grad),
    })
  }
  return ut
}

/**
 * Bygg en prognos för 3 strategiska waypoints längs rutten:
 * start, mitten, slut. Aggregera till sammanfattning.
 */
export async function buildRouteForecast(
  startName: string,
  startLat: number,
  startLng: number,
  endName: string,
  endLat: number,
  endLng: number,
): Promise<RouteForecast> {
  const midLat = (startLat + endLat) / 2
  const midLng = (startLng + endLng) / 2

  const [startP, midP, endP] = await Promise.all([
    fetchPointForecast(startLat, startLng),
    fetchPointForecast(midLat, midLng),
    fetchPointForecast(endLat, endLng),
  ])

  const startFc = startP.fc, midFc = midP.fc, endFc = endP.fc
  const all = [startFc, midFc, endFc].filter((f): f is WindForecast => f !== null)
  const speeds = all.map(f => f.speedMs)
  const gusts = all.map(f => f.gustMs).filter((g): g is number => g !== null)

  const avgMs = speeds.length > 0 ? speeds.reduce((a, b) => a + b, 0) / speeds.length : 0
  const maxGust = gusts.length > 0 ? Math.max(...gusts) : null

  return {
    fetchedAt: new Date().toISOString(),
    waypoints: [
      { name: startName, lat: startLat, lng: startLng, forecast: startFc },
      { name: 'Mitt på rutten', lat: midLat, lng: midLng, forecast: midFc },
      { name: endName, lat: endLat, lng: endLng, forecast: endFc },
    ],
    overDagen: vindOverDagen(midP.serie ?? startP.serie ?? endP.serie),
    summary: {
      avgSpeedMs: Math.round(avgMs * 10) / 10,
      avgSpeedKnots: Math.round(avgMs * 1.94384 * 10) / 10,
      maxGustMs: maxGust !== null ? Math.round(maxGust * 10) / 10 : null,
      maxGustKnots: maxGust !== null ? Math.round(maxGust * 1.94384 * 10) / 10 : null,
      band: speeds.length > 0 ? classifyBand(avgMs) : 'unknown',
    },
  }
}
