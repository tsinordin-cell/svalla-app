// Skydd mot läckta lösenord (2026-12-10).
//
// När "Prevent use of leaked passwords" är på i Supabase Auth nekas signUp och
// updateUser({ password }) om lösenordet finns i HaveIBeenPwned. Felet har koden
// weak_password, reasons innehåller 'pwned' och meddelandet är (engelska)
// "Password is known to be weak and easy to guess, please choose a different one."
// Utan den här kontrollen visade sidorna "Något gick fel", den engelska texten eller
// "minst 8 tecken", fast lösenordet var långt nog.
//
// Inloggning (signInWithPassword) nekas inte: befintliga konton loggas in som vanligt.

export const LACKT_LOSENORD_TEXT =
  'Lösenordet finns med i kända dataläckor och är lätt att gissa. Välj ett annat lösenord.'

type AuthFel = { message?: string | null; code?: string | null; reasons?: unknown } | null | undefined

/** Sant om Supabase nekade lösenordet för att det har läckt (HaveIBeenPwned). */
export function arLacktLosenord(fel: AuthFel): boolean {
  if (!fel) return false
  if (Array.isArray(fel.reasons) && fel.reasons.includes('pwned')) return true
  const m = (fel.message ?? '').toLowerCase()
  return m.includes('known to be weak') || m.includes('pwned')
}
