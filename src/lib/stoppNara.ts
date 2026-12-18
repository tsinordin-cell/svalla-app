/**
 * Hur långt från sjöleden ett stopp får ligga för att räknas som "längs
 * vägen" (2026-12-13).
 *
 * Tom skickade Värtahamnen → Ingarö: tre badplatser låg 4–7 km från linjen
 * (Södersved, Dyviken, Grills havsbad), på andra sidan land. Korridoren var
 * 22 % av ruttens längd, upp till 8 km. Nu får ett stopp ligga högst 2 km från
 * leden: tur och retur blir det högst 4 km extra, ungefär 40 minuter för en
 * segelbåt. Gränsen gäller både nya rutter (planner.ts) och stopp som redan
 * är sparade på äldre rutter (ruttsidan, rutt-listan och delningsbilden).
 */
export const MAX_STOPP_KM = 2

export function naraLeden<T extends { distance_from_line_km?: number | null }>(stopp: T[]): T[] {
  return stopp.filter(s => typeof s.distance_from_line_km !== 'number' || s.distance_from_line_km <= MAX_STOPP_KM)
}

/**
 * Tar bort stopp som har dolts sedan rutten sparades (Fårnabben 2026-12-14:
 * dolda platser låg kvar i sparade rutters "Längs vägen" och ledde till 404).
 * `synligaIds` är de id som databasen visar (dolda rader syns inte, RLS).
 * Med `null` (frågan misslyckades) behålls alla stopp.
 */
export function bortDolda<T extends { id: string | number }>(stopp: T[], synligaIds: Iterable<string | number> | null): T[] {
  if (synligaIds === null) return stopp
  const synliga = new Set([...synligaIds].map(String))
  return stopp.filter(s => synliga.has(String(s.id)))
}
