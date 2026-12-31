/**
 * Linje 16, Stavsnäs till Sandhamn (2026-12-30). Manuset är Max, inspelat och godkänt.
 *
 * KÄLLA kursen och bryggorna: OpenStreetMaps färjelinjer, via samma kartdata som kartan (läst 2026-12-30). En ritad linje,
 *   inte ett spår från båten. Biten mellan Hasselö och Eknö saknas där och är dragen över öppet vatten.
 * KÄLLA tiderna: Waxholmsbolagets tidtabell 16, 13 december 2026 till 11 april 2027. Ut: tur 1605 (60 min) och 1671 (65 min).
 *   Hem: tur 1606 (60 min) och 1652 (65 min).
 * KÄLLA Eknö till vänster på väg ut: 1719.se ("sjövägen österut mellan Eknö och Vindalsö") och kartan.
 * Kännetecknen kommer från fotona och kartan.
 */
import type { Klipp } from './data'
import { byggLjud, inspelade, type Linje } from './linjetyp'
import { LJUD16 as LJUD } from './linje16ljud'

/** Bygger klippet av inspelningens egen text, så att bild och röst alltid säger samma sak. */
const klipp = (id: string, namn: Klipp['namn'], plats: Partial<Klipp> = {}): Klipp => {
  const sv = LJUD.sv[id]!, en = LJUD.en?.[id], de = LJUD.de?.[id]
  return { id, namn, ...plats, sv: sv.ut.text, svhem: sv.hem.text, en: en?.ut.text ?? [], enhem: en?.hem.text, de: de?.ut.text, dehem: de?.hem.text }
}

const KLIPP: Klipp[] = [
  klipp('hej', { sv: "Välkommen ombord", en: "Welcome aboard", de: "Willkommen an Bord" }),
  klipp('gata', { sv: "En gåta", en: "A riddle", de: "Ein Rätsel" }),
  klipp('berghamn', { sv: "Berghamn", en: "Berghamn", de: "Berghamn" }, {
    lat: 59.28855, lng: 18.72305, km: 1.1, sida: 'v',
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/11/Labyrint_p%C3%A5_S%C3%B6dra_Berghamn_1.jpg/1280px-Labyrint_p%C3%A5_S%C3%B6dra_Berghamn_1.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Labyrint_p%C3%A5_S%C3%B6dra_Berghamn_1.jpg", fotograf: "Gotogo", licens: "CC0" },
  }),
  klipp('runmaro', { sv: "Runmarö", en: "Runmarö", de: "Runmarö" }, {
    lat: 59.28, lng: 18.752, km: 2.6, sida: 'h', o: "runmaro",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Runmar%C3%B6_-_KMB_-_16001000453864.jpg/1280px-Runmar%C3%B6_-_KMB_-_16001000453864.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Runmar%C3%B6_-_KMB_-_16001000453864.jpg", fotograf: "Jan Augustsson", licens: "CC BY 2.5" },
  }),
  klipp('ryssarna', { sv: "Ryssarna kommer", en: "The Russians are coming", de: "Die Russen kommen" }),
  klipp('kalk', { sv: "Kalken från Runmarö", en: "The limestone from Runmarö", de: "Der Kalk von Runmarö" }),
  klipp('kvinnorna', { sv: "När lotsarna tog slut", en: "When they ran out of pilots", de: "Als die Lotsen ausgingen" }),
  klipp('strindberg', { sv: "Strindberg antecknar", en: "Strindberg takes notes", de: "Strindberg schreibt mit" }),
  klipp('ekno', { sv: "Eknö", en: "Eknö", de: "Eknö" }, {
    lat: 59.3066, lng: 18.8545, km: 11.9, sida: 'v', o: "ekno",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Ekn%C3%B6_brygga.jpg/1280px-Ekn%C3%B6_brygga.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Ekn%C3%B6_brygga.jpg", fotograf: "Esquilo", licens: "CC BY-SA 3.0" },
  }),
  klipp('lotsliv', { sv: "Livet som lots", en: "The life of a pilot", de: "Das Leben als Lotse" }),
  klipp('sandhamn', { sv: "Sandhamn", en: "Sandhamn", de: "Sandhamn" }, {
    lat: 59.28825, lng: 18.9146, km: 16.1, sida: 'h', o: "sandhamn",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Tullhuset_Sandhamn_July_2026_01.jpg/1280px-Tullhuset_Sandhamn_July_2026_01.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Tullhuset_Sandhamn_July_2026_01.jpg", fotograf: "ArildV", licens: "CC BY-SA 4.0" },
  }),
  klipp('svar', { sv: "Gåtans svar", en: "The answer to the riddle", de: "Die Lösung des Rätsels" }),
]

