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
 *
 * Mellan öarna, så att det aldrig är tyst för länge (läst 2026-12-30):
 * Öarna: Naturvårdsverket, riksintresset Stockholms skärgård ("dess drygt 30 000 öar, kobbar och skär", "ett av landets starkaste fästen för havsörn").
 * Semaforen: Waxholmsbolaget, Kom ihåg semaforen ("signalera till personalen ombord att du vill åka med", "Fäll därför upp semaforen i lodrätt läge")
 *   och Före och under resan ("Längst ut på bryggorna i skärgården finns en rund fällbar skylt").
 * Strömmingen och badorten: destinationvaxholm.se, Historic Vaxholm ("rowed in every morning to the market square in Stockholm",
 *   "sometimes all the way out to Sandhamn", "late 1860s", "stinking sewers and no waste collection", "salt, malt, steam and mud bath").
 * Hallander: dagensps.se 5 och 8 september 2023 ("Tre gånger rundade Duo", "hedersgästen"), därför "så berättas det". Båten Duo, 1907: Sjöhistoriska museet.
 * Kvarnholmen: vrak.se, Louise Adelaide ("thrown several metres into the air", "1,600 barrels") och Sjöhistoriska museet 2011:2 (tio omkom under däck).
 * Gåtan: vaxholm.se, Vaxholm, Stockholms lås ("spärra Oxdjupet med stenförsänkningar") och museet Vrak, Äpplet ("sänktes 1659", "I december 2021 hittades").
 */
import type { Klipp, Ord } from './data'

const TUMME = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/'
const SIDA = 'https://commons.wikimedia.org/wiki/File:'
const foto = (mapp: string, fil: string, fotograf: string, licens: string) =>
  ({ url: `${TUMME}${mapp}/${fil}/1280px-${fil}`, kalla: `${SIDA}${fil}`, fotograf, licens })

