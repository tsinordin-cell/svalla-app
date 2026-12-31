/**
 * Linje 281, Saltholmen till Vrångö (2026-12-30). Manuset är Max, inspelat och godkänt.
 *
 * KÄLLA kursen och bryggorna: OpenStreetMaps färjelinjer, via samma kartdata som kartan (läst 2026-12-30). En ritad linje,
 *   inte ett spår från båten.
 * KÄLLA tiderna: tidtabell 281 och 282, 13 december 2026 till 6 juni 2027, lördag. Ut: från Saltholmen 09.15 (35 min) och 19.40 (51 min).
 *   Hem: från Vrångö 21.36 (34 min) och 20.35 (52 min). De turer som går omvägen till Kårholmen är inte med.
 * Kännetecknen kommer från fotona och kartan.
 */
import type { Klipp } from './data'
import { byggLjud, inspelade, type Linje } from './linjetyp'
import { LJUD281 as LJUD } from './linje281ljud'

/** Bygger klippet av inspelningens egen text, så att bild och röst alltid säger samma sak. */
const klipp = (id: string, namn: Klipp['namn'], plats: Partial<Klipp> = {}): Klipp => {
  const sv = LJUD.sv[id]!, en = LJUD.en?.[id], de = LJUD.de?.[id]
  return { id, namn, ...plats, sv: sv.ut.text, svhem: sv.hem.text, en: en?.ut.text ?? [], enhem: en?.hem.text, de: de?.ut.text, dehem: de?.hem.text }
}

const KLIPP: Klipp[] = [
  klipp('hej', { sv: "Välkommen ombord", en: "Welcome aboard", de: "Willkommen an Bord" }),
  klipp('gata', { sv: "En gåta", en: "A riddle", de: "Ein Rätsel" }),
  klipp('aspero', { sv: "Asperö", en: "Asperö", de: "Asperö" }, {
    lat: 57.6482, lng: 11.8012, km: 2.5, sida: 'h',
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Asper%C3%B6_July_2025_02.jpg/1280px-Asper%C3%B6_July_2025_02.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Asper%C3%B6_July_2025_02.jpg", fotograf: "ArildV", licens: "CC BY-SA 4.0" },
  }),
  klipp('kopstadso', { sv: "Köpstadsö", en: "Köpstadsö", de: "Köpstadsö" }, {
    lat: 57.6295, lng: 11.8065, km: 4.4, sida: 'h',
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a1/K%C3%B6pstads%C3%B6_September_2012_02.jpg/1280px-K%C3%B6pstads%C3%B6_September_2012_02.jpg", kalla: "https://commons.wikimedia.org/wiki/File:K%C3%B6pstads%C3%B6_September_2012_02.jpg", fotograf: "Arild Vågen", licens: "CC BY-SA 3.0" },
  }),
  klipp('bratten', { sv: "Styrsö Bratten", en: "Styrsö Bratten", de: "Styrsö Bratten" }, {
    lat: 57.6153, lng: 11.7915, km: 6.6, sida: 'h', utanPek: ['ut', 'hem'], o: "styrso",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Styrs%C3%B6_seen_from_the_sea.JPG/1280px-Styrs%C3%B6_seen_from_the_sea.JPG", kalla: "https://commons.wikimedia.org/wiki/File:Styrs%C3%B6_seen_from_the_sea.JPG", fotograf: "Adbar", licens: "CC BY-SA 4.0" },
  }),
  klipp('donso', { sv: "Donsö", en: "Donsö", de: "Donsö" }, {
    lat: 57.5992, lng: 11.7975, km: 9.7, sida: 'v', o: "donso",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c4/Dons%C3%B6_July_2024_02.jpg/1280px-Dons%C3%B6_July_2024_02.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Dons%C3%B6_July_2024_02.jpg", fotograf: "ArildV", licens: "CC BY-SA 4.0" },
  }),
  klipp('stena', { sv: "Han som startade Stena", en: "The man who started Stena", de: "Der Mann, der Stena gründete" }),
  klipp('vrango', { sv: "Vrångö", en: "Vrångö", de: "Vrångö" }, {
    lat: 57.5727, lng: 11.7865, km: 12.6, sida: 'h', o: "vrango",
    foto: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/12/Vr%C3%A5ng%C3%B6_September_2012_03.jpg/1280px-Vr%C3%A5ng%C3%B6_September_2012_03.jpg", kalla: "https://commons.wikimedia.org/wiki/File:Vr%C3%A5ng%C3%B6_September_2012_03.jpg", fotograf: "Arild Vågen", licens: "CC BY-SA 3.0" },
  }),
  klipp('slut', { sv: "Framme", en: "Arrived", de: "Angekommen" }),
]

