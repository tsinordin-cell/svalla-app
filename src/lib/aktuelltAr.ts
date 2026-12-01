/**
 * Året i Sverige just nu (Max 2026-12-01).
 *
 * Används bara i titlar där året anger vilken säsong guiden gäller, till exempel
 * "Möja 2027: mat, boende & aktiviteter" och "Hur tar man sig till Möja? … 2027".
 * Sidor med datum, priser eller tidtabeller för ett visst år (kräftpremiär,
 * vintertidtabeller, Cinderellabåtens biljetter) ska INTE använda den: där hör
 * året till sakinnehållet och ändras när innehållet uppdateras.
 */
export function aktuelltAr(nu: Date = new Date()): number {
  return Number(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric' }).format(nu))
}

/** Byter årtalet 2026 mot aktuellt år i en titel som inte är bunden till 2026. */
export function medAktuelltAr(text: string, nu: Date = new Date()): string {
  return text.replace(/\b2026\b/g, String(aktuelltAr(nu)))
}
