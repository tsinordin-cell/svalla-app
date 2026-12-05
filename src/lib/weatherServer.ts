import { hamtaAktuelltVader, smhiSymbol, type VaderIkon } from '@/lib/smhi'
/**
 * weatherServer.ts — väderhämtning på servern.
 *
 * 2026-08-05. Väderpillen på /planera satt fast i "Laddar väder…" för alltid.
 * Orsaken var inte Open-Meteo: API:t svarar 200 på ~650 ms från samma sida.
 * Orsaken var att komponentens useEffect aldrig kördes. Uppmätt i produktion:
 * pillens DOM-nod saknade React-fiber medan knappar på samma sida hade det,
 * och närmaste hydrerade förälder låg sex nivåer upp — i BODY. Hela
 * hero-delträdet hydrerades alltså aldrig, och en effekt i ett delträd som
 * inte hydreras kan inte köra.
 *
 * Ett "Laddar…" som aldrig kan bli klart är ett löfte produkten inte kan
 * hålla. Lösningen är att inte vara beroende av hydrering: hämta på servern,
 * skicka ner färdiga värden. Då finns vädret redan när sidan målas, eller så
 * ritas ingen pill alls.
 *
 * Cachas 15 minuter av Next.
 *
 * 2026-12-05: hämtas från SMHI i stället för Open-Meteo (se src/lib/smhi.ts).
 */

export interface CurrentWeather {
  tempC: number
  windMs: number
  windDir: number
  /** SMHI:s vädersymbol 1–27 (2026-12-05; förut Open-Meteos WMO-kod). */
  weatherCode: number
  isDay: boolean
}

export async function fetchCurrentWeather(
  lat: number, lng: number,
): Promise<CurrentWeather | null> {
  // 2026-12-05: prognosen kommer från SMHI (src/lib/smhi.ts). Samma 4-sekunders
  // kapplöpning som förut (2026-11-22): svarar SMHI inte i tid renderas sidan
  // utan väderpill, och hämtningen får fortsätta i bakgrunden.
  const v = await hamtaAktuelltVader(lat, lng, 900)
  if (!v) return null
  return {
    tempC: Math.round(v.tempC),
    windMs: Math.round(v.windMs * 10) / 10,
    windDir: v.windDir,
    weatherCode: v.symbol,
    isDay: v.isDay,
  }
}

/** SMHI:s vädersymbol → ikonnamn + svensk text (se src/lib/smhi.ts). */
export type WeatherIcon = VaderIkon

export function weatherDesc(code: number, isDay: boolean): { icon: WeatherIcon; text: string } {
  return smhiSymbol(code, isDay)
}

const KOMPASS = ['N','NNO','NO','ONO','O','OSO','SO','SSO','S','SSV','SV','VSV','V','VNV','NV','NNV']
export function windDirLabel(deg: number): string {
  return KOMPASS[Math.round(deg / 22.5) % 16]!
}

/** Beaufort i ord — seglare läser hellre "frisk bris" än "7,2 m/s". */
export function beaufort(ms: number): string {
  if (ms < 0.3) return 'Lugnt'
  if (ms < 1.6) return 'Svag bris'
  if (ms < 3.4) return 'Lätt bris'
  if (ms < 5.5) return 'God bris'
  if (ms < 8.0) return 'Frisk bris'
  if (ms < 10.8) return 'Frisk vind'
  if (ms < 13.9) return 'Hård vind'
  if (ms < 17.2) return 'Stormvind'
  if (ms < 20.8) return 'Stormvindar'
  return 'Orkanstyrka'
}
