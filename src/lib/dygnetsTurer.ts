/**
 * Tidiga och sena turer, efter klockan i Sverige. Räknades i UTC till 2026-12-30, så en tur
 * som startade 08:30 en sommarmorgon räknades som gryning.
 */
const timme = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Stockholm' })

export function svenskTimme(iso: string | null | undefined): number | null {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : Number(timme.format(d))
}

/** Startade före 07. */
export function arGryningstur(startadIso: string | null | undefined): boolean {
  const t = svenskTimme(startadIso)
  return t !== null && t < 7
}

/** Slutade efter 22. En tur som tar slut efter midnatt räknas till kvällen innan, fram till 04. */
export function arNattur(slutadIso: string | null | undefined): boolean {
  const t = svenskTimme(slutadIso)
  return t !== null && (t >= 22 || t < 4)
}
