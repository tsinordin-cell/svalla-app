/**
 * Vad Thorkel säger i chatten när svaret inte kunde tas fram (2026-12-13).
 *
 * När krediterna hos Anthropic är slut visar sajten en lugn rad med vägar vidare i stället för
 * ett felmeddelande, så att Thorkel inte ser trasig ut. Andra fel behåller det tydliga felet.
 */
export const KREDITER_SLUT = 'krediter'

export const UTE_PA_SJON =
  'Jag är ute på sjön en stund och kan inte svara just nu. Läs [guiderna](/guider) eller titta på [öarna](/o) så länge, så pratar vi snart igen.'

export const ALLMANT_FEL = 'Något gick fel hos mig. Försök igen om en stund.'

export function felText(fel: string | undefined): string {
  return fel === KREDITER_SLUT ? UTE_PA_SJON : ALLMANT_FEL
}