/** Latitud, longitud och kilometer från start. */
const RUTT: Linje['rutt'] = [
  [57.66152, 11.84242, 0],
  [57.66267, 11.83947, 0.218],
  [57.66288, 11.83853, 0.279],
  [57.66281, 11.83799, 0.312],
  [57.65922, 11.83128, 0.877],
  [57.65634, 11.82712, 1.282],
  [57.6539, 11.82444, 1.598],
  [57.64951, 11.82068, 2.135],
  [57.64736, 11.81934, 2.388],
  [57.64362, 11.81813, 2.81],
  [57.6406, 11.81532, 3.185],
  [57.63126, 11.81693, 4.23],
  [57.62982, 11.81666, 4.391],
  [57.6263, 11.81169, 4.882],
  [57.62515, 11.80981, 5.052],
  [57.62522, 11.80955, 5.07],
  [57.62429, 11.80968, 5.174],
  [57.62249, 11.80914, 5.377],
  [57.62206, 11.80874, 5.43],
  [57.61998, 11.80807, 5.666],
  [57.61897, 11.80713, 5.791],
  [57.61761, 11.80418, 6.024],
  [57.61639, 11.79908, 6.357],
  [57.6161, 11.79425, 6.646],
  [57.61617, 11.79881, 6.918],
  [57.61696, 11.80337, 7.204],
  [57.61696, 11.80445, 7.268],
  [57.61631, 11.80606, 7.388],
  [57.61516, 11.80659, 7.52],
  [57.61358, 11.80525, 7.714],
  [57.61071, 11.80364, 8.048],
  [57.6069, 11.79599, 8.67],
  [57.60568, 11.79519, 8.815],
  [57.60481, 11.79412, 8.93],
  [57.60388, 11.7909, 9.148],
  [57.60367, 11.79157, 9.195],
  [57.60331, 11.79183, 9.238],
  [57.6005, 11.79251, 9.553],
  [57.60022, 11.79291, 9.593],
  [57.6, 11.79412, 9.668],
  [57.60022, 11.79291, 9.744],
  [57.60108, 11.79224, 9.848],
  [57.60122, 11.7913, 9.907],
  [57.60079, 11.79049, 9.975],
  [57.59878, 11.78861, 10.225],
  [57.5959, 11.78633, 10.573],
  [57.59475, 11.7866, 10.702],
  [57.59389, 11.78741, 10.809],
  [57.59209, 11.79063, 11.086],
  [57.59037, 11.79291, 11.322],
  [57.58879, 11.79452, 11.522],
  [57.58728, 11.79559, 11.702],
  [57.58081, 11.79546, 12.422],
  [57.57851, 11.7968, 12.69],
  [57.57204, 11.79586, 13.412],
  [57.57089, 11.79519, 13.546],
  [57.57046, 11.79385, 13.64],
  [57.57032, 11.79197, 13.753],
]

const LJUDFILER = byggLjud('vrango', LJUD)

export const VRANGO: Linje = {
  id: 'vrango', start: 'Saltholmen', mal: 'Vrångö', hemOrt: 'Saltholmen',
  klipp: KLIPP, rutt: RUTT, langdKm: 13.753, lat0: 57.615, vandplatser: true, mjuk: 0.5,
  bryggor: [{ namn: 'Saltholmen', km: 0 }, { namn: 'Köpstadsö', km: 5.07 }, { namn: 'Styrsö Bratten', km: 6.646 }, { namn: 'Styrsö Skäret', km: 9.148 }, { namn: 'Donsö', km: 9.668 }, { namn: 'Vrångö', km: 13.753 }],
  turer: ['35', '51'],
  tider: {
    ut: { '35': [[0, 0], [5.07, 9], [6.646, 14], [9.148, 21], [9.668, 26], [13.753, 35]], '51': [[0, 0], [5.07, 15], [6.646, 21], [9.148, 32], [9.668, 37], [13.753, 51]] },
    hem: { '35': [[0, 0], [5.07, 9], [6.646, 13], [9.148, 22], [9.668, 24], [13.753, 34]], '51': [[0, 0], [5.07, 17], [6.646, 22], [9.148, 35], [9.668, 37], [13.753, 52]] },
  },
  plan: {
    ut: {
      '35': [['hej', 0.3], ['gata', 0.7], ['aspero', 4.3], ['kopstadso', 8.3], ['bratten', 14.05], ['donso', 26.8], ['stena', 28.2], ['vrango', 33.5], ['slut', 34.9]],
      '51': [['hej', 0.3], ['gata', 2], ['aspero', 7.5], ['kopstadso', 13.6], ['bratten', 21.05], ['donso', 38.15], ['stena', 40.5], ['vrango', 48.7], ['slut', 50.9]],
    },
    hem: {
      '35': [['hej', 0.1], ['gata', 0.5], ['vrango', 1.2], ['donso', 9], ['stena', 14.3], ['bratten', 21.05], ['kopstadso', 25.05], ['aspero', 29.5], ['slut', 33.9]],
      '51': [['hej', 0.1], ['gata', 0.5], ['vrango', 1.5], ['donso', 13.9], ['stena', 18.8], ['bratten', 30.05], ['kopstadso', 35.05], ['aspero', 42.8], ['slut', 50.8]],
    },
  },
  ljud: LJUDFILER, sprak: inspelade('vrango', KLIPP, LJUDFILER),
  barn: [],
  svar: { id: 'donso', fran: 2 },
  kannetecken: {
    aspero: { sv: 'Den klippiga ön bakom skären', en: 'The rocky island behind the skerries', de: 'Die felsige Insel hinter den Schären' },
    kopstadso: { sv: 'Det vita huset på klippan, ovanför bryggan', en: 'The white house on the rock above the jetty', de: 'Das weiße Haus auf dem Felsen über dem Anleger' },
    bratten: { sv: 'Det stora vita huset med rött tak, ovanför bryggan', en: 'The big white house with a red roof above the jetty', de: 'Das große weiße Haus mit rotem Dach über dem Anleger' },
    donso: { sv: 'Hamnen med fartygen, och husen med röda tak', en: 'The harbour with the ships, and the houses with red roofs', de: 'Der Hafen mit den Schiffen und die Häuser mit roten Dächern' },
    vrango: { sv: 'Den långa bryggan med den röda boden', en: 'The long jetty with the red shed', de: 'Der lange Anleger mit dem roten Schuppen' },
  },
  // Läst 2026-12-31: "Vinterttidtabell L 281-282 20261213-20270606". Bolaget byter tabell tre gånger om året.
  tidtabell: { bolag: 'Styrsöbolaget', url: 'https://styrsobolaget.se/tidtabeller/' },
  vidare: [['vrango', 'Vrångö', 'vrango'], ['styrso', 'Styrsö', 'bratten'], ['donso', 'Donsö', 'donso']],
}
