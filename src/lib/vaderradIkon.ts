/**
 * Ikonerna i väderraden på Planera (2026-12-31, Tom: "Ja, lägg ut alla fyra").
 * De vanliga målade ikonerna är marinblå och försvinner mot radens mörkblå
 * botten. public/ikoner/ljus/ har samma ikoner i ljus färg med tydligare
 * detaljer. Bara raden på mörk botten använder dem; alla andra sidor behåller
 * sina egna ikoner.
 *
 * Raden skiljer sig från smhiSymbol på två ställen: åska är ett moln med blixt
 * (annars bara ett moln) och en halvklar natt visar månen (annars en sol).
 */
import type { VaderIkon } from './smhiSymbol'

export type LjusIkon = VaderIkon | 'aska' | 'wind'

export const ljusIkonSrc = (namn: LjusIkon) => `/ikoner/ljus/${namn}.webp`

export function ljusVaderikon(ikon: VaderIkon, symbol: number, isDay: boolean): LjusIkon {
  if (symbol === 11 || symbol === 21) return 'aska'
  if (!isDay && ikon === 'sun') return 'moon'
  return ikon
}
