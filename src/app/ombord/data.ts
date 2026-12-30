/**
 * Thorkel ombord, linjen Strömkajen till Vaxholm (förslag 2026-12-29).
 *
 * Texterna är godkända av Max. Ändra dem inte utan honom.
 * {sida} byts mot "Till höger" eller "Till vänster" efter färdriktningen.
 * `sida` gäller på väg ut mot Vaxholm. `km` är var på linjen platsen ligger närmast.
 */
import { FLER } from './fler'

export type Sprak = 'sv' | 'en'
export type Riktning = 'ut' | 'hem'
export type Tur = '55' | '80'
export type Foto = { url: string; kalla: string; fotograf: string; licens: string }
export type Klipp = {
  id: string
  namn: Record<Sprak, string>
  lat?: number
  lng?: number
  km?: number
  sida?: 'h' | 'v'
  /** Öns sida på svalla.se. */
  o?: string
  foto?: Foto
  sv: string[]
  en: string[]
  svhem?: string[]
  enhem?: string[]
  /** Visas som en prick när kartan är långt ute, så att figurerna inte trängs. */
  liten?: boolean
}

const FORSTA: Klipp[] = [
  {
    id: "hej",
    namn: { sv: "Välkommen ombord", en: "Welcome aboard" },
    sv: [
      "Hej och välkommen ombord! Jag heter Thorkel.",
      "Jag berättar om det vi åker förbi, och emellan är jag tyst.",
      "Du behöver inte göra någonting. Titta ut och njut.",
    ],
    en: [
      "Hello and welcome aboard! My name is Thorkel.",
      "I will tell you about the places we pass, and stay quiet in between.",
      "You don't have to do a thing. Just look out and enjoy.",
    ],
  },
  {
    id: "kastell",
    namn: { sv: "Kastellholmen", en: "Kastellholmen" },
    lat: 59.32244, lng: 18.08739, km: 1.18, sida: "v",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Kastellet_citadel_on_Kastellholmen_in_Stockholm%2C_Sweden.jpg/1280px-Kastellet_citadel_on_Kastellholmen_in_Stockholm%2C_Sweden.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Kastellet_citadel_on_Kastellholmen_in_Stockholm%2C_Sweden.jpg", fotograf: "OleNeitzel", licens: "CC BY 4.0" },
    sv: [
      "{sida} ser du Kastellholmen. Titta efter flaggan.",
      "Örlogsflaggan har hissats där sedan sextonhundrasextiotalet.",
      "Artonhundrafyrtiofem flög det gamla kastellet i luften. Ett experiment med ammunition gick fel.",
      "Nittonhundranittio lämnade flottan platsen, och flaggan halades för gott. Trodde man.",
      "Men folk protesterade så mycket att den var tillbaka efter bara några veckor.",
    ],
    en: [
      "{sida} is Kastellholmen. Look for the flag.",
      "The naval flag has been raised there since the sixteen sixties.",
      "In eighteen forty five the old citadel blew up. An experiment with ammunition went wrong.",
      "In nineteen ninety the navy left, and the flag came down for good. Or so they thought.",
      "People protested so loudly that it was back within weeks.",
    ],
  },
  {
    id: "beck",
    namn: { sv: "Beckholmen", en: "Beckholmen" },
    lat: 59.32079, lng: 18.10316, km: 2.15, sida: "v",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/Beckholmen_September_2013_10.jpg/1280px-Beckholmen_September_2013_10.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Beckholmen_September_2013_10.jpg", fotograf: "Arild Vågen", licens: "CC BY-SA 3.0" },
    sv: [
      "{sida} ligger Beckholmen.",
      "I över tvåhundra år kokade man beck och lagrade tjära på ön.",
      "Det luktade illa och brann lätt. Därför låg det här, en bit från stan.",
      "Utomlands fick tjäran ett eget namn: Stockholm Tar.",
      "I dag är det varv här, och ett hem för gamla ångbåtar.",
    ],
    en: [
      "{sida} is Beckholmen.",
      "For more than two hundred years, pitch was boiled and tar was stored on this island.",
      "It smelled bad and caught fire easily, so it was kept away from the city.",
      "Abroad, the tar became known as Stockholm Tar.",
      "Today there are shipyards here, and a home for old steamboats.",
    ],
  },
  {
    id: "kvarn",
    namn: { sv: "Kvarnholmen", en: "Kvarnholmen" },
    lat: 59.31684, lng: 18.14075, km: 4.27, sida: "h",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Kvarnholmen_%2C_Nacka_%28_1090816%29.jpg/1280px-Kvarnholmen_%2C_Nacka_%28_1090816%29.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Kvarnholmen_%2C_Nacka_%28_1090816%29.jpg", fotograf: "Matti Blume", licens: "CC BY-SA 4.0" },
    sv: [
      "{sida} kommer Kvarnholmen, med den stora kvarnen Tre Kronor.",
      "På andra sidan ön ligger ett vrak på botten.",
      "I juli nittonhundraett låg det amerikanska skeppet Louise Adelaide där, lastat med olja och fotogen.",
      "På morgonen exploderade hon.",
      "Två tulltjänstemän kastades upp i luften, och landade i sin egen båt. De klarade sig.",
      "Tio människor under däck omkom.",
      "Samma dag åkte tusentals nyfikna ut hit för att titta.",
    ],
    en: [
      "{sida} is Kvarnholmen, with the great mill called Three Crowns.",
      "On the far side of the island, a wreck lies on the seabed.",
      "In July nineteen oh one the American ship Louise Adelaide lay there, loaded with oil and kerosene.",
      "In the morning she exploded.",
      "Two customs officers were thrown into the air, and landed in their own boat. They survived.",
      "Ten people below deck died.",
      "That same day, thousands of curious people came out here to look.",
    ],
  },
  {
    id: "fjader",
    namn: { sv: "Fjäderholmarna", en: "Fjäderholmarna" },
    lat: 59.3279, lng: 18.17851, km: 6.76, sida: "v",
    o: "fjaderholmarna",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Fj%C3%A4derholmarna_12.JPG/1280px-Fj%C3%A4derholmarna_12.JPG", kalla: "https://commons.wikimedia.org/wiki/File:Fj%C3%A4derholmarna_12.JPG", fotograf: "Bengt Oberger", licens: "CC BY-SA 4.0" },
    sv: [
      "{sida} ser du Fjäderholmarna.",
      "I slutet av artonhundrasjuttiotalet var det monopol på brännvin i Stockholm.",
      "Men brännvinstillverkaren L O Smith hittade en lucka. Den här ön låg utanför stadens gräns.",
      "Där kunde han sälja billig sprit. Och för att locka kunder bjöd han på båtresan.",
      "Så folk åkte samma väg som du, helt gratis, för att köpa brännvin.",
      "Nittonhundrafyrtio blev det förbjudet att gå i land. På sommaren i dag är det bara att kliva av.",
    ],
    en: [
      "{sida} are the Fjäderholmarna islands.",
      "In the late eighteen seventies, liquor sales in Stockholm were a monopoly.",
      "But the distiller L O Smith found a loophole. This island was outside the city limits.",
      "Here he could sell cheap spirits. And to attract customers, he offered a free boat ride.",
      "So people travelled the same way as you, free of charge, to buy liquor.",
      "In nineteen forty, landing was banned. In summer today, you just step ashore.",
    ],
  },
  {
    id: "hoggarn",
    namn: { sv: "Stora Höggarn", en: "Stora Höggarn" },
    lat: 59.36941, lng: 18.28753, km: 15.22, sida: "h",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Stora_H%C3%B6ggarn_June_2025_02.jpg/1280px-Stora_H%C3%B6ggarn_June_2025_02.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Stora_H%C3%B6ggarn_June_2025_02.jpg", fotograf: "ArildV", licens: "CC BY-SA 4.0" },
    sv: [
      "{sida} ser du Stora Höggarn.",
      "På sextonhundratalet låg det en krog här, för folk som seglade in mot Stockholm.",
      "Nittonhundratre köptes ön av en grosshandlare, och så byggdes det oljecisterner.",
      "Några av dem var på sin tid Sveriges största.",
      "Ett sextiotal personer bodde på ön, med egen skola.",
      "Främlingar var förbjudna ända till nittonhundranittiotvå. Titta efter cisternerna.",
    ],
    en: [
      "{sida} is Stora Höggarn.",
      "In the sixteen hundreds there was an inn here, for people sailing in to Stockholm.",
      "In nineteen oh three a merchant bought the island, and oil tanks were built.",
      "Some of them were once the largest in Sweden.",
      "About sixty people lived on the island, with their own school.",
      "Outsiders were banned until nineteen ninety two. Look for the tanks.",
    ],
  },
  {
    id: "tynningo",
    namn: { sv: "Tynningö", en: "Tynningö" },
    lat: 59.38537, lng: 18.34898, km: 19.3, sida: "h",
    o: "tynningo",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/03/Tynning%C3%B6_September_2013.jpg/1280px-Tynning%C3%B6_September_2013.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Tynning%C3%B6_September_2013.jpg", fotograf: "Arild Vågen", licens: "CC BY-SA 3.0" },
    sv: [
      "{sida} ligger Tynningö.",
      "Artonhundrasjuttiofyra köpte en snickarmästare udden Höganäs, och började sälja tomter för sommarhus.",
      "Tre år senare började ångbåten gå hit. Då tog försäljningen fart.",
      "Som mest hade ön ett tjugotal ångbåtsbryggor.",
      "Titta efter de gamla sommarvillorna på klipporna.",
    ],
    en: [
      "{sida} is Tynningö.",
      "In eighteen seventy four a master carpenter bought Höganäs, and began selling plots for summer houses.",
      "Three years later the steamboats started coming. Then sales took off.",
      "At its peak, the island had about twenty steamboat piers.",
      "Look for the old summer villas on the rocks.",
    ],
  },
  {
    id: "vaxholm",
    namn: { sv: "Vaxholms kastell", en: "Vaxholm Citadel" },
    lat: 59.40398, lng: 18.35931, km: 21.18, sida: "h",
    o: "vaxholm",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Vaxholms_kastell_September_2013.jpg/1280px-Vaxholms_kastell_September_2013.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Vaxholms_kastell_September_2013.jpg", fotograf: "Arild Vågen", licens: "CC BY-SA 3.0" },
    sv: [
      "Titta rakt fram. Där ligger Vaxholms kastell.",
      "Gustav Vasa lät bygga den första skansen här, på femtonhundratalet.",
      "Sextonhundratolv försökte danskarna ta sig förbi. Sjuttonhundranitton försökte ryssarna. Fästningen höll båda gångerna.",
      "Sedan byggde man det kastell du ser nu. Det tog trettio år.",
      "Murarna blev över två meter tjocka, och det fick etthundrafemtiosex kanoner.",
      "Men när det var klart var det redan omodernt.",
      "Tack för sällskapet. Välkommen till Vaxholm!",
    ],
    en: [
      "Look straight ahead. That is Vaxholm Citadel.",
      "King Gustav Vasa had the first fort built here in the fifteen hundreds.",
      "In sixteen twelve the Danes tried to get past. In seventeen nineteen the Russians tried. The fortress held both times.",
      "Then they built the citadel you see now. It took thirty years.",
      "The walls are more than two metres thick, and it had one hundred and fifty six cannons.",
      "But by the time it was finished, it was already out of date.",
      "Thanks for coming along. Welcome to Vaxholm!",
    ],
    svhem: [
      "{sida} ser du Vaxholms kastell.",
      "Gustav Vasa lät bygga den första skansen här, på femtonhundratalet.",
      "Sextonhundratolv försökte danskarna ta sig förbi. Sjuttonhundranitton försökte ryssarna. Fästningen höll båda gångerna.",
      "Sedan byggde man det kastell du ser nu. Det tog trettio år, och när det var klart var det redan omodernt.",
    ],
    enhem: [
      "{sida} is Vaxholm Citadel.",
      "King Gustav Vasa had the first fort built here in the fifteen hundreds.",
      "In sixteen twelve the Danes tried to get past. In seventeen nineteen the Russians tried. The fortress held both times.",
      "Then they built the citadel you see now. It took thirty years, and when it was finished it was already out of date.",
    ],
  },
]

