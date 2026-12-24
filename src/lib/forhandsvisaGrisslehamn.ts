/**
 * TILLFÄLLIG, bara i förhandsvisningen: visar platssidan för Grisslehamn som den blir när de två
 * posterna för samma gästhamn har slagits ihop. Databasen är orörd tills Tom har sagt ja.
 * Tas bort innan PR:en mergas.
 *
 * KÄLLA: https://www.grisslehamnsmarina.se/hamnen/ — "Vår gästhamn har 77 gästplatser", "i den västra
 * hamnen i Grisslehamn", "En effektiv vågbrytare säkerställer lugnt vatten i hamnen", "Förtöjning vid
 * Y-bom eller boj", "Färskvatten och el finns på bryggorna", "Servicehuset är fräscht med wc, fri dusch
 * och trådlöst internet", "hyra tvättmaskin", "landbaserad tömningsstation för septiktankar",
 * "Hamndjupet hos oss är mellan 1-5 meter", "diesel och bensin" (läst 2026-12-24)
 * KÄLLA: https://www.norrtalje.se/info/visit-norrtalje/skargard/gasthamnar/ — "Grisslehamn gästhamn
 * 60° 6.151' N 18° 48.0620' E" (läst 2026-12-24)
 */
const BEHALLS = '74f9eed2-c442-4950-8ae9-dfa37fe5762f'
const DUBBLETT = 'abd66ba7-0d3d-44ee-ba93-9f3103ddeee2'

const NYTT = {
  description:
    'Grisslehamns Marina är gästhamn och camping i Grisslehamn på Väddö i Norrtälje kommun, Roslagen. Gästhamnen ligger i västra hamnen bakom en vågbrytare och har 77 gästplatser med förtöjning vid Y-bom eller boj, på 1–5 meters djup. Färskvatten och el finns på bryggorna, och servicehuset har WC, dusch, tvätt och trådlöst internet. Här finns även tömningsstation för septiktankar, sjömack med diesel och bensin, stugor, restauranger och saluhall med närlivs. Intill baren ligger en vedeldad bastuflotte med badstege.',
  latitude: 60.10252,
  longitude: 18.80103,
}

const pa = () => process.env.VERCEL_ENV === 'preview'

export function forhandsvisaRad<T extends { id: string }>(rad: T): T {
  return pa() && rad.id === BEHALLS ? { ...rad, ...NYTT } : rad
}

export function forhandsvisaLista<T extends { id: string }>(rader: T[]): T[] {
  return pa() ? rader.filter((r) => r.id !== DUBBLETT) : rader
}
