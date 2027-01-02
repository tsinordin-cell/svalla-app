import { SPRAK, type Riktning, type Sprak, type Tur } from './data'
import { ALLA_TURER } from './linjer'
import type { LinjeId } from './linjetyp'

/**
 * Det telefonen minns om resan, så att den går att fortsätta om sidan laddas om till havs, och så att hemresan inte blir
 * en repris. Allt ligger i telefonen. Ingen position sparas.
 */
export type Resa = { l: LinjeId; r: Riktning; t: Tur; s: Sprak; barn: boolean; satt: 'gps' | 'ihop'; fran: number; horda: string[]; vid: number }
const RESA = 'ob-resa', HORT = 'ob-hort'
/** Så länge efter det senaste livstecknet går resan att fortsätta, i minuter. */
const RESA_MIN = 90
/** Så länge minns han vad man har hört, i dagar. Sedan är det roligt igen. */
const HORT_DAGAR = 4

const las = (nyckel: string): unknown => { try { return JSON.parse(localStorage.getItem(nyckel) ?? 'null') } catch { return null } }
const skriv = (nyckel: string, v: unknown) => { try { localStorage.setItem(nyckel, JSON.stringify(v)) } catch { /* privat läge */ } }
const glomNyckel = (nyckel: string) => { try { localStorage.removeItem(nyckel) } catch { /* privat läge */ } }
const lista = (x: unknown): x is string[] => Array.isArray(x) && x.every(y => typeof y === 'string')

export const sparaResa = (r: Omit<Resa, 'vid'>, nu = Date.now()) => skriv(RESA, { ...r, vid: nu })
export const glomResa = () => glomNyckel(RESA)
/** Resan man var mitt i, eller null. Är något konstigt med det sparade börjar man hellre om. */
export function avbrutenResa(nu = Date.now()): Resa | null {
  const x = las(RESA) as Partial<Resa> | null
  if (!x || typeof x !== 'object' || typeof x.vid !== 'number' || typeof x.fran !== 'number' || !lista(x.horda)) return null
  if (nu - x.vid > RESA_MIN * 60_000 || nu < x.vid || (x.r !== 'ut' && x.r !== 'hem') || (x.satt !== 'gps' && x.satt !== 'ihop') || !SPRAK.some(([s]) => s === x.s)) return null
  // Linjen och turen måste finnas kvar, annars går resan inte att rita.
  if (!ALLA_TURER.some(l => l.id === x.l && l.turer.includes(x.t as Tur) && l.sprak.includes(x.s as Sprak))) return null
  return x as Resa
}

type Hort = Partial<Record<LinjeId, { vid: number; id: string[] }>>
/** Kom ihåg vad man hörde på en riktig resa. */
export function sparaHort(l: LinjeId, id: string[], nu = Date.now()) {
  const alla = (las(HORT) ?? {}) as Hort
  skriv(HORT, { ...alla, [l]: { vid: nu, id } })
}
/** Det man nyligen har hört på linjen. Tomt om det var länge sedan. */
export function nyligenHort(l: LinjeId, nu = Date.now()): string[] {
  const x = (las(HORT) as Hort | null)?.[l]
  return x && typeof x.vid === 'number' && nu - x.vid < HORT_DAGAR * 86_400_000 && lista(x.id) ? x.id : []
}

/** Resan som ett enda ljud, se ficka/FickaVy.tsx: klockslaget då båten lade ut, och vilken tur det är. */
export const FICKMINNE = 'ob-ficka'
/** Om en sådan resa pågår. Då ska startsidan visa vägen tillbaka. */
export function fickaPagar(nu = Date.now()): boolean {
  try {
    const [nar, vilken] = (localStorage.getItem(FICKMINNE) ?? '').split(' '), [, l, , t] = (vilken ?? '').split('-'), min = (nu - Number(nar)) / 60_000
    return ALLA_TURER.some(x => x.id === l && x.turer.includes(t as Tur)) && min >= 0 && min < Number(t)
  } catch { return false }
}

/**
 * Har telefonen nyss lämnat ut positionen? iPhone svarar inte ja på den frågan ens när man har tillåtit det, och då rättades
 * aldrig tiden i fickan. Bara ja eller nej sparas, aldrig platsen.
 */
const PLATS = 'ob-plats'
export const platsPa = (): boolean => las(PLATS) === true
export const sattPlats = (pa: boolean) => { if (pa) skriv(PLATS, true); else glomNyckel(PLATS) }

const FA = 'ob-bara-oar'
/** Om han bara ska berätta om öarna. */
export const baraPa = (): boolean => las(FA) === true
export const sattBara = (pa: boolean) => skriv(FA, pa)
