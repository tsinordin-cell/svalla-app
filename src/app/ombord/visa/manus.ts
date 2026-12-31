/** Föreställningens delar och tider. Allt Thorkel säger är klippt ur Vaxholmsturens egna inspelningar. */
import { meningar, meningVid } from '../linje'
import { VAXHOLM } from '../linjer'
import { ljudnyckel } from '../linjetyp'

export const L = VAXHOLM
const klipp = (id: string) => L.klipp.find(k => k.id === id)!
export const O = klipp('fjader'), SVAR = klipp(L.svar.id)

export type Steg = 'karta' | 'klocka' | 'o' | 'fraga' | 'svar' | 'kort'
export const ORDNING: Steg[] = ['karta', 'klocka', 'o', 'fraga', 'svar', 'kort']
/** Så länge delarna utan röst varar, i sekunder. */
export const PAUS = { karta: 7, klocka: 3, fraga: 11 } as const

const del = (k: typeof O, fran: number, till: number) => {
  const nyckel = ljudnyckel(L, 'sv', k.id, 'ut'), fil = L.ljud[nyckel]!
  return { nyckel, rader: meningar(k, 'sv', 'ut'), fran, start: fil.tider[fran]!, slut: fil.tider[till]!, sek: fil.tider[till]! - fil.tider[fran]! }
}
/** Ön: till och med båtresan och brännvinet. Svaret: från "Man fyllde igen vattnet" till "Systern sänkte man med flit". */
export const TAL = { o: del(O, 0, 6), svar: del(SVAR, 2, 13) }
/** Meningarna då stenarna, skeppen och ingenting syns i Oxdjupet. */
export const SJUNKER = L.sankt!.vuxna.map(s => meningVid(SVAR, 'sv', 'ut', false, s))

/** Var färjan är, i kilometer längs linjen, `t` sekunder in i en del. */
const VAG: Record<Steg, [fran: number, till: number, sek: number]> = {
  karta: [5.9, 5.9, 1], klocka: [5.9, 6.58, PAUS.klocka], o: [6.58, 6.82, TAL.o.sek],
  fraga: [6.82, 20.2, PAUS.fraga], svar: [20.2, 20.7, TAL.svar.sek], kort: [20.7, 20.7, 1],
}
export function kmI(steg: Steg, t: number): number {
  const [a, b, sek] = VAG[steg], x = Math.min(1, Math.max(0, t / sek))
  // Mjuk start och mjukt stopp bara på den långa färden mellan ön och svaret.
  return a + (b - a) * (steg === 'fraga' ? x * x * (3 - 2 * x) : x)
}
