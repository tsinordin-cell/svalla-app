/**
 * Rättelser som platsens egen förvaltare har skickat till oss, för platser vars
 * generella text på platssidan inte stämmer.
 *
 * Ligger i koden, inte i databasen, så att ändringen syns i förhandsvisningen
 * innan den går live (Toms regel 2026-11-23: förhandsvisning före allt nytt).
 *
 * - medlemsText ersätter den allmänna texten i rutan "Endast medlemmar".
 * - beskrivningTillagg läggs efter restaurants.description.
 */
export type PlatsRattelse = {
  medlemsText?: string
  beskrivningTillagg?: string
}

export const PLATS_RATTELSER: Record<string, PlatsRattelse> = {
  // KÄLLA: Johan Sintorn, sekreterare i Bromskärs Hamn Sff, mejl till thomas@svalla.se
  // 2026-12-06: "det finns inga gästplatser alls och vi har inte möjlighet att förmedla
  // låneplatser", "Det är inte möjligt att lägga till för natten", "Norrtälje kommun har
  // en brygga för lassning och lossning i hamnen. Bryggan har även möjlighet till
  // toatömning under sommaren", "det finns bussförbindelse med trafik flera gånger om dagen".
  // KÄLLA: https://kund.printhuset-sthlm.se/sl/h634.pdf — "Norrtälje–Blidö",
  // "Giltig 17 augusti–12 december 2026", "Norrtälje busstation", "Bromskärs brygga" (läst 2026-12-07)
  bromskar: {
    medlemsText: 'Föreningshamn. Det finns inga gästplatser, och det går inte att lägga till för natten.',
    beskrivningTillagg:
      'Norrtälje kommun har en brygga i hamnen för lastning och lossning, och sommartid går det att tömma båttoaletten där. SL-buss 634 mellan Norrtälje busstation och Blidö stannar vid hållplatsen Bromskärs brygga flera gånger om dagen.',
  },
}

export function platsRattelse(slug: string | null | undefined): PlatsRattelse | undefined {
  if (!slug) return undefined
  return PLATS_RATTELSER[slug]
}
