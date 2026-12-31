/**
 * Ikonerna i väderraden på Planera (2026-12-31, Tom: "Ja, ta fram den" om ljusa
 * väderikoner). De målade ikonerna är marinblå och försvinner mot radens
 * mörkblå botten. public/ikoner/ljus/ har samma ikoner i ljus färg med tydligare
 * detaljer. Bara raden på mörk botten använder dem; alla andra sidor behåller
 * sina egna ikoner.
 *
 * UTKAST: 'fler' är ett förslag till Tom utöver det han bad om: ljus vindikon,
 * åska som moln med blixt (i dag bara ett moln) och måne även när natten är
 * halvklar (i dag en sol).
 */
import type { VaderIkon } from './smhiSymbol'

export type Ikonval = 'forut' | 'ljusa' | 'fler'
export type LjusIkon = VaderIkon | 'aska' | 'wind'

export const VADERIKON_PX = 18

export const ljusIkonSrc = (namn: LjusIkon) => `/ikoner/ljus/${namn}.webp`

/** Null: raden behåller ikonen som den är (månen är redan en vit linje). */
export function ljusVaderikon(ikon: VaderIkon, symbol: number, isDay: boolean, val: Ikonval): LjusIkon | null {
  if (val === 'forut') return null
  if (val === 'ljusa') return ikon === 'moon' ? null : ikon
  if (symbol === 11 || symbol === 21) return 'aska'
  if (!isDay && ikon === 'sun') return 'moon'
  return ikon
}