/** Hela turen i ordning från Strömkajen. Hälsningen och gåtan har ingen plats och kommer först. */
export const KLIPP: Klipp[] = [...FORSTA, ...FLER].sort((a, b) => (a.km ?? 0) - (b.km ?? 0))

/**
 * Det man ser från båten, så att man vet vilken ö Thorkel menar.
 * KÄLLA: fotona i KLIPP. Kastellholmen även sfv.se ("det större tornet", "örlogsflaggan har hissats här"),
 * Stora Höggarn även Lidingö stads kulturmiljöprogram ("Cisternparkerna dominerar hela nordöstra och norra delen av ön"),
 * Vaxholms kastell även destinationvaxholm.se ("30,000 granite blocks"). Läst 2026-12-30.
 * De nya platserna: fotona i FLER, som är tagna från vattnet eller från andra stranden.
 */
export const KANNETECKEN: Record<string, Record<Sprak, string>> = {
  kastell: { sv: 'Det röda slottet med torn och flagga', en: 'The red castle with a tower and a flag' },
  beck: { sv: 'Varvet med dockorna, intill Djurgården', en: 'The shipyard with the docks, next to Djurgården' },
  kvarn: { sv: 'Det stora röda tegelhuset vid vattnet', en: 'The big red brick building by the water' },
  fjader: { sv: 'De röda trähusen vid hamnen', en: 'The red wooden houses by the harbour' },
  hoggarn: { sv: 'De stora runda cisternerna vid vattnet', en: 'The big round tanks by the water' },
  tynningo: { sv: 'Skog, och sommarvillor längs stranden', en: 'Forest, and summer villas along the shore' },
  vaxholm: { sv: 'Den grå stenborgen på en egen liten ö', en: 'The grey stone fortress on its own little island' },
  waldemar: { sv: 'Det ljusa slottet med kvarnen bredvid', en: 'The pale mansion with the windmill beside it' },
  finnboda: { sv: 'Bostadshusen vid vattnet, under berget', en: 'The apartment buildings by the water, below the hill' },
  blockhus: { sv: 'Det gula huset med rött tak, precis vid vattnet', en: 'The yellow house with a red roof, right by the water' },
  milles: { sv: 'Den höga bågen med en figur på toppen', en: 'The tall arc with a figure at the top' },
  telegraf: { sv: 'De röda tegelhusen vid stranden, under höghusen', en: 'The red brick buildings by the shore, below the tower blocks' },
  hasselud: { sv: 'Det långa mörka huset högst upp i skogen', en: 'The long dark building high up in the forest' },
  gashaga: { sv: 'De ljusa husen precis vid vattnet', en: 'The pale buildings right by the water' },
}

