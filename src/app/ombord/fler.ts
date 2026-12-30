/**
 * De åtta nya klippen, barnspåret och stämplarna (förslag 2026-12-30).
 *
 * Varje mening står i en källa som är läst 2026-12-30:
 * Waldemarsudde: waldemarsudde.se, About Waldemarsudde ("built in 1903–1905 as a residence for Prince Eugen", "one of the leading
 *   landscape painters of his time", "will left Waldemarsudde and his collection to the Swedish state", "Linseed Oil Mill").
 * Finnboda: Nacka kommuns skylt Danviken och Finnboda ("anlades 1874", "för stora för Slussen", "krigsfartyg för flottan",
 *   "skrov till oljeborrplattformar", "Verksamheten upphörde helt 1991").
 * Blockhusudden: Nationalstadsparken på naturkartan.se ("blockhus (en sorts försvarsbyggnad) som på Gustav Vasas tid skulle skydda
 *   inloppet", "stadstullen för sjöfarande", "gulputsade Stora Sjötullen", "byggdes 1727–29").
 * Bågen: minnestavlan på platsen, avskriven i Marshall Fredericks arkiv ("In the year 1946", "peace monument to celebrate the founding
 *   of the United Nations", "inauguration ... by H.M. King Carl XVI Gustaf on the 8th of September 1995"; Milles 1875–1955).
 * Telegrafberget och Hasseludden: Nacka kommuns kulturmiljöprogram, s. 280 och 281 ("tegel och arbetarbostäder från sekelskiftet 1900 som
 *   tillhört en fotogen- och oljedepå", "upphörde 1973"; "Uppförd 1974 av LO som skola", "Yoji Kasajima", "Sedan 1997 ... spahotell").
 * Gåshaga: Lidingös kulturmiljöprogram, Gåshaga, Killinge och Käppala ("åren 1999 till 2009", "I stort sett all befintlig bebyggelse",
 *   "oljecisterner", "odla sin egen potatis", "1930-talets depression").
 */
import type { Klipp, Sprak } from './data'

const TUMME = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/'
const SIDA = 'https://commons.wikimedia.org/wiki/File:'
const foto = (mapp: string, fil: string, fotograf: string, licens: string) =>
  ({ url: `${TUMME}${mapp}/${fil}/1280px-${fil}`, kalla: `${SIDA}${fil}`, fotograf, licens })