/** Latitud, longitud och kilometer från start. */
const RUTT: Linje['rutt'] = [
  [59.28631, 18.70476, 0],
  [59.2853, 18.71039, 0.339],
  [59.283, 18.7194, 0.911],
  [59.28157, 18.7263, 1.335],
  [59.2802, 18.73136, 1.661],
  [59.28502, 18.73502, 2.235],
  [59.2912, 18.74164, 3.019],
  [59.29328, 18.74699, 3.402],
  [59.29436, 18.75276, 3.751],
  [59.2945, 18.75642, 3.96],
  [59.29493, 18.75613, 4.01],
  [59.29522, 18.75642, 4.046],
  [59.29601, 18.75796, 4.171],
  [59.29687, 18.75979, 4.312],
  [59.29766, 18.76289, 4.509],
  [59.29781, 18.76556, 4.662],
  [59.29752, 18.76866, 4.841],
  [59.29702, 18.77063, 4.966],
  [59.29637, 18.7719, 5.068],
  [59.29702, 18.77147, 5.144],
  [59.29745, 18.77063, 5.211],
  [59.29802, 18.77021, 5.28],
  [59.29881, 18.77091, 5.376],
  [59.30083, 18.77499, 5.699],
  [59.30392, 18.78456, 6.343],
  [59.30464, 18.78808, 6.558],
  [59.30586, 18.79596, 7.026],
  [59.30658, 18.80497, 7.544],
  [59.30636, 18.80976, 7.817],
  [59.30571, 18.81313, 8.023],
  [59.30586, 18.81342, 8.045],
  [59.30643, 18.81271, 8.121],
  [59.30737, 18.81271, 8.225],
  [59.3078, 18.81313, 8.278],
  [59.30823, 18.81426, 8.358],
  [59.31161, 18.83129, 9.397],
  [59.31283, 18.83326, 9.573],
  [59.31405, 18.83396, 9.715],
  [59.31391, 18.83453, 9.75],
  [59.3152, 18.84382, 10.298],
  [59.31556, 18.84438, 10.349],
  [59.31649, 18.84494, 10.458],
  [59.31484, 18.84424, 10.646],
  [59.30952, 18.83959, 11.294],
  [59.30686, 18.84213, 11.623],
  [59.3055, 18.84804, 11.992],
  [59.30083, 18.87225, 13.463],
  [59.29925, 18.87872, 13.871],
  [59.29874, 18.8821, 14.071],
  [59.29766, 18.88716, 14.383],
  [59.29673, 18.8904, 14.594],
  [59.29501, 18.8949, 14.914],
  [59.29465, 18.89659, 15.018],
  [59.29342, 18.89969, 15.241],
  [59.29192, 18.90574, 15.624],
  [59.29098, 18.9125, 16.022],
  [59.29019, 18.91559, 16.218],
  [59.2899, 18.9163, 16.27],
  [59.28947, 18.91644, 16.318],
  [59.28847, 18.91545, 16.443],
]

const LJUDFILER = byggLjud('sandhamn', LJUD)

