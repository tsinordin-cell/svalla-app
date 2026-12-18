/**
 * Long-tail SEO-kategorier för öar.
 * Varje kategori filtrerar OAR (öarna, inte fastlandsorterna) efter en heuristik (tags + facts + tagline).
 * Mål: ranka för kommersiell intent som "barnvänliga öar stockholm",
 * "öar nära nynäshamn", "lyxig skärgård".
 */

import { OAR, type Island } from '../o/island-data'

export type OarCategory = {
  slug: string
  title: string
  /** Kort rubrik på en rad för korten på /oar (Claes 2026-11-13). */
  kort: string
  hero: string
  description: string
  intro: string
  filter: (island: Island) => boolean
  searchTerms: string[]
}

export const OAR_CATEGORIES: OarCategory[] = [
  {
    slug: 'barnvanliga',
    kort: 'Barnvänliga öar',
    title: 'Barnvänliga öar i skärgården',
    hero: 'Skärgårdsöar som är perfekta för familjer',
    description: 'Hitta öar med sandstränder, lugna stigar, korta restider och boende som passar familjer med små barn. Vi har samlat de öar där hela familjen får plats.',
    intro: 'Skärgården är fantastisk med barn, men inte alla öar passar lika bra. Här finns bara öar som beskrivs som familj- eller barnvänliga eller har sandstrand, och som går att nå med reguljär båt, buss, färja eller bil. Öar som kräver egen båt är inte med, hur fina de än är. Restid och färdsätt står vid varje ö.',
    /*
      Filtret var en textsökning som inte hade med sidans löfte att göra.
      Taggen `naturreservat` räckte för att räknas som barnvänlig — så Svenska
      Högarna ("5–7 h med segelbåt"), Långskär, Storskär och Askö ("egen båt
      från Trosa, ingen reguljär trafik") stod som "perfekta för familjer".
      Vinga kom med för att "barndomsö" innehåller "barn". 46 öar, varav en
      dryg tredjedel omöjliga att nå med två barn och utan egen båt.

      Nu krävs att ön uttryckligen beskrivs som familj- eller barnvänlig (eller
      har sandstrand), OCH att den nås med reguljär båt, buss, färja eller bil.
      Öar som bara nås med egen båt, segelbåt eller kajak är inte med, hur fina
      de än är. Det ger 24 öar i stället för 46.

      Det riktiga svaret är en utvald flagga per ö, satt av någon som varit
      där — sidan säger "Svalla-utvalda", och det ska vara sant. Tills dess är
      det här den ärligaste heuristiken datan räcker till.
    */
    filter: (i) => {
      const text = `${i.tagline} ${i.facts.best_for} ${i.tags.join(' ')}`.toLowerCase().replace(/barndom/g, '')
      const familj = text.includes('familj') || /\bbarn/.test(text) || i.tags.includes('sandstrand')
      const gt = i.getting_there ?? []
      const reguljar = gt.length === 0 || gt.some(g => !/egen båt|segelbåt|kajak|charter|taxibåt/i.test(`${g.method} ${g.desc ?? ''}`))
      const t = (i.facts.travel_time ?? '').toLowerCase()
      const baraEgenBat = /segelbåt|egen båt|kajak/.test(t) && !/waxholm|buss|färja|tåg|bil/.test(t)
      return familj && reguljar && !baraEgenBat
    },
    searchTerms: ['barnvänliga öar stockholm', 'skärgården med barn', 'familjeö skärgården'],
  },
  {
    slug: 'dagstur-stockholm',
    kort: 'Dagstur från Stockholm',
    title: 'Öar du kan göra dagstur till från Stockholm',
    hero: 'Skärgårdsöar: dagstur från Stockholm',
    description: 'Öar du tar dig till på morgonen och hem på kvällen. Färjebåt eller pendelbåt från Strömkajen, Stavsnäs eller Nynäshamn. Inga övernattningar, bara perfekta dagsutflykter.',
    intro: 'En dagstur kräver att du är hemma till middag. Det betyder restid på max 2 h enkel väg, regelbundna båtar och tillräckligt på ön för att fylla 4 till 6 timmar. Det är öarna nedan.',
    filter: (i) => {
      const t = (i.facts.travel_time ?? '').toLowerCase()
      // Inkluderar grovt: "1 h", "1,5 h", "2 h" — exkluderar längre
      const isShort = /(\b30\s*min|\b1[,.]?\d?\s*h|\b2\s*h)/.test(t) && !t.includes('3 h') && !t.includes('4 h')
      const isStockholmRegion = i.region === 'norra' || i.region === 'mellersta' || i.region === 'södra'
      return isShort && isStockholmRegion
    },
    searchTerms: ['dagstur stockholm skärgård', 'öar nära stockholm', 'skärgården dagsutflykt'],
  },
  {
    slug: 'utan-bil',
    kort: 'Öar utan bil',
    title: 'Skärgårdsöar utan bil: kollektivt och med båt',
    hero: 'Öar du når utan bil',
    description: 'Pendelbåt från Strömkajen och Slussen tar dig direkt ut i skärgården. Här är öarna där du inte behöver bil eller bilfärja för att komma fram.',
    intro: 'Du behöver inte bil för att uppleva skärgården. Waxholmsbolagets båtar går direkt från Strömkajen, och flera öar nås med SL-buss + båt från Slussen. Här är öarna där det funkar.',
    filter: (i) => {
      const t = `${i.facts.travel_time} ${i.getting_there.map(g => `${g.method} ${g.from || ''}`).join(' ')}`.toLowerCase()
      return t.includes('strömkajen') || t.includes('waxholmsbåt') || t.includes('pendelbåt') || t.includes('slussen')
    },
    searchTerms: ['skärgården utan bil', 'kollektivt skärgården stockholm', 'pendelbåt skärgården'],
  },
  {
    slug: 'segling',
    kort: 'Öar för segling',
    title: 'Bästa öarna för segling',
    hero: 'Öar för seglare: gästhamnar, vindskydd och klassiker',
    description: 'Öar med välutrustade gästhamnar, säkra ankarplatser och seglartradition. Från Sandhamns klassiska KSSS-hamn till Bohusläns yttre kobbar.',
    intro: 'En seglares-ö behöver mer än fina vyer. Den behöver hamn, bränsle, service och plats för fler än din båt. Här är öarna där seglare faktiskt åker.',
    filter: (i) => i.harbors.length > 0
      || i.tags.some(t => ['segling', 'gästhamn'].includes(t))
      || i.activities.some(a => a.name.toLowerCase().includes('segl')),
    searchTerms: ['segla skärgården', 'gästhamn stockholm', 'seglartradition skärgården'],
  },
  {
    slug: 'romantiska',
    kort: 'Romantiska skärgårdsöar',
    title: 'Romantiska skärgårdsöar: för en weekend till två',
    hero: 'Öar för romantiska weekends',
    description: 'Stilla värdshus, havsutsikt, gourmetkök och plats att vara två. De öar där en weekend räcker för att bygga om hela förhållandet.',
    intro: 'Skärgården är som gjord för weekends till två, om du väljer rätt ö. Sandhamns Seglarhotell, Utö Värdshus, Pater Noster i Bohuslän. Spa, restaurang, vyer. Inga turistflockar.',
    filter: (i) => {
      const acc = i.accommodation.map(a => a.name + ' ' + a.type).join(' ').toLowerCase()
      const restNames = i.restaurants.map(r => r.name + ' ' + r.type).join(' ').toLowerCase()
      return acc.includes('hotell') || acc.includes('värdshus') || restNames.includes('värdshus')
        || i.tags.some(t => ['spa', 'havsbastu'].includes(t))
    },
    searchTerms: ['weekend skärgården', 'romantisk skärgård', 'spa skärgården'],
  },
  {
    slug: 'cykling',
    kort: 'Öar för cykling',
    title: 'Skärgårdsöar för cykling',
    hero: 'Cykelöar i skärgården',
    description: 'Öar med markerade cykelleder, cykeluthyrning vid hamnen och plats nog att fylla en hel dag på två hjul.',
    intro: 'Cykling i skärgården är det bästa sättet att se en hel ö på en dag. Utö och Möja är klassiker, men det finns fler. Här är öarna där cykel slår till fots.',
    filter: (i) => i.tags.includes('cykling') || i.activities.some(a => a.name.toLowerCase().includes('cykl')),
    searchTerms: ['cykla skärgården', 'cykelö stockholm', 'utö cykel'],
  },
  {
    slug: 'havsbastu',
    kort: 'Öar med havsbastu',
    title: 'Skärgårdsöar med havsbastu',
    hero: 'Bada bastu, och hoppa rätt i havet',
    description: 'Öar med bastu vid havskanten. Basta, hoppa i, basta igen. De bästa platserna för en av Sveriges mest underskattade upplevelser.',
    intro: 'Havsbastu är skärgårdens bästa hemlighet. Dörren går rätt ut mot havet. Du basta, hoppa i, basta igen. Här är öarna där det är bra utfört.',
    filter: (i) => i.tags.includes('havsbastu') || i.activities.some(a => a.name.toLowerCase().includes('bastu')),
    searchTerms: ['havsbastu skärgården', 'bada bastu öster', 'utö bastu'],
  },
  {
    slug: 'avskild',
    kort: 'Avskilda öar',
    title: 'Avskilda skärgårdsöar: bort från turistflocken',
    hero: 'Öar bort från turistflocken',
    description: 'Yttre skärgården och de mindre öarna. Färre besökare, mer natur, lugn ända ut. För dig som vill verkligen komma bort.',
    intro: 'Sandhamn och Vaxholm är full i juli. Det här är öarna där du faktiskt kan vara ifred: yttre skärgården, små öar, lite längre att åka men värt det.',
    filter: (i) => {
      const t = `${i.facts.character} ${i.tagline}`.toLowerCase()
      return t.includes('lugn') || t.includes('avskild') || t.includes('orörd') || t.includes('yttersk')
        || i.tags.some(tag => ['ytterskärgård', 'naturreservat', 'fyr'].includes(tag))
    },
    searchTerms: ['avskild skärgård', 'lugn ö', 'ytterskärgård'],
  },
  {
    // ASCII-slug. 'krogö' gav 404/500: Next matchar inte den percent-kodade
    // förfrågan mot en statisk param med å/ä/ö. Ändra inte tillbaka.
    slug: 'krogar',
    kort: 'Öar med bra krogar',
    title: 'Skärgårdsöar med riktigt bra krogar',
    hero: 'Öar för matälskare',
    description: 'Värdshus, gastronomi och bryggrestauranger värda att åka för. Sandhamn, Utö, Marstrand, men också mindre kända.',
    intro: 'Vissa åker till skärgården för att simma, andra för att äta. Här är öarna där krogarna är så bra att de är destinationen, inte bonusen.',
    filter: (i) => i.restaurants.length >= 3 && i.restaurants.some(r => r.type === 'Restaurang'),
    searchTerms: ['bästa krogen skärgården', 'mat skärgården', 'sandhamn restaurang'],
  },
  {
    slug: 'nara-nynashamn',
    kort: 'Öar nära Nynäshamn',
    title: 'Skärgårdsöar nära Nynäshamn',
    // Rättad 2026-11-09 (P0 20 del 3): båten från Nynäshamn går inte till Utö, Ornö eller Fjärdlång vår och höst, och Waxholmsbolagets båtar är inga färjor. Pendeltågets restid är uppmätt i SL:s tabell.
    hero: 'Söder om Stockholm: öar nära Nynäshamn',
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "22A NYNÄSHAMN – NÅTTARÖ – ÅLÖ", "Rånö" (läst 2026-12-08)
    // KÄLLA: https://waxholmsbolaget.se/reseplanering/resmal/uto — "Men från Årsta brygga i Haninge går det att resa till Utö sju till åtta gånger om dagen sommartid, lite mer sällan övrig tid på året." (läst 2026-11-09)
    // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/uto.html — "Kollektivtrafik: Pendeltåg till Västerhaninge. Buss till Årsta brygga. Waxholmsbåt året om till Gruvbryggan." (läst 2026-11-09)
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w21.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "21A ÅRSTA – UTÖ" (läst 2026-12-08)
    // KÄLLA: https://ornosjotrafik.se/ — "Bilfärja mellan Ornö och Dalarö", "Avgår från Hässelmara brygga på Ornö och Hotellbryggan på Dalarö." (läst 2026-11-09)
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/h19.pdf — "GÄLLER 2 APRIL 2026 – 18 JUNI 2026 OCH 17 AUGUSTI 2026 – 12 DECEMBER 2026", "19A STOCKHOLM – DALARÖ – ORNÖ (ÖSTRA SIDAN) – UTÖ", "Fjärdlång" (läst 2026-11-09)
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "19A DALARÖ – ORNÖ (ÖSTRA SIDAN) – MEFJÄRD"; uppmätt i tabellen: ingen brygga på Fjärdlång (läst 2026-12-08)
    description: 'Båt från Nynäshamn till Nåttarö, från Årsta brygga till Utö och från Dalarö till Ornö och, utom i vintertabellen, Fjärdlång. Södra skärgården är glesare och billigare än norr.',
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/h4343x.pdf — "Bålsta–Nynäshamn", "Giltig från och med 17 augusti till och med 12 december 2026."; uppmätt i tabellen: avg Stockholm City–Nynäshamn 59–65 min (läst 2026-11-09)
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v4343x.pdf — "Bålsta–Nynäshamn", "Giltig från och med 13 december 2026 till och med 20 juni 2027."; uppmätt i tabellen: avg Stockholm City–Nynäshamn 59–65 min (måndag–fredag 59 eller 65 min, lördag, söndag och helgdag 65 min) (läst 2026-12-08)
    intro: 'Södra skärgården är ofta glömd, fel. Från Nynäshamn går Waxholmsbolagets båt till Nåttarö, Rånö och Ålö, till Utö går båten året om från Årsta brygga i Haninge och till Ornö och Fjärdlång från Dalarö, men i vintertabellen 13 december 2026 till 11 april 2027 går linje 19 från Dalarö inte till Fjärdlång. Pendeltåget från Stockholm City till Nynäshamn tar 59 till 65 minuter. Här är öarna i den södra änden.',
    filter: (i) => {
      const t = `${i.facts.travel_time} ${i.getting_there.map(g => g.from || '').join(' ')}`.toLowerCase()
      return t.includes('nynäs') || i.region === 'södra'
    },
    searchTerms: ['öar nynäshamn', 'södra skärgården', 'utö nynäshamn'],
  },
]

