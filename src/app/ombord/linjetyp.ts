import { SPRAK, type Klipp, type Ord, type Riktning, type Sprak, type Tur } from './data'
import type { Inspelningar } from './linje16ljud'

export type LinjeId = 'vaxholm' | 'sandhamn' | 'vrango' | 'resan1719'
/** `tider` är när varje mening börjar och `sek` hur lång filen är, i sekunder. */
export type Ljudfil = { src: string; tider: number[]; sek: number }

/** Allt som skiljer en båtlinje från en annan. Sidan, kartan och räkningen är desamma. */
export type Linje = {
  id: LinjeId
  /** En annan berättelse på samma båt. Den väljs under den linjen, och positionen gissar aldrig på den. */
  variantAv?: LinjeId
  /** Kartan är i kvällsljus hela resan, för berättelsens skull. */
  mork?: boolean
  start: string
  mal: string
  /** Det korta namnet på vägen hem, i valet "Vart ska du?". */
  hemOrt: string
  klipp: Klipp[]
  /** Latitud, longitud och kilometer från start. */
  rutt: Array<[number, number, number]>
  langdKm: number
  /** Mitten av linjen, för avstånd i longitud. */
  lat0: number
  /** Båten går in till en brygga och samma väg ut. Då kan två ställen på linjen ligga på samma plats. */
  vandplatser?: boolean
  /** Hur mycket hörnen rundas. 1 är en halv kilometer. Mindre där sundet är så smalt att rundningen annars går över land. */
  mjuk?: number
  bryggor: Array<{ namn: string; km: number }>
  /** Namnen är minuterna på vägen ut. Hemresan kan skilja sig någon minut, se `tider`. */
  turer: [Tur, Tur]
  /** Kilometer mot minuter, stigande. För hemresan: minuter kvar till slutet. */
  tider: Record<Riktning, Partial<Record<Tur, Array<[number, number]>>>>
  /** När varje historia börjar, i minuter från avgång. */
  plan: Record<Riktning, Partial<Record<Tur, Array<[string, number]>>>>
  ljud: Record<string, Ljudfil>
  /** Historier utan plats som läggs in där det är som tystast, se fardplan.ts. De behöver inte finnas på alla språk. */
  mer?: Klipp[]
  /** Det korta mellan historierna, när det annars blir tyst för länge. */
  snack?: Klipp[]
  /** Räknas fram ur inspelningarna, se `inspelade`. Andra språk går inte att välja, så att telefonens röst aldrig tar över i smyg. */
  sprak: Sprak[]
  /** Språk där hela barnspåret är inspelat. */
  barn: Sprak[]
  /** Platserna som går att trycka på utan att åka: Thorkelansiktena på startsidans karta. Utan listan startar ett tryck provturen där. */
  ansikten?: string[]
  /** Styckena i manuset som är gåtans svar. */
  svar: { id: string; fran: number; till?: number }
  /**
   * Det som sänktes i vattnet, när svaret handlar om det. Talen är stycket i manuset då stenarna faller och då skeppen sjunker.
   * `slut` är stycket då kartan går tillbaka till båten.
   */
  sankt?: { lat: number; lng: number; vuxna: [sten: number, skepp: number, slut: number]; barn: [sten: number, skepp: number, slut: number] }
  /** Bolagets egen sida med tidtabeller. Vi skriver inga klockslag själva, de byts flera gånger om året. */
  tidtabell?: { bolag: string; url: string }
  kannetecken?: Record<string, Ord>
  /** Öar på svalla.se att gå vidare till när man är framme: sidan, namnet och historien med fotot. */
  vidare: Array<[slug: string, namn: string, klipp: string]>
}

/** Inspelningens nyckel. Första linjen är utan förled. */
const nyckel = (id: LinjeId, sprak: Sprak, klipp: string, riktning: Riktning): string =>
  `${sprak}-${id === 'vaxholm' ? '' : `${id}-`}${klipp}-${riktning}`
export const ljudnyckel = (l: Linje, sprak: Sprak, klipp: string, riktning: Riktning): string => nyckel(l.id, sprak, klipp, riktning)

const HALL: Riktning[] = ['ut', 'hem']

/** Språken där varje historia är inspelad åt båda hållen. Saknas en enda visas språket inte. */
export const inspelade = (id: LinjeId, klipp: Klipp[], ljud: Record<string, Ljudfil>, forled = ''): Sprak[] =>
  SPRAK.map(([s]) => s).filter(s => klipp.every(k => HALL.every(r => nyckel(id, s, forled + k.id, r) in ljud)))

export function byggLjud(id: LinjeId, ljud: Inspelningar): Record<string, Ljudfil> {
  const ut: Record<string, Ljudfil> = {}
  for (const [s] of SPRAK) for (const [k, v] of Object.entries(ljud[s] ?? {})) for (const r of HALL) {
    ut[nyckel(id, s, k, r)] = { src: v[r].src, tider: v[r].tider, sek: v[r].sek }
  }
  return ut
}
