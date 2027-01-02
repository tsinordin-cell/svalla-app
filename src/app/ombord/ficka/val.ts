import { SPRAK, type Riktning, type Sprak, type Tur } from '../data'
import { linjeMed } from '../linjer'
import type { Linje } from '../linjetyp'
import { baraPa, FICKMINNE } from '../minne'
import { klockanPa } from '../rost'
import { monster } from './sy'
export type Val = { l: Linje; r: Riktning; t: Tur; s: Sprak; barn: boolean; ringer: boolean; bara: boolean; /** På hemresan: bara de här, det man inte hörde på vägen ut. */ nya?: string[] }
export const nyckelFor = (v: Val) => ['v1', v.l.id, v.r, v.t, v.s, v.barn ? 'barn' : 'vuxna', v.ringer ? 'klocka' : 'utan', ...(v.bara ? ['oar'] : []), ...(v.nya ? [`nya.${v.nya.join('.')}`] : [])].join('-')
/** Samma ord i adressen som när man lyssnar ihop. */
export function lasVal(sok: string): Val {
  let q = new URLSearchParams(sok)
  // Öppnas sidan utan val mitt i en tur gäller den turen.
  if (!q.has('l')) try {
    const [nar, vilken] = (localStorage.getItem(FICKMINNE) ?? '').split(' '), [, id, h, t, s, b] = (vilken ?? '').split('-')
    if (id && Date.now() - Number(nar) < 2 * 3_600_000) q = new URLSearchParams({ l: id, h: h!, t: t!, s: s!, b: b === 'barn' ? '1' : '' })
  } catch { /* privat läge */ }
  const l = linjeMed(q.get('l')), s = SPRAK.find(([x]) => x === q.get('s'))?.[0] ?? 'sv', sprak = l.sprak.includes(s) ? s : 'sv'
  const barn = q.get('b') === '1' && l.barn.includes(sprak)
  return { l, r: q.get('h') === 'hem' ? 'hem' : 'ut', t: l.turer.find(x => x === q.get('t')) ?? l.turer[0], s: sprak, barn, ringer: klockanPa(), bara: !barn && !q.has('g') && baraPa() }
}
/** Var allt ligger på turen, för just de här valen. */
export const planForVal = (v: Val) => monster(v.l, v.r, v.t, v.s, v.barn, v.ringer, undefined, v.bara, v.nya)