export function getOarCategory(slug: string): OarCategory | undefined {
  return OAR_CATEGORIES.find(c => c.slug === slug)
}

export function islandsForCategory(slug: string): Island[] {
  const cat = getOarCategory(slug)
  if (!cat) return []
  // 2026-10-21: bara öar — fastlandsorterna och Kosterhavet (nationalpark) räknades förut med i "X öar".
  return OAR.filter(cat.filter)
}

// 2026-11-22 (beslut 4, Toms ja): Birka och Adelsö ligger i Mälaren, inte i
// skärgården (Länsstyrelsen Stockholm: Björkö naturreservat "ligger på Björkö
// i Mälaren"; båda har regionLabel 'Mälaren'). De listades under Mellersta.
// Region i datan är oförändrad, så kategorier som Dagstur från Stockholm och
// komma-dit-sidornas Stockholmsregler gäller som förut; bara listningen flyttas.
// 2026-11-23 (Toms ja): öarna med regionLabel 'Sörmlands skärgård' (Askö, Hartsö,
// Ringsö, Sävö, Stendörren, Kråmö, Fågelskär) får egen grupp i stället för
// Övriga Sverige. Alla sju har Länsstyrelsen Södermanlands reservatsidor som
// källa, t.ex. "Askö är en stor ö i Södermanlands skärgård" och "Ringsö är den
// största ön i Nyköpings skärgård". Region i datan är oförändrad.
export const gruppFor = (i: Island, grupper: Record<string, unknown>): string =>
  i.regionLabel === 'Mälaren' ? 'malaren'
    : i.regionLabel === 'Sörmlands skärgård' && 'sormland' in grupper ? 'sormland'
    : i.region in grupper ? i.region : 'mellersta'
