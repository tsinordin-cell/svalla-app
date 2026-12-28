/**
 * planner-client.ts — client-safe subset of planner.ts
 *
 * No seaPathfinder / landMask / swedish-coastline.json dependency.
 * Import from here in 'use client' components.
 */

import tidigareLagen from './data/hamnar-tidigare-lagen.json'

export type Interest = 'krog' | 'bastu' | 'bad' | 'brygga' | 'natur' | 'bensin'

/**
 * Vattensystem. Avgör vad som går att rutta MELLAN hamnar, och kan inte
 * härledas ur region-strängen — den är en visningsetikett.
 *
 *   saltsjon  Saltsjön och skärgården. Sammanhängande vatten.
 *   malaren   Mälaren. Når saltsjön bara genom Slussen eller Hammarbyslussen,
 *             och en slussning är ingen sjöled som kan ritas.
 *   insjo     Insjö utan farbar förbindelse till något av ovanstående.
 *
 * Tillagt 2026-08-05 efter att ett svep över 53 hamnpar visade att Tullinge
 * Segelsällskap och Tullinge Båtsällskap var taggade region:'Mälaren' fastän
 * de ligger vid Tullingesjön. De gav fel mot varenda hamn — även mot varandra,
 * 700 m isär.
 */
export type WaterSystem = 'saltsjon' | 'malaren' | 'insjo'

export type Departure = {
  id: string
  name: string
  lat: number
  lng: number
  region: string
  emoji: string
  /** Utelämnad = saltsjon. Bara avvikelser skrivs ut. */
  water?: WaterSystem
}

/** Ordningen regionerna visas i planeraren: från staden och utåt. */
export const REGION_ORDER = [
  'Stockholm', 'Innerskärgård', 'Mellanskärgård', 'Norra', 'Södra',
  'Lidingö', 'Mälaren', 'Insjöar',
] as const

export function sortRegions(regions: string[]): string[] {
  const rang = (r: string) => {
    const i = (REGION_ORDER as readonly string[]).indexOf(r)
    return i === -1 ? REGION_ORDER.length : i
  }
  return [...regions].sort((a, b) => rang(a) - rang(b) || a.localeCompare(b, 'sv'))
}

export function waterOf(d: Departure): WaterSystem {
  return d.water ?? 'saltsjon'
}

/**
 * Sant när sträckan mellan hamnarna kräver slussning. Sträckan är farbar —
 * men en slussning går inte att rita som sjöled, så ingen linje visas.
 */
export function requiresLock(a: Departure, b: Departure): boolean {
  const x = waterOf(a), y = waterOf(b)
  if (x === 'insjo' || y === 'insjo') return false
  return x !== y
}

/** Sant när hamnen saknar farbar förbindelse till skärgården över huvud taget. */
export function isLandlocked(d: Departure): boolean {
  return waterOf(d) === 'insjo'
}

/**
 * Hamnarnas lägen före 2026-12-27, per hamn-id. Sparade rutter fryser sina
 * koordinater när de skapas, och gamla länkar och öppna flikar bär dem också.
 * En hamn ska kännas igen även på sitt tidigare läge, annars tappar en sparad
 * rutt mellan Mälaren och Saltsjön slussbeskedet och söks igenom i onödan.
 */
const TIDIGARE_LAGEN = (tidigareLagen as unknown as { hamnar: Record<string, Array<[number, number]>> }).hamnar

/** Hamnens läge i dag och de lägen den har haft. */
export function hamnensLagen(d: Departure): Array<[number, number]> {
  return [[d.lat, d.lng], ...(TIDIGARE_LAGEN[d.id] ?? [])]
}

/**
 * Hamnen ur listan som ligger i punkten. Samma tolerans som de färdigräknade
 * rutterna slås upp med: 0,0008°, cirka 80 m. Dagens läge prövas först, sedan
 * hamnarnas tidigare lägen.
 */
const HAMN_TOL = 0.0008
export function hamnIPunkten(lat: number, lng: number): Departure | null {
  const nara = (p: [number, number]) => Math.abs(p[0] - lat) < HAMN_TOL && Math.abs(p[1] - lng) < HAMN_TOL
  return DEPARTURES.find(d => nara([d.lat, d.lng]))
    ?? DEPARTURES.find(d => (TIDIGARE_LAGEN[d.id] ?? []).some(nara))
    ?? null
}

