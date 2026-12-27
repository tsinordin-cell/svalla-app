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
  { id: 'stadshuskajen',  name: 'Stadshuskajen',     lat: 59.32646, lng: 18.05276, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'riddarholmen',   name: 'Riddarholmen',      lat: 59.32421, lng: 18.06119, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'malarhojden',    name: 'Mälarhöjden',       lat: 59.30355, lng: 17.94980, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'grondal',        name: 'Gröndal',           lat: 59.31674, lng: 18.01577, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'lambaro',        name: 'Lambarö',           lat: 59.36599, lng: 17.80645, region: 'Mälaren', emoji: '', water: 'malaren' },
  // Lovön har ingen gästhamn i Ekerö kommuns förteckning. Hamnen är öns färjebrygga vid Drottningholms slott (data/hamnlagen.json).
  { id: 'lovo',           name: 'Lovö (Drottningholm)', lat: 59.32318, lng: 17.89091, region: 'Mälaren', emoji: '', water: 'malaren' },
  // 2026-12-27: punkten flyttad 20 m, från 59.29277, 17.81133 till kanalens mittlinje närmast färjebryggan, när Tappströmskanalen fick sin mittlinje.
  { id: 'tappstrom',      name: 'Tappström',         lat: 59.292739, lng: 17.811679, region: 'Mälaren', emoji: '', water: 'malaren' },
  // Gästbryggan vid Ekerö centrum i Tappströmskanalen (2026-12-13). Förut 59.2798, 17.7902, på land.
  // KÄLLA: https://www.upplevekero.se/se--gora/natur--friluftsliv/batar--gasthamnar/tappstrom-ekero — "Här lägger du till vid Ekerö centrum. Glasskiosk och café finns vid gästbryggan." och "Läge: 5917N 1749E" (Ekerö kommun, läst 2026-12-13).
  // Läget avläst i Lantmäteriets Min karta (hamnsymbolen vid Ekerö centrum i Tappström): SWEREF 99 TM N 6575966, E 660282 (läst 2026-12-13), omräknat till WGS84. Stämmer med kommunens 59°17′ N, 17°49′ E.
  // 2026-12-27: punkten flyttad 5 m norrut, från hamnsymbolen (59.292121, 17.814238) till kanalens mittlinje, när Tappströmskanalen öppnades för ruttsökningen. Rutten gjorde annars en krok på 10 m.
  { id: 'ekero',          name: 'Ekerö',             lat: 59.292164, lng: 17.814282, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'slagsta',        name: 'Slagsta',           lat: 59.26002, lng: 17.85934, region: 'Mälaren', emoji: '', water: 'malaren' },
  // KÄLLA: https://www.upplevekero.se/se--gora/natur--friluftsliv/batar--gasthamnar/karlskar-faringso — gästbrygga med 10 platser, hamnvärd Karlskärs Båtklubb, läge 5925N 1740E (Ekerö kommun, läst 2026-12-27 via webbsökning).
  // Hette "Färentuna (Skarven)" och låg på en åker: Skarven är en fjärd, inte en hamn.
  { id: 'maelaren-skarven', name: 'Färentuna (Karlskär)', lat: 59.41735, lng: 17.66680, region: 'Mälaren', emoji: '', water: 'malaren' },
  // Tillagda 2026-08-14. Koordinaterna kommer från OSM (id i kommentaren),
  // inte från en sökning på ortsnamnet — se kartläggningen
  // Svalla/04_Rapporter/hamnutokning-20260814.md. Varje hamn är körd mot
  // /api/route/calculate i produktion före commit; punktantalet står i
  // PR-beskrivningen.
  { id: 'kungsangen',     name: 'Kungsängen',        lat: 59.4763, lng: 17.7578, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w404301180
  { id: 'hasselby-strand', name: 'Hässelby strand',  lat: 59.3573, lng: 17.8331, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n483235754
  { id: 'jungfrusund',    name: 'Jungfrusund',       lat: 59.27458, lng: 17.84906, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n1662292866
  { id: 'birka',          name: 'Birka',             lat: 59.3312, lng: 17.5399, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n2942214116
  // Stallarholmen ligger 1,1 km från landmaskens västra kant (17,20) och är
  // den västligaste punkt vi kan erbjuda. Västerås och Strängnäs faller
  // utanför masken och skulle ge outside_coverage — lägg inte till dem utan
  // att bygga om rastret först.
  { id: 'stallarholmen',  name: 'Stallarholmen',     lat: 59.36419, lng: 17.21043, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w209720781
  // ── Norra Mälarbassängen ──────────────────────────────────────────────────
  // Tillagda 2026-08-15, och de KRÄVER att Stäketsundet är öppet i rastret.
  // Före det låg hela bassängen som en egen vattenkomponent: Sigtuna → Märsta
  // gick, men Stäket → Skarven gick inte, så varje rutt härifrån mot resten av
  // Mälaren svarade no_sea_route. Orsaken var två diagonala enkelcells-luckor
  // i Stäketsundet — se farbara-passager.json och punkt 35 i CLAUDE.md.
  // Tas passagen bort går de fem hamnarna sönder samtidigt.
  { id: 'sigtuna',        name: 'Sigtuna',           lat: 59.6132, lng: 17.7164, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n264218784
  { id: 'steninge',       name: 'Steninge',          lat: 59.60044, lng: 17.77894, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w1177654677
  { id: 'flottvik',       name: 'Flottvik (Märsta)', lat: 59.60906, lng: 17.77639, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w206171422
  { id: 'skokloster',     name: 'Skokloster',        lat: 59.70465, lng: 17.62583, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n3635989976 (heter "Gästhamnen" i OSM)
  { id: 'staket',         name: 'Stäket',            lat: 59.48883, lng: 17.79580, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w640127086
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
  { id: 'stromkajen',     name: 'Strömkajen',        lat: 59.32877, lng: 18.07597, region: 'Stockholm', emoji: '' },
  { id: 'saltsjoqvarn',   name: 'Saltsjöqvarn',      lat: 59.31523, lng: 18.10957, region: 'Stockholm', emoji: '' },
  { id: 'hammarby-sjostad', name: 'Hammarby Sjöstad', lat: 59.30580, lng: 18.09980, region: 'Stockholm', emoji: '' },
  { id: 'frihamnen',      name: 'Frihamnen',         lat: 59.34398, lng: 18.11889, region: 'Stockholm', emoji: '' },
  { id: 'vartahamnen',    name: 'Värtahamnen',       lat: 59.35229, lng: 18.11844, region: 'Stockholm', emoji: '' },
  { id: 'nacka-strand',   name: 'Nacka Strand',      lat: 59.31837, lng: 18.15972, region: 'Stockholm', emoji: '' },
  // Gästhamnen på Kattholmen i Gustavsbergs hamn, Farstaviken (2026-12-13). Förut 59.3144, 18.3985, på land.
  // KÄLLA: https://www.varmdo.se/download/18.7708130c179efba047b65f67/1623831608617/M%C3%A5lbild%20f%C3%B6r%20Gustavsbergs%20hamn%202030.pdf — "Gästhamnen på Kattholmen är unik i regionen" (Värmdö kommun, s. 18, läst 2026-12-13).
  // Läget avläst i Lantmäteriets Min karta vid ortnamnet Kattholmen (Värmdö, natur- och terrängnamn): SWEREF 99 TM N 6581070, E 692115 (läst 2026-12-13), omräknat till WGS84.
  { id: 'gustavsberg',    name: 'Gustavsberg',       lat: 59.32466, lng: 18.37629, region: 'Stockholm', emoji: '' },

  // ── Lidingö ───────────────────────────────────────────────────────────────
  { id: 'boson',          name: 'Bosön',             lat: 59.38373, lng: 18.18058, region: 'Lidingö', emoji: '' },
  { id: 'kappala',        name: 'Käppala',           lat: 59.34902, lng: 18.22533, region: 'Lidingö', emoji: '' },
  { id: 'gashaga',        name: 'Gåshaga',           lat: 59.36175, lng: 18.22694, region: 'Lidingö', emoji: '' },

  // ── Innerskärgård (Vaxholm – Saltsjöbaden) ────────────────────────────────
  { id: 'saltsjobaden',   name: 'Saltsjöbaden',      lat: 59.27750, lng: 18.31727, region: 'Innerskärgård', emoji: '' },
  { id: 'boo',            name: 'Boo',               lat: 59.306698, lng: 18.292854, region: 'Innerskärgård', emoji: '' },
  { id: 'fjaderholmarna', name: 'Fjäderholmarna',    lat: 59.32960, lng: 18.17569, region: 'Innerskärgård', emoji: '' },   // OSM n2421931536, tillagd 2026-08-14
  { id: 'vaxholm',        name: 'Vaxholm',           lat: 59.40120, lng: 18.35121, region: 'Innerskärgård', emoji: '' },
  { id: 'resaroe',        name: 'Resarö',            lat: 59.42438, lng: 18.33990, region: 'Innerskärgård', emoji: '' },
  { id: 'rindo',          name: 'Rindö',             lat: 59.39180, lng: 18.43782, region: 'Innerskärgård', emoji: '' },
  { id: 'ljustero',       name: 'Ljusterö',          lat: 59.47288, lng: 18.51165, region: 'Innerskärgård', emoji: '' },
  { id: 'svartso',        name: 'Svartsö',           lat: 59.43793, lng: 18.65617, region: 'Innerskärgård', emoji: '' },
  { id: 'ingmarso',       name: 'Ingmarsö',          lat: 59.46592, lng: 18.75397, region: 'Innerskärgård', emoji: '' },
  { id: 'grinda',         name: 'Grinda',            lat: 59.41422, lng: 18.55573, region: 'Innerskärgård', emoji: '' },
  { id: 'finnhamn',       name: 'Finnhamn',          lat: 59.48299, lng: 18.82719, region: 'Innerskärgård', emoji: '' },
  { id: 'loka',           name: 'Löka',              lat: 59.41023, lng: 18.89554, region: 'Innerskärgård', emoji: '' },   // OSM n5860551264, tillagd 2026-08-14

  // ── Mellanskärgård (Möja, Sandhamn-bältet) ────────────────────────────────
  { id: 'ingaro',         name: 'Ingarö',            lat: 59.22113, lng: 18.54005, region: 'Mellanskärgård', emoji: '' },
  { id: 'stavsnäs',       name: 'Stavsnäs',          lat: 59.28626, lng: 18.70559, region: 'Mellanskärgård', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13, Tom: "Flytta till brygga"). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.name "Långvik" 2026-12-13: "Långvik (Runmarö) brygga", 740023240
  { id: 'runmaro',        name: 'Runmarö',           lat: 59.29637, lng: 18.77172, region: 'Mellanskärgård', emoji: '' },
  { id: 'namdo',          name: 'Nämdö',             lat: 59.18453, lng: 18.70027, region: 'Mellanskärgård', emoji: '' },
  { id: 'husaro',         name: 'Husarö',            lat: 59.50189, lng: 18.84549, region: 'Mellanskärgård', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13). Samma brygga som Möjas avgångsruta (transit-stops.ts). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.nearbystops 2026-12-13: "Möjaström brygga", 740024936
  { id: 'möja',           name: 'Möja',              lat: 59.40371, lng: 18.87512, region: 'Mellanskärgård', emoji: '' },
  { id: 'ramsmora',       name: 'Ramsmora (Möja)',   lat: 59.42842, lng: 18.91329, region: 'Mellanskärgård', emoji: '' },
  { id: 'sandhamn',       name: 'Sandhamn',          lat: 59.29008, lng: 18.91240, region: 'Mellanskärgård', emoji: '' },

  // ── Södra (Dalarö och söder) ──────────────────────────────────────────────
  { id: 'smadalaroe',     name: 'Smådalarö',         lat: 59.16005, lng: 18.44774, region: 'Södra', emoji: '' },
  { id: 'dalaroe',        name: 'Dalarö',            lat: 59.12928, lng: 18.40470, region: 'Södra', emoji: '' },
  { id: 'galo',           name: 'Gålö',              lat: 59.09874, lng: 18.29227, region: 'Södra', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13). Var samma brygga som Ornös avgångsruta; den räknas sedan 2026-12-17 till Ornöboda brygga (transit-stops.ts), eftersom vintertabellen inte angör Ornö kyrka. UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.nearbystops 2026-12-13: "Ornö kyrka brygga", 740034475
  { id: 'orno',           name: 'Ornö',              lat: 59.05180, lng: 18.43354, region: 'Södra', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13). Samma brygga som Utös avgångsruta (transit-stops.ts). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.name "Gruvbryggan" 2026-12-13: "Utö Gruvbryggan brygga", 740020695
  { id: 'uto',            name: 'Utö',               lat: 58.97073, lng: 18.32481, region: 'Södra', emoji: '' },
  { id: 'fjardlang',      name: 'Fjärdlång',         lat: 59.03541, lng: 18.51165, region: 'Södra', emoji: '' },
  { id: 'nynashamn',      name: 'Nynäshamn',         lat: 58.90066, lng: 17.95335, region: 'Södra', emoji: '' },
  { id: 'nattaro',        name: 'Nåttarö',           lat: 58.880901, lng: 18.108723, region: 'Södra', emoji: '' },
  { id: 'haringe',        name: 'Häringe (Sorunda)', lat: 59.03730, lng: 18.00983, region: 'Södra', emoji: '' },
  { id: 'ankarudden',     name: 'Ankarudden (Torö)', lat: 58.80095, lng: 17.83530, region: 'Södra', emoji: '' },
  { id: 'landsort',       name: 'Landsort',          lat: 58.76940, lng: 17.85863, region: 'Södra', emoji: '' },
  { id: 'morko',          name: 'Mörkö',             lat: 59.04776, lng: 17.69062, region: 'Södra', emoji: '' },
  // Hamnen, inte en gata i stan (2026-12-13). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.nearbystops 2026-12-13: "Trosa hamn", 740025406
  { id: 'trosa',          name: 'Trosa',             lat: 58.88966, lng: 17.55304, region: 'Södra', emoji: '' },

  // ── Norra (Roslagen) ──────────────────────────────────────────────────────
  { id: 'sollenkroka',    name: 'Sollenkroka',       lat: 59.37295, lng: 18.69982, region: 'Norra', emoji: '' },
  { id: 'norrtälje',      name: 'Norrtälje',         lat: 59.75637, lng: 18.72196, region: 'Norra', emoji: '' },
  { id: 'graddo',         name: 'Gräddö',            lat: 59.76586, lng: 19.02982, region: 'Norra', emoji: '' },
  { id: 'furusund',       name: 'Furusund',          lat: 59.66102, lng: 18.91847, region: 'Norra', emoji: '' },
  { id: 'blido',          name: 'Blidö',             lat: 59.63548, lng: 18.92083, region: 'Norra', emoji: '' },
  { id: 'yxlan',          name: 'Yxlan',             lat: 59.61504, lng: 18.87113, region: 'Norra', emoji: '' },
  { id: 'lido',           name: 'Lidö',              lat: 59.77324, lng: 19.07819, region: 'Norra', emoji: '' },
  { id: 'tjocko',         name: 'Tjockö',            lat: 59.74552, lng: 19.11167, region: 'Norra', emoji: '' },
  { id: 'fejan',          name: 'Fejan',             lat: 59.74395, lng: 19.16714, region: 'Norra', emoji: '' },   // OSM n2379190344, tillagd 2026-08-14
  { id: 'rodloga',        name: 'Rödlöga',           lat: 59.59416, lng: 19.17203, region: 'Norra', emoji: '' },
  { id: 'kapellskar',     name: 'Kapellskär',        lat: 59.72037, lng: 19.06684, region: 'Norra', emoji: '' },
  { id: 'arholma',        name: 'Arholma',           lat: 59.85435, lng: 19.11055, region: 'Norra', emoji: '' },
  { id: 'singo',          name: 'Singö',             lat: 60.15695, lng: 18.72112, region: 'Norra', emoji: '' },
  { id: 'grisslehamn',    name: 'Grisslehamn',       lat: 60.09856, lng: 18.81299, region: 'Norra', emoji: '' },
  { id: 'soderarm',       name: 'Söderarm fyr',      lat: 59.75091, lng: 19.40458, region: 'Norra', emoji: '' },
]

const normNamn = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '')

/**
 * Hamnen i planeraren som hör till en ö, för länken "Planera en rutt hit" på
 * ösidan. Bara exakt namnträff, och bara om hamnen ligger inom 5 km från öns
 * mittpunkt när den är känd. Närmaste-hamn-gissning gav fel ö (Torö blev
 * Ankarudden, Vindö blev Sollenkroka), så hellre ingen länk än fel mål.
 *
 * Två öar är så stora att hamnen ligger längre bort än 5 km från mittpunkten
 * sedan hamnarna flyttades till sina bryggor (2026-12-27). MÄTT: Ljusterö
 * 8,5 km (Linanäs gästhamn på sydspetsen), Mörkö 7,2 km (Skansholmen vid
 * norra sundet). De har en egen gräns i stället för att gränsen höjs för alla.
 */
const STOR_O_KM: Record<string, number> = { ljustero: 10, morko: 9 }
export function planeraHamnForO(namn: string, lat?: number | null, lng?: number | null): Departure | null {
  const n = normNamn(namn)
  const d = DEPARTURES.find(x => normNamn(x.name) === n)
  if (!d) return null
  if (lat != null && lng != null && haversineKm(lat, lng, d.lat, d.lng) > (STOR_O_KM[d.id] ?? 5)) return null
  return d
}

export function hamnMedId(id: string): Departure | null {
  return DEPARTURES.find(d => d.id === id) ?? null
}
