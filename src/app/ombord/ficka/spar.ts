import { PLAN } from '../data'

/**
 * Hela turen i ett enda ljudspår, med tystnaderna inlagda. Då behöver sidan inte göra något när skärmen är släckt.
 * Historierna börjar där PLAN säger. Ändras planen eller en inspelning måste spåret göras om.
 * I tystnaderna ligger ett brus kring -60 dB: helt tyst ljud räknas inte som ljud, och då får telefonen söva sidan.
 */
export const SPAR = { src: '/ombord/ficka/sv-vaxholm-ut-55.m4a', langd: 3300, mb: 10 }

/** Skeppsklockan slår så här långt före varje historia, i sekunder. */
export const KLOCKA = 1.2

export type Del = { id: string; fran: number; till: number }

/** Var varje historia ligger i spåret, i sekunder. */
export const delar = (langder: Record<string, number>): Del[] =>
  PLAN.ut['55'].map(([id, minut]) => ({ id, fran: minut * 60, till: minut * 60 + (langder[id] ?? 0) }))

/** Så stor skillnad mellan ljudet och båten bryr vi oss inte om, i sekunder. */
export const SLARV = 20

/**
 * Vart ljudet ska hoppa när båten är någon annanstans än spåret. null: låt det vara.
 * Han avbryts aldrig mitt i en historia, börjar aldrig mitt i en, och säger aldrig samma sak två gånger.
 */
export function rattaTill(mal: number, nu: number, lista: Del[]): number | null {
  if (lista.some(d => nu >= d.fran - KLOCKA && nu < d.till)) return null
  const hord = Math.max(0, ...lista.filter(d => d.till <= nu).map(d => d.till))
  return landa(Math.max(mal, hord), nu, lista)
}

/** Efter ett avbrott: dit båten har hunnit. Är han mitt i en historia tas den från början. */
export function efterAvbrott(mal: number, nu: number, lista: Del[]): number | null {
  return mal > nu ? landa(mal, nu, lista) : null
}

function landa(mal: number, nu: number, lista: Del[]): number | null {
  const i = lista.find(d => mal >= d.fran - KLOCKA && mal < d.till)
  const till = Math.min(SPAR.langd - 1, i ? Math.max(0, i.fran - KLOCKA) : mal)
  return Math.abs(till - nu) < SLARV ? null : till
}
