/**
 * Webbläsarens sida av anspråksnyckeln (se lib/ruttAnsprak.ts). Nyckeln sparas
 * per rutt i localStorage hos den som skapade rutten utloggad, och skickas med
 * när hen loggat in och sparar rutten i sitt konto.
 */
const PREFIX = 'svalla-rutt-ansprak:'

export function sparaAnsprak(routeId: string, nyckel: string): void {
  try { window.localStorage.setItem(PREFIX + routeId, nyckel) } catch { /* privat läge m.m. */ }
}

export function hamtaAnsprak(routeId: string): string | null {
  try { return window.localStorage.getItem(PREFIX + routeId) } catch { return null }
}

export function glomAnsprak(routeId: string): void {
  try { window.localStorage.removeItem(PREFIX + routeId) } catch { /* strunt samma */ }
}

/**
 * Nyckeln kan följa med i inloggningslänken (?k=…), så att rutten går att
 * spara även när inloggningen sker på en annan enhet än den som skapade
 * rutten. Tar bara emot sådant som kan vara en nyckel från nyAnsprakNyckel()
 * (base64url); servern kontrollerar sedan nyckeln mot rutten.
 */
export function nyckelFranUrl(varde: string | null | undefined): string | null {
  if (typeof varde !== 'string') return null
  return /^[A-Za-z0-9_-]{16,200}$/.test(varde) ? varde : null
}

/** Sökvägen som inloggningen ska skicka tillbaka till, med nyckeln om den finns. */
export function ansprakRetur(routeId: string, nyckel: string | null | undefined): string {
  const bas = `/planera/${routeId}?claim=1`
  const k = nyckelFranUrl(nyckel)
  return k ? `${bas}&k=${k}` : bas
}
