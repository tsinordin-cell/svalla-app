/**
 * datumbyte — text som byter från framtid till dåtid av sig själv (2026-12-26).
 *
 * Bakgrund: daterade meningar i guiderna ("Parken har öppet 2 till 6 januari")
 * blev fel dagen efter och fick rättas för hand, ofta flera dagar sent.
 * Med fran() står båda formuleringarna i källfilen, och sidan visar dåtidsformen
 * från och med bytesdagen i svensk tid. Guidesidorna byggs om minst en gång i
 * timmen (revalidate i src/app/guider/[slug]/page.tsx), så bytet syns senast
 * ungefär en timme efter midnatt.
 *
 * Använd bara för tempusbyten av samma belagda uppgift. Inga nya sakuppgifter.
 */

/** Dagens datum i Sverige som "ÅÅÅÅ-MM-DD". */
export function svenskDag(nu: Date = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(nu)
}

/**
 * Före bytesdagen: `fore`. Från och med bytesdagen (svensk tid): `efter`.
 * `bytesdag` skrivs "ÅÅÅÅ-MM-DD".
 */
export function fran(bytesdag: string, fore: string, efter: string, nu: Date = new Date()): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bytesdag)) {
    throw new Error(`datumbyte: ogiltig bytesdag "${bytesdag}", skriv ÅÅÅÅ-MM-DD`)
  }
  return svenskDag(nu) >= bytesdag ? efter : fore
}