/** Linjen: latitud, longitud och kilometer från Strömkajen. */
export const RUTT: Array<[number, number, number]> = [
  [59.32859, 18.07486, 0],
  [59.3241, 18.08015, 0.583],
  [59.3205, 18.0835, 1.026],
  [59.31871, 18.09691, 1.812],
  [59.31826, 18.11368, 2.765],
  [59.32006, 18.14544, 4.578],
  [59.31961, 18.1525, 4.982],
  [59.32635, 18.17986, 6.705],
  [59.3375, 18.206, 8.638],
  [59.34912, 18.24333, 11.118],
  [59.35589, 18.23518, 12.001],
  [59.36453, 18.26456, 13.923],
  [59.37845, 18.29103, 16.078],
  [59.3807, 18.33162, 18.391],
  [59.38689, 18.34219, 19.303],
  [59.3908, 18.3412, 19.741],
  [59.396, 18.3433, 20.332],
  [59.4017, 18.35323, 21.179],
]

export const LANGD_KM = 21.179

export const BRYGGOR: Array<{ namn: string; km: number }> = [
  { namn: "Strömkajen", km: 0 },
  { namn: "Nacka strand", km: 5.21 },
  { namn: "Hasseludden", km: 11.12 },
  { namn: "Gåshaga", km: 12.0 },
  { namn: "Vaxholm", km: 21.18 },
]