/**
 * Sant när båda punkterna är hamnar ur listan och sträckan mellan dem kräver
 * slussning. Då finns ingen väg att söka efter, och svaret kan ges direkt.
 *
 * VARFÖR (MÄTT 2026-12-26 på svalla.se): sökningen letade igenom hela
 * skärgården innan den gav upp. Vaxholm till Stadshuskajen tog 5,1 s och
 * Sandhamn till Sigtuna 31,7 s, för ett besked som hamnlistan redan har.
 * Samma dag, över alla 3 160 hamnpar: vartenda ett av de 1 160 paren mellan
 * Mälaren och Saltsjön slutade utan väg, så genvägen ändrar inget svar.
 *
 * Bara exakta hamnpunkter (80 m). En punkt som inte är en hamn ur listan
 * får sökningen avgöra, som förut.
 */
export function slussMellanHamnar(startLat: number, startLng: number, endLat: number, endLng: number): boolean {
  const a = hamnIPunkten(startLat, startLng), b = hamnIPunkten(endLat, endLng)
  return a !== null && b !== null && requiresLock(a, b)
}

const DEG_TO_RAD = Math.PI / 180
const EARTH_R_KM = 6371

function toRad(deg: number) { return deg * DEG_TO_RAD }

export function haversineKm(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
): number {
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_R_KM * Math.asin(Math.sqrt(a))
}

/**
 * Avgångshamnar — omarbetad lista maj 2026.
 *
 * Tidigare lista hade 25 hamnar och saknade Mälaren-sidan helt + flera
 * vanliga seglarstartpunkter (Saltsjöbaden, Bosön, Ingmarsö, Trosa m.fl.).
 *
 * Regions-grupperna används som rubriker i UI:
 *   - Mälaren        — Stockholm väst + Mälarens öar
 *   - Stockholm      — central + Saltsjön nära staden
 *   - Lidingö        — Lidingö-hamnar
 *   - Innerskärgård  — Vaxholm-Boo-Saltsjöbaden
 *   - Mellanskärgård — Möja, Sandhamn-bältet
 *   - Södra          — Dalarö och söderöver
 *   - Norra          — Norrtälje + Roslagskusten
 *
 * LÄGEN (2026-12-27): varje hamn ligger i vattnet vid ett namngivet objekt i
 * kartan (gästhamn, annars färjebrygga), i den punkt där vägsökningen börjar
 * rutten. Källa och mätpunkt per hamn står i src/lib/data/hamnlagen.json, och
 * src/lib/hamnlagen.test.ts faller om en hamn flyttas från sitt objekt eller
 * hamnar där rutten inte kan börja. Förut låg 54 av 80 hamnar mer än 30 m
 * från vattnet (ofta öns mitt), och rutten slutade då vid närmaste strand.
 * Flyttas en hamn: räkna om dess rutter med scripts/lagg-till-precompute.ts.
 */
