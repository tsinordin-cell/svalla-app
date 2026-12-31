import type { Klipp } from './data'
import type { Linje, LinjeId } from './linjetyp'

/** Titlarna i skärgårdspasset, och hur stor del av alla platser som krävs. Den sista kräver alla. */
const GRADER = [0, 0.05, 0.25, 0.5, 0.75, 1] as const
export type Grad = 0 | 1 | 2 | 3 | 4 | 5
export type Rad = { id: LinjeId; mal: string; start: string; har: number; av: number }
export type Pass = { har: number; av: number; grad: Grad; kvar: number; rader: Rad[]; nasta: Rad | null }

export const platserPa = (l: Linje): Klipp[] => l.klipp.filter(k => k.lat !== undefined)

/**
 * Stämplarna från alla resor, räknade per linje. `kvar` är hur många stämplar som saknas till nästa titel.
 * `nasta` är turen man helst åker härnäst: den man har börjat på men inte fyllt, annars den med flest platser kvar.
 */
export function passet(har: readonly string[], linjer: Linje[]): Pass {
  const rader = linjer.map(l => {
    const p = platserPa(l)
    return { id: l.id, mal: l.mal, start: l.start, har: p.filter(k => har.includes(k.id)).length, av: p.length }
  })
  const n = rader.reduce((s, r) => s + r.har, 0), av = rader.reduce((s, r) => s + r.av, 0)
  const krav = GRADER.map(g => Math.ceil(g * av)), grad = krav.reduce((g, k, i) => (n >= k ? i : g), 0) as Grad
  const oklara = rader.filter(r => r.har < r.av)
  const nasta = oklara.filter(r => r.har > 0).sort((a, b) => a.av - a.har - (b.av - b.har))[0] ?? oklara.sort((a, b) => b.av - a.av)[0] ?? null
  return { har: n, av, grad, kvar: grad === 5 ? 0 : krav[grad + 1]! - n, rader, nasta }
}