/**
 * Kilometer mot minuter, ut mot Vaxholm. Snabb och långsam tur.
 * KÄLLA: Waxholmsbolagets tidtabell sommaren 2026, tur 1201 (55 min) och 0403 (80 min).
 */
export const TIDER: Record<Tur, Array<[number, number]>> = {
  '55': [[0, 0], [5.21, 15], [11.12, 27], [12.0, 32], [21.18, 55]],
  '80': [[0, 0], [11.12, 38], [12.0, 43], [19.45, 70], [21.18, 80]],
}

/** När varje historia börjar, i minuter från avgång. Uträknat så att de inte krockar med bryggorna. */
export const PLAN: Record<Riktning, Record<Tur, Array<[string, number]>>> = {
  ut: {
    '55': [["hej", 0.3], ["gata", 1.3], ["kastell", 3.11], ["beck", 5.94], ["waldemar", 7.6], ["finnboda", 9.4], ["kvarn", 11.92], ["blockhus", 13.4], ["milles", 15.75], ["fjader", 17.79], ["telegraf", 24], ["hasselud", 25.7], ["gashaga", 32.75], ["hoggarn", 39.75], ["tynningo", 50.05], ["vaxholm", 53.01]],
    '80': [["hej", 0.3], ["gata", 1.3], ["kastell", 3.74], ["beck", 7.09], ["waldemar", 9], ["finnboda", 11.1], ["kvarn", 14.22], ["blockhus", 16.2], ["milles", 18.7], ["fjader", 22.74], ["telegraf", 33.1], ["hasselud", 36.6], ["gashaga", 43.75], ["hoggarn", 54.36], ["tynningo", 68.85], ["vaxholm", 78.01]],
  },
  hem: {
    '55': [["hej", 0.3], ["vaxholm", 1.18], ["gata", 2.4], ["tynningo", 4.47], ["hoggarn", 14.62], ["gashaga", 21.6], ["hasselud", 26.4], ["telegraf", 29.4], ["fjader", 36.48], ["milles", 38.6], ["blockhus", 40.75], ["kvarn", 42.32], ["finnboda", 44.7], ["waldemar", 46.4], ["beck", 48.55], ["kastell", 51.31]],
    '80': [["hej", 0.3], ["vaxholm", 1.18], ["gata", 2.4], ["tynningo", 10.75], ["hoggarn", 25.01], ["gashaga", 35.6], ["hasselud", 40.4], ["telegraf", 44.2], ["fjader", 56.53], ["milles", 60.6], ["blockhus", 63], ["kvarn", 65.03], ["finnboda", 67.9], ["waldemar", 70], ["beck", 72.39], ["kastell", 75.68]],
  },
}