export const FLER: Klipp[] = [
  {
    id: 'gata',
    namn: { sv: 'En gåta', en: 'A riddle', de: 'Ein Rätsel' },
    sv: [
      "Men du ska faktiskt få något att klura på medan vi åker. Om du skulle låsa Stockholm, alltså så att ingen kom in från havet, hur skulle du göra då?",
      "Jag säger inget förrän vi är framme.",
      "Och du, det finns saker att se på båda sidor. Så byt gärna plats ibland.",
    ],
    en: [
      "But you will get something to think about on the way. If you had to lock Stockholm, so nobody could come in from the sea, how would you do it?",
      "I say nothing until we are there.",
      "And you, there are things to see on both sides. So change seats now and then.",
    ],
  },
  {
    id: 'oar',
    namn: { sv: "Trettiotusen öar", en: "Thirty thousand islands", de: 'Dreißigtausend Inseln' },
    sv: [
      "Vet du hur många öar det finns i Stockholms skärgård? Över trettiotusen, om man räknar med alla kobbar och skär.",
      "Så om du tänkte hinna med alla i dag, då får du skynda dig.",
    ],
    en: [
      "Do you know how many islands there are in the Stockholm archipelago? More than thirty thousand, if you count every kobbe and every skär.",
      "So if you want to see them all today, you have to hurry.",
    ],
  },
  {
    id: 'semafor',
    namn: { sv: "Semaforen", en: "The semafor", de: 'Das Semafor' },
    sv: [
      "På många bryggor sitter det en rund skylt, längst ut. Den heter semafor.",
      "Ska du med båten så fäller du upp den. Annars vet inte skepparen att du står där.",
      "Och när det är mörkt får du lysa med en lampa.",
    ],
    en: [
      "On many jetties there is a round sign, at the very end. It is called a semafor.",
      "If you want the boat to pick you up, you turn it up. Otherwise the skipper does not know you are there.",
      "And when it is dark, you have to wave with a light.",
    ],
  },
  {
    id: 'stromming',
    namn: { sv: "Rodden med strömming", en: "Rowing the herring", de: 'Rudern mit Hering' },
    sv: [
      "Tänk dig att ro hela vägen mellan Vaxholm och Stockholm. Det gjorde fiskarna, i slutet av artonhundratalet.",
      "Strömmingen skulle vara färsk, så de rodde in den till torget varje morgon.",
      "Och för att få tag i den kunde de ro ända ut till Sandhamn.",
      "Så sitt kvar och njut, säger jag.",
    ],
    en: [
      "Imagine rowing the whole way between Vaxholm and Stockholm. The fishermen did that, in the late eighteen hundreds.",
      "The herring had to be fresh, so they rowed it in to the market every morning. Strömming, we call it.",
      "And to catch it, they could row all the way out to Sandhamn.",
      "So stay in your seat and enjoy, I say.",
    ],
  },
  {
    id: 'orn',
    namn: { sv: "Havsörnen", en: "The sea eagle", de: 'Der Seeadler' },
    sv: [
      "Titta upp en stund. Stockholms skärgård är ett av landets starkaste fästen för havsörnen.",
      "Ser du någon, så säg ingenting. Peka bara.",
    ],
    en: [
      "Look up for a while. The Stockholm archipelago is one of the strongest homes in Sweden for the sea eagle. Havsörn, we say.",
      "If you see one, say nothing. Just point.",
    ],
  },
  {
    id: 'bad',
    namn: { sv: "Badgästerna", en: "The bathers", de: 'Die Badegäste' },
    sv: [
      "På artonhundrasextiotalet började stockholmarna åka till Vaxholm för att få frisk luft. Det behövdes, för stan stank och ingen hämtade soporna.",
      "I Vaxholm kunde man bada kallt och varmt, i salt, i malt, i ånga och i gyttja.",
      "I gyttja, alltså. På semestern.",
    ],
    en: [
      "In the eighteen sixties the people of Stockholm started to go to Vaxholm for fresh air. They needed it. The city smelled bad, and nobody picked up the garbage.",
      "In Vaxholm you could take a cold bath or a warm bath, in salt, in malt, in steam and in mud.",
      "In mud. On your holiday.",
    ],
  },
  {
    id: 'hallander',
    namn: { sv: 'Skepparen som skröt', en: 'The skipper who bragged', de: 'Der Kapitän, der angab' },
    sv: [
      "Nu ska du få höra om en skeppare som inte kunde sluta skryta.",
      "Hallander hette han. Han körde ångbåten Express mellan Vaxholm och stan, och hon var snabbast av alla. Han avskydde motorbåtar, och gick gärna så nära dem att de blev nedstänkta.",
      "Till slut fick några båtägare nog. De lät bygga en racerbåt, och så gömde de den bakom en brygga i Vaxholm och väntade på honom.",
      "När Express lade ut följde de efter. Och här ute, när farleden öppnade sig, gav de full gas!",
      "De nöjde sig inte med att köra om. De körde runt honom. Tre varv! Och så vinkade de adjö.",
      "På kvällen åt de middag på Grand Hôtel, allihop. Hallander var hedersgäst.",
      "Så berättas det i alla fall. Det var 1907.",
    ],
    en: [
      "Now you will hear about a skipper who could not stop bragging.",
      "Hallander was his name. He ran the steamboat Express between Vaxholm and the city, and she was the fastest of them all. He hated motorboats, and liked to go so close that they got wet.",
      "In the end some boat owners had enough. They built a racing boat, and then they hid it behind a jetty in Vaxholm and waited for him.",
      "When Express left, they followed. And out here, when the water opened up, they gave it full speed!",
      "They were not happy with just passing him. They went around him. Three times! And then they waved goodbye.",
      "In the evening they all had dinner at the Grand Hôtel. Hallander was the guest of honour.",
      "That is how the story goes, anyway. It was 1907.",
    ],
  },
  {
    id: 'svar',
    namn: { sv: 'Gåtans svar', en: 'The answer to the riddle', de: 'Die Lösung des Rätsels' },
    sv: [
      "Jo, gåtan! Hur låste man Stockholm?",
      "Man fyllde igen vattnet.",
      "Jo, det är sant! Den djupa vägen in mot stan heter Oxdjupet, och där lät Gustav Vasa börja sänka sten. Då fick alla ta det trånga sundet förbi Vaxholm i stället, och där väntade kanonerna. Fästningen kallades Stockholms lås.",
      "Sen sänkte man gamla krigsskepp i Oxdjupet också. Ett av dem hette Äpplet, och hon var syster till Vasa.",
      "Hon ligger kvar där nere. Dykarna hittade henne 2021.",
      "Så Vasa, hon sjönk av misstag. Systern sänkte man med flit.",
      "Tack för sällskapet! Välkommen till Vaxholm.",
    ],
    svhem: [
      "Jo, gåtan! Hur låste man Stockholm?",
      "Man fyllde igen vattnet.",
      "Jo, det är sant! Den djupa vägen in mot stan heter Oxdjupet, och där lät Gustav Vasa börja sänka sten. Då fick alla ta det trånga sundet förbi Vaxholm i stället, och där väntade kanonerna. Fästningen kallades Stockholms lås.",
      "Sen sänkte man gamla krigsskepp i Oxdjupet också. Ett av dem hette Äpplet, och hon var syster till Vasa.",
      "Hon ligger kvar där nere. Dykarna hittade henne 2021.",
      "Så Vasa, hon sjönk av misstag. Systern sänkte man med flit.",
      "Tack för sällskapet! Välkommen till Stockholm.",
    ],
    en: [
      "Yes, the riddle! How did they lock Stockholm?",
      "They filled up the water.",
      "It is true! The deep way in to the city is called Oxdjupet, and there Gustav Vasa started to sink stone. So everybody had to take the narrow way past Vaxholm instead, and there the cannons were waiting. They called the fortress the Lock of Stockholm.",
      "Then they sank old warships in Oxdjupet too. One of them was called Äpplet, the Apple, and she was the sister of the ship Vasa.",
      "She is still down there. The divers found her in 2021.",
      "So Vasa, she sank by mistake. Her sister, they sank on purpose.",
      "Tack for the company! Welcome to Vaxholm.",
    ],
    enhem: [
      "Yes, the riddle! How did they lock Stockholm?",
      "They filled up the water.",
      "It is true! The deep way in to the city is called Oxdjupet, and there Gustav Vasa started to sink stone. So everybody had to take the narrow way past Vaxholm instead, and there the cannons were waiting. They called the fortress the Lock of Stockholm.",
      "Then they sank old warships in Oxdjupet too. One of them was called Äpplet, the Apple, and she was the sister of the ship Vasa.",
      "She is still down there. The divers found her in 2021.",
      "So Vasa, she sank by mistake. Her sister, they sank on purpose.",
      "Tack for the company! Welcome to Stockholm.",
    ],
  },
  {
    id: 'waldemar', liten: true,
    namn: { sv: 'Waldemarsudde', en: 'Waldemarsudde', de: 'Waldemarsudde' },
    lat: 59.3203, lng: 18.1135, km: 2.74, sida: 'v',
    foto: foto('7/76', 'Waldemarsudde%2C_jan_2017.jpg', 'Holger.Ellgaard', 'CC BY-SA 4.0'),
    sv: [
      "Ser du kvarnen där borta {sidan}? Slottet bredvid heter Waldemarsudde.",
      "Vad gör man om pappa är kung, men man hellre vill måla?",
      "Prins Eugen målade ändå. Landskap. Och han blev riktigt bra.",
      "När han dog fick staten alltihop, både huset och konsten. Så du får gå in och titta.",
    ],
    en: [
      "You see the windmill over there {sidan}? The palace next to it is called Waldemarsudde.",
      "What do you do if your father is the king, but you want to paint?",
      "Prince Eugen painted anyway. Landscapes. And he became really good.",
      "When he died the state got everything, the house and the art. So you can go in and look.",
    ],
  },
  {
    id: 'finnboda', liten: true,
    namn: { sv: 'Finnboda', en: 'Finnboda', de: 'Finnboda' },
    lat: 59.3155, lng: 18.125, km: 3.37, sida: 'h',
    foto: foto('8/8d', 'Finnboda_Mars_2014_05.jpg', 'Arild Vågen', 'CC BY-SA 3.0'),
    sv: [
      "Husen {sidan}, där under berget, det är Finnboda.",
      "Hit fick man flytta ut med varvet, för fartygen hade blivit så stora att de inte gick igenom Slussen.",
      "Hundra år senare byggde de skrov till oljeplattformar. Här, mitt emot Djurgården!",
    ],
    en: [
      "The houses {sidan}, under the hill, that is Finnboda.",
      "They had to move a shipyard out here, because the ships got too big for the lock in town.",
      "A hundred years later they built hulls for oil rigs. Here!",
    ],
  },
  {
    id: 'blockhus', liten: true,
    namn: { sv: 'Blockhusudden', en: 'Blockhusudden', de: 'Blockhusudden' },
    lat: 59.32085, lng: 18.15269, km: 5.05, sida: 'v',
    foto: foto('6/66', 'Stora_sj%C3%B6tullen_September_2024_01.jpg', 'ArildV', 'CC BY-SA 4.0'),
    sv: [
      "Det gula huset nere vid vattnet {sidan}, det är gamla tullen. Kom man till Stockholm med båt så var det där tullen låg.",
      "Men långt innan dess, på Gustav Vasas tid, stod det ett blockhus på udden, för att skydda inloppet.",
      "Så nog var man rädd för vem som kunde komma från havet. Fundera vidare på gåtan, du.",
    ],
    en: [
      "The yellow house by the water {sidan} is the old customs house. If you came to Stockholm by boat, this was the customs.",
      "But long before that, in the time of King Gustav Vasa, there was a blockhouse here, to protect the way in.",
      "So yes, they were afraid of who might come from the sea. Keep thinking about the riddle, you.",
    ],
  },
  {
    id: 'milles', liten: true,
    namn: { sv: 'Bågen i Nacka strand', en: 'The arc at Nacka strand', de: 'Der Bogen in Nacka strand' },
    lat: 59.31867, lng: 18.1599, km: 5.31, sida: 'h',
    foto: foto('f/fb', 'Gud_Fader_p%C3%A5_Himmelsb%C3%A5gen.jpg', 'OleNeitzel', 'CC BY 4.0'),
    sv: [
      "Och så han där uppe {sidan}, längst ut på bågen. Det är Gud, faktiskt.",
      "Skulpturen heter Gud Fader på Himmelsbågen. Carl Milles kom på den 1946, som ett fredsmonument när FN hade bildats.",
      "Den här stora gjorde hans gamla assistent, långt senare. När kungen kom och invigde den hade Milles varit död i fyrtio år.",
    ],
    en: [
      "And him up there {sidan}, at the end of the arc? That is God.",
      "God our Father on the Rainbow, it is called. Carl Milles had the idea in 1946, as a peace monument, when the United Nations was new.",
      "This big one was made by his old assistant, much later. When the King came to open it, Milles had been dead for forty years.",
    ],
  },
  {
    id: 'hasselud', liten: true,
    namn: { sv: 'Hasseludden', en: 'Hasseludden', de: 'Hasseludden' },
    lat: 59.3476, lng: 18.2466, km: 11.12, sida: 'h',
    foto: foto('c/cc', 'Hasseludden_01.JPG', 'Bengt Oberger', 'CC BY-SA 4.0'),
    sv: [
      "Titta upp i skogen {sidan}. Det där långa, mörka huset, vad tror du det är?",
      "Det är en japansk arkitekt som har ritat det. Men det var LO som byggde det, på sjuttiotalet, som en skola för sina medlemmar.",
      "Så där uppe satt facket på kurs.",
      "I dag är det ett spa.",
    ],
    en: [
      "Look up in the forest {sidan}. That long, dark house, what do you think it is?",
      "A Japanese architect drew it. But it was the Swedish trade unions who built it, in the seventies, as a school for their members.",
      "So up there the unions went to class.",
      "Today it is a spa.",
    ],
  },
  {
    id: 'gashaga', liten: true,
    namn: { sv: 'Gåshaga', en: 'Gåshaga', de: 'Gåshaga' },
    lat: 59.35686, lng: 18.23389, km: 12, sida: 'v',
    foto: foto('f/fb', 'G%C3%A5shaga_brygga.jpg', 'Udo Schröter', 'CC BY-SA 3.0'),
    sv: [
      "De ljusa husen vid vattnet {sidan} är Gåshaga.",
      "Och vad gjorde man på trettiotalet om man inte hade något jobb? Jo, man åkte hit ut och odlade sin egen potatis.",
      "Då låg det kolonistugor här, bland varven och oljecisternerna. Nu är det mesta borta.",
    ],
    en: [
      "The light houses by the water {sidan} are Gåshaga.",
      "And what did you do in the thirties if you had no job? Well, you came out here and grew your own potatoes.",
      "There were small cottages with gardens here, between the shipyards and the oil tanks. Most of it is gone now.",
    ],
  },
]

