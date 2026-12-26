/**
 * planner-client.ts — client-safe subset of planner.ts
 *
 * No seaPathfinder / landMask / swedish-coastline.json dependency.
 * Import from here in 'use client' components.
 */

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

/** Hamnen ur listan som ligger i punkten. Samma tolerans som de färdigräknade rutterna slås upp med: 0,0008°, cirka 80 m. */
const HAMN_TOL = 0.0008
function hamnIPunkten(lat: number, lng: number): Departure | null {
  return DEPARTURES.find(d => Math.abs(d.lat - lat) < HAMN_TOL && Math.abs(d.lng - lng) < HAMN_TOL) ?? null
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
 * Koordinater verifierade mot Google Maps. Avrundade till 4 decimaler
 * (~11m precision) — räcker som startpunkt för rutt-planering.
 */
export const DEPARTURES: Departure[] = [
  // ── Mälaren (helt nytt — saknades innan) ──────────────────────────────────
  { id: 'stadshuskajen',  name: 'Stadshuskajen',     lat: 59.3275, lng: 18.0537, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'riddarholmen',   name: 'Riddarholmen',      lat: 59.3238, lng: 18.0666, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'malarhojden',    name: 'Mälarhöjden',       lat: 59.3, lng: 17.95, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'grondal',        name: 'Gröndal',           lat: 59.3128, lng: 18.0010, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'lambaro',        name: 'Lambarö',           lat: 59.3645, lng: 17.8056, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'lovo',           name: 'Lovö',              lat: 59.3308, lng: 17.8500, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'tappstrom',      name: 'Tappström',         lat: 59.2925, lng: 17.8115, region: 'Mälaren', emoji: '', water: 'malaren' },
  // Gästbryggan vid Ekerö centrum i Tappströmskanalen (2026-12-13). Förut 59.2798, 17.7902, på land.
  // KÄLLA: https://www.upplevekero.se/se--gora/natur--friluftsliv/batar--gasthamnar/tappstrom-ekero — "Här lägger du till vid Ekerö centrum. Glasskiosk och café finns vid gästbryggan." och "Läge: 5917N 1749E" (Ekerö kommun, läst 2026-12-13).
  // Läget avläst i Lantmäteriets Min karta (hamnsymbolen vid Ekerö centrum i Tappström): SWEREF 99 TM N 6575966, E 660282 (läst 2026-12-13), omräknat till WGS84. Stämmer med kommunens 59°17′ N, 17°49′ E.
  { id: 'ekero',          name: 'Ekerö',             lat: 59.292121, lng: 17.814238, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'slagsta',        name: 'Slagsta',           lat: 59.2597, lng: 17.848, region: 'Mälaren', emoji: '', water: 'malaren' },
  { id: 'maelaren-skarven', name: 'Färentuna (Skarven)', lat: 59.3933, lng: 17.6624, region: 'Mälaren', emoji: '', water: 'malaren' },
  // Tillagda 2026-08-14. Koordinaterna kommer från OSM (id i kommentaren),
  // inte från en sökning på ortsnamnet — se kartläggningen
  // Svalla/04_Rapporter/hamnutokning-20260814.md. Varje hamn är körd mot
  // /api/route/calculate i produktion före commit; punktantalet står i
  // PR-beskrivningen.
  { id: 'kungsangen',     name: 'Kungsängen',        lat: 59.4763, lng: 17.7578, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w404301180
  { id: 'hasselby-strand', name: 'Hässelby strand',  lat: 59.3573, lng: 17.8331, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n483235754
  { id: 'jungfrusund',    name: 'Jungfrusund',       lat: 59.2746, lng: 17.8481, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n1662292866
  { id: 'birka',          name: 'Birka',             lat: 59.3312, lng: 17.5399, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n2942214116
  // Stallarholmen ligger 1,1 km från landmaskens västra kant (17,20) och är
  // den västligaste punkt vi kan erbjuda. Västerås och Strängnäs faller
  // utanför masken och skulle ge outside_coverage — lägg inte till dem utan
  // att bygga om rastret först.
  { id: 'stallarholmen',  name: 'Stallarholmen',     lat: 59.3646, lng: 17.2108, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w209720781
  // ── Norra Mälarbassängen ──────────────────────────────────────────────────
  // Tillagda 2026-08-15, och de KRÄVER att Stäketsundet är öppet i rastret.
  // Före det låg hela bassängen som en egen vattenkomponent: Sigtuna → Märsta
  // gick, men Stäket → Skarven gick inte, så varje rutt härifrån mot resten av
  // Mälaren svarade no_sea_route. Orsaken var två diagonala enkelcells-luckor
  // i Stäketsundet — se farbara-passager.json och punkt 35 i CLAUDE.md.
  // Tas passagen bort går de fem hamnarna sönder samtidigt.
  { id: 'sigtuna',        name: 'Sigtuna',           lat: 59.6132, lng: 17.7164, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n264218784
  { id: 'steninge',       name: 'Steninge',          lat: 59.6010, lng: 17.7794, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w1177654677
  { id: 'flottvik',       name: 'Flottvik (Märsta)', lat: 59.6090, lng: 17.7782, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w206171422
  { id: 'skokloster',     name: 'Skokloster',        lat: 59.7049, lng: 17.6256, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM n3635989976 (heter "Gästhamnen" i OSM)
  { id: 'staket',         name: 'Stäket',            lat: 59.4893, lng: 17.7968, region: 'Mälaren', emoji: '', water: 'malaren' },   // OSM w640127086
  // Tullingesjön. Kommentaren här sa tidigare "ihopkopplad med Mälaren via
  // Albysjön/Tumba". Det kan stämma som vattendrag, men UPPMÄTT 2026-08-05
  // finns ingen farbar förbindelse: /api/route/calculate svarar
  // harbour_not_in_water för båda hamnarna mot varenda annan hamn — och mot
  // varandra, trots att de ligger 700 m isär. Vår verifierade kustlinje har
  // inget farbart vatten på platsen. De är därför märkta water:'insjo' och
  // ligger i en egen region i stället för att stå kvar under Mälaren, där de
  // såg ut att vara ett vanligt alternativ.
  { id: 'tullinge-segelsallskap', name: 'Tullinge Segelsällskap', lat: 59.2050, lng: 17.8835, region: 'Insjöar', emoji: '', water: 'insjo' },
  { id: 'tullinge-batsallskap', name: 'Tullinge Båtsällskap', lat: 59.2030, lng: 17.8762, region: 'Insjöar', emoji: '', water: 'insjo' },

  // ── Stockholm (central + Saltsjön) ────────────────────────────────────────
  { id: 'stromkajen',     name: 'Strömkajen',        lat: 59.3289, lng: 18.0761, region: 'Stockholm', emoji: '' },
  { id: 'saltsjoqvarn',   name: 'Saltsjöqvarn',      lat: 59.3157, lng: 18.1080, region: 'Stockholm', emoji: '' },
  { id: 'hammarby-sjostad', name: 'Hammarby Sjöstad', lat: 59.3047, lng: 18.1058, region: 'Stockholm', emoji: '' },
  { id: 'frihamnen',      name: 'Frihamnen',         lat: 59.3434, lng: 18.119, region: 'Stockholm', emoji: '' },
  { id: 'vartahamnen',    name: 'Värtahamnen',       lat: 59.3520, lng: 18.1180, region: 'Stockholm', emoji: '' },
  { id: 'nacka-strand',   name: 'Nacka Strand',      lat: 59.3183, lng: 18.1601, region: 'Stockholm', emoji: '' },
  // Gästhamnen på Kattholmen i Gustavsbergs hamn, Farstaviken (2026-12-13). Förut 59.3144, 18.3985, på land.
  // KÄLLA: https://www.varmdo.se/download/18.7708130c179efba047b65f67/1623831608617/M%C3%A5lbild%20f%C3%B6r%20Gustavsbergs%20hamn%202030.pdf — "Gästhamnen på Kattholmen är unik i regionen" (Värmdö kommun, s. 18, läst 2026-12-13).
  // Läget avläst i Lantmäteriets Min karta vid ortnamnet Kattholmen (Värmdö, natur- och terrängnamn): SWEREF 99 TM N 6581070, E 692115 (läst 2026-12-13), omräknat till WGS84.
  { id: 'gustavsberg',    name: 'Gustavsberg',       lat: 59.324615, lng: 18.376669, region: 'Stockholm', emoji: '' },

  // ── Lidingö ───────────────────────────────────────────────────────────────
  { id: 'boson',          name: 'Bosön',             lat: 59.3808, lng: 18.177, region: 'Lidingö', emoji: '' },
  { id: 'kappala',        name: 'Käppala',           lat: 59.3529, lng: 18.2183, region: 'Lidingö', emoji: '' },
  { id: 'gashaga',        name: 'Gåshaga',           lat: 59.3571, lng: 18.2296, region: 'Lidingö', emoji: '' },

  // ── Innerskärgård (Vaxholm – Saltsjöbaden) ────────────────────────────────
  { id: 'saltsjobaden',   name: 'Saltsjöbaden',      lat: 59.2787, lng: 18.3111, region: 'Innerskärgård', emoji: '' },
  { id: 'boo',            name: 'Boo',               lat: 59.3307, lng: 18.2867, region: 'Innerskärgård', emoji: '' },
  { id: 'fjaderholmarna', name: 'Fjäderholmarna',    lat: 59.3295, lng: 18.1760, region: 'Innerskärgård', emoji: '' },   // OSM n2421931536, tillagd 2026-08-14
  { id: 'vaxholm',        name: 'Vaxholm',           lat: 59.4033, lng: 18.3264, region: 'Innerskärgård', emoji: '' },
  { id: 'resaroe',        name: 'Resarö',            lat: 59.4288, lng: 18.3356, region: 'Innerskärgård', emoji: '' },
  { id: 'rindo',          name: 'Rindö',             lat: 59.3961, lng: 18.4009, region: 'Innerskärgård', emoji: '' },
  { id: 'ljustero',       name: 'Ljusterö',          lat: 59.5061, lng: 18.5969, region: 'Innerskärgård', emoji: '' },
  { id: 'svartso',        name: 'Svartsö',           lat: 59.4531, lng: 18.6842, region: 'Innerskärgård', emoji: '' },
  { id: 'ingmarso',       name: 'Ingmarsö',          lat: 59.4737, lng: 18.7694, region: 'Innerskärgård', emoji: '' },
  { id: 'grinda',         name: 'Grinda',            lat: 59.4111, lng: 18.563, region: 'Innerskärgård', emoji: '' },
  { id: 'finnhamn',       name: 'Finnhamn',          lat: 59.4775, lng: 18.8156, region: 'Innerskärgård', emoji: '' },
  { id: 'loka',           name: 'Löka',              lat: 59.4115, lng: 18.8966, region: 'Innerskärgård', emoji: '' },   // OSM n5860551264, tillagd 2026-08-14

  // ── Mellanskärgård (Möja, Sandhamn-bältet) ────────────────────────────────
  { id: 'ingaro',         name: 'Ingarö',            lat: 59.2552, lng: 18.4777, region: 'Mellanskärgård', emoji: '' },
  { id: 'stavsnäs',       name: 'Stavsnäs',          lat: 59.2912, lng: 18.6905, region: 'Mellanskärgård', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13, Tom: "Flytta till brygga"). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.name "Långvik" 2026-12-13: "Långvik (Runmarö) brygga", 740023240
  { id: 'runmaro',        name: 'Runmarö',           lat: 59.296238, lng: 18.771796, region: 'Mellanskärgård', emoji: '' },
  { id: 'namdo',          name: 'Nämdö',             lat: 59.1833, lng: 18.6833, region: 'Mellanskärgård', emoji: '' },
  { id: 'husaro',         name: 'Husarö',            lat: 59.5067, lng: 18.8472, region: 'Mellanskärgård', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13). Samma brygga som Möjas avgångsruta (transit-stops.ts). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.nearbystops 2026-12-13: "Möjaström brygga", 740024936
  { id: 'möja',           name: 'Möja',              lat: 59.404027, lng: 18.874767, region: 'Mellanskärgård', emoji: '' },
  { id: 'ramsmora',       name: 'Ramsmora (Möja)',   lat: 59.4269, lng: 18.9094, region: 'Mellanskärgård', emoji: '' },
  { id: 'sandhamn',       name: 'Sandhamn',          lat: 59.2879, lng: 18.9108, region: 'Mellanskärgård', emoji: '' },

  // ── Södra (Dalarö och söder) ──────────────────────────────────────────────
  { id: 'smadalaroe',     name: 'Smådalarö',         lat: 59.1619, lng: 18.4446, region: 'Södra', emoji: '' },
  { id: 'dalaroe',        name: 'Dalarö',            lat: 59.1353, lng: 18.4106, region: 'Södra', emoji: '' },
  { id: 'galo',           name: 'Gålö',              lat: 59.0914, lng: 18.2814, region: 'Södra', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13). Var samma brygga som Ornös avgångsruta; den räknas sedan 2026-12-17 till Ornöboda brygga (transit-stops.ts), eftersom vintertabellen inte angör Ornö kyrka. UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.nearbystops 2026-12-13: "Ornö kyrka brygga", 740034475
  { id: 'orno',           name: 'Ornö',              lat: 59.052099, lng: 18.4331, region: 'Södra', emoji: '' },
  // Bryggan, inte öns mitt (2026-12-13). Samma brygga som Utös avgångsruta (transit-stops.ts). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.name "Gruvbryggan" 2026-12-13: "Utö Gruvbryggan brygga", 740020695
  { id: 'uto',            name: 'Utö',               lat: 58.970415, lng: 18.325113, region: 'Södra', emoji: '' },
  { id: 'fjardlang',      name: 'Fjärdlång',         lat: 59.0371, lng: 18.5233, region: 'Södra', emoji: '' },
  { id: 'nynashamn',      name: 'Nynäshamn',         lat: 58.9038, lng: 17.9475, region: 'Södra', emoji: '' },
  { id: 'nattaro',        name: 'Nåttarö',           lat: 58.8717, lng: 18.1203, region: 'Södra', emoji: '' },
  { id: 'haringe',        name: 'Häringe (Sorunda)', lat: 59.0393, lng: 18.0142, region: 'Södra', emoji: '' },
  { id: 'ankarudden',     name: 'Ankarudden (Torö)', lat: 58.8019, lng: 17.8356, region: 'Södra', emoji: '' },
  { id: 'landsort',       name: 'Landsort',          lat: 58.7440, lng: 17.8640, region: 'Södra', emoji: '' },
  { id: 'morko',          name: 'Mörkö',             lat: 59.0050, lng: 17.6400, region: 'Södra', emoji: '' },
  // Hamnen, inte en gata i stan (2026-12-13). UPPMÄTT mot ResRobot (Samtrafikens hållplatsregister) location.nearbystops 2026-12-13: "Trosa hamn", 740025406
  { id: 'trosa',          name: 'Trosa',             lat: 58.891714, lng: 17.553038, region: 'Södra', emoji: '' },

  // ── Norra (Roslagen) ──────────────────────────────────────────────────────
  { id: 'sollenkroka',    name: 'Sollenkroka',       lat: 59.3706, lng: 18.6984, region: 'Norra', emoji: '' },
  { id: 'norrtälje',      name: 'Norrtälje',         lat: 59.7579, lng: 18.7077, region: 'Norra', emoji: '' },
  { id: 'graddo',         name: 'Gräddö',            lat: 59.7625, lng: 19.0366, region: 'Norra', emoji: '' },
  { id: 'furusund',       name: 'Furusund',          lat: 59.6653, lng: 18.9217, region: 'Norra', emoji: '' },
  { id: 'blido',          name: 'Blidö',             lat: 59.6183, lng: 18.9096, region: 'Norra', emoji: '' },
  { id: 'yxlan',          name: 'Yxlan',             lat: 59.6126, lng: 18.8472, region: 'Norra', emoji: '' },
  { id: 'lido',           name: 'Lidö',              lat: 59.7786, lng: 19.0744, region: 'Norra', emoji: '' },
  { id: 'tjocko',         name: 'Tjockö',            lat: 59.7482, lng: 19.1314, region: 'Norra', emoji: '' },
  { id: 'fejan',          name: 'Fejan',             lat: 59.7437, lng: 19.1668, region: 'Norra', emoji: '' },   // OSM n2379190344, tillagd 2026-08-14
  { id: 'rodloga',        name: 'Rödlöga',           lat: 59.592, lng: 19.1654, region: 'Norra', emoji: '' },
  { id: 'kapellskar',     name: 'Kapellskär',        lat: 59.7189, lng: 19.0658, region: 'Norra', emoji: '' },
  { id: 'arholma',        name: 'Arholma',           lat: 59.8532, lng: 19.1345, region: 'Norra', emoji: '' },
  { id: 'singo',          name: 'Singö',             lat: 60.1768, lng: 18.7548, region: 'Norra', emoji: '' },
  { id: 'grisslehamn',    name: 'Grisslehamn',       lat: 60.0961, lng: 18.8058, region: 'Norra', emoji: '' },
  { id: 'soderarm',       name: 'Söderarm fyr',      lat: 59.7527, lng: 19.1274, region: 'Norra', emoji: '' },
]

const normNamn = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '')

/**
 * Hamnen i planeraren som hör till en ö, för länken "Planera en rutt hit" på
 * ösidan. Bara exakt namnträff, och bara om hamnen ligger inom 5 km från öns
 * mittpunkt när den är känd. Närmaste-hamn-gissning gav fel ö (Torö blev
 * Ankarudden, Vindö blev Sollenkroka), så hellre ingen länk än fel mål.
 */
export function planeraHamnForO(namn: string, lat?: number | null, lng?: number | null): Departure | null {
  const n = normNamn(namn)
  const d = DEPARTURES.find(x => normNamn(x.name) === n)
  if (!d) return null
  if (lat != null && lng != null && haversineKm(lat, lng, d.lat, d.lng) > 5) return null
  return d
}

export function hamnMedId(id: string): Departure | null {
  return DEPARTURES.find(d => d.id === id) ?? null
}