/**
 * Thorkels inspelade röst, klippt per historia och färdriktning (2026-12-29).
 * Nyckel: "<språk>-<klipp>-<riktning>". `tider` är när varje mening börjar, i sekunder.
 * Saknas en nyckel läser telefonens egen röst, som på engelska.
 */
export const LJUDFILER: Record<string, { src: string; tider: number[] }> = {
  'sv-hej-ut': { src: '/ombord/sv/hej-ut.mp3', tider: [0.05, 3.83, 7.9] },
  'sv-kastell-ut': { src: '/ombord/sv/kastell-ut.mp3', tider: [0.05, 3.9, 8.01, 14.46, 20.55] },
  'sv-kastell-hem': { src: '/ombord/sv/kastell-hem.mp3', tider: [0.05, 3.99, 8.1, 14.55, 20.64] },
  'sv-beck-ut': { src: '/ombord/sv/beck-ut.mp3', tider: [0.05, 2.11, 6.93, 12.15, 16.37] },
  'sv-beck-hem': { src: '/ombord/sv/beck-hem.mp3', tider: [0.05, 2.24, 7.07, 12.29, 16.51] },
  'sv-kvarn-ut': { src: '/ombord/sv/kvarn-ut.mp3', tider: [0.05, 4.57, 7.67, 14.97, 17.16, 23.43, 26.07] },
  'sv-kvarn-hem': { src: '/ombord/sv/kvarn-hem.mp3', tider: [0.05, 4.3, 7.4, 14.7, 16.89, 23.16, 25.81] },
  'sv-fjader-ut': { src: '/ombord/sv/fjader-ut.mp3', tider: [0.05, 2.44, 7.23, 14.22, 19.83, 24.61] },
  'sv-fjader-hem': { src: '/ombord/sv/fjader-hem.mp3', tider: [0.05, 2.53, 7.32, 14.31, 19.92, 24.71] },
  'sv-hoggarn-ut': { src: '/ombord/sv/hoggarn-ut.mp3', tider: [0.05, 2.73, 7.81, 13.09, 16.31, 20.13] },
  'sv-hoggarn-hem': { src: '/ombord/sv/hoggarn-hem.mp3', tider: [0.05, 2.53, 7.62, 12.89, 16.11, 19.93] },
  'sv-tynningo-ut': { src: '/ombord/sv/tynningo-ut.mp3', tider: [0.05, 2.21, 9.24, 14.23, 17.73] },
  'sv-tynningo-hem': { src: '/ombord/sv/tynningo-hem.mp3', tider: [0.05, 2.04, 9.06, 14.06, 17.56] },
  'sv-vaxholm-ut': { src: '/ombord/sv/vaxholm-ut.mp3', tider: [0.05, 3.9, 8.48, 16.86, 21.4, 26.89, 30.11] },
  'sv-vaxholm-hem': { src: '/ombord/sv/vaxholm-hem.mp3', tider: [0.05, 2.73, 7.31, 15.69] },
  'sv-grinda': { src: '/ombord/sv/grinda.mp3', tider: [0.05, 1.8, 6.12, 11.54, 15.55, 18.97, 21.61, 26.8] },
  'sv-hej-hem': { src: '/ombord/sv/hej-ut.mp3', tider: [0.05, 3.83, 7.9] },
}

