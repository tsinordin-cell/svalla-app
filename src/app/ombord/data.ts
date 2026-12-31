/**
 * Thorkel ombord, linjen Strömkajen till Vaxholm (förslag 2026-12-29).
 *
 * Texterna är godkända av Max. Ändra dem inte utan honom.
 * {sida} byts mot "Till höger" eller "Till vänster" efter färdriktningen.
 * `sida` gäller på väg ut mot Vaxholm. `km` är var på linjen platsen ligger närmast.
 */
import { FLER } from './fler'
import { dela } from './dela'
import { VAXHOLM_DE } from './vaxholmde'
import { VAXHOLM_BARN } from './vaxholmbarn'

export type Sprak = 'sv' | 'en' | 'de'
export const SPRAK: Array<[Sprak, string]> = [['sv', 'Svenska'], ['en', 'English'], ['de', 'Deutsch']]
/** Text på flera språk. Tyska får saknas tills den är inspelad, testet säger till då. */
export type Ord<T = string> = { sv: T; en: T; de?: T }
export type Riktning = 'ut' | 'hem'
/** Turens längd i minuter på väg ut. 55 och 80: Vaxholm. 60 och 65: Sandhamn. 35 och 51: Vrångö. */
export type Tur = '55' | '80' | '60' | '65' | '35' | '51'
export type Foto = { url: string; kalla: string; fotograf: string; licens: string }
export type Klipp = {
  id: string
  namn: Ord
  lat?: number
  lng?: number
  km?: number
  /** På vägen hem, när historien kommer på ett annat ställe än på väg ut. */
  kmHem?: number
  /** Åt det här hållet säger han "snett bakom oss". Då ska ön ligga där och inte tvärs. */
  bakom?: Riktning
  sida?: 'h' | 'v'
  /** Åt de här hållen säger han inte åt vilken sida man ska titta. Då visas ingen pil. */
  utanPek?: Riktning[]
  /** Öns sida på svalla.se. */
  o?: string
  foto?: Foto
  sv: string[]
  en: string[]
  svhem?: string[]
  enhem?: string[]
  de?: string[]
  dehem?: string[]
  /** Visas som en prick när kartan är långt ute, så att figurerna inte trängs. */
  liten?: boolean
  /** Hör hemma i närheten av den här ön, fast den inte pekar på något. */
  nara?: string
  /** Mellansnack som säger att han är kvar. Det används först i en lång lucka. */
  kvar?: boolean
}