export const DEPARTURES: Departure[] = [
  // ── Mälaren (helt nytt — saknades innan) ──────────────────────────────────
  { id: 'stadshuskajen',  name: 'Stadshuskajen',     lat: 59.32673, lng: 18.05294, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'riddarholmen',   name: 'Riddarholmen',      lat: 59.32439, lng: 18.06155, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'malarhojden',    name: 'Mälarhöjden',       lat: 59.30369, lng: 17.95007, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'grondal',        name: 'Gröndal',           lat: 59.31676, lng: 18.01593, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'lambaro',        name: 'Lambarö',           lat: 59.36608, lng: 17.80601, region: 'Mälaren', emoji: '', water: 'malaren' },
  // Lovön har ingen gästhamn i Ekerö kommuns förteckning. Hamnen är öns färjebrygga vid Drottningholms slott (data/hamnlagen.json).
  { id: 'lovo',           name: 'Lovö (Drottningholm)', lat: 59.32309, lng: 17.89104, region: 'Mälaren', emoji: '', water: 'malaren' },
  // 2026-12-27: punkten flyttad 20 m, från 59.29277, 17.81133 till kanalens mittlinje närmast färjebryggan, när Tappströmskanalen fick sin mittlinje.
  { id: 'tappstrom',      name: 'Tappström',         lat: 59.29268, lng: 17.81178, region: 'Mälaren', emoji: '', water: 'malaren' },
  // Gästbryggan vid Ekerö centrum i Tappströmskanalen (2026-12-13). Förut 59.2798, 17.7902, på land.
  // KÄLLA: https://www.upplevekero.se/se--gora/natur--friluftsliv/batar--gasthamnar/tappstrom-ekero — "Här lägger du till vid Ekerö centrum. Glasskiosk och café finns vid gästbryggan." och "Läge: 5917N 1749E" (Ekerö kommun, läst 2026-12-13).
  // Läget avläst i Lantmäteriets Min karta (hamnsymbolen vid Ekerö centrum i Tappström): SWEREF 99 TM N 6575966, E 660282 (läst 2026-12-13), omräknat till WGS84. Stämmer med kommunens 59°17′ N, 17°49′ E.
  // 2026-12-27: punkten flyttad 5 m norrut, från hamnsymbolen (59.292121, 17.814238) till kanalens mittlinje, när Tappströmskanalen öppnades för ruttsökningen. Rutten gjorde annars en krok på 10 m.
  { id: 'ekero',          name: 'Ekerö',             lat: 59.292164, lng: 17.814282, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'slagsta',        name: 'Slagsta',           lat: 59.26012, lng: 17.85971, region: 'Mälaren', emoji: '', water: 'malaren' },
  // KÄLLA: https://www.upplevekero.se/se--gora/natur--friluftsliv/batar--gasthamnar/karlskar-faringso — gästbrygga med 10 platser, hamnvärd Karlskärs Båtklubb, läge 5925N 1740E (Ekerö kommun, läst 2026-12-27 via webbsökning).
  // Hette "Färentuna (Skarven)" och låg på en åker: Skarven är en fjärd, inte en hamn.
  { id: 'maelaren-skarven', name: 'Färentuna (Karlskär)', lat: 59.41735, lng: 17.66680, region: 'Mälaren', emoji: '', water: 'malaren' },
  // Tillagda 2026-08-14. Koordinaterna kommer från OSM (id i kommentaren),
  // inte från en sökning på ortsnamnet — se kartläggningen
  // Svalla/04_Rapporter/hamnutokning-20260814.md. Varje hamn är körd mot
  // /api/route/calculate i produktion före commit; punktantalet står i
  // PR-beskrivningen.
  { id: 'kungsangen',     name: 'Kungsängen',        lat: 59.47625, lng: 17.75808, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w404301180
  { id: 'hasselby-strand', name: 'Hässelby strand',  lat: 59.357, lng: 17.83388, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n483235754
  { id: 'jungfrusund',    name: 'Jungfrusund',       lat: 59.27458, lng: 17.84879, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n1662292866
  { id: 'birka',          name: 'Birka',             lat: 59.33122, lng: 17.54017, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n2942214116
  // Stallarholmen ligger 1,1 km från landmaskens västra kant (17,20) och är
  // den västligaste punkt vi kan erbjuda. Västerås och Strängnäs faller
  // utanför masken och skulle ge outside_coverage — lägg inte till dem utan
  // att bygga om rastret först.
  { id: 'stallarholmen',  name: 'Stallarholmen',     lat: 59.36428, lng: 17.21078, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w209720781
  // ── Norra Mälarbassängen ──────────────────────────────────────────────────
  // Tillagda 2026-08-15, och de KRÄVER att Stäketsundet är öppet i rastret.
  // Före det låg hela bassängen som en egen vattenkomponent: Sigtuna → Märsta
  // gick, men Stäket → Skarven gick inte, så varje rutt härifrån mot resten av
  // Mälaren svarade no_sea_route. Orsaken var två diagonala enkelcells-luckor
  // i Stäketsundet — se farbara-passager.json och punkt 35 i CLAUDE.md.
  // Tas passagen bort går de fem hamnarna sönder samtidigt.
  { id: 'sigtuna',        name: 'Sigtuna',           lat: 59.61289, lng: 17.71663, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n264218784
  { id: 'steninge',       name: 'Steninge',          lat: 59.60071, lng: 17.77911, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w1177654677
  { id: 'flottvik',       name: 'Flottvik (Märsta)', lat: 59.60911, lng: 17.77619, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w206171422
  { id: 'skokloster',     name: 'Skokloster',        lat: 59.70496, lng: 17.62583, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n3635989976 (heter "Gästhamnen" i OSM)
  { id: 'staket',         name: 'Stäket',            lat: 59.48901, lng: 17.79616, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w640127086
  // Tillagda 2026-12-28: öar med egen sida som saknade hamn i planeraren. Källa per hamn i data/hamnlagen.json.
  { id: 'adelso', name: 'Adelsö (Hovgården)', lat: 59.36131, lng: 17.53875, region: 'Mälaren', emoji: '', water: 'malaren' },
  // Tullingesjön. Kommentaren här sa tidigare "ihopkopplad med Mälaren via
  // Albysjön/Tumba". Det kan stämma som vattendrag, men UPPMÄTT 2026-08-05
  // finns ingen farbar förbindelse: /api/route/calculate svarar
  // harbour_not_in_water för båda hamnarna mot varenda annan hamn — och mot
  // varandra, trots att de ligger 700 m isär. Vår verifierade kustlinje har
  // inget farbart vatten på platsen. De är därför märkta water:'insjo' och
  // ligger i en egen region i stället för att stå kvar under Mälaren, där de
  // såg ut att vara ett vanligt alternativ.
  { id: 'tullinge-segelsallskap', name: 'Tullinge Segelsällskap', lat: 59.20442, lng: 17.88261, region: 'Insjöar', emoji: '', water: 'insjo' },
  { id: 'tullinge-batsallskap', name: 'Tullinge Båtsällskap', lat: 59.20320, lng: 17.87658, region: 'Insjöar', emoji: '', water: 'insjo' },

  // ── Stockholm (central + Saltsjön) ────────────────────────────────────────
  { id: 'stromkajen',     name: 'Strömkajen',        lat: 59.3288, lng: 18.07584, region: 'Stockholm', emoji: '' },
  { id: 'saltsjoqvarn',   name: 'Saltsjöqvarn',      lat: 59.31528, lng: 18.11019, region: 'Stockholm', emoji: '' },
  { id: 'hammarby-sjostad', name: 'Hammarby Sjöstad', lat: 59.30589, lng: 18.09945, region: 'Stockholm', emoji: '' },
  { id: 'frihamnen',      name: 'Frihamnen',         lat: 59.3438, lng: 18.11853, region: 'Stockholm', emoji: '' },
  { id: 'vartahamnen',    name: 'Värtahamnen',       lat: 59.35211, lng: 18.11809, region: 'Stockholm', emoji: '' },
  { id: 'nacka-strand',   name: 'Nacka Strand',      lat: 59.31842, lng: 18.15981, region: 'Stockholm', emoji: '' },
  // Gästhamnen på Kattholmen i Gustavsbergs hamn, Farstaviken (2026-12-13). Förut 59.3144, 18.3985, på land.
  // KÄLLA: https://www.varmdo.se/download/18.7708130c179efba047b65f67/1623831608617/M%C3%A5lbild%20f%C3%B6r%20Gustavsbergs%20hamn%202030.pdf — "Gästhamnen på Kattholmen är unik i regionen" (Värmdö kommun, s. 18, läst 2026-12-13).
  // Läget avläst i Lantmäteriets Min karta vid ortnamnet Kattholmen (Värmdö, natur- och terrängnamn): SWEREF 99 TM N 6581070, E 692115 (läst 2026-12-13), omräknat till WGS84.
  { id: 'gustavsberg',    name: 'Gustavsberg',       lat: 59.32471, lng: 18.37665, region: 'Stockholm', emoji: '' },
  // Tillagda 2026-12-28: öar med egen sida som saknade hamn i planeraren. Källa per hamn i data/hamnlagen.json.
  { id: 'tranholmen', name: 'Tranholmen', lat: 59.37659, lng: 18.09217, region: 'Stockholm', emoji: '' },

  // ── Lidingö ───────────────────────────────────────────────────────────────
  { id: 'boson',          name: 'Bosön',             lat: 59.38386, lng: 18.18155, region: 'Lidingö', emoji: '' },
  { id: 'kappala',        name: 'Käppala',           lat: 59.34902, lng: 18.22533, region: 'Lidingö', emoji: '' },
  { id: 'gashaga',        name: 'Gåshaga',           lat: 59.36185, lng: 18.22691, region: 'Lidingö', emoji: '' },
  // Tillagda 2026-12-28: öar med egen sida som saknade hamn i planeraren. Källa per hamn i data/hamnlagen.json.
  { id: 'storholmen', name: 'Storholmen', lat: 59.39693, lng: 18.14472, region: 'Lidingö', emoji: '' },

  // ── Innerskärgård (Vaxholm – Saltsjöbaden) ────────────────────────────────
  { id: 'saltsjobaden',   name: 'Saltsjöbaden',      lat: 59.27759, lng: 18.31771, region: 'Innerskärgård', emoji: '' },
  { id: 'boo',            name: 'Boo',               lat: 59.306698, lng: 18.292854, region: 'Innerskärgård', emoji: '' },
  { id: 'fjaderholmarna', name: 'Fjäderholmarna',    lat: 59.32974, lng: 18.17605, region: 'Innerskärgård', emoji: '' },   // OSM n2421931536, tillagd 2026-08-14
  { id: 'vaxholm',        name: 'Vaxholm',           lat: 59.40124, lng: 18.35126, region: 'Innerskärgård', emoji: '' },
  { id: 'resaroe',        name: 'Resarö',            lat: 59.42438, lng: 18.33981, region: 'Innerskärgård', emoji: '' },
  { id: 'rindo',          name: 'Rindö',             lat: 59.39186, lng: 18.43771, region: 'Innerskärgård', emoji: '' },
  { id: 'ljustero',       name: 'Ljusterö',          lat: 59.47279, lng: 18.51165, region: 'Innerskärgård', emoji: '' },
  { id: 'svartso',        name: 'Svartsö',           lat: 59.4379, lng: 18.65597, region: 'Innerskärgård', emoji: '' },
  { id: 'ingmarso',       name: 'Ingmarsö',          lat: 59.46601, lng: 18.75432, region: 'Innerskärgård', emoji: '' },
  { id: 'grinda',         name: 'Grinda',            lat: 59.41418, lng: 18.55576, region: 'Innerskärgård', emoji: '' },
  { id: 'finnhamn',       name: 'Finnhamn',          lat: 59.48286, lng: 18.82693, region: 'Innerskärgård', emoji: '' },
  { id: 'loka',           name: 'Löka',              lat: 59.41032, lng: 18.89643, region: 'Innerskärgård', emoji: '' },   // OSM n5860551264, tillagd 2026-08-14
  // Tillagda 2026-12-28: öar med egen sida som saknade hamn i planeraren. Källa per hamn i data/hamnlagen.json.
  // Sollenkroka ligger på Vindö i Värmdö kommun. Stod under Norra till 2026-12-28.
  { id: 'sollenkroka',    name: 'Sollenkroka',       lat: 59.3729, lng: 18.69973, region: 'Innerskärgård', emoji: '' },
  { id: 'gallno', name: 'Gällnö', lat: 59.39639, lng: 18.64488, region: 'Innerskärgård', emoji: '' },
  { id: 'tynningo', name: 'Tynningö', lat: 59.39307, lng: 18.37647, region: 'Innerskärgård', emoji: '' },

  // ── Mellanskärgård (Möja, Sandhamn-bältet) ────────────────────────────────
  { id: 'ingaro',         name: 'Ingarö',            lat: 59.221, lng: 18.54014, region: 'Mellanskärgård', emoji: '' },
  { id: 'stavsnäs',       name: 'Stavsnäs',          lat: 59.28648, lng: 18.70515, region: 'Mellanskärgård', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13, Tom: "Flytta till brygga"). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.name "Långvik" 2026-12-13: "Långvik (Runmarö) brygga", 740023240
  { id: 'runmaro',        name: 'Runmarö',           lat: 59.29646, lng: 18.77198, region: 'Mellanskärgård', emoji: '' },
  { id: 'namdo',          name: 'Nämdö',             lat: 59.18462, lng: 18.70062, region: 'Mellanskärgård', emoji: '' },
  { id: 'husaro',         name: 'Husarö',            lat: 59.50186, lng: 18.8453, region: 'Mellanskärgård', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13). Samma brygga som Möjas avgångsruta (transit-stops.ts). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.nearbystops 2026-12-13: "Möjaström brygga", 740024936
  { id: 'möja',           name: 'Möja',              lat: 59.40389, lng: 18.87486, region: 'Mellanskärgård', emoji: '' },
  { id: 'ramsmora',       name: 'Ramsmora (Möja)',   lat: 59.42842, lng: 18.91249, region: 'Mellanskärgård', emoji: '' },
  { id: 'sandhamn',       name: 'Sandhamn',          lat: 59.29012, lng: 18.91222, region: 'Mellanskärgård', emoji: '' },
  // Tillagda 2026-12-28: öar med egen sida som saknade hamn i planeraren. Källa per hamn i data/hamnlagen.json.
  { id: 'bullero', name: 'Bullerö', lat: 59.19944, lng: 18.84912, region: 'Mellanskärgård', emoji: '' },
  { id: 'djuro', name: 'Djurö (Djurönäset)', lat: 59.29987, lng: 18.67745, region: 'Mellanskärgård', emoji: '' },
  { id: 'ekno', name: 'Eknö', lat: 59.30553, lng: 18.85089, region: 'Mellanskärgård', emoji: '' },
  { id: 'hasselo', name: 'Hasselö', lat: 59.31644, lng: 18.84494, region: 'Mellanskärgård', emoji: '' },
  // Ytterhamnen, där Länsstyrelsen hänvisar besökare. Rutten slutar i sundets norra mynning, 84 m från bryggan. Källa i data/hamnlagen.json.
  { id: 'svenska-hogarna', name: 'Svenska Högarna (Ytterhamnen)', lat: 59.44504, lng: 19.50914, region: 'Mellanskärgård', emoji: '' },
  // Naturhamn, ingen brygga. Länsstyrelsen namnger Gummaskär, med torrdass och sopbod. Rutten slutar i vattnet öster om ön. Källa i data/hamnlagen.json.
  { id: 'norrpada', name: 'Norrpada (naturhamn vid Gummaskär)', lat: 59.62942, lng: 19.26922, region: 'Norra', emoji: '' },
  // Naturhamn, ingen brygga. Länsstyrelsen nämner naturhamnar på Bäckskäret, där tältning är tillåten. Rutten slutar i sundet mellan Stora Bonden och Bäckskäret, 100 m från ön. Källa i data/hamnlagen.json, kända grund i data/kanda-grund.json.
  { id: 'stora-nassa', name: 'Stora Nassa (naturhamn vid Bäckskäret)', lat: 59.44178, lng: 19.20514, region: 'Mellanskärgård', emoji: '' },

  // ── Södra (Dalarö och söder) ──────────────────────────────────────────────
  { id: 'smadalaroe',     name: 'Smådalarö',         lat: 59.16023, lng: 18.4481, region: 'Södra', emoji: '' },
  { id: 'dalaroe',        name: 'Dalarö',            lat: 59.12937, lng: 18.40514, region: 'Södra', emoji: '' },
  { id: 'galo',           name: 'Gålö',              lat: 59.09869, lng: 18.29224, region: 'Södra', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13). Var samma brygga som Ornös avgångsruta; den räknas sedan 2026-12-17 till Ornöboda brygga (transit-stops.ts), eftersom vintertabellen inte angör Ornö kyrka. UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.nearbystops 2026-12-13: "Ornö kyrka brygga", 740034475
  { id: 'orno',           name: 'Ornö',              lat: 59.05203, lng: 18.43336, region: 'Södra', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13). Samma brygga som Utös avgångsruta (transit-stops.ts). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.name "Gruvbryggan" 2026-12-13: "Utö Gruvbryggan brygga", 740020695
  { id: 'uto',            name: 'Utö',               lat: 58.97059, lng: 18.32525, region: 'Södra', emoji: '' },
  { id: 'fjardlang',      name: 'Fjärdlång',         lat: 59.0355, lng: 18.51183, region: 'Södra', emoji: '' },
  { id: 'nynashamn',      name: 'Nynäshamn',         lat: 58.90097, lng: 17.95326, region: 'Södra', emoji: '' },
  { id: 'nattaro',        name: 'Nåttarö',           lat: 58.8809, lng: 18.10859, region: 'Södra', emoji: '' },
  { id: 'haringe',        name: 'Häringe (Sorunda)', lat: 59.03707, lng: 18.0098, region: 'Södra', emoji: '' },
  { id: 'ankarudden',     name: 'Ankarudden (Torö)', lat: 58.80117, lng: 17.83548, region: 'Södra', emoji: '' },
  { id: 'landsort',       name: 'Landsort',          lat: 58.76897, lng: 17.85802, region: 'Södra', emoji: '' },
  { id: 'morko',          name: 'Mörkö',             lat: 59.0478, lng: 17.69124, region: 'Södra', emoji: '' },
  // Hamnen, inte en gata i stan (2026-12-13). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.nearbystops 2026-12-13: "Trosa hamn", 740025406
  { id: 'trosa',          name: 'Trosa',             lat: 58.88997, lng: 17.5518, region: 'Södra', emoji: '' },
  // Tillagda 2026-12-28: öar med egen sida som saknade hamn i planeraren. Källa per hamn i data/hamnlagen.json.
  { id: 'huvudskar', name: 'Huvudskär', lat: 58.96444, lng: 18.56766, region: 'Södra', emoji: '' },
  { id: 'oaxen', name: 'Oaxen (färjeläget)', lat: 58.97163, lng: 17.7113, region: 'Södra', emoji: '' },
  { id: 'kymmendo', name: 'Kymmendö', lat: 59.11131, lng: 18.48937, region: 'Södra', emoji: '' },
  { id: 'musko', name: 'Muskö (Mickrum)', lat: 59.01825, lng: 18.13265, region: 'Södra', emoji: '' },

  // ── Norra (Roslagen) ──────────────────────────────────────────────────────
  { id: 'norrtälje',      name: 'Norrtälje',         lat: 59.75637, lng: 18.72196, region: 'Norra', emoji: '' },
  { id: 'graddo',         name: 'Gräddö',            lat: 59.76587, lng: 19.02983, region: 'Norra', emoji: '' },
  { id: 'furusund',       name: 'Furusund',          lat: 59.66104, lng: 18.91862, region: 'Norra', emoji: '' },
  { id: 'blido',          name: 'Blidö',             lat: 59.63575, lng: 18.92128, region: 'Norra', emoji: '' },
  { id: 'yxlan',          name: 'Yxlan',             lat: 59.61563, lng: 18.87086, region: 'Norra', emoji: '' },
  { id: 'lido',           name: 'Lidö',              lat: 59.77314, lng: 19.07821, region: 'Norra', emoji: '' },
  { id: 'tjocko',         name: 'Tjockö',            lat: 59.74584, lng: 19.11176, region: 'Norra', emoji: '' },
  { id: 'fejan',          name: 'Fejan',             lat: 59.74368, lng: 19.16697, region: 'Norra', emoji: '' },   // OSM n2379190344, tillagd 2026-08-14
  { id: 'rodloga',        name: 'Rödlöga',           lat: 59.59429, lng: 19.17229, region: 'Norra', emoji: '' },
  { id: 'kapellskar',     name: 'Kapellskär',        lat: 59.72037, lng: 19.06631, region: 'Norra', emoji: '' },
  { id: 'arholma',        name: 'Arholma',           lat: 59.85426, lng: 19.1106, region: 'Norra', emoji: '' },
  { id: 'singo',          name: 'Singö',             lat: 60.15717, lng: 18.72121, region: 'Norra', emoji: '' },
  { id: 'grisslehamn',    name: 'Grisslehamn',       lat: 60.09977, lng: 18.81166, region: 'Norra', emoji: '' },
  // Västra hamnen är gästhamnen (Grisslehamns Marina), tillagd 2026-12-28. Källa i data/hamnlagen.json.
  { id: 'grisslehamn-vastra', name: 'Grisslehamn (västra hamnen)', lat: 60.10269, lng: 18.80015, region: 'Norra', emoji: '' },
  { id: 'soderarm',       name: 'Söderarm fyr',      lat: 59.75114, lng: 19.40502, region: 'Norra', emoji: '' },
  // Tillagda 2026-12-28: öar med egen sida som saknade hamn i planeraren. Källa per hamn i data/hamnlagen.json.
  { id: 'norrora', name: 'Norröra', lat: 59.64258, lng: 19.02042, region: 'Norra', emoji: '' },
  { id: 'grasko', name: 'Gräskö', lat: 59.68484, lng: 19.01696, region: 'Norra', emoji: '' },
  { id: 'svartloga', name: 'Svartlöga', lat: 59.58023, lng: 19.06676, region: 'Norra', emoji: '' },
]

const normNamn = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '')

/**
 * Hamnen i planeraren som hör till en ö, för länken "Planera en rutt hit" på
 * ösidan. Namnträff, eller en läst rad i HAMN_FOR_O nedan, och bara om hamnen
 * ligger inom 5 km från öns mittpunkt när den är känd. Närmaste hamn gissas
 * aldrig: en ö utan egen hamn fick då en hamn på en annan ö. Hellre ingen
 * länk än fel mål.
 *
 * Två öar är så stora att hamnen ligger längre bort än 5 km från mittpunkten
 * sedan hamnarna flyttades till sina bryggor (2026-12-27). MÄTT: Ljusterö
 * 8,5 km (Linanäs gästhamn på sydspetsen), Mörkö 7,2 km (Skansholmen vid
 * norra sundet). De har en egen gräns i stället för att gränsen höjs för alla.
 * Väddö är tre mil lång och gästhamnen ligger i Grisslehamn på nordspetsen,
 * MÄTT 11,1 km från mittpunkten (2026-12-28).
 */
const STOR_O_KM: Record<string, number> = { ljustero: 10, morko: 9, 'grisslehamn-vastra': 12 }
/**
 * Öar vars hamn i planeraren bär ett annat namn än ön (2026-12-28). Varje rad
 * är läst, ingen är gissad på avstånd, och gränsen på 5 km gäller också här:
 *   - Torö: hamnen heter "Ankarudden (Torö)". Kartans färjebrygga Ankaruddens
 *     brygga ligger i Herrhamra på Torö (OpenStreetMap, omvänd geokodning).
 *   - Vindö: öns egen sida anger Sollenkroka brygga som öns hamn (varmdo.se,
 *     se harbors för vindo i src/app/o/island-data.ts).
 *   - Adelsö, Djurö, Muskö, Norrpada, Oaxen, Stora Nassa och Svenska Högarna: hamnens namn bär platsen inom parentes,
 *     se data/hamnlagen.json.
 *   - Väddö: öns egen sida anger Grisslehamns Marina i inre hamnen som öns
 *     gästhamn (grisslehamnsmarina.se, se vaddo i src/app/o/island-data.ts).
 *     Det är kartans gästhamn Grisslehamn Västra. Planerarens Grisslehamn är
 *     östra hamnen mot Ålands hav och är inte den.
 */
const HAMN_FOR_O: Record<string, string> = {
  toro: 'ankarudden', vindo: 'sollenkroka', adelso: 'adelso', djuro: 'djuro', musko: 'musko',
  oaxen: 'oaxen', vaddo: 'grisslehamn-vastra', svenskahogarna: 'svenska-hogarna', norrpada: 'norrpada',
  storanassa: 'stora-nassa',
}
export function planeraHamnForO(namn: string, lat?: number | null, lng?: number | null): Departure | null {
  const n = normNamn(namn)
  const d = DEPARTURES.find(x => normNamn(x.name) === n) ?? DEPARTURES.find(x => x.id === HAMN_FOR_O[n])
  if (!d) return null
  if (lat != null && lng != null && haversineKm(lat, lng, d.lat, d.lng) > (STOR_O_KM[d.id] ?? 5)) return null
  return d
}

export function hamnMedId(id: string): Departure | null {
  return DEPARTURES.find(d => d.id === id) ?? null
}