export const GRINDA: string[] = [
  "Välkommen till Grinda!",
  "Här har det funnits gårdar och hus sedan början av sextonhundratalet.",
  "Nittonhundrafyrtiosju tog Stockholms stad över ön, och i dag är den naturreservat.",
  "Skärgårdsstiftelsen äger den, så du får vara nästan överallt.",
  "Gå gärna upp på Klubbudden, öns högsta punkt.",
  "Och nu tre tips från våra partner.",
  "Du kan hyra kajak, följa med på en guidad tur, eller basta på en flotte.",
  "Allt bokar du här på skärmen. Ha det gott!",
]

/**
 * Fördjupningen för den som vill veta mer. Samma mall för varje ö: siffror, tidslinje och källor.
 * KÄLLA folkbokförda: SCB, OarEjBro01, Grinda 0120Q115, år 2010: 12. För 2015, 2018 och 2020 visar SCB ingen siffra.
 * KÄLLA yta, höjd, 1947, 2000: lansstyrelsen.se, Grinda ("varav land 178", "öns högsta punkt med 35 m", "Stockholms stad tog över Grinda 1947").
 * KÄLLA 1600-talet, krogen: Länsstyrelsens beslut 2000 om Grinda naturreservat, s. 6 ("anor från början av 1600-talet", "fanns en krog").
 * KÄLLA villan: skargardsstiftelsen.se, Våra hus, Grinda ("Henrik Santesson, Nobelstiftelsens första vd, 1906 uppföra den stora sommarvillan").
 * Länsstyrelsens beslut skriver 1907 om samma villa. Läst 2026-12-30.
 */
export const GRINDA_MER = {
  siffror: [['Skrivna 2010', '12'], ['Högsta punkt', '35 m'], ['Land', '178 ha']],
  notis: 'Antalet skrivna på ön kommer från SCB. 2010 är det senaste året de visar en siffra för Grinda.',
  tid: [
    ['1600-talet', 'De första husen', 'Bebyggelsen på Grinda har anor från början av 1600-talet.'],
    ['Runt 1900', 'Krogen vid bryggan', 'Sju gårdar och hus finns på ön. I söder, nära dagens ångbåtsbrygga, ligger en krog.'],
    ['1906', 'Nobelchefens sommarvilla', 'Henrik Santesson, Nobelstiftelsens första vd, låter bygga en stor sommarvilla. Sedan blir den pensionat, barnkollo och förläggning för ett ridläger. I dag är den Grinda Wärdshus.'],
    ['1947', 'En ö för alla', 'Stockholms stad tar över Grinda. Ön får uthyrningsstugor och tältplats.'],
    ['2000', 'Naturreservat', 'Grinda skyddas. I dag äger och sköter Skärgårdsstiftelsen ön.'],
  ],
  kallor: [
    ['Skärgårdsstiftelsen', 'https://skargardsstiftelsen.se/aktuellt/vara-hus-grinda/'],
    ['Länsstyrelsen', 'https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/grinda.html'],
    ['Beslutet om reservatet', 'https://geodata.naturvardsverket.se/handlingar/rest/dokument/280826'],
    ['SCB', 'https://www.statistikdatabasen.scb.se/pxweb/sv/ssd/START__MI__MI0812__MI0812A/OarEjBro01/'],
  ],
} as const