export const SANDHAMN: Linje = {
  id: 'sandhamn', start: 'Stavsnäs', mal: 'Sandhamn', hemOrt: 'Stavsnäs',
  klipp: KLIPP, rutt: RUTT, langdKm: 16.443, lat0: 59.295, vandplatser: true, mjuk: 0.5,
  bryggor: [{ namn: 'Stavsnäs', km: 0 }, { namn: 'Styrsvik', km: 1.661 }, { namn: 'Långvik', km: 5.068 }, { namn: 'Hasselö', km: 10.458 }, { namn: 'Sandhamn', km: 16.443 }],
  turer: ['60', '65'],
  tider: {
    ut: { '60': [[0, 0], [1.661, 5], [5.068, 20], [10.458, 35], [16.443, 60]], '65': [[0, 0], [1.661, 5], [5.068, 20], [10.458, 35], [16.443, 65]] },
    hem: { '60': [[0, 0], [1.661, 10], [5.068, 25], [10.458, 45], [16.443, 60]], '65': [[0, 0], [1.661, 10], [5.068, 25], [10.458, 45], [16.443, 65]] },
  },
  plan: {
    ut: {
      '60': [['hej', 0.3], ['gata', 0.7], ['berghamn', 2.5], ['runmaro', 8.3], ['ryssarna', 15.2], ['kalk', 22.3], ['kvinnorna', 29.1], ['strindberg', 36], ['ekno', 42.5], ['lotsliv', 50.1], ['sandhamn', 56.3], ['svar', 58.4]],
      '65': [['hej', 0.3], ['gata', 0.7], ['berghamn', 2.6], ['runmaro', 8.5], ['ryssarna', 15.7], ['kalk', 23.1], ['kvinnorna', 30.1], ['strindberg', 37.2], ['ekno', 43.8], ['lotsliv', 51.5], ['sandhamn', 60.9], ['svar', 63.4]],
    },
    hem: {
      '60': [['hej', 0.1], ['gata', 0.5], ['sandhamn', 1.2], ['lotsliv', 5.3], ['ekno', 10.1], ['strindberg', 17.7], ['kvinnorna', 24.9], ['kalk', 32.1], ['ryssarna', 39.2], ['runmaro', 46.7], ['berghamn', 53.1], ['svar', 58.8]],
      '65': [['hej', 0.1], ['gata', 0.5], ['sandhamn', 2.5], ['lotsliv', 8.3], ['ekno', 13.6], ['strindberg', 21.6], ['kvinnorna', 29.1], ['kalk', 36.5], ['ryssarna', 43.8], ['runmaro', 51.5], ['berghamn', 58], ['svar', 63.8]],
    },
  },
  ljud: LJUDFILER, sprak: inspelade('sandhamn', KLIPP, LJUDFILER),
  barn: [],
  svar: { id: 'svar', fran: 0, till: -1 },
  kannetecken: {
    berghamn: { sv: 'De skogklädda holmarna mellan Stavsnäs och Runmarö', en: 'The wooded islets between Stavsnäs and Runmarö', de: 'Die bewaldeten Inselchen zwischen Stavsnäs und Runmarö' },
    runmaro: { sv: 'Den stora ön med skog ända ner till vattnet', en: 'The big island with forest right down to the water', de: 'Die große Insel mit Wald bis ans Wasser' },
    ekno: { sv: 'Skylten Eknö och det vita sjömärket vid bryggan', en: 'The Eknö sign and the white marker by the jetty', de: 'Das Schild Eknö und das weiße Seezeichen am Anleger' },
    sandhamn: { sv: 'Det stora gula huset med svart tak', en: 'The big yellow house with a black roof', de: 'Das große gelbe Haus mit schwarzem Dach' },
  },
  // Samma sida som för Vaxholm. Linje 16 är Waxholmsbolagets.
  tidtabell: { bolag: 'Waxholmsbolaget', url: 'https://waxholmsbolaget.se/reseplanering/tidtabeller' },
  vidare: [['sandhamn', 'Sandhamn', 'sandhamn'], ['runmaro', 'Runmarö', 'runmaro'], ['ekno', 'Eknö', 'ekno']],
}