const FORSTA: Klipp[] = [
  {
    id: "hej",
    namn: { sv: "Välkommen ombord", en: "Welcome aboard", de: 'Willkommen an Bord' },
    sv: [
      "Hej och hjärtligt välkommen ombord! Thorkel heter jag.",
      "Jag säger till när det finns något att titta på. Däremellan är jag tyst, så att du får njuta och speja ut över vackra Stockholm i lugn och ro.",
    ],
    en: [
      "Hej, and welcome aboard! I am Thorkel.",
      "I talk when there is something to look at. In between I am quiet, so you can enjoy beautiful Stockholm in peace.",
    ],
  },
  {
    id: "kastell",
    namn: { sv: "Kastellholmen", en: "Kastellholmen", de: 'Kastellholmen' },
    lat: 59.32244, lng: 18.08739, km: 1.18, sida: "v",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Kastellet_citadel_on_Kastellholmen_in_Stockholm%2C_Sweden.jpg/1280px-Kastellet_citadel_on_Kastellholmen_in_Stockholm%2C_Sweden.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Kastellet_citadel_on_Kastellholmen_in_Stockholm%2C_Sweden.jpg", fotograf: "OleNeitzel", licens: "CC BY 4.0" },
    sv: [
      "Ser du det röda slottet där {sidan}, med flaggan på tornet? Det är Kastellholmen.",
      "Örlogsflaggan har hissats där sedan sextonhundrasextiotalet. Fast 1990 flyttade flottan därifrån, och då halade man den för gott.",
      "Trodde man. Folk protesterade så mycket att den snart var uppe igen.",
      "Det gamla kastellet, det som stod där innan, flög i luften 1845. De höll på med ett experiment med ammunition, och det gick ju inte så bra.",
    ],
    en: [
      "You see the red castle there {sidan}, with the flag on the tower? That is Kastellholmen.",
      "They have raised the navy flag there since the sixteen sixties. In 1990 the navy left, and the flag came down for good.",
      "They thought. People were so upset that it was soon up again.",
      "The old castle, the one that stood there before, blew up in 1845. They did an experiment with ammunition. It did not go so well.",
    ],
  },
  {
    id: "beck",
    namn: { sv: "Beckholmen", en: "Beckholmen", de: 'Beckholmen' },
    lat: 59.32079, lng: 18.10316, km: 2.15, sida: "v",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/Beckholmen_September_2013_10.jpg/1280px-Beckholmen_September_2013_10.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Beckholmen_September_2013_10.jpg", fotograf: "Arild Vågen", licens: "CC BY-SA 3.0" },
    sv: [
      "Varvet {sidan}, med dockorna, det är Beckholmen.",
      "Hade du åkt förbi här för tvåhundra år sen hade du fått hålla för näsan.",
      "Där kokade de nämligen beck, och lagrade tjära. Det stank och det brann lätt, så det fick ligga en bit från stan.",
      "Men tjäran blev känd utomlands. Där kallade de den Stockholm Tar.",
    ],
    en: [
      "The shipyard {sidan}, with the docks, is Beckholmen.",
      "Two hundred years ago you would have to hold your nose here.",
      "They boiled pitch, you see, and stored tar. It smelled terrible and it caught fire easily, so they kept it a bit outside town.",
      "But the tar became famous abroad. They called it Stockholm Tar.",
    ],
  },
  {
    id: "kvarn",
    namn: { sv: "Kvarnholmen", en: "Kvarnholmen", de: 'Kvarnholmen' },
    lat: 59.31684, lng: 18.14075, km: 4.27, sida: "h",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Kvarnholmen_%2C_Nacka_%28_1090816%29.jpg/1280px-Kvarnholmen_%2C_Nacka_%28_1090816%29.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Kvarnholmen_%2C_Nacka_%28_1090816%29.jpg", fotograf: "Matti Blume", licens: "CC BY-SA 4.0" },
    sv: [
      "Nu kommer Kvarnholmen {sidan}, med den stora kvarnen Tre Kronor.",
      "Det är en morgon i juli, 1901. På andra sidan ön ligger ett amerikanskt skepp. Hon har precis kommit fram, med 1 600 fat olja.",
      "Två tulltjänstemän står på däck och pratar. Och så smäller det.",
      "De flyger flera meter upp i luften, landar på däcket och hinner hoppa av. Nästan oskadda!",
      "Tio människor är kvar där under. Ingen av dem kommer upp.",
      "Och vraket ligger kvar, precis där bakom.",
    ],
    en: [
      "Now comes Kvarnholmen {sidan}, with the big mill, Three Crowns.",
      "It is a morning in July, 1901. On the other side of the island there is an American ship. She has just arrived, with 1,600 barrels of oil.",
      "Two customs men stand on deck and talk. And then it explodes.",
      "They fly several metres up in the air, land on the deck and manage to jump off. Almost unhurt!",
      "Ten people are still down below. None of them come up.",
      "And the wreck is still there, just behind.",
    ],
  },
  {
    id: "fjader",
    namn: { sv: "Fjäderholmarna", en: "Fjäderholmarna", de: 'Fjäderholmarna' },
    lat: 59.3279, lng: 18.17851, km: 6.76, sida: "v",
    o: "fjaderholmarna",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Fj%C3%A4derholmarna_12.JPG/1280px-Fj%C3%A4derholmarna_12.JPG", kalla: "https://commons.wikimedia.org/wiki/File:Fj%C3%A4derholmarna_12.JPG", fotograf: "Bengt Oberger", licens: "CC BY-SA 4.0" },
    sv: [
      "De röda trähusen {sidan}, det är Fjäderholmarna.",
      "I slutet av artonhundrasjuttiotalet var det monopol på brännvin i Stockholm. Men så fanns det en brännvinstillverkare som hette L O Smith, och han kom på att ön låg utanför stadens gräns.",
      "Så han sålde billig sprit där i stället. Och bjöd på båtresan!",
      "Folk åkte alltså samma väg som du, gratis, för att köpa brännvin.",
      "Nittonhundrafyrtio blev det förbjudet att gå i land. Men nu går det bra igen. På sommaren är det bara att kliva av.",
    ],
    en: [
      "The red wooden houses {sidan}, that is Fjäderholmarna.",
      "In the late eighteen seventies only one company could sell liquor in Stockholm. But a man called L O Smith found out that this island was outside the city border.",
      "So he sold cheap liquor there instead. And the boat trip was free!",
      "So people went the same way as you, for free, to buy schnapps.",
      "In nineteen forty it was forbidden to go ashore. But now it is fine. In summer you just step off.",
    ],
  },
  {
    id: "hoggarn",
    namn: { sv: "Stora Höggarn", en: "Stora Höggarn", de: 'Stora Höggarn' },
    lat: 59.36941, lng: 18.28753, km: 15.22, sida: "h",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Stora_H%C3%B6ggarn_June_2025_02.jpg/1280px-Stora_H%C3%B6ggarn_June_2025_02.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Stora_H%C3%B6ggarn_June_2025_02.jpg", fotograf: "ArildV", licens: "CC BY-SA 4.0" },
    sv: [
      "De stora runda cisternerna {sidan}, det är Stora Höggarn. Några av dem var Sveriges största på sin tid.",
      "På sextonhundratalet låg det en krog på ön, för dem som seglade in mot Stockholm. Sen köpte en grosshandlare den, 1903, och så blev det olja i stället.",
      "Och folk bodde där! Ett sextiotal personer. De hade till och med en egen skola.",
      "Men ingen utifrån fick komma dit. Inte förrän 1992.",
    ],
    en: [
      "The big round tanks {sidan}, that is Stora Höggarn. Some of them were the biggest in Sweden in their time.",
      "In the sixteen hundreds there was an inn on the island, for people sailing in to Stockholm. Then a merchant bought it, in 1903, and after that it was oil.",
      "And people lived there! Around sixty of them. They even had their own school.",
      "But nobody from outside could go there. Not until 1992.",
    ],
  },
  {
    id: "tynningo",
    namn: { sv: "Tynningö", en: "Tynningö", de: 'Tynningö' },
    lat: 59.38537, lng: 18.34898, km: 19.3, sida: "h",
    o: "tynningo",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/03/Tynning%C3%B6_September_2013.jpg/1280px-Tynning%C3%B6_September_2013.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Tynning%C3%B6_September_2013.jpg", fotograf: "Arild Vågen", licens: "CC BY-SA 3.0" },
    sv: [
      "Den skogiga ön {sidan} är Tynningö. Titta efter de gamla sommarvillorna på klipporna.",
      "En snickarmästare köpte udden Höganäs, 1874, och började sälja tomter.",
      "Men det var först när båten började gå hit, tre år senare, som det tog fart. En båt till sommarstugan, det gör susen.",
      "Som mest hade ön ett tjugotal bryggor.",
    ],
    en: [
      "The island with all the forest {sidan} is Tynningö. Look for the old summer houses on the rocks.",
      "A master carpenter bought a piece of it in 1874, and started to sell land.",
      "But it was not until the boat came, three years later, that it really started. A boat to the summer house, that does the trick.",
      "At one time the island had around twenty jetties.",
    ],
  },
  {
    id: "vaxholm",
    namn: { sv: "Vaxholms kastell", en: "Vaxholm Fortress", de: 'Festung Vaxholm' },
    lat: 59.40398, lng: 18.35931, km: 21.18, sida: "h",
    o: "vaxholm",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Vaxholms_kastell_September_2013.jpg/1280px-Vaxholms_kastell_September_2013.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Vaxholms_kastell_September_2013.jpg", fotograf: "Arild Vågen", licens: "CC BY-SA 3.0" },
    sv: [
      "Och där, rakt fram, på en egen liten ö. Där har du Vaxholms kastell.",
      "Gustav Vasa lät bygga en fästning här, för att skydda Stockholm. Sen försökte danskarna ta sig förbi, 1612, och ryssarna, 1719. Det gick inte för någon av dem.",
      "Det kastell du ser nu tog trettio år att bygga. Murarna är över två meter tjocka, och det fick 156 kanoner.",
      "Och när det äntligen var klart, då var det omodernt.",
    ],
    en: [
      "And there, straight ahead, on its own little island. There you have Vaxholm Fortress.",
      "King Gustav Vasa built a fortress here, to protect Stockholm. Then the Danes tried to get past, in 1612, and the Russians, in 1719. None of them made it.",
      "The one you see now took thirty years to build. The walls are more than two metres thick, and it got 156 cannons.",
      "And when it was finally ready, it was already old.",
    ],
    svhem: [
      "Stenborgen {sidan}, på en egen liten ö. Det är Vaxholms kastell.",
      "Gustav Vasa lät bygga en fästning här, för att skydda Stockholm. Sen försökte danskarna ta sig förbi, 1612, och ryssarna, 1719. Det gick inte för någon av dem.",
      "Det kastell du ser nu tog trettio år att bygga. Murarna är över två meter tjocka, och det fick 156 kanoner.",
      "Och när det äntligen var klart, då var det omodernt.",
    ],
    enhem: [
      "The stone fortress {sidan}, on its own little island. That is Vaxholm Fortress.",
      "King Gustav Vasa built a fortress here, to protect Stockholm. Then the Danes tried to get past, in 1612, and the Russians, in 1719. None of them made it.",
      "The one you see now took thirty years to build. The walls are more than two metres thick, and it got 156 cannons.",
      "And when it was finally ready, it was already old.",
    ],
  },
]

