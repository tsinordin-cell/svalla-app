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
/** Så länge efter att historien skulle ha börjat syns ön fortfarande. Då berättas den hellre lite sent än inte alls, i sekunder. */
const SYNS_AN = 40
/** Vet vi av positionen att ön ligger åt rätt håll får det gå så här långt. */
const SENAST = 100

/**
 * Vart ljudet ska hoppa när båten är någon annanstans än spåret. null: låt det vara.
 * `hort` är så långt in i spåret man har hört. När han säger något igen ligger ljudet tidigare än så.
 * `syns` säger om ön fortfarande ligger dit han pekar.
 * Han avbryts aldrig mitt i en historia, börjar aldrig mitt i en, och säger aldrig samma sak två gånger.
 */
export function rattaTill(mal: number, nu: number, lista: Del[], langd: number, slarv = SLARV, hort = nu, syns?: (id: string) => boolean): number | null {
  if (lista.some(d => nu >= d.talar && nu < d.till)) return null
  // Medan klockan ringer går det att vänta in båten. Några sekunder är inte värt att ringa om för.
  if (lista.some(d => nu >= d.fran && nu < d.talar)) slarv = Math.max(slarv, SLARV_KLOCKA)
  const hord = Math.max(0, ...lista.filter(d => d.till <= nu).map(d => d.till))
  return landa(Math.max(mal, hord), nu, lista, langd, slarv, hort, syns)
}

/** Efter ett avbrott: dit båten har hunnit. Är han mitt i en historia tas den från början. */
export function efterAvbrott(mal: number, nu: number, lista: Del[], langd: number, hort = nu): number | null {
  return mal > nu ? landa(mal, nu, lista, langd, SLARV, hort) : null
}

function landa(mal: number, nu: number, lista: Del[], langd: number, slarv = SLARV, hort = nu, syns?: (id: string) => boolean): number | null {
  const i = lista.find(d => mal >= d.fran && mal < d.till)
  // Korta historier hann ta slut innan positionen kom, och då hoppades de över fast ön låg bredvid.
  const nyss = i ? undefined : lista.filter(d => d.talar >= Math.max(nu, hort) && mal >= d.till && (mal - d.talar < SYNS_AN || (mal - d.talar < SENAST && !!syns?.(d.id)))).at(-1)
  const till = nyss ? Math.max(nyss.fran, nyss.talar - 2.5) : Math.min(langd - 1, i ? i.fran : mal)
  if (nyss && nu >= nyss.fran) return null
  return Math.abs(till - nu) < slarv ? null : till
}
