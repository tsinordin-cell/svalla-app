/**
 * Broar som ska vara stängda när vägsökningen laddas. BARA FÖR SKRIPT.
 *
 * VARFÖR (2026-12-30): planeraren ska kunna ge en väg som båten går under.
 * scripts/bygg-hojdvarianter.ts räknar därför om rutterna med de för låga
 * broarna stängda och sparar svaren i src/lib/data/hojdvarianter.json.
 * Produktionen slår bara upp i den filen och räknar aldrig med stängda broar.
 *
 * Skriptet fyller i listan INNAN det laddar landMask.ts. landMask läser den
 * en gång, när rastret byggs, på samma ställe och på samma sätt som de kända
 * grunden. Efter det har en ändring här ingen verkan. I produktion och i
 * testerna är listan tom, och då gör koden i landMask ingenting.
 */
export const STANGT: { punkter: Array<[number, number]> } = { punkter: [] }
