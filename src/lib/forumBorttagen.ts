/**
 * En tömd forumtråd (2026-12-24): den som skrev har tagit bort tråden eller annonsen, eller raderat
 * sitt konto, men andra har svarat och deras svar får stå kvar. Tråden nås med sin länk men listas
 * inte, söks inte fram och indexeras inte. Rena konstanter: får importeras i klienten.
 */

/** Står i databasen i stället för rubrik och text. */
export const BORTTAGEN_TEXT = '[Borttaget av användare]'

/** Det som skrivs över när en tråd töms. Samma vid egen borttagning och vid kontoradering. */
export const TOMD_TRAD = {
  title: BORTTAGEN_TEXT,
  body: BORTTAGEN_TEXT,
  listing_data: null,
  island_slug: null,
  is_locked: true,
} as const

export function arTomd(trad: { title: string }): boolean {
  return trad.title === BORTTAGEN_TEXT
}

/** Rubriken som besökaren ser. */
export function tradrubrik(trad: { title: string; category_id?: string | null }): string {
  if (!arTomd(trad)) return trad.title
  return trad.category_id === 'loppis' ? 'Borttagen annons' : 'Borttagen tråd'
}
