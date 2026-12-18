/**
 * Vart inloggningen skickar användaren. Samma regel som push-länken i
 * /api/push/send: en sökväg som börjar med ett enkelt snedstreck.
 * "//evil.com" och "/\evil.com" börjar också med "/" men leder bort från sajten.
 */
const INTERN_RETUR = /^\/(?![/\\])/

/** Intern sökväg, annars reserven (flödet). */
export function sakerReturvag(raw: string | null | undefined, reserv = '/feed'): string {
  return typeof raw === 'string' && INTERN_RETUR.test(raw) ? raw : reserv
}

/**
 * returnTo om den är satt (även till en tom sträng), annars next.
 * /admin och /team länkar med ?next=, övriga sidor med ?returnTo=.
 * En ogiltig returnTo faller inte vidare till next.
 */
export function inloggningsMal(
  returnTo: string | null | undefined,
  next: string | null | undefined,
): string {
  return sakerReturvag(returnTo ?? next ?? '')
}
