import type { Klipp, Sprak } from '../data'
import { BARA_OMBORD, hallFor, meningar } from '../linje'
import { LINJER, LJUD } from '../linjer'
import { ljudnyckel, type Linje } from '../linjetyp'

/** Alla platser på alla linjer. En egen båt kan vara var som helst. */
export const EGNA_PLATSER: Klipp[] = LINJER.flatMap(l => l.klipp.filter(k => k.lat !== undefined))
const LINJE = new Map<string, Linje>(LINJER.flatMap(l => l.klipp.map(k => [k.id, l])))
export const linjeFor = (k: Klipp): Linje => LINJE.get(k.id)!

/** Meningar som bara stämmer på linjebåten: gåtan man inte har fått, "rakt fram", och hur långt det är kvar. */
const BARA_PA_LINJEN = [
  /säga det nu|tell you now|jetzt sagen/i, /^(Det är den här ön|It is this island|Es ist diese Insel)\./,
  /inte framme på|not there for a while|ganze Weile nicht/i, /Fundera vidare|Keep thinking|Denk weiter/i,
  /^(Och där, rakt fram|And there, straight ahead|Und da, geradeaus)/, BARA_OMBORD,
]

/** Texten, inspelningen och bitarna som hoppas över i en egen båt. Samma röst på alla språk, aldrig telefonens egen. */
export function egenBerattelse(k: Klipp, sida: 'h' | 'v', sprak: Sprak): { rader: string[]; nyckel: string; hopp: Array<[number, number]> } {
  const l = linjeFor(k)
  // Kastellet har en egen öppning per håll, "rakt fram" och "titta bakåt". Utan den första meningen stämmer den från alla håll.
  const hall = k.id === 'vaxholm' ? 'ut' : hallFor(k, sida)
  const nyckel = ljudnyckel(l, sprak, k.id, hall), rader = meningar(k, sprak, hall), tider = LJUD[nyckel]?.tider ?? []
  return { nyckel, rader, hopp: rader.flatMap((r, i) => (BARA_PA_LINJEN.some(x => x.test(r)) ? [[i ? tider[i]! : 0, tider[i + 1] ?? Infinity] as [number, number]] : [])) }
}