/** Svaret på gåtan. Blockhuset: Nationalstadsparken. Skansen i Vaxholm: samma källa som historien om kastellet. */
/** Barnspåret: samma platser och samma fakta, men korta och med något att leta efter. */
export const BARN: Record<string, Ord<string[]>> = {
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
  oar: {
    sv: ["Hur många öar tror du att det finns här? Gissa först!", "Över trettiotusen."],
    en: ["How many islands do you think there are here? Guess first!", "More than thirty thousand."],
  },
  semafor: {
    sv: ["Titta efter en rund skylt längst ut på bryggan. Den heter semafor.", "Fäller man upp den kommer båten och hämtar en."],
    en: ["Look for a round sign at the end of the jetty. It is called a semafor.", "If you turn it up, the boat comes to pick you up."],
  },
  stromming: {
    sv: ["Förr rodde fiskarna hela vägen till Stockholm med sin fisk. Varje morgon!", "Orkar du ro så långt?"],
    en: ["Long ago the fishermen rowed all the way to Stockholm with their fish. Every morning!", "Could you row that far?"],
  },
  orn: {
    sv: ["Titta upp i himlen. Här bor havsörnen.", "Ser du någon? Säg ingenting. Peka bara."],
    en: ["Look up at the sky. The sea eagle lives here.", "Do you see one? Say nothing. Just point."],
  },
  bad: {
    sv: ["Förr åkte folk till Vaxholm för att bada. I gyttja!", "Skulle du våga det?"],
    en: ["Long ago people went to Vaxholm to take a bath. In mud!", "Would you dare?"],
  },
  hallander: {
    sv: ["En gång körde en racerbåt tre varv runt ångbåten, precis här ute.", "Hur många varv skulle du köra?"],
    en: ["Once a racing boat went around the steamboat three times, right out here.", "How many times would you go around?"],
  },
  svar: {
    sv: ["Minns du gåtan? Hur låste man Stockholm?", "Man fyllde vattnet med sten och gamla skepp. Då kom ingen fram den vägen!"],
    en: ["Do you remember the riddle? How did they lock Stockholm?", "They filled the water with stone and old ships. Nobody could get in that way!"],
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
    sv: ['Titta! Där är borgen, på en egen liten ö.', 'Murarna är över två meter tjocka, och den hade 156 kanoner.', 'Bra spanat!'],
    en: ['Look! There is the fortress, on its own little island.', 'The walls are more than two metres thick, and it had 156 cannons.', 'Well spotted!'],
  },
}

/** Stämpelns bild för varje plats. */
export const STAMPEL = {
  kastell: 'flag', beck: 'wrench', waldemar: 'palette', finnboda: 'ship', kvarn: 'building', blockhus: 'lock', milles: 'sparkles', fjader: 'sailboat',
  hasselud: 'tree', gashaga: 'home', hoggarn: 'fuel', tynningo: 'sun', vaxholm: 'castle',
  berghamn: 'compass', runmaro: 'tree', ekno: 'binoculars', sandhamn: 'home',
  aspero: 'island', kopstadso: 'ship', bratten: 'sparkles', donso: 'fuel', vrango: 'flag',
} as const
