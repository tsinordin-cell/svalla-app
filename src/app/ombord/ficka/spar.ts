import type { Stygn } from './sy'

/** Ett klipp med sin skeppsklocka. `fran` är när klockan slår, `talar` när han börjar tala, i sekunder in i spåret. */
export type Del = { id: string; fran: number; talar: number; till: number }

/** Var varje historia ligger i spåret. */
export function delar(stygn: Stygn[]): Del[] {
  const ut: Del[] = []
  stygn.forEach((s, i) => {
    if (s.id === null) return
    const fore = stygn[i - 1]
    ut.push({ id: s.id, fran: fore?.id === null ? fore.sek : s.sek, talar: s.sek, till: s.sek + s.langd })
  })
  return ut
}

/** Så stor skillnad mellan ljudet och båten bryr vi oss inte om, i sekunder. */
export const SLARV = 20
/** När positionen är färsk ska han tala precis bredvid ön. Hoppen sker i tystnaden och hörs inte. */
export const SLARV_PLATS = 3
const SLARV_KLOCKA = 12

/**
 * Vart ljudet ska hoppa när båten är någon annanstans än spåret. null: låt det vara.
 * Han avbryts aldrig mitt i en historia, börjar aldrig mitt i en, och säger aldrig samma sak två gånger.
 */
export function rattaTill(mal: number, nu: number, lista: Del[], langd: number, slarv = SLARV): number | null {
  if (lista.some(d => nu >= d.talar && nu < d.till)) return null
  // Medan klockan ringer går det att vänta in båten. Några sekunder är inte värt att ringa om för.
  if (lista.some(d => nu >= d.fran && nu < d.talar)) slarv = Math.max(slarv, SLARV_KLOCKA)
  const hord = Math.max(0, ...lista.filter(d => d.till <= nu).map(d => d.till))
  return landa(Math.max(mal, hord), nu, lista, langd, slarv)
}

/** Efter ett avbrott: dit båten har hunnit. Är han mitt i en historia tas den från början. */
export function efterAvbrott(mal: number, nu: number, lista: Del[], langd: number): number | null {
  return mal > nu ? landa(mal, nu, lista, langd) : null
}

function landa(mal: number, nu: number, lista: Del[], langd: number, slarv = SLARV): number | null {
  const i = lista.find(d => mal >= d.fran && mal < d.till)
  const till = Math.min(langd - 1, i ? i.fran : mal)
  return Math.abs(till - nu) < slarv ? null : till
}
