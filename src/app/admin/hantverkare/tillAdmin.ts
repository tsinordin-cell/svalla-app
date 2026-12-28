import { getIsland } from '@/app/o/island-data'
import { visadEpost, type Hantverkare } from '@/app/o/hantverkare-data'
import type { Bildpost, Bildtyp } from '@/lib/hantverkarBildRegler'

export type Foretag = { h: Hantverkare; oar: string; poster: Partial<Record<Bildtyp, Bildpost>> }

/** Bara det som kortet visar går till webbläsaren, inte våra anteckningar eller namngivna adresser. */
export function tillAdmin(h: Hantverkare, poster: Foretag['poster'] = {}): Foretag {
  return {
    h: { ...h, noteringar: undefined, orgnr: undefined, epost: visadEpost(h) },
    oar: h.oar.map(o => getIsland(o)?.name ?? o).join(', '),
    poster,
  }
}
