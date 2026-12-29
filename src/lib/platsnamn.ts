/**
 * En plats, ett namn. Turer bär både "Sandhamn" (skrivet) och "Sandhamn, Stockholms län, Sverige"
 * (valt ur platssökningen), och räknades därför som två platser. Bara län och land tas bort:
 * "Storholmen, Vaxholm" och "Storholmen, Norrtälje" är olika platser.
 */
export function platsnamn(namn: string | null | undefined): string {
  return (namn ?? '').normalize('NFC').trim().replace(/(\s*,\s*[^,]+ län)?\s*,\s*Sverige$/i, '').replace(/\s*,\s*[^,]+ län$/i, '').trim()
}

/** Samma plats ger samma nyckel, även med annan stor eller liten bokstav. Tomt namn ger ''. */
export const platsnyckel = (namn: string | null | undefined): string => platsnamn(namn).toLocaleLowerCase('sv-SE')

/** Antal olika platser bland turerna. Turer utan plats räknas inte. */
export function antalPlatser(turer: { location_name?: string | null }[]): number {
  return new Set(turer.map(t => platsnyckel(t.location_name)).filter(Boolean)).size
}