/** QR-koden på skylten: https://svalla.se/o/grinda */
export const QR_RUTOR = 33
export const QR = 'M4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM10 4h1v1h-1zM12 4h1v1h-1zM13 4h1v1h-1zM15 4h1v1h-1zM16 4h1v1h-1zM18 4h1v1h-1zM20 4h1v1h-1zM22 4h1v1h-1zM23 4h1v1h-1zM24 4h1v1h-1zM25 4h1v1h-1zM26 4h1v1h-1zM27 4h1v1h-1zM28 4h1v1h-1zM4 5h1v1h-1zM10 5h1v1h-1zM12 5h1v1h-1zM13 5h1v1h-1zM14 5h1v1h-1zM16 5h1v1h-1zM20 5h1v1h-1zM22 5h1v1h-1zM28 5h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM13 6h1v1h-1zM14 6h1v1h-1zM15 6h1v1h-1zM16 6h1v1h-1zM17 6h1v1h-1zM18 6h1v1h-1zM19 6h1v1h-1zM22 6h1v1h-1zM24 6h1v1h-1zM25 6h1v1h-1zM26 6h1v1h-1zM28 6h1v1h-1zM4 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM14 7h1v1h-1zM15 7h1v1h-1zM17 7h1v1h-1zM20 7h1v1h-1zM22 7h1v1h-1zM24 7h1v1h-1zM25 7h1v1h-1zM26 7h1v1h-1zM28 7h1v1h-1zM4 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM8 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM13 8h1v1h-1zM15 8h1v1h-1zM16 8h1v1h-1zM17 8h1v1h-1zM18 8h1v1h-1zM20 8h1v1h-1zM22 8h1v1h-1zM24 8h1v1h-1zM25 8h1v1h-1zM26 8h1v1h-1zM28 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM14 9h1v1h-1zM17 9h1v1h-1zM18 9h1v1h-1zM22 9h1v1h-1zM28 9h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM8 10h1v1h-1zM9 10h1v1h-1zM10 10h1v1h-1zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM23 10h1v1h-1zM24 10h1v1h-1zM25 10h1v1h-1zM26 10h1v1h-1zM27 10h1v1h-1zM28 10h1v1h-1zM13 11h1v1h-1zM14 11h1v1h-1zM17 11h1v1h-1zM19 11h1v1h-1zM4 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM11 12h1v1h-1zM12 12h1v1h-1zM13 12h1v1h-1zM19 12h1v1h-1zM21 12h1v1h-1zM24 12h1v1h-1zM26 12h1v1h-1zM27 12h1v1h-1zM28 12h1v1h-1zM4 13h1v1h-1zM6 13h1v1h-1zM7 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM13 13h1v1h-1zM14 13h1v1h-1zM15 13h1v1h-1zM16 13h1v1h-1zM17 13h1v1h-1zM18 13h1v1h-1zM19 13h1v1h-1zM21 13h1v1h-1zM23 13h1v1h-1zM24 13h1v1h-1zM25 13h1v1h-1zM26 13h1v1h-1zM27 13h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM7 14h1v1h-1zM8 14h1v1h-1zM10 14h1v1h-1zM11 14h1v1h-1zM12 14h1v1h-1zM13 14h1v1h-1zM14 14h1v1h-1zM17 14h1v1h-1zM19 14h1v1h-1zM22 14h1v1h-1zM23 14h1v1h-1zM25 14h1v1h-1zM28 14h1v1h-1zM7 15h1v1h-1zM13 15h1v1h-1zM14 15h1v1h-1zM15 15h1v1h-1zM18 15h1v1h-1zM19 15h1v1h-1zM21 15h1v1h-1zM25 15h1v1h-1zM26 15h1v1h-1zM27 15h1v1h-1zM28 15h1v1h-1zM9 16h1v1h-1zM10 16h1v1h-1zM11 16h1v1h-1zM13 16h1v1h-1zM14 16h1v1h-1zM16 16h1v1h-1zM20 16h1v1h-1zM22 16h1v1h-1zM28 16h1v1h-1zM4 17h1v1h-1zM7 17h1v1h-1zM9 17h1v1h-1zM11 17h1v1h-1zM14 17h1v1h-1zM16 17h1v1h-1zM17 17h1v1h-1zM18 17h1v1h-1zM19 17h1v1h-1zM24 17h1v1h-1zM27 17h1v1h-1zM4 18h1v1h-1zM5 18h1v1h-1zM6 18h1v1h-1zM7 18h1v1h-1zM8 18h1v1h-1zM10 18h1v1h-1zM11 18h1v1h-1zM13 18h1v1h-1zM18 18h1v1h-1zM19 18h1v1h-1zM22 18h1v1h-1zM24 18h1v1h-1zM25 18h1v1h-1zM26 18h1v1h-1zM27 18h1v1h-1zM28 18h1v1h-1zM4 19h1v1h-1zM7 19h1v1h-1zM8 19h1v1h-1zM11 19h1v1h-1zM12 19h1v1h-1zM16 19h1v1h-1zM20 19h1v1h-1zM21 19h1v1h-1zM22 19h1v1h-1zM23 19h1v1h-1zM25 19h1v1h-1zM26 19h1v1h-1zM28 19h1v1h-1zM4 20h1v1h-1zM7 20h1v1h-1zM8 20h1v1h-1zM10 20h1v1h-1zM11 20h1v1h-1zM13 20h1v1h-1zM14 20h1v1h-1zM15 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM19 20h1v1h-1zM20 20h1v1h-1zM21 20h1v1h-1zM22 20h1v1h-1zM23 20h1v1h-1zM24 20h1v1h-1zM26 20h1v1h-1zM27 20h1v1h-1zM12 21h1v1h-1zM13 21h1v1h-1zM14 21h1v1h-1zM18 21h1v1h-1zM20 21h1v1h-1zM24 21h1v1h-1zM26 21h1v1h-1zM27 21h1v1h-1zM4 22h1v1h-1zM5 22h1v1h-1zM6 22h1v1h-1zM7 22h1v1h-1zM8 22h1v1h-1zM9 22h1v1h-1zM10 22h1v1h-1zM12 22h1v1h-1zM13 22h1v1h-1zM15 22h1v1h-1zM16 22h1v1h-1zM18 22h1v1h-1zM20 22h1v1h-1zM22 22h1v1h-1zM24 22h1v1h-1zM28 22h1v1h-1zM4 23h1v1h-1zM10 23h1v1h-1zM12 23h1v1h-1zM13 23h1v1h-1zM17 23h1v1h-1zM18 23h1v1h-1zM19 23h1v1h-1zM20 23h1v1h-1zM24 23h1v1h-1zM4 24h1v1h-1zM6 24h1v1h-1zM7 24h1v1h-1zM8 24h1v1h-1zM10 24h1v1h-1zM12 24h1v1h-1zM14 24h1v1h-1zM16 24h1v1h-1zM18 24h1v1h-1zM19 24h1v1h-1zM20 24h1v1h-1zM21 24h1v1h-1zM22 24h1v1h-1zM23 24h1v1h-1zM24 24h1v1h-1zM4 25h1v1h-1zM6 25h1v1h-1zM7 25h1v1h-1zM8 25h1v1h-1zM10 25h1v1h-1zM12 25h1v1h-1zM13 25h1v1h-1zM15 25h1v1h-1zM17 25h1v1h-1zM18 25h1v1h-1zM20 25h1v1h-1zM21 25h1v1h-1zM22 25h1v1h-1zM27 25h1v1h-1zM28 25h1v1h-1zM4 26h1v1h-1zM6 26h1v1h-1zM7 26h1v1h-1zM8 26h1v1h-1zM10 26h1v1h-1zM15 26h1v1h-1zM16 26h1v1h-1zM18 26h1v1h-1zM20 26h1v1h-1zM21 26h1v1h-1zM24 26h1v1h-1zM25 26h1v1h-1zM26 26h1v1h-1zM27 26h1v1h-1zM28 26h1v1h-1zM4 27h1v1h-1zM10 27h1v1h-1zM13 27h1v1h-1zM18 27h1v1h-1zM23 27h1v1h-1zM24 27h1v1h-1zM26 27h1v1h-1zM27 27h1v1h-1zM28 27h1v1h-1zM4 28h1v1h-1zM5 28h1v1h-1zM6 28h1v1h-1zM7 28h1v1h-1zM8 28h1v1h-1zM9 28h1v1h-1zM10 28h1v1h-1zM12 28h1v1h-1zM16 28h1v1h-1zM20 28h1v1h-1zM21 28h1v1h-1zM22 28h1v1h-1zM25 28h1v1h-1zM28 28h1v1h-1z'