export const FLER: Klipp[] = [
  {
    id: 'gata',
    namn: { sv: 'En gåta', en: 'A riddle' },
    sv: ['Du får en gåta med dig på resan.', 'Hur låser man en stad som ligger vid havet?', 'Lyssna på vägen, så får du svaret när vi är framme.'],
    en: ['Here is a riddle for the trip.', 'How do you lock a city that lies by the sea?', 'Listen along the way, and you will get the answer when we arrive.'],
  },
  {
    id: 'waldemar', liten: true,
    namn: { sv: 'Waldemarsudde', en: 'Waldemarsudde' },
    lat: 59.3203, lng: 18.1135, km: 2.74, sida: 'v',
    foto: foto('7/76', 'Waldemarsudde%2C_jan_2017.jpg', 'Holger.Ellgaard', 'CC BY-SA 4.0'),
    sv: [
      '{sida} ser du Waldemarsudde, det ljusa slottet med kvarnen bredvid.',
      'Här bodde prins Eugen. Hans pappa var kung, men själv var han målare.',
      'Han blev en av sin tids främsta landskapsmålare.',
      'I sitt testamente gav han hemmet och konstsamlingen till svenska staten.',
      'I dag är det ett museum.',
    ],
    en: [
      '{sida} is Waldemarsudde, the pale mansion with the windmill beside it.',
      'Prince Eugen lived here. His father was king, but he himself was a painter.',
      'He became one of the leading landscape painters of his time.',
      'In his will he left his home and his art collection to the Swedish state.',
      'Today it is a museum.',
    ],
  },
  {
    id: 'finnboda', liten: true,
    namn: { sv: 'Finnboda', en: 'Finnboda' },
    lat: 59.3155, lng: 18.125, km: 3.37, sida: 'h',
    foto: foto('8/8d', 'Finnboda_Mars_2014_05.jpg', 'Arild Vågen', 'CC BY-SA 3.0'),
    sv: [
      '{sida} ligger Finnboda. Här låg ett varv i över hundra år.',
      'Det kom hit artonhundrasjuttiofyra, för fartygen hade blivit för stora för Slussen.',
      'Här byggdes krigsfartyg till flottan, och långt senare skrov till oljeplattformar.',
      'Nittonhundranittioett tog det slut. I dag bor folk där varvet låg.',
    ],
    en: [
      '{sida} is Finnboda. There was a shipyard here for more than a hundred years.',
      'It came here in eighteen seventy four, because ships had grown too big for the lock at Slussen.',
      'Warships for the navy were built here, and much later hulls for oil rigs.',
      'In nineteen ninety one it closed. Today people live where the shipyard was.',
    ],
  },
  {
    id: 'blockhus', liten: true,
    namn: { sv: 'Blockhusudden', en: 'Blockhusudden' },
    lat: 59.32085, lng: 18.15269, km: 5.05, sida: 'v',
    foto: foto('6/66', 'Stora_sj%C3%B6tullen_September_2024_01.jpg', 'ArildV', 'CC BY-SA 4.0'),
    sv: [
      '{sida} ser du ett gult hus vid vattnet. Det är Stora Sjötullen, från sjuttonhundratjugotalet.',
      'Udden heter Blockhusudden.',
      'På Gustav Vasas tid stod det ett blockhus här, en sorts försvarsbyggnad. Det skulle skydda vägen in till Stockholm.',
      'Kom ihåg det. Det är en ledtråd till gåtan.',
    ],
    en: [
      '{sida} is a yellow house by the water. It is the old sea customs house, from the seventeen twenties.',
      'The point is called Blockhusudden.',
      'In the days of King Gustav Vasa there was a blockhouse here, a kind of fort. It was meant to protect the way in to Stockholm.',
      'Remember that. It is a clue to the riddle.',
    ],
  },
  {
    id: 'milles', liten: true,
    namn: { sv: 'Bågen i Nacka strand', en: 'The arc at Nacka strand' },
    lat: 59.31867, lng: 18.1599, km: 5.31, sida: 'h',
    foto: foto('f/fb', 'Gud_Fader_p%C3%A5_Himmelsb%C3%A5gen.jpg', 'OleNeitzel', 'CC BY 4.0'),
    sv: [
      '{sida} ser du en hög båge, med en figur på toppen.',
      'Den heter Gud Fader på Himmelsbågen.',
      'Carl Milles skapade den nittonhundrafyrtiosex, som ett fredsmonument när Förenta nationerna hade bildats.',
      'Själv fick han aldrig se den stå här. Kungen invigde den nittonhundranittiofem.',
    ],
    en: [
      '{sida} is a tall arc, with a figure at the top.',
      'It is called God our Father on the Rainbow.',
      'Carl Milles created it in nineteen forty six, as a peace monument to celebrate the founding of the United Nations.',
      'He never got to see it standing here. The King inaugurated it in nineteen ninety five.',
    ],
  },
  {
    id: 'telegraf', liten: true,
    namn: { sv: 'Telegrafberget', en: 'Telegrafberget' },
    lat: 59.3422, lng: 18.23, km: 10.07, sida: 'h',
    foto: foto('c/c9', 'Telegrafberget_June_2025_04.jpg', 'ArildV', 'CC BY-SA 4.0'),
    sv: [
      '{sida} ligger Telegrafberget. Leta efter de röda tegelhusen nere vid stranden.',
      'De är från sekelskiftet nittonhundra, och hörde till en depå för fotogen och olja.',
      'De som arbetade här hade sina bostäder intill.',
      'Nittonhundrasjuttiotre lades depån ned.',
    ],
    en: [
      '{sida} is Telegrafberget. Look for the red brick buildings down by the shore.',
      'They date from around nineteen hundred, and belonged to a depot for kerosene and oil.',
      'The people who worked here had their homes next to it.',
      'In nineteen seventy three the depot closed.',
    ],
  },
  {
    id: 'hasselud', liten: true,
    namn: { sv: 'Hasseludden', en: 'Hasseludden' },
    lat: 59.3476, lng: 18.2466, km: 11.12, sida: 'h',
    foto: foto('c/cc', 'Hasseludden_01.JPG', 'Bengt Oberger', 'CC BY-SA 4.0'),
    sv: [
      '{sida}, högst upp i skogen, ser du ett långt mörkt hus.',
      'En japansk arkitekt ritade det, och det stod klart nittonhundrasjuttiofyra.',
      'Men det byggdes inte som hotell. Det var fackets skola. LO lät bygga den för sina medlemmar.',
      'Sedan nittonhundranittiosju är det ett spahotell med japansk inriktning.',
    ],
    en: [
      '{sida}, high up in the forest, is a long dark building.',
      'A Japanese architect designed it, and it was finished in nineteen seventy four.',
      'But it was not built as a hotel. It was a trade union school. The union LO built it for its members.',
      'Since nineteen ninety seven it has been a spa hotel in the Japanese style.',
    ],
  },
  {
    id: 'gashaga', liten: true,
    namn: { sv: 'Gåshaga', en: 'Gåshaga' },
    lat: 59.35686, lng: 18.23389, km: 12, sida: 'v',
    foto: foto('f/fb', 'G%C3%A5shaga_brygga.jpg', 'Udo Schröter', 'CC BY-SA 3.0'),
    sv: [
      '{sida} ligger Gåshaga, på Lidingö.',
      'Husen vid vattnet byggdes i början av tvåtusentalet.',
      'Innan dess låg det varv, fabriker och oljecisterner här.',
      'Och små stugor. På trettiotalet odlade folk sin egen potatis här, när jobben inte räckte till.',
      'I stort sett allt det gamla är borta.',
    ],
    en: [
      '{sida} is Gåshaga, on the island of Lidingö.',
      'The buildings by the water were built in the early two thousands.',
      'Before that there were shipyards, factories and oil tanks here.',
      'And small cottages. In the nineteen thirties people grew their own potatoes here, when there were not enough jobs.',
      'Almost all of the old Gåshaga is gone.',
    ],
  },
]

