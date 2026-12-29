import { getIsland } from '@/app/o/island-data'
import { visadEpost, type Hantverkare } from '@/app/o/hantverkare-data'
import type { Bildpost, Bildtyp } from '@/lib/hantverkarBildRegler'

export type Foretag = { h: Hantverkare; oar: string; poster: Partial<Record<Bildtyp, Bildpost>> }

/** Öar som ett företag nämner men som saknar egen ösida, så att koden aldrig syns. */
const UTAN_SIDA: Record<string, string> = { angso: 'Ängsö' }

/** Bara det som kortet visar går till webbläsaren, inte våra anteckningar eller namngivna adresser. */
export function tillAdmin(h: Hantverkare, poster: Foretag['poster'] = {}): Foretag {
  return {
    h: { ...h, noteringar: undefined, orgnr: undefined, epost: visadEpost(h) },
    oar: h.oar.map(o => getIsland(o)?.name ?? UTAN_SIDA[o] ?? o).join(', '),
    poster,
  }
}
