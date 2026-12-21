/**
 * Aktuellt väder från SMHI, samma källa som /api/vader.
 * Saknade värden lämnas som null. Ingen påhittad vind.
 */

import { hamtaSmhi, narmasteSteg, varde } from '@/lib/smhi'
import { smhiSymbol } from '@/lib/smhiSymbol'
import { tomtVader, vindFranText } from './kontext'
import type { VaderLage } from './typer'

const PARAMETRAR = ['air_temperature', 'wind_speed', 'wind_from_direction', 'symbol_code']

export async function hamtaGastVader(lat: number, lng: number): Promise<VaderLage> {
  const serie = await hamtaSmhi(lat, lng, PARAMETRAR, { revalidate: 600, tidssteg: 3, maxMs: 4000 })
  if (!serie) return tomtVader()
  const steg = narmasteSteg(serie, Date.now())
  const d = steg?.data
  if (!d) return tomtVader()

  const tempC = varde(d.air_temperature)
  const vindMs = varde(d.wind_speed)
  const vindFranGrader = varde(d.wind_from_direction)
  const symbol = varde(d.symbol_code)
  if (tempC === null && vindMs === null && vindFranGrader === null) return tomtVader()

  return {
    kalla: 'smhi',
    tempC,
    vindMs,
    vindFranGrader,
    vindFranText: vindFranText(vindFranGrader),
    symbolText: symbol === null ? null : smhiSymbol(symbol, true).text,
  }
}

export function manuellVader(grader: number): VaderLage {
  return {
    kalla: 'manuell',
    tempC: null,
    vindMs: null,
    vindFranGrader: grader,
    vindFranText: vindFranText(grader),
    symbolText: null,
  }
}