/** Svaret på gåtan. Blockhuset: Nationalstadsparken. Skansen i Vaxholm: samma källa som historien om kastellet. */
export const SVAR: Record<Sprak, string[]> = {
  sv: ['På Gustav Vasas tid fick Stockholm två lås mot havet.', 'Ett blockhus längst ut på Djurgården, och en skans i Vaxholm.', 'Du har åkt förbi båda.'],
  en: ['In the days of King Gustav Vasa, Stockholm got two locks against the sea.', 'A blockhouse at the tip of Djurgården, and a fort at Vaxholm.', 'You have passed them both.'],
}

/** Barnspåret: samma platser och samma fakta, men korta och med något att leta efter. */
export const BARN: Record<string, Record<Sprak, string[]>> = {
  hej: {
    sv: ['Ohoj! Jag heter Thorkel, och jag behöver en spanare. Är det du?', 'När du ser det jag letar efter trycker du på knappen. Då får du en stämpel.'],
    en: ['Ahoy! My name is Thorkel, and I need a lookout. Is that you?', 'When you see what I am looking for, tap the button. Then you get a stamp.'],
  },
  gata: {
    sv: ['Här kommer en gåta. Hur låser man en stad som ligger vid havet?', 'Du får svaret när vi är framme.'],
    en: ['Here is a riddle. How do you lock a city that lies by the sea?', 'You will get the answer when we arrive.'],
  },
  kastell: {
    sv: ['{sida} finns ett rött slott. Ser du flaggan på tornet?', 'Man har hissat flaggan där i mer än trehundra år.'],
    en: ['{sida} is a red castle. Can you see the flag on the tower?', 'They have raised the flag there for more than three hundred years.'],
  },
  beck: {
    sv: ['{sida} finns ett varv. Dit åker båtar när de ska lagas.', 'Förr kokade man beck på ön. Det luktade illa och brann lätt.'],
    en: ['{sida} is a shipyard. That is where boats go to be mended.', 'Long ago they boiled pitch on the island. It smelled bad and caught fire easily.'],
  },
  waldemar: {
    sv: ['{sida} ser du ett slott. Ser du kvarnen också?', 'Där bodde en prins som målade tavlor. Han hette Eugen.'],
    en: ['{sida} is a palace. Can you see the windmill too?', 'A prince who painted pictures lived there. His name was Eugen.'],
  },
  finnboda: {
    sv: ['{sida} byggde man stora fartyg förr. Till och med krigsfartyg.', 'Nu bor folk där. Hur många balkonger hinner du räkna?'],
    en: ['{sida} they used to build big ships. Even warships.', 'Now people live there. How many balconies can you count?'],
  },
  kvarn: {
    sv: ['{sida} ligger Kvarnholmen. Leta efter det röda tegelhuset vid vattnet.', 'På andra sidan ön ligger ett vrak på botten.'],
    en: ['{sida} is Kvarnholmen. Look for the red brick building by the water.', 'On the other side of the island there is a wreck on the seabed.'],
  },
  blockhus: {
    sv: ['{sida} ser du ett gult hus. Där låg tullen för dem som kom med båt.', 'För länge sedan stod det ett blockhus här, som skulle skydda vägen in till Stockholm. Det är en ledtråd!'],
    en: ['{sida} is a yellow house. That was the customs house for people who came by boat.', 'Long ago there was a blockhouse here, to protect the way in to Stockholm. That is a clue!'],
  },
  milles: {
    sv: ['{sida} står en jättehög båge. Ser du figuren längst upp?', 'Kungen kom hit och invigde den.'],
    en: ['{sida} is a very tall arc. Can you see the figure at the top?', 'The King came here to inaugurate it.'],
  },
  fjader: {
    sv: ['{sida} ligger Fjäderholmarna. Leta efter de röda trähusen.', 'En gång var det förbjudet att gå i land här. Nu är det bara att kliva av, på sommaren.'],
    en: ['{sida} are the Fjäderholmarna islands. Look for the red wooden houses.', 'Once it was forbidden to go ashore here. Now you just step off, in summer.'],
  },
  telegraf: {
    sv: ['{sida} finns röda tegelhus nere vid stranden. Ser du dem?', 'Där förvarade man fotogen. Det hade folk i sina lampor förr.'],
    en: ['{sida} are red brick houses down by the shore. Can you see them?', 'They stored kerosene there. People used it in their lamps long ago.'],
  },
  hasselud: {
    sv: ['{sida} gömmer sig ett långt mörkt hus, högst upp i skogen.', 'En arkitekt från Japan ritade det. Först var det en skola för vuxna, och sedan blev det ett spa.'],
    en: ['{sida} a long dark house is hiding, high up in the forest.', 'An architect from Japan designed it. First it was a school for grown ups, and then it became a spa.'],
  },
  gashaga: {
    sv: ['{sida} ligger Gåshaga. Ser du de ljusa husen precis vid vattnet?', 'Förr hade folk små stugor här, och odlade sin egen potatis.'],
    en: ['{sida} is Gåshaga. Can you see the pale houses right by the water?', 'People used to have small cottages here, and grew their own potatoes.'],
  },
  hoggarn: {
    sv: ['{sida} finns stora runda burkar. De kallas cisterner, och där förvarade man olja.', 'Förr bodde det folk på ön. De hade till och med en egen skola.'],
    en: ['{sida} are big round cans. They are called tanks, and oil was stored in them.', 'People used to live on the island. They even had their own school.'],
  },
  tynningo: {
    sv: ['{sida} ligger Tynningö. Leta efter gamla sommarhus på klipporna.', 'Förr hade ön ett tjugotal bryggor för ångbåtar. Tut!'],
    en: ['{sida} is Tynningö. Look for old summer houses on the rocks.', 'The island once had about twenty piers for steamboats. Toot!'],
  },
  vaxholm: {
    sv: ['Titta! Där är borgen, på en egen liten ö.', 'Murarna är över två meter tjocka, och den hade etthundrafemtiosex kanoner.', 'Bra spanat!'],
    en: ['Look! There is the fortress, on its own little island.', 'The walls are more than two metres thick, and it had one hundred and fifty six cannons.', 'Well spotted!'],
  },
}

/** Stämpelns bild för varje plats. */
export const STAMPEL = {
  kastell: 'flag', beck: 'wrench', waldemar: 'palette', finnboda: 'ship', kvarn: 'building', blockhus: 'lock', milles: 'sparkles', fjader: 'sailboat',
  telegraf: 'fire', hasselud: 'tree', gashaga: 'home', hoggarn: 'fuel', tynningo: 'sun', vaxholm: 'castle',
} as const