/** Hela turen i ordning från Strömkajen. Hälsningen och gåtan har ingen plats och kommer först. */
export const KLIPP: Klipp[] = [...FORSTA, ...FLER].sort((a, b) => (a.km ?? 0) - (b.km ?? 0))
  .map(k => ({ ...k, de: VAXHOLM_DE[k.id]?.ut.text, dehem: VAXHOLM_DE[k.id]?.hem.text }))

/**
 * Det man ser från båten, så att man vet vilken ö Thorkel menar.
 * KÄLLA: fotona i KLIPP. Kastellholmen även sfv.se ("det större tornet", "örlogsflaggan har hissats här"),
 * Stora Höggarn även Lidingö stads kulturmiljöprogram ("Cisternparkerna dominerar hela nordöstra och norra delen av ön"),
 * Vaxholms kastell även destinationvaxholm.se ("30,000 granite blocks"). Läst 2026-12-30.
 * De nya platserna: fotona i FLER, som är tagna från vattnet eller från andra stranden.
 */
export const KANNETECKEN: Record<string, Ord> = {
  kastell: { sv: 'Det röda slottet med torn och flagga', en: 'The red castle with a tower and a flag', de: 'Das rote Schloss mit Turm und Flagge' },
  beck: { sv: 'Varvet med dockorna, intill Djurgården', en: 'The shipyard with the docks, next to Djurgården', de: 'Die Werft mit den Docks, neben Djurgården' },
  kvarn: { sv: 'Det stora röda tegelhuset vid vattnet', en: 'The big red brick building by the water', de: 'Das große rote Backsteinhaus am Wasser' },
  fjader: { sv: 'De röda trähusen vid hamnen', en: 'The red wooden houses by the harbour', de: 'Die roten Holzhäuser am Hafen' },
  hoggarn: { sv: 'De stora runda cisternerna vid vattnet', en: 'The big round tanks by the water', de: 'Die großen runden Tanks am Wasser' },
  tynningo: { sv: 'Skog, och sommarvillor längs stranden', en: 'Forest, and summer villas along the shore', de: 'Wald, und Sommervillen am Ufer' },
  vaxholm: { sv: 'Den grå stenborgen på en egen liten ö', en: 'The grey stone fortress on its own little island', de: 'Die graue Steinfestung auf einer eigenen kleinen Insel' },
  waldemar: { sv: 'Det ljusa slottet med kvarnen bredvid', en: 'The pale mansion with the windmill beside it', de: 'Das helle Schloss mit der Windmühle daneben' },
  finnboda: { sv: 'Bostadshusen vid vattnet, under berget', en: 'The apartment buildings by the water, below the hill', de: 'Die Wohnhäuser am Wasser, unter dem Berg' },
  blockhus: { sv: 'Det gula huset med rött tak, precis vid vattnet', en: 'The yellow house with a red roof, right by the water', de: 'Das gelbe Haus mit rotem Dach, direkt am Wasser' },
  milles: { sv: 'Den höga bågen med en figur på toppen', en: 'The tall arc with a figure at the top', de: 'Der hohe Bogen mit einer Figur an der Spitze' },
  hasselud: { sv: 'Det långa mörka huset högst upp i skogen', en: 'The long dark building high up in the forest', de: 'Das lange dunkle Haus oben im Wald' },
  gashaga: { sv: 'De ljusa husen precis vid vattnet', en: 'The pale buildings right by the water', de: 'Die hellen Häuser direkt am Wasser' },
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
export const TIDER: Record<'55' | '80', Array<[number, number]>> = {
  '55': [[0, 0], [5.21, 15], [11.12, 27], [12.0, 32], [21.18, 55]],
  '80': [[0, 0], [11.12, 38], [12.0, 43], [19.45, 70], [21.18, 80]],
}

/** När varje historia börjar, i minuter från avgång. Uträknat så att de inte krockar med bryggorna. */
export const PLAN: Record<Riktning, Record<'55' | '80', Array<[string, number]>>> = {
  ut: {
    '55': [['hej', 0.3], ['gata', 1.3], ['kastell', 3.11], ['beck', 5.94], ['waldemar', 7.6], ['finnboda', 9.4], ['kvarn', 11.92], ['blockhus', 14.12], ['milles', 15.03], ['fjader', 17.79], ['oar', 21], ['hasselud', 26.6], ['semafor', 29.3], ['gashaga', 32.02], ['stromming', 36.3], ['hoggarn', 39.75], ['orn', 41.8], ['hallander', 44], ['bad', 47.3], ['tynningo', 50.05], ['vaxholm', 53.01], ['svar', 53.85]],
    '80': [['hej', 0.3], ['gata', 1.3], ['kastell', 3.74], ['beck', 7.09], ['waldemar', 9], ['finnboda', 11.1], ['kvarn', 14.22], ['blockhus', 16.75], ['milles', 18.03], ['fjader', 22.74], ['oar', 29.5], ['hasselud', 37.5], ['semafor', 40.2], ['gashaga', 43.02], ['stromming', 49], ['hoggarn', 54.36], ['orn', 57.6], ['hallander', 61.6], ['tynningo', 68.85], ['bad', 73.4], ['vaxholm', 78.01], ['svar', 78.85]],
  },
  hem: {
    '55': [['hej', 0.3], ['vaxholm', 0.9], ['gata', 2.4], ['tynningo', 4.47], ['bad', 6.9], ['hallander', 9.2], ['orn', 12.4], ['hoggarn', 14.62], ['stromming', 18.2], ['gashaga', 22.58], ['semafor', 24.4], ['hasselud', 28.02], ['oar', 31.2], ['fjader', 36.55], ['milles', 39.4], ['blockhus', 40.2], ['kvarn', 42.32], ['finnboda', 44.7], ['waldemar', 46.5], ['beck', 48.55], ['kastell', 51.31], ['svar', 53.1]],
    '80': [['hej', 0.3], ['vaxholm', 0.9], ['gata', 2.4], ['bad', 6.3], ['tynningo', 10.75], ['hallander', 15.6], ['orn', 20.6], ['hoggarn', 25.01], ['stromming', 30.4], ['gashaga', 36.45], ['semafor', 38.4], ['hasselud', 42.02], ['oar', 48.6], ['fjader', 56.53], ['milles', 61.3], ['blockhus', 62.5], ['kvarn', 65.03], ['finnboda', 67.9], ['waldemar', 70], ['beck', 72.39], ['kastell', 75.68], ['svar', 77.7]],
  },
}

/**
 * Thorkels inspelade röst, klippt per historia och färdriktning (2026-12-30).
 * Nyckel: "<språk>-<klipp>-<riktning>". `tider` är när varje mening börjar, i sekunder.
 * Barnspårets klipp har förledet "barn-". Saknas en nyckel läser telefonens egen röst.
 */
export const LJUDFILER: Record<string, { src: string; tider: number[]; sek: number }> = {
  'sv-hej-ut': { src: '/ombord/sv/hej-ut.mp3', tider: [0.05, 3, 4.38, 6.81], sek: 12.9 },
  'sv-hej-hem': { src: '/ombord/sv/hej-ut.mp3', tider: [0.05, 3, 4.38, 6.81], sek: 12.9 },
  'sv-gata-ut': { src: '/ombord/sv/gata-ut.mp3', tider: [0.05, 4.28, 10.48, 13.23, 16.08], sek: 18.0 },
  'sv-gata-hem': { src: '/ombord/sv/gata-ut.mp3', tider: [0.05, 4.28, 10.48, 13.23, 16.08], sek: 18.0 },
  'sv-kastell-ut': { src: '/ombord/sv/kastell-ut.mp3', tider: [0.05, 3.87, 5.54, 9.34, 14.65, 15.59, 18.98, 24], sek: 28.2 },
  'sv-kastell-hem': { src: '/ombord/sv/kastell-hem.mp3', tider: [0.05, 3.58, 5.19, 8.99, 14.3, 15.25, 18.63, 23.65], sek: 27.8 },
  'sv-beck-ut': { src: '/ombord/sv/beck-ut.mp3', tider: [0.05, 3.58, 7.92, 11.68, 15.74, 18.2], sek: 20.6 },
  'sv-beck-hem': { src: '/ombord/sv/beck-hem.mp3', tider: [0.05, 3.42, 7.76, 11.52, 15.58, 18.04], sek: 20.5 },
  'sv-waldemar-ut': { src: '/ombord/sv/waldemar-ut.mp3', tider: [0.05, 2.17, 4.72, 8.72, 10.7, 11.82, 13.49, 17.42], sek: 19.0 },
  'sv-waldemar-hem': { src: '/ombord/sv/waldemar-hem.mp3', tider: [0.05, 2, 4.54, 8.54, 10.52, 11.64, 13.31, 17.24], sek: 18.8 },
  'sv-finnboda-ut': { src: '/ombord/sv/finnboda-ut.mp3', tider: [0.05, 3.64, 9.28, 13.04], sek: 14.9 },
  'sv-finnboda-hem': { src: '/ombord/sv/finnboda-hem.mp3', tider: [0.05, 3.71, 9.35, 13.12], sek: 15.0 },
  'sv-kvarn-ut': { src: '/ombord/sv/kvarn-ut.mp3', tider: [0.05, 4.22, 7.6, 10.63, 14.95, 18.05, 19.81, 24.76, 26.58, 28.97, 30.71], sek: 33.7 },
  'sv-kvarn-hem': { src: '/ombord/sv/kvarn-hem.mp3', tider: [0.05, 4.31, 7.69, 10.72, 15.04, 18.14, 19.9, 24.85, 26.67, 29.06, 30.8], sek: 33.8 },
  'sv-blockhus-ut': { src: '/ombord/sv/blockhus-ut.mp3', tider: [0.05, 4.03, 7.58, 14.25, 18.05], sek: 20.0 },
  'sv-blockhus-hem': { src: '/ombord/sv/blockhus-hem.mp3', tider: [0.05, 4.02, 7.61, 14.28, 18.08], sek: 20.0 },
  'sv-milles-ut': { src: '/ombord/sv/milles-ut.mp3', tider: [0.05, 3.35, 5.15, 8.59, 14.98, 18.95], sek: 22.9 },
  'sv-milles-hem': { src: '/ombord/sv/milles-hem.mp3', tider: [0.05, 3.49, 5.31, 8.74, 15.14, 19.11], sek: 23.1 },
  'sv-fjader-ut': { src: '/ombord/sv/fjader-ut.mp3', tider: [0.05, 3.67, 8.33, 16.43, 19.15, 21.1, 25.98, 29.05, 30.53], sek: 32.3 },
  'sv-fjader-hem': { src: '/ombord/sv/fjader-hem.mp3', tider: [0.05, 3.58, 8.23, 16.34, 19.06, 21.01, 25.89, 28.96, 30.44], sek: 32.2 },
  'sv-oar-ut': { src: '/ombord/sv/oar-ut.mp3', tider: [0.05, 2.98, 7.31], sek: 11.0 },
  'sv-oar-hem': { src: '/ombord/sv/oar-ut.mp3', tider: [0.05, 2.98, 7.31], sek: 11.0 },
  'sv-hasselud-ut': { src: '/ombord/sv/hasselud-ut.mp3', tider: [0.05, 2.01, 5.42, 7.93, 12.96, 15.66], sek: 17.1 },
  'sv-hasselud-hem': { src: '/ombord/sv/hasselud-hem.mp3', tider: [0.05, 2.06, 5.49, 7.99, 13.03, 15.73], sek: 17.2 },
  'sv-semafor-ut': { src: '/ombord/sv/semafor-ut.mp3', tider: [0.05, 3.48, 5.17, 7.73, 11.35], sek: 14.2 },
  'sv-semafor-hem': { src: '/ombord/sv/semafor-ut.mp3', tider: [0.05, 3.48, 5.17, 7.73, 11.35], sek: 14.2 },
  'sv-gashaga-ut': { src: '/ombord/sv/gashaga-ut.mp3', tider: [0.05, 3.72, 7.41, 11.28, 15.96], sek: 17.4 },
  'sv-gashaga-hem': { src: '/ombord/sv/gashaga-hem.mp3', tider: [0.05, 3.45, 7.14, 11.01, 15.69], sek: 17.1 },
  'sv-stromming-ut': { src: '/ombord/sv/stromming-ut.mp3', tider: [0.05, 4.1, 7.29, 12.31, 16.55], sek: 19.5 },
  'sv-stromming-hem': { src: '/ombord/sv/stromming-ut.mp3', tider: [0.05, 4.1, 7.29, 12.31, 16.55], sek: 19.5 },
  'sv-hoggarn-ut': { src: '/ombord/sv/hoggarn-ut.mp3', tider: [0.05, 4.25, 7.1, 12.28, 17.65, 19.36, 21.31, 23.54, 26.2], sek: 28.2 },
  'sv-hoggarn-hem': { src: '/ombord/sv/hoggarn-hem.mp3', tider: [0.05, 4.37, 7.21, 12.38, 17.76, 19.46, 21.41, 23.65, 26.31], sek: 28.3 },
  'sv-orn-ut': { src: '/ombord/sv/orn-ut.mp3', tider: [0.05, 1.43, 5.88, 8.8], sek: 9.7 },
  'sv-orn-hem': { src: '/ombord/sv/orn-ut.mp3', tider: [0.05, 1.43, 5.88, 8.8], sek: 9.7 },
  'sv-hallander-ut': { src: '/ombord/sv/hallander-ut.mp3', tider: [0.05, 4.77, 6.33, 11.88, 16.94, 19.38, 25.39, 27.97, 32.48, 34.56, 36.12, 37.46, 39.12, 43.13, 45.19, 46.76], sek: 48.2 },
  'sv-hallander-hem': { src: '/ombord/sv/hallander-ut.mp3', tider: [0.05, 4.77, 6.33, 11.88, 16.94, 19.38, 25.39, 27.97, 32.48, 34.56, 36.12, 37.46, 39.12, 43.13, 45.19, 46.76], sek: 48.2 },
  'sv-bad-ut': { src: '/ombord/sv/bad-ut.mp3', tider: [0.05, 5.43, 9.65, 15.78, 17.44], sek: 18.5 },
  'sv-bad-hem': { src: '/ombord/sv/bad-ut.mp3', tider: [0.05, 5.43, 9.65, 15.78, 17.44], sek: 18.5 },
  'sv-tynningo-ut': { src: '/ombord/sv/tynningo-ut.mp3', tider: [0.05, 2.78, 5.63, 11.58, 16.66, 19.96], sek: 22.6 },
  'sv-tynningo-hem': { src: '/ombord/sv/tynningo-hem.mp3', tider: [0.05, 4.19, 7.08, 13.03, 18.11, 21.41], sek: 24.1 },
  'sv-vaxholm-ut': { src: '/ombord/sv/vaxholm-ut.mp3', tider: [0.05, 3.22, 5.33, 9.19, 14.76, 16.87, 20.1, 25.38], sek: 28.6 },
  'sv-vaxholm-hem': { src: '/ombord/sv/vaxholm-hem.mp3', tider: [0.05, 2.91, 4.81, 8.67, 14.25, 16.35, 19.58, 24.86], sek: 28.1 },
  // Den äldre inspelningen säger åt vilken sida kastellet ligger. Den används bara i egen båt.
  'sv-vaxholmegen-hem': { src: '/ombord/sv/vaxholm-hem.mp3', tider: [0.05, 2.91, 4.81, 8.67, 14.25, 16.35, 19.58, 24.86], sek: 28.1 },
  'sv-svar-ut': { src: '/ombord/sv/svar-ut.mp3', tider: [0.05, 1.38, 3.2, 5.29, 7.17, 13.51, 18.9, 21.9, 25.09, 28.7, 30.24, 33.19, 35.91, 38.25, 39.61], sek: 41.2 },
  'sv-svar-hem': { src: '/ombord/sv/svar-hem.mp3', tider: [0.05, 1.38, 3.2, 5.29, 7.17, 13.51, 18.9, 21.9, 25.09, 28.7, 30.24, 33.19, 35.91, 38.25, 39.61], sek: 41.1 },
  'sv-blockhusegen-ut': { src: '/ombord/sv/blockhusegen-ut.mp3', tider: [0.05, 4.03, 7.58], sek: 14.0 },
  'sv-blockhusegen-hem': { src: '/ombord/sv/blockhusegen-hem.mp3', tider: [0.05, 4.02, 7.61], sek: 14.0 },
  'sv-grinda': { src: '/ombord/sv/grinda.mp3', tider: [0.05, 0.7, 2.35, 3.58, 6.9, 10.8, 15.65, 18.41, 23.76, 26.79, 32.57, 34.89, 37.23, 40.98, 43.25, 48.17, 50.21], sek: 51.4 },
  'en-hej-ut': { src: '/ombord/en/hej-ut.mp3', tider: [0.05, 2.13, 3.47, 5.78], sek: 10.4 },
  'en-hej-hem': { src: '/ombord/en/hej-ut.mp3', tider: [0.05, 2.13, 3.47, 5.78], sek: 10.4 },
  'en-gata-ut': { src: '/ombord/en/gata-ut.mp3', tider: [0.05, 2.91, 8.55, 11.18, 14.09], sek: 15.8 },
  'en-gata-hem': { src: '/ombord/en/gata-ut.mp3', tider: [0.05, 2.91, 8.55, 11.18, 14.09], sek: 15.8 },
  'en-kastell-ut': { src: '/ombord/en/kastell-ut.mp3', tider: [0.05, 3.66, 5.56, 9.14, 13.14, 14.08, 17.17, 22.06, 24.15], sek: 25.5 },
  'en-kastell-hem': { src: '/ombord/en/kastell-hem.mp3', tider: [0.05, 3.53, 5.29, 8.87, 12.87, 13.82, 16.9, 21.79, 23.88], sek: 25.3 },
  'en-beck-ut': { src: '/ombord/en/beck-ut.mp3', tider: [0.05, 3.57, 6.87, 9.81, 14.62, 16.88], sek: 18.6 },
  'en-beck-hem': { src: '/ombord/en/beck-hem.mp3', tider: [0.05, 3.45, 6.75, 9.69, 14.5, 16.76], sek: 18.5 },
  'en-waldemar-ut': { src: '/ombord/en/waldemar-ut.mp3', tider: [0.05, 2.32, 5.21, 9.1, 10.98, 11.95, 13.83, 17.6], sek: 19.1 },
  'en-waldemar-hem': { src: '/ombord/en/waldemar-hem.mp3', tider: [0.05, 2.26, 5.16, 9.05, 10.93, 11.9, 13.78, 17.54], sek: 19.0 },
  'en-finnboda-ut': { src: '/ombord/en/finnboda-ut.mp3', tider: [0.05, 4.24, 9.37, 12.6], sek: 13.3 },
  'en-finnboda-hem': { src: '/ombord/en/finnboda-hem.mp3', tider: [0.05, 3.9, 9.03, 12.26], sek: 12.9 },
  'en-kvarn-ut': { src: '/ombord/en/kvarn-ut.mp3', tider: [0.05, 4.74, 7.9, 10.83, 14.56, 17.42, 19.56, 23.91, 25.57, 27.68, 29.08], sek: 31.5 },
  'en-kvarn-hem': { src: '/ombord/en/kvarn-hem.mp3', tider: [0.05, 4.88, 8.05, 10.98, 14.7, 17.56, 19.7, 24.05, 25.71, 27.82, 29.22], sek: 31.7 },
  'en-blockhus-ut': { src: '/ombord/en/blockhus-ut.mp3', tider: [0.05, 3.87, 7.35, 13.48, 16.72], sek: 18.5 },
  'en-blockhus-hem': { src: '/ombord/en/blockhus-hem.mp3', tider: [0.05, 3.83, 7.34, 13.47, 16.71], sek: 18.5 },
  'en-milles-ut': { src: '/ombord/en/milles-ut.mp3', tider: [0.05, 2.79, 4.16, 6.93, 12.9, 16.24], sek: 20.1 },
  'en-milles-hem': { src: '/ombord/en/milles-hem.mp3', tider: [0.05, 3.1, 4.3, 7.06, 13.04, 16.38], sek: 20.3 },
  'en-fjader-ut': { src: '/ombord/en/fjader-ut.mp3', tider: [0.05, 3.97, 8.36, 13.9, 16.45, 18.6, 22.9, 25.85, 27.04], sek: 28.7 },
  'en-fjader-hem': { src: '/ombord/en/fjader-hem.mp3', tider: [0.05, 3.88, 8.28, 13.81, 16.36, 18.51, 22.81, 25.76, 26.95], sek: 28.7 },
  'en-oar-ut': { src: '/ombord/en/oar-ut.mp3', tider: [0.05, 3.7, 8.56], sek: 11.7 },
  'en-oar-hem': { src: '/ombord/en/oar-ut.mp3', tider: [0.05, 3.7, 8.56], sek: 11.7 },
  'en-hasselud-ut': { src: '/ombord/en/hasselud-ut.mp3', tider: [0.05, 2.09, 5.38, 7.46, 12.82, 15.84], sek: 17.6 },
  'en-hasselud-hem': { src: '/ombord/en/hasselud-hem.mp3', tider: [0.05, 2.04, 5.3, 7.38, 12.74, 15.76], sek: 17.5 },
  'en-semafor-ut': { src: '/ombord/en/semafor-ut.mp3', tider: [0.05, 3.48, 5.51, 8.25, 10.9], sek: 14.1 },
  'en-semafor-hem': { src: '/ombord/en/semafor-ut.mp3', tider: [0.05, 3.48, 5.51, 8.25, 10.9], sek: 14.1 },
  'en-gashaga-ut': { src: '/ombord/en/gashaga-ut.mp3', tider: [0.05, 3.76, 6.8, 10.05, 14.44], sek: 15.8 },
  'en-gashaga-hem': { src: '/ombord/en/gashaga-hem.mp3', tider: [0.05, 3.69, 6.73, 9.98, 14.37], sek: 15.7 },
  'en-stromming-ut': { src: '/ombord/en/stromming-ut.mp3', tider: [0.05, 4, 7.01, 11.21, 13.09, 16.98], sek: 19.9 },
  'en-stromming-hem': { src: '/ombord/en/stromming-ut.mp3', tider: [0.05, 4, 7.01, 11.21, 13.09, 16.98], sek: 19.9 },
  'en-hoggarn-ut': { src: '/ombord/en/hoggarn-ut.mp3', tider: [0.05, 4.25, 7.52, 12.72, 17.66, 19.17, 20.65, 22.57, 25.21], sek: 27.1 },
  'en-hoggarn-hem': { src: '/ombord/en/hoggarn-hem.mp3', tider: [0.05, 3.76, 7.07, 12.28, 17.21, 18.73, 20.21, 22.12, 24.76], sek: 26.6 },
  'en-orn-ut': { src: '/ombord/en/orn-ut.mp3', tider: [0.05, 1.57, 6.6, 8.44, 10.62], sek: 11.6 },
  'en-orn-hem': { src: '/ombord/en/orn-ut.mp3', tider: [0.05, 1.57, 6.6, 8.44, 10.62], sek: 11.6 },
  'en-hallander-ut': { src: '/ombord/en/hallander-ut.mp3', tider: [0.05, 3.95, 5.78, 11.71, 15.86, 18.46, 23.86, 26.15, 30.22, 32.44, 33.7, 35.02, 37.05, 40.05, 42.22, 44.4], sek: 45.9 },
  'en-hallander-hem': { src: '/ombord/en/hallander-ut.mp3', tider: [0.05, 3.95, 5.78, 11.71, 15.86, 18.46, 23.86, 26.15, 30.22, 32.44, 33.7, 35.02, 37.05, 40.05, 42.22, 44.4], sek: 45.9 },
  'en-bad-ut': { src: '/ombord/en/bad-ut.mp3', tider: [0.05, 5.21, 6.42, 10.17, 17.16, 18.23], sek: 19.3 },
  'en-bad-hem': { src: '/ombord/en/bad-ut.mp3', tider: [0.05, 5.21, 6.42, 10.17, 17.16, 18.23], sek: 19.3 },
  'en-tynningo-ut': { src: '/ombord/en/tynningo-ut.mp3', tider: [0.05, 3.68, 6.34, 11.94, 16.86, 19.83], sek: 22.8 },
  'en-tynningo-hem': { src: '/ombord/en/tynningo-hem.mp3', tider: [0.05, 3.71, 6.37, 11.97, 16.9, 19.86], sek: 22.9 },
  'en-vaxholm-ut': { src: '/ombord/en/vaxholm-ut.mp3', tider: [0.05, 3.35, 5.77, 9.52, 15.09, 16.66, 19.79, 25.05], sek: 28.2 },
  'en-vaxholm-hem': { src: '/ombord/en/vaxholm-hem.mp3', tider: [0.05, 3.76, 5.65, 9.4, 14.97, 16.54, 19.67, 24.93], sek: 28.1 },
  'en-svar-ut': { src: '/ombord/en/svar-ut.mp3', tider: [0.05, 1.42, 3.53, 5.46, 6.43, 12.87, 18.7, 21.39, 24.37, 29.49, 31.09, 33.85, 36.63, 39.23, 40.49], sek: 41.8 },
  'en-svar-hem': { src: '/ombord/en/svar-hem.mp3', tider: [0.05, 1.42, 3.53, 5.46, 6.43, 12.87, 18.7, 21.39, 24.37, 29.49, 31.09, 33.85, 36.63, 39.23, 40.5], sek: 41.8 },
  ...Object.fromEntries(Object.entries(VAXHOLM_BARN).flatMap(([k, v]) => (['ut', 'hem'] as const).map(r => [`sv-barn-${k}-${r}`, { src: v[r].src, tider: v[r].tider, sek: v[r].sek }]))),
  ...Object.fromEntries(Object.entries(VAXHOLM_DE).flatMap(([k, v]) => (['ut', 'hem'] as const).map(r => [`de-${k}-${r}`, { src: v[r].src, tider: v[r].tider, sek: v[r].sek }]))),
}

export const GRINDA: string[] = ([
  "Hej! Så du klev av på Grinda. Bra val.",
  "Här har det funnits gårdar sedan början av sextonhundratalet. Och för drygt hundra år sedan låg det en krog i närheten av bryggan.",
  "Nittonhundrasex lät Henrik Santesson bygga en stor sommarvilla på ön. Han var Nobelstiftelsens första vd. Sen blev villan pensionat, och barnkollo, och till och med förläggning för ett ridläger.",
  "I dag heter villan Grinda Wärdshus.",
  "Stockholms stad tog över ön 1947, och i dag är det Skärgårdsstiftelsen som äger den. Så du får vara nästan överallt.",
  "Orkar du, så gå upp på Klubbudden. Trettiofem meter, högre än så blir det inte på Grinda.",
  "Och så tre tips från våra partner. Du kan hyra kajak, följa med på en guidad tur, eller basta på en flotte. Det bokar du här på skärmen.",
  "Ha det så bra!",
]).flatMap(dela)

/** Ansiktet på kartan: utan hälsningen till den som klev av, och utan partnertipsen som hör till skärmen på bryggan. */
export const GRINDA_FRAN = GRINDA.findIndex(r => r.startsWith('Här har det funnits'))
export const GRINDA_TILL = GRINDA.findIndex(r => r.startsWith('Och så tre tips'))

/**
 * Fördjupningen för den som vill veta mer. Samma mall för varje ö: siffror, tidslinje och källor.
 * KÄLLA folkbokförda: SCB, OarEjBro01, Grinda 0120Q115, år 2010: 12. För 2015, 2018 och 2020 visar SCB ingen siffra.
 * KÄLLA yta, höjd, 1947, 2000: lansstyrelsen.se, Grinda ("varav land 178", "öns högsta punkt med 35 m", "Stockholms stad tog över Grinda 1947").
 * KÄLLA 1600-talet, krogen: Länsstyrelsens beslut 2000 om Grinda naturreservat, s. 6 ("anor från början av 1600-talet", "fanns en krog").
 * KÄLLA villan: skargardsstiftelsen.se, Våra hus, Grinda ("Henrik Santesson, Nobelstiftelsens första vd, 1906 uppföra den stora sommarvillan").
 * Länsstyrelsens beslut skriver 1907 om samma villa. Läst 2026-12-30.
 */
/** Södra bryggan på Grinda. */
export const GRINDA_PLATS = { lat: 59.4109, lng: 18.5618 }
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
