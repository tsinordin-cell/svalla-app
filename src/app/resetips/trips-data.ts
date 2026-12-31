export type StopType = 'transport' | 'mat' | 'kultur' | 'natur' | 'bad' | 'aktivitet' | 'boende'

export type TripStop = {
  name: string
  type: StopType
  desc: string
  tip?: string
  bookingUrl?: string   // direktlänk för bokning av just detta stopp
}

export type TripResource = {
  label: string         // t.ex. 'Waxholmsbolagets tidtabell'
  url: string
}

export type TripDifficulty = 'lätt' | 'medel' | 'krävande'

export type TransportTag = 'båt' | 'buss' | 'tåg' | 'bil' | 'cykel'

export type Trip = {
  slug: string
  title: string
  tagline: string
  duration: string
  startPoint: string
  transport: string
  transportTags: TransportTag[]
  season: string
  difficulty: TripDifficulty
  description: string
  stops: TripStop[]
  resources: TripResource[]   // officiella länkar för schema/bokning
  featured?: boolean           // redaktionellt val / veckans tips
  islandSlugs?: string[]
}

// Dolda resetips: finns kvar i filen men visas inte, länkas inte och står inte i sajtkartan.
// svartso-ost-och-lantliv dolt 2026-12-24 (Tom): posten saknar KÄLLA-rader helt, också för
// ostproducenten som bär rubriken. Tas fram igen när uppgifterna är belagda.
// Värdet är sidan som den gamla adressen tillfälligt leder till.
export const DOLDA_RESETIPS = new Map<string, string>([['svartso-ost-och-lantliv', '/o/svartso']])

const ALLA_RESETIPS: Trip[] = [
  // ─── FEATURED TURER ────────────────────────────────────────────────────────

  {
    slug: 'djuro-grinda-dagstur',
    title: 'Bil, glass och båt: Djurö till Grinda',
    tagline: 'En av skärgårdens bästa dagsrutter med bil, brygga och lunchstopp på Grinda.',
    duration: 'Heldag (ca 8 timmar)',
    startPoint: 'Stockholm city',
    transport: 'Bil + båt',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Maj till September',
    difficulty: 'lätt',
    featured: true,
    description: 'En perfekt skärgårdsdag som kombinerar det bästa av land och vatten. Du kör ut mot Djurö, besöker Vindö Bilgalleri i Djurhamn, äter glass på Glassvillan intill och kliver ombord på båten från Sollenkroka till Grinda för lunch på wärdshuset.',
    stops: [
      {
        // Rättat 2026-11-20 (Max): heter Vindö Bilgalleri och ligger inte i en lada. Uppgifter från
        // vindobilgalleri.se via sökning: Bredviksvägen 1, Djurhamn, över 100 bilar, öppet 11 till 16
        // under säsong, entré från 7 år.
        name: 'Vindö Bilgalleri',
        type: 'kultur',
        desc: 'Bilmuseum i Djurhamn med över 100 bilar, med tonvikt på sportbilar och moderna klassiker.',
        tip: 'Öppet sommartid kl 11 till 16, entré från 7 år. Kolla öppettiderna på hemsidan innan du åker.',
        bookingUrl: 'https://vindobilgalleri.se/',
      },
      {
        // Rättat 2026-11-20 (Max): glassen finns vid bilgalleriet, inte vid Sollenkroka brygga.
        // Glassvillan, Bredviksvägen 1b, granne med Vindö Bilgalleri (Bredviksvägen 1). Samma
        // öppettider som bilgalleriet sommartid enligt vindobilgalleri.se.
        name: 'Glassvillan vid Vindö Bilgalleri',
        type: 'mat',
        desc: 'Glasscafé med hantverksglass, granne med bilgalleriet på Bredviksvägen i Djurhamn.',
        tip: 'Samma öppettider som bilgalleriet sommartid. Ta glassen här innan du kör vidare till Sollenkroka brygga.',
      },
      {
        name: 'Båten från Sollenkroka till Grinda',
        type: 'transport',
        desc: 'Lokalbåten går flera gånger om dagen. Turen tar ca 20 minuter.',
        tip: 'Kolla Waxholmsbolagets tidtabell innan du åker hemifrån.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Lunch på Grinda Wärdshus',
        type: 'mat',
        desc: 'Skärgårdskök med fokus på lokala råvaror. Uteservering med utsikt mot vattnet.',
        tip: 'Boka bord i förväg på sommaren.',
        bookingUrl: 'https://grinda.se',
      },
      {
        name: 'Bad vid Grindas naturhamn',
        type: 'bad',
        desc: 'Klippor och klart vatten på östra sidan av ön.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
      { label: 'Grinda Wärdshus', url: 'https://grinda.se' },
    ],
    islandSlugs: ['grinda'],
  },

  {
    slug: 'sandhamn-ytterskargard',
    title: 'Sandhamn: ytterskärgårdens pärla',
    tagline: 'Lång båtresa, fantastisk strand och KSSS-hamnen med segelbåtar.',
    duration: 'Heldag (10 timmar)',
    // KÄLLA: https://www.stromma.com/globalassets/sweden/stockholm/product_timetables/02_excursions/cinderella/2027/cinderella_stockholm_sandhamn_2027.pdf — "Strandvägen - kajplats 14" (läst 2026-12-21)
    startPoint: 'Strandvägen kajplats 14, Stockholm',
    transport: 'Båt (Cinderellabåten)',
    transportTags: ['båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'lätt',
    featured: true,
    // KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ — "Sandhamn 2 tim 30 min" (läst 2026-12-21)
    // KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/ — "30 apr - 26 sep 2027" (läst 2026-12-21)
    description: 'Sandhamn är målet om du vill känna den riktiga ytterskärgården. Cinderellabåten från Strandvägen tar dig dit på cirka 2,5 timmar under säsongen 30 april–26 september 2027, resan är en del av upplevelsen. Väl framme väntar Trouvillestranden, KSSS-hamnen och Sandhamns Värdshus.',
    stops: [
      {
        name: 'Cinderellabåten från Strandvägen',
        type: 'transport',
        // KÄLLA: https://www.stromma.com/globalassets/sweden/stockholm/product_timetables/02_excursions/cinderella/2027/cinderella_stockholm_sandhamn_2027.pdf — "Strandvägen - kajplats 14" (läst 2026-12-21)
        desc: 'Avgår från Strandvägen kaj 14 (Nybroplan). Cirka 2,5 timmar med stopp längs vägen. Servering ombord och magnifik utsikt.',
        tip: 'Boka biljett i förväg under högsäsong, sittplatser på däck tar slut tidigt.',
        bookingUrl: 'https://www.stromma.com/sv-se/stockholm/cinderellabatarna/',
      },
      {
        name: 'KSSS-hamnen',
        type: 'kultur',
        desc: 'Kungliga Svenska Segel Sällskapets hemmahamn. Hundratals segelbåtar och en levande marina.',
      },
      {
        name: 'Trouvillestranden',
        type: 'bad',
        desc: 'Sandhamns bästa badstrand med vit sand. 10 minuter promenad från hamnen.',
        tip: 'Ta med picknick, stranden är lång och det finns gott om plats.',
      },
      {
        name: 'Lunch på Sandhamns Värdshus',
        type: 'mat',
        desc: 'Skärgårdsrätter och stor uteservering.',
        tip: 'Boka bord, fullsatt nästan varje dag i juli.',
        bookingUrl: 'https://www.sandhamn.com',
      },
    ],
    resources: [
      { label: 'Cinderellabåtarna: tidtabell och biljetter (Strömma)', url: 'https://www.stromma.com/sv-se/stockholm/cinderellabatarna/' },
      { label: 'Sandhamns Värdshus', url: 'https://www.sandhamn.com' },
    ],
    islandSlugs: ['sandhamn'],
  },

  {
    slug: 'uto-cykeldag',
    title: 'Utö på cykel: gruvan, bastun och havet',
    tagline: 'Cykla runt en av skärgårdens vackraste öar med stopp vid gruvmuseum och havsbastu.',
    duration: 'Heldag (10 till 12 timmar)',
    // Rättad 2026-11-09 (P0 20 del 3): båten från Nynäshamn går vår och höst till Ålö, inte till Utö. Året om går båten till Utö från Årsta brygga.
    // KÄLLA: https://waxholmsbolaget.se/reseplanering/resmal/uto — "Men från Årsta brygga i Haninge går det att resa till Utö sju till åtta gånger om dagen sommartid, lite mer sällan övrig tid på året.", "Till Årsta brygga kommer du med pendeltåg och sedan buss." (läst 2026-11-09)
    // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/uto.html — "Bil: Nynäsvägen (väg 73) söderut. Skyltad avfart mot Årsta brygga.", "Kollektivtrafik: Pendeltåg till Västerhaninge. Buss till Årsta brygga. Waxholmsbåt året om till Gruvbryggan." (läst 2026-11-09)
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/h846.pdf — "Västerhaninge station–Årsta (–Årsta slott)", "Årsta brygga", "Giltig 18 mars–18 juni samt 17 augusti–12 december 2026" (läst 2026-11-09)
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v846.pdf — "846 Västerhaninge station–Årsta (–Årsta slott)", "Årsta brygga", "Giltig 13 december 2026–20 juni 2027 samt 16 augusti–11 december 2027" (läst 2026-12-08)
    startPoint: 'Årsta brygga i Haninge (bil, eller pendeltåg till Västerhaninge + buss 846)',
    transport: 'Bil eller tåg och buss + båt + cykel',
    transportTags: ['tåg', 'båt', 'cykel'] as TransportTag[],
    season: 'Maj till September',
    difficulty: 'medel',
    featured: true,
    description: 'Utö är en av de stora skärgårdsöarna med riktigt karaktär: en aktiv järngruva på 1700-talet, cykelleder genom barrskog och havsbastu som håller hög klass.',
    stops: [
      {
        // Rättad 2026-11-09 (P0 20 del 3): båten från Nynäshamn går till Ålö vår och höst och till Gruvbryggan bara sommartid. Vägen från Ålö går genom skjutfältet.
        // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/uto.html — "Kollektivtrafik: Pendeltåg till Västerhaninge. Buss till Årsta brygga. Waxholmsbåt året om till Gruvbryggan." (läst 2026-11-09)
        name: 'Båten till Utö',
        type: 'transport',
        // KÄLLA: https://waxholmsbolaget.se/reseplanering/resmal/uto — "Men från Årsta brygga i Haninge går det att resa till Utö sju till åtta gånger om dagen sommartid, lite mer sällan övrig tid på året.", "Under sommaren går även Nord/Sydlinjen via Utö." (läst 2026-11-09)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/h21.pdf — "GÄLLER 2 APRIL 2026 – 18 JUNI 2026 OCH 17 AUGUSTI 2026 – 12 DECEMBER 2026", "21A ÅRSTA – UTÖ"; uppmätt i tabellen: Årsta brygga–Gruvbryggan (Utö) 35–75 min (läst 2026-11-09)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w21.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "21A ÅRSTA – UTÖ", "Årsta brygga"; uppmätt i tabell 21A: Årsta brygga–Gruvbryggan 50–75 min på 15 turer, 55 min på 9 av dem; tur 2107 (måndag–torsdag 18.00) angör inte Gruvbryggan, bara Näsudden och Spränga (läst 2026-12-08)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/s40.pdf — "GÄLLER 22 JUNI 2026 – 16 AUGUSTI 2026", "40B NORDSYDLINJEN: NYNÄSHAMN – SANDHAMN – ARHOLMA / NORRTÄLJE", "Gruvbryggan (Utö)"; uppmätt i tabellen: Nynäshamn–Gruvbryggan (Utö) 80 min (läst 2026-11-09)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/h22.pdf — "GÄLLER 2 APRIL 2026 – 18 JUNI 2026 OCH 17 AUGUSTI 2026 – 12 DECEMBER 2026", "22A NYNÄSHAMN – NÅTTARÖ – ÅLÖ"; uppmätt i tabellen: ingen brygga på Utö (läst 2026-11-09)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "22A NYNÄSHAMN – NÅTTARÖ – ÅLÖ", "Rånö", "Ålö"; uppmätt i tabellen: ingen brygga på Utö (läst 2026-12-08)
        // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/alo-rano.html — "Ålö har broförbindelse med Utö medan Rånö nås med reguljär Waxholmsbåt." (läst 2026-11-09)
        desc: 'Waxholmsbolagets båt går året om från Årsta brygga i Haninge till Gruvbryggan, 35 till 75 minuter enligt vår- och hösttabellen 2026 (tabell 21), som gällde till 12 december 2026, och 50 till 75 minuter enligt vintertabellen 13 december 2026 till 11 april 2027. Sommartid går också Nord/Sydlinjen från Nynäshamn till Gruvbryggan, 1 timme och 20 minuter (2026: 22 juni till 16 augusti). Vår och höst, och enligt vintertabellen 13 december 2026 till 11 april 2027 även på vintern, går båten från Nynäshamn i stället till grannön Ålö, som har bro till Utö.',
        // KÄLLA: https://kund.printhuset-sthlm.se/sl/h846.pdf — "Västerhaninge station–Årsta (–Årsta slott)", "Årsta brygga" (läst 2026-11-09)
        // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/uto.html — "Bil: Nynäsvägen (väg 73) söderut. Skyltad avfart mot Årsta brygga.", "Den största delen av södra Utö har varit militärt skjutfält sedan 1940-talet.", "Tillträdesförbud på Utö skjutfält vissa tider. Info på försvarsmaktens hemsida eller på 010 - 823 30 00" (läst 2026-11-09)
        // KÄLLA: https://stockholmarchipelagotrail.com/section/uto-alo-connector-2/ — "The gravel road can take you all the way south to the ferry quay on Ålö and Båtshaket, or all the way north to Gruvbryggan on Utö and all the services available there.", "It passes through an active military firing range, which is located on both sides of the road." (läst 2026-11-09)
        // KÄLLA: https://www.forsvarsmakten.se/regler-och-tillstand/skjutfalt-och-forbud/ — "Skjutfält och förbud", "Utö skjutfält", "Observera att verksamheten kan ändras med kort varsel. Det är alltid informationstavlorna på plats som gäller i första hand." (läst 2026-11-09)
        tip: 'Från Stockholm: pendeltåg till Västerhaninge och buss 846 till Årsta brygga, eller bil till Årsta brygga. Kommer du via Ålö går grusvägen till Gruvbryggan genom Utö skjutfält, där det vissa tider är tillträdesförbud. Information om förbuden finns på Försvarsmaktens webbplats under Skjutfält och förbud eller på telefon 010-823 30 00, och på plats gäller informationstavlorna i första hand.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Cykelhyra vid bryggan',
        type: 'aktivitet',
        desc: 'Elcyklar och vanliga cyklar vid Utö Värdshus. Boka i förväg på sommaren.',
        bookingUrl: 'https://www.utovardshus.se/aktiviteter',
      },
      {
        name: 'Utö Gruvmuseum',
        type: 'kultur',
        desc: 'Sveriges äldsta järngruva, aktiv 1150 till 1879. Öppen för besökare sommar.',
        tip: 'Öppettider varierar, verifiera via Utö Värdshus hemsida.',
        bookingUrl: 'https://www.utovardshus.se',
      },
      {
        name: 'Havsbastu på Utö Värdshus',
        type: 'bad',
        desc: 'En av skärgårdens finaste havsbastuupplevelser. Kvällspass med solnedgången är bäst.',
        tip: 'Boka bastutid i förväg, kvällspassen fylls snabbt.',
        bookingUrl: 'https://www.utovardshus.se/aktiviteter',
      },
      {
        name: 'Middag på Utö Värdshus',
        type: 'mat',
        desc: 'Klassiskt värdshus med lokalt skärgårdskök och havsutsikt.',
        bookingUrl: 'https://www.utovardshus.se',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell (Utö)', url: 'https://waxholmsbolaget.se/tidtabeller' },
      { label: 'Utö Värdshus: bokning och aktiviteter', url: 'https://www.utovardshus.se' },
    ],
    islandSlugs: ['uto'],
  },

  {
    // Ny 2026-11-16: första dagsplanen på västkusten. Alla uppgifter lästa 2026-11-16.
    // KÄLLA: https://www.vastsverige.com/kungalv/marstrand/ — "Strax norr om Göteborg ligger Marstrand.", "Längst ut i väster i Kungälvs kommun", "Efter en kort färjetur över sundet befinner du dig på själva Marstrandsön"
    // KÄLLA: https://carlsten.se/vagbeskrivning/ — "Eftersom biltrafik är förbjuden på Marstrandsön får du som åker du bil eller buss ta personfärjan från Koön till Marstrandsön."
    slug: 'marstrand-fastning-och-klippor',
    title: 'Marstrand: fästningen, klipporna och havet',
    tagline: 'Buss från Göteborg, två minuter med färjan och en bilfri ö med fästning, vandringsled och bad.',
    duration: 'Heldag',
    startPoint: 'Nils Ericsonterminalen, Göteborg',
    transport: 'Buss + färja',
    transportTags: ['buss', 'båt'] as TransportTag[],
    // KÄLLA: https://carlsten.se/oppettider-och-priser/ — 2026: "1 juni – 30 juni 2026 Öppet alla dagar", "1 juli – 9 augusti 2026 Öppet alla dagar", "10 – 23 augusti 2026 Öppet alla dagar", "24 – 31 augusti 2026 Öppet: 11.00 – 17.00"
    season: 'Juni till augusti',
    // KÄLLA: https://www.vastsverige.com/kungalv/leder/marstrand-vandringsleder/ — "huvudleden runt ön har svårighetsgrad lätt"
    difficulty: 'lätt',
    description: 'Marstrand ligger strax norr om Göteborg, längst ut i Kungälvs kommun. Du tar bussen till Koön och personfärjan över sundet till Marstrandsön, där det inte går några bilar. På toppen ligger Carlstens fästning, och runt hela ön går en vandringsled med flera ställen för ett dopp från klipporna.',
    stops: [
      {
        // KÄLLA: https://www.vastsverige.com/kungalv/leder/marstrand-vandringsleder/ — "Hållplatsen heter Marstrands färjeläge.", "från Nils Ericson Terminalen i Göteborg till Marstrands färjeläge"
        // KÄLLA: https://carlsten.se/vagbeskrivning/ — bussen "går dagligen från Nils Ericsonsterminalen vid Göteborgs centralstation", "på Koön endast 30 meter från färjeläget"
        // Linjenummer och restid anges inte: källorna anger olika linjer (302 och Marstrands Express).
        name: 'Buss till Marstrands färjeläge',
        type: 'transport',
        desc: 'Bussen går från Nils Ericsonterminalen i Göteborg till hållplatsen Marstrands färjeläge på Koön, en kort bit från färjan.',
        tip: 'Sök resan i Västtrafiks reseplanerare innan du åker.',
        bookingUrl: 'https://www.vasttrafik.se',
      },
      {
        // KÄLLA: https://www.vastsverige.com/kungalv/produkter/farja-koon-marstrand/ — "Marstrandsfärjan avgår regelbundet dygnet runt och tar endast två minuter. Sena kvällar och nätter behöver färjan förbeställas", "Det är Kungälvs kommun som ansvarar för Marstrandsfärjan."
        // KÄLLA: https://carlsten.se/vagbeskrivning/ — "Dagtid går den varje kvart", "Restid: ca 2 minuter."
        // KÄLLA: https://www.marstrandsfarja.se — "Biljetter gäller tur och retur från färjeläget på Koön till Marstrandsön."
        name: 'Färjan över till Marstrandsön',
        type: 'transport',
        desc: 'Personfärjan går dygnet runt och överfarten tar ungefär två minuter. Dagtid går den varje kvart.',
        // KÄLLA: https://www.marstrandsfarja.se/om-farjetrafiken/tidtabell — "Går på beställning | senast 5 minuter före avresa" (läst 2026-12-21)
        tip: 'Biljetten köper du på marstrandsfarja.se och den gäller tur och retur från Koön. Sena kvällar och nätter går en del turer bara på beställning, och då trycker du på knappen vid färjeläget senast 5 minuter före avgång.',
        bookingUrl: 'https://www.marstrandsfarja.se',
      },
      {
        // KÄLLA: https://www.sfv.se/vara-fastigheter/sverige/vastra-gotalands-lan/carlstens-fastning-marstrand — "Fästningen har även fungerat som fängelse och som mest satt här 232 fångar. Den mest beryktade var 'Lasse-Maja'", "Tre fängelseceller från mitten av 1800-talet finns bevarade"
        // KÄLLA: https://carlsten.se/oppettider-och-priser/ — "Ordinarie guidade turer nedan ges på svenska och ingår i entréavgiften till fästningen. En guidad tur tar ca 45 minuter."
        // KÄLLA: https://carlsten.se/vagbeskrivning/ — "går du enklast åt höger längs kajen. Efter ca 200 meter svänger du vänster in på Kungsgatan.", "Sista biten på Kungsgatan är en brant backe."
        name: 'Carlstens fästning',
        type: 'kultur',
        desc: 'Fästningen ligger högst upp på ön och var också ett fängelse. Den mest kända fången var tjuven Lasse Maja, och tre fängelseceller från mitten av 1800-talet finns bevarade. De ordinarie guidade turerna är på svenska, ingår i entrén och tar ungefär 45 minuter.',
        tip: 'Från färjan går du höger längs kajen och sedan uppför Kungsgatan. Sista biten är en brant backe. Kolla öppettider och tider för guidade turer innan du åker.',
        bookingUrl: 'https://carlsten.se/oppettider-och-priser/',
      },
      {
        // KÄLLA: https://carlsten.se/carlstens-vaffelcafe/ — "Du hittar oss vid fästningens entré och du behöver inte köpa entré till fästningen för att komma till oss.", "Våfflor, Sallader, Pajer, Smörgåsar, Glass, Kaffe", "Vi öppnar igen till påsken 2027."
        name: 'Fika på Carlstens våffelcafé',
        type: 'mat',
        desc: 'Caféet ligger vid fästningens entré och du behöver inte köpa entré för att komma dit. Våfflor, pajer, sallad och smörgåsar.',
        tip: 'Caféet har säsongsöppet. Säsongen 2027 börjar till påsk.',
        bookingUrl: 'https://carlsten.se/carlstens-vaffelcafe/',
      },
      {
        // KÄLLA: https://www.vastsverige.com/kungalv/leder/marstrand-vandringsleder/ — "Vandringsleden runt hela ön är cirka 5 kilometer lång och tar en timme utan stopp", "beskåda de sällsynta, röda näckrosorna i Näckrosdammen", "Nålsögat, en trång passage mellan två klippblock", "vid Skallens fyr och beskådar mötet mellan de två haven Skagerrak och Kattegatt", "Bitvis kan det vara svårt att se vart leden går."
        // KÄLLA: https://www.lansstyrelsen.se/vastra-gotaland/besoksmal/naturreservat/marstrand.html — "Runt Marstrand går en fem kilometer lång vandringsled."
        name: 'Vandringsleden runt ön',
        type: 'natur',
        desc: 'Leden runt Marstrandsön är ungefär fem kilometer och tar en timme utan stopp. På vägen finns Näckrosdammen, den smala passagen Nålsögat och Skallens fyr, där du ser ut över mötet mellan Skagerrak och Kattegatt.',
        tip: 'Bitvis kan det vara svårt att se vart leden går, så ta med ledkartan från Västsverige.',
        bookingUrl: 'https://www.vastsverige.com/kungalv/leder/marstrand-vandringsleder/',
      },
      {
        // KÄLLA: https://www.vastsverige.com/kungalv/leder/marstrand-vandringsleder/ — "kan du stanna till på flera ställen för ett dopp i havet", "nakenbadet vid Svarte Udde", "vid Strandverket finns ett bad anpassat för barn"
        name: 'Bad från klipporna',
        type: 'bad',
        desc: 'Längs leden finns flera ställen för ett dopp. Vid Svarte Udde ligger ett nakenbad, och vid Strandverket finns ett bad anpassat för barn.',
      },
    ],
    resources: [
      { label: 'Västtrafiks reseplanerare', url: 'https://www.vasttrafik.se' },
      { label: 'Marstrandsfärjan: biljetter och tidtabell', url: 'https://www.marstrandsfarja.se' },
      { label: 'Carlstens fästning: öppettider', url: 'https://carlsten.se/oppettider-och-priser/' },
      { label: 'Vandra på Marstrand (Västsverige)', url: 'https://www.vastsverige.com/kungalv/leder/marstrand-vandringsleder/' },
    ],
    islandSlugs: ['marstrand'],
  },

  {
    slug: 'vaxholm-klassiker',
    title: 'Vaxholm på en dag: fästning, hav och lunch',
    tagline: 'Skärgårdens port, en heldagsklassiker med båt från Stockholm.',
    duration: 'Halvdag till heldag (5 till 8 timmar)',
    startPoint: 'Strömkajen, Stockholm',
    transport: 'Båt',
    transportTags: ['båt'] as TransportTag[],
    season: 'Hela året',
    difficulty: 'lätt',
    // KÄLLA: https://waxholmsbolaget.se/reseplanering/resmal/vaxholm — "Båtresan från Strömkajen tar bara en timme" (läst 2026-12-21)
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf — "Tur 1301 MÅNDAG: Strömkajen (Stockholm) 07.30 … Vaxholm 08.47/08.50" (läst 2026-12-21)
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w9.pdf — "0923 FREDAG (Waxholm I): Strömkajen 17.00 … Vaxholm 18.34/18.35" (läst 2026-12-21)
    description: 'Vaxholm är det närmaste du kommer äkta skärgårdskänsla utan att åka långt. Waxholmsbåten tar dig dit på en till en och en halv timme, fästningen imponerar på alla åldrar och gamla stan bjuder på träkåkar och trevliga kaféer.',
    stops: [
      {
        name: 'Waxholmsbåten från Strömkajen',
        type: 'transport',
        // KÄLLA: https://waxholmsbolaget.se/reseplanering/resmal/vaxholm — "övrig tid på året går det flera per dag" (läst 2026-12-21)
        desc: 'En till en och en halv timme genom den inre skärgården i vintertabellen 13 december 2026–11 april 2027. Utanför sommaren går det flera turer om dagen.',
        tip: 'Sitt på däck oavsett väder, utsikten är värd det.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Vaxholms fästning',
        type: 'kultur',
        // KÄLLA: vaxholmsfastning.se/historik (2026-08-25) + SFV — blockhus i borjan av 1500-talet, Gustav Vasas nya och kraftigare fastning 1548, kastellet 1833-1863
        desc: 'Fästningsö med museum: platsen befästes i början av 1500-talet, Gustav Vasas kraftigare fästning kom 1548 och dagens kastell byggdes 1833 till 1863. Nås med liten färja från hamnen.',
        tip: 'Guidad tur tar 45 min och är väl värd pengarna.',
        bookingUrl: 'https://www.vaxholmsfastning.se',
      },
      {
        name: 'Lunch på Waxholms Hotell',
        type: 'mat',
        desc: 'Klassiskt skärgårdshotell med uteservering i hamnen. Räkor och svenska klassiker.',
        tip: 'Räksmörgåsen är legendarisk.',
        bookingUrl: 'https://www.waxholmshotell.se',
      },
      {
        name: 'Gamla stan i Vaxholm',
        type: 'kultur',
        desc: 'Välbevarade trävillor och stenläggda gator längs kanalen.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
      { label: 'Vaxholms fästning', url: 'https://www.vaxholmsfastning.se' },
      { label: 'Waxholms Hotell', url: 'https://www.waxholmshotell.se' },
    ],
    islandSlugs: ['vaxholm'],
  },

  // ─── ÖVRIGA TURER ──────────────────────────────────────────────────────────

  {
    slug: 'fjaderholmarna-snabbtur',
    title: 'Fjäderholmarna: skärgård på en timme från stan',
    tagline: 'Närmaste skärgårdsön från city. Perfekt för en spontan eftermiddag.',
    duration: 'Halvdag (3 till 4 timmar)',
    startPoint: 'Skeppsbron i Gamla stan eller Strandvägen, Stockholm',
    transport: 'Båt',
    transportTags: ['båt'] as TransportTag[],
    season: 'Maj till September',
    difficulty: 'lätt',
    // KÄLLA: https://www.kungligaslotten.se/download/18.16d82aa19d24cb639bac92/1774540689906/Fjaderholmsguiden_KDF_2026.pdf — "Take the boat from Slussen or Nybroplan to these historic islands | During the 25-minute boat trip" (läst 2026-12-21)
    description: 'Fjäderholmarna är Stockholms närmaste skärgårdsö, 25 minuter med båt från Gamla stan. Hantverksbod, bryggerier, klippbad. Inget behöver bokas i förväg.',
    stops: [
      {
        name: 'Fjäderholmslinjen från Skeppsbron i Gamla stan',
        type: 'transport',
        desc: 'Cirka 25 minuter. Båten stannar vid Nacka Strand om du säger till ombord.',
        // KÄLLA: https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/fjaderholmarna/ — "Strandvägen, kajplats 13 | Nacka Strand, vid pontonbryggan | Vissa turer stannar även vid Nacka Strand | Vi tar dig dit på 30 minuter från centrala Stockholm." (läst 2026-12-21)
        // KÄLLA: https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/fjaderholmarna/ — "Från maj 2027 | 1 maj – 17 juni & 16 augusti – 12 september | 18 juni – 15 augusti" (läst 2026-12-21)
        tip: 'Strömmas båt från Strandvägen kajplats 13 är ett alternativ, cirka 30 minuter. Den går inte vintertid, utan 1 maj–12 september 2027.',
        bookingUrl: 'http://www.fjaderholmslinjen.se/valkommen/index.asp',
      },
      {
        name: 'Fjäderholmarnas glasshytta',
        type: 'kultur',
        desc: 'Se glasblåsare arbeta och köp med dig ett handblåst minne.',
      },
      {
        name: 'Klippbad',
        type: 'bad',
        desc: 'Välbearbetade klippor runt hela ön med stegar ner i havet.',
        tip: 'Ta med handduk och badkläder.',
      },
      {
        name: 'Lunch på Fjäderholmarnas Krog',
        type: 'mat',
        desc: 'Räkor, grillad fisk och skärgårdsklassiker.',
        tip: 'Boka bord, populärt med stockholmare på lunch.',
        bookingUrl: 'https://www.fjaderholmarnas.se',
      },
    ],
    resources: [
      { label: 'Fjäderholmsbåtarna: avgångstider', url: 'https://stromma.com/stockholm/fjaderholmarna' },
      { label: 'Fjäderholmarnas Krog', url: 'https://www.fjaderholmarnas.se' },
    ],
    islandSlugs: ['fjaderholmarna'],
  },

  {
    slug: 'finnhamn-naturdag',
    title: 'Finnhamn: vandring, bad och stillhet',
    tagline: 'En av skärgårdens bästa öar för vandring och naturupplevelser utan folkmassor.',
    duration: 'Heldag eller övernattning',
    startPoint: 'Strömkajen, Stockholm',
    transport: 'Båt',
    transportTags: ['båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'medel',
    description: 'Finnhamn är ett av skärgårdens bästa naturmål: stor nog för en dags vandring, liten nog för att känna att du har ön för dig själv.',
    stops: [
      {
        name: 'Waxholmsbåten till Finnhamn',
        type: 'transport',
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf — "1301 MÅNDAG (Dalarö HG): Strömkajen 07.30 … Boda brygga 10.10/10.15 … Södra Ingmarsö 12.00b … Finnhamn 12.25b, Husarö 12.40" (läst 2026-12-21)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "10A ÅSÄTTRA – NORRA INGMARSÖ – HUSARÖ – MÖJA", "GÄLLER ISFRI PERIOD"; uppmätt tur för tur Åsättra brygga till Finnhamn i 10A: 30 till 55 min (MÄTT), "Beställ resan i SL-appen, på Waxholmsbolagets webb eller via kundtjänst", flera av turerna är märkta b vid Finnhamn eller går som beställningstur B eller C (läst 2026-12-24)
        // KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/ — "30 apr - 26 sep 2027" (läst 2026-12-21)
        desc: 'I vintertabellen 13 december 2026–11 april 2027 går linje 13 direkt från Strömkajen till Finnhamn på 4 tim 50 min till 5 tim 40 min, och stoppet vid Finnhamn måste beställas i förväg. Snabbare är linje 10 från Åsättra på Ljusterö, 30 till 55 minuter när det är isfritt. Flera av turerna måste beställas i förväg. Cinderellabåtarnas säsong 2027 är 30 april–26 september. Fantastisk utsikt längs hela rutten.',
        tip: 'Kolla tidtabellen noga, begränsat med avgångar på vardagar.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Vandring runt norra Finnhamn',
        type: 'natur',
        desc: 'Välmarkerade leder genom barrskog och ut på klippor med havsvy. Ca 6 km.',
        tip: 'Ta med karta, sidostigar kan förvirra.',
      },
      {
        name: 'Klippbad på östra udden',
        type: 'bad',
        desc: 'Öppna klippor mot ytterskärgården. Klart och friskt vatten.',
      },
      {
        name: 'Lunch på Finnhamnsgården',
        type: 'mat',
        desc: 'Enkel husmanskost och kaffe i ett gammalt skärgårdslanderi.',
        tip: 'Kom senast 13.00. De stänger tidigt och har begränsat med mat.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
    ],
    islandSlugs: ['finnhamn'],
  },

  {
    slug: 'moja-autentisk-skargard',
    title: 'Möja: äkta skärgård utan turistfällan',
    tagline: 'En av de sista öarna med fast befolkning och genuin skärgårdskultur.',
    duration: 'Heldag eller övernattning',
    startPoint: 'Strömkajen, Stockholm',
    transport: 'Båt',
    transportTags: ['båt'] as TransportTag[],
    season: 'Maj till September',
    difficulty: 'lätt',
    description: 'Möja är en av de få öar i Stockholms skärgård med en levande lokal befolkning året om. Här finns byhandel, vandringsleder och en känsla av att uppleva hur livet faktiskt ser ut i skärgården.',
    stops: [
      {
        name: 'Waxholmsbåten till Möja',
        type: 'transport',
        desc: 'Drygt 3 timmar från Stockholm. Ta morgonbåten för att maximera tid på ön.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Möja byhandel',
        type: 'kultur',
        desc: 'En av skärgårdens sista riktiga lanthandlar. Köp med dig lokala produkter.',
        tip: 'Öppettider varierar, verifiera via telefon eller på plats.',
      },
      {
        name: 'Vandring till Möjas sydspets',
        type: 'natur',
        desc: 'Smal led genom lummig skog ut till klippor med öppen havsutsikt. Ca 4 km tur och retur.',
      },
      {
        name: 'Möja Café',
        type: 'mat',
        desc: 'Hembakade bullar och enkel lunch. Öppen sommarsäsong.',
        tip: 'Kontrollera öppettiderna i förväg. De varierar.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
    ],
    islandSlugs: ['moja'],
  },

  {
    slug: 'dalaro-sommarklassiker',
    title: 'Dalarö: historia, bad och sommarhäng',
    tagline: 'Pittoresk skärgårdsstad med stockhusvillor, kajakuthyrning och härliga bad.',
    duration: 'Halvdag till heldag (4 till 8 timmar)',
    startPoint: 'Stockholm (bil via E18)',
    transport: 'Bil',
    transportTags: ['bil'] as TransportTag[],
    season: 'Maj till September',
    difficulty: 'lätt',
    description: 'Dalarö är en av de mest välbevarade skärgårdssamhällena i Stockholms skärgård. En timmes bilresa och du är framme, utan att behöva ta båt.',
    stops: [
      {
        name: 'Bil till Dalarö',
        type: 'transport',
        desc: 'Ca 1 timme bil från Stockholm via E18/E20. Parkering vid Dalarö hamn.',
        tip: 'Kom tidigt på sommarlördagar, parkering fylls upp.',
      },
      {
        name: 'Dalarö hamn och gamla stan',
        type: 'kultur',
        desc: 'Välbevarade trävillor och charmig hamnmiljö från 1800-talet.',
      },
      {
        name: 'Klippbad',
        type: 'bad',
        desc: 'Klippor och bryggor strax utanför byn. Ta med picknick.',
        tip: 'Litet café vid badplatsen med glass och dryck.',
      },
      {
        name: 'Kajaktur från Dalarö',
        type: 'aktivitet',
        desc: 'Uthyrning vid hamnen. Paddla ut till närmaste holmar.',
        tip: 'Bra för nybörjare, lugnt inre skärgårdsvatten.',
      },
    ],
    resources: [
      { label: 'Dalarö turistinfo', url: 'https://www.haninge.se/uppleva-och-gora/dalaro' },
    ],
    islandSlugs: ['dalaro'],
  },

  {
    slug: 'arholma-norrut',
    title: 'Arholma: norrut till yttersta skärgård',
    tagline: 'Stockholmsskärgårdens nordligaste punkt med fyr, vilt liv och ödslighet.',
    duration: 'Heldag eller övernattning',
    startPoint: 'Norrtälje (bil + båt)',
    transport: 'Bil + färja',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'krävande',
    description: 'Arholma är yttersta punkten i Stockholms norra skärgård. Färre turister, vildare natur och en känsla av att vara riktigt långt borta.',
    stops: [
      {
        name: 'Bil till Simpnäs + färja',
        type: 'transport',
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w30.pdf — "30A SIMPNÄS – ARHOLMA GÄLLER ISFRI PERIOD: 3001 Simpnäs (Björkö) 07.05, Arholma 07.20" (läst 2026-12-21)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w30.pdf — "30C ÖSTERSJÖ – GRANÖ (ARHOLMA) GÄLLER ISPERIOD" (läst 2026-12-21)
        desc: 'Ca 1,5 tim bil norr om Stockholm till Simpnäs. Därifrån går Waxholmsbolagets linje 30 till Arholma, 15 minuter i vintertabellen 13 december 2026–11 april 2027. När det är is går båten i stället från Östersjö till Granö på Arholma.',
        // KÄLLA: https://waxholmsbolaget.linjetidtabeller.se/ — "30 Simpnäs / Östersjö - Arholma; Gäller: 2026-12-13 till 2027-04-11" (läst 2026-12-21)
        tip: 'Kolla Waxholmsbolagets tidtabell för linje 30, avgångarna är begränsade.',
        bookingUrl: 'https://waxholmsbolaget.linjetidtabeller.se/',
      },
      {
        name: 'Arholma båk',
        type: 'kultur',
        // KÄLLA: Sjöfartsverket — Arholma båk 1768, Pehr Ridderstad, 12,5 m, optisk telegraf 1809 (2026-08-24)
        desc: 'En av Roslagens mest kända sjömärken, en båk (inte fyr) byggd 1768 av Pehr Ridderstad. 12,5 meter hög och har bland annat tjänat som optisk telegraf. Klättra upp för havsutsikt.',
        // Not: Inget evenemang för 2027 låg på arholma.nu/evenemang den 31 december 2026.
        // KÄLLA: https://www.arholma.nu/evenemang/arholma-bak-2026 — "Arholma Båk sommaren 2026"; "Öppet alla dagar 1 juli - 15 augusti"; "(stängt vid åska)"; "Fri entre"; "Utställning och försäljning av lokalt hantverk."; "Arholma Byalags Samfällighetsförening" (läst 2026-12-31)
        tip: 'Sommaren 2026 var båken öppen alla dagar 1 juli till 15 augusti med fri entré. Den håller stängt vid åska, och datumen för 2027 är inte publicerade.',
      },
      {
        name: 'Klippbad på norra udden',
        type: 'bad',
        desc: 'Öppna klippor mot Ålands hav. Friskt vatten och riktigt vilda vyer.',
      },
      {
        name: 'Vandring runt ön',
        type: 'natur',
        desc: 'Markerade leder runt Arholma, ca 8 km. Passerar fågelkolonier och naturhamnar.',
        // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/arholma-ido.html — "(sammanfattat av hämtverktyget) landstigningsförbud 1 april–31 juli på Rödkobben och Nollekobb" (läst 2026-12-21)
        tip: 'På Rödkobben och Nollekobb är det landstigningsförbud 1 april–31 juli för att skydda fåglarna. Håll dig till lederna.',
      },
      {
        name: 'Arholma Krog',
        type: 'mat',
        desc: 'Enda restaurangen på ön. Enkel mat och lokalt fiske.',
        tip: 'Stänger tidigt. Planera för lunch, inte middag.',
      },
    ],
    resources: [
      // KÄLLA: https://waxholmsbolaget.linjetidtabeller.se/ — "30 Simpnäs / Östersjö - Arholma; Gäller: 2026-12-13 till 2027-04-11" (läst 2026-12-21)
      { label: 'Waxholmsbolaget: tidtabell linje 30', url: 'https://waxholmsbolaget.linjetidtabeller.se/' },
      { label: 'Roslagen turistinfo', url: 'https://www.roslagen.se' },
    ],
    islandSlugs: ['arholma'],
  },

  {
    slug: 'nattaro-vild-natur',
    title: 'Nåttarö: naturreservat och sälar',
    // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/nattaro.html — "Skyddat sedan: 2008 | Förvaltare: Skärgårdsstiftelsen" (läst 2026-12-21)
    tagline: 'Södra skärgårdens vildaste naturreservat med sälar, klippbad och tystnad.',
    duration: 'Heldag',
    startPoint: 'Nynäshamn (bil/tåg)',
    transport: 'Tåg/bil + båt',
    transportTags: ['tåg', 'bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'medel',
    description: 'Nåttarö är ett av de bäst bevarade naturreservaten i Stockholms skärgård. Inga bilar, inga restauranger: bara klippor, barrskog och tystnad.',
    stops: [
      {
        name: 'Tåg till Nynäshamn + båt',
        type: 'transport',
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf — "22A NYNÄSHAMN – NÅTTARÖ – ÅLÖ: DAG ONSDAG / FREDAG / LÖRDAG / SÖNDAG; tur 2201 Nynäshamn 10.10, Nåttarö 10.40b … Ålö 11.10" (läst 2026-12-21)
        desc: 'Pendeltåg från Stockholm C (ca 1 tim). Waxholmsbolagets linje 22 till Nåttarö tar ungefär en halvtimme. I vintertabellen 13 december 2026–11 april 2027 går båten bara onsdag, fredag, lördag och söndag.',
        // KÄLLA: https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten — "Under lågsäsong kan du resa med Waxholmsbolaget med SL:s periodbiljetter som gäller för 30 dagar eller längre." (läst 2026-12-21)
        tip: 'SL-kortet gäller till Nynäshamn. På båten behövs en Waxholmsbolaget-biljett, utom under lågsäsong 14 september–29 april då SL:s periodbiljetter för 30 dagar eller längre gäller även ombord.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Sälskådning vid sydspetsen',
        type: 'natur',
        desc: 'Knubbsälar brukar sola på skären söder om ön. Ta med kikare.',
        // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/nattaro.html — "För att skydda fågellivet råder tillträdesförbud mellan 1 februari och 15 augusti." (läst 2026-12-21)
        tip: 'Håll gott avstånd så att de inte skräms. På vissa öar i Nåttaröfladen är det landstigningsförbud 1 februari–15 augusti, och då får du inte heller åka närmare än 100 meter från dem. På Bodskär och Österskär gäller landstigningsförbud 1 april–31 juli.',
      },
      {
        name: 'Vandring genom naturreservatet',
        type: 'natur',
        desc: 'Välmarkerade leder genom orörda skogar. Ca 5 till 7 km.',
      },
      {
        name: 'Picknick med havsutsikt',
        type: 'mat',
        desc: 'Inga restauranger. Ta med allt. Köp räkor vid Nynäshamns hamn.',
        // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/nattaro.html — "Bad/badplats | Eldplats | Torrdass | Tältplats | Rast-/övernattningsstuga" (läst 2026-12-21)
        tip: 'Eldplatser finns men ta med egen ved.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
      { label: 'SL: pendeltåg till Nynäshamn', url: 'https://sl.se' },
    ],
    islandSlugs: [],
  },

  // ─── 20 NYA DAGSTURER ──────────────────────────────────────────────────────

  {
    slug: 'ljustero-cykel-och-bad',
    title: 'Ljusterö: cykel, bad och värdshus',
    tagline: 'Buss och färja norr om stan, en lugn ö med cykelleder och ett av skärgårdens äldsta värdshus.',
    duration: 'Heldag (8 till 9 timmar)',
    startPoint: 'Danderyds sjukhus',
    transport: 'Buss + färja + cykel',
    transportTags: ['buss', 'båt', 'cykel'] as TransportTag[],
    season: 'Maj till September',
    difficulty: 'lätt',
    featured: true,
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v626.pdf — "Danderyds sjukhus–Ljusterö", "Östanå färjeläge", "Ljusterö färjeläge", "Giltig 13 december 2026–20 juni 2027" (läst 2026-12-13) Räknat ur tabellen: Danderyds sjukhus–Ljusterö färjeläge 72–84 min måndag–fredag (8 turer) och 66–72 min lördag, söndag och helgdag (7 turer); bussen kör via Östanå färjeläge till Ljusterö färjeläge.
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v670_670x.pdf — "Stockholm–Vaxholm", "Västerhamnsplan", "Giltig 13 december 2026–20 juni 2027" (läst 2026-12-13) 670 går till Vaxholm, inte till Ljusterö.
    description: 'Ljusterö når du utan bil med SL-buss 626 från Danderyds sjukhus, som kör via Östanå färjeläge ända till Ljusterö färjeläge. Ön är stor och kuperad, perfekt för cykling, med Ljusterö Värdshus som naturliga middag.',
    stops: [
      {
        name: 'Buss 626 från Danderyds sjukhus',
        type: 'transport',
        desc: 'Buss 626 tar 1 timme 6 minuter till 1 timme 24 minuter till Ljusterö färjeläge enligt SL:s tabell 13 december 2026 till 20 juni 2027, med åtta turer måndag till fredag och sju på lördagar, söndagar och helgdagar.',
        tip: 'SL-kort gäller hela vägen. Kolla aktuell tidtabell via SL.',
        bookingUrl: 'https://sl.se',
      },
      {
        name: 'Färja till Ljusterö',
        type: 'transport',
        desc: 'Kort färjetur på ca 5 minuter. Gratis att ta med cykel.',
        tip: 'Schema kan variera, verifiera via Ljusterö Färjerederi.',
        bookingUrl: 'https://www.ljustero.com',
      },
      {
        name: 'Cykla Ljusteröleden',
        type: 'aktivitet',
        desc: 'Välmarkerad cykelled runt södra delen av ön. Ca 20 km, kuperat men hanterbart.',
        tip: 'Hyra cykel finns på ön, men ta gärna med egen.',
      },
      {
        name: 'Bad vid Ljusterö klippor',
        type: 'bad',
        desc: 'Flertalet badplatser längs lederna. Bra klippbad längs östkusten.',
      },
      {
        name: 'Middag på Ljusterö Värdshus',
        type: 'mat',
        desc: 'Klassiskt skärgårdsvärdshus med god husmanskost och trädgårdsservering.',
        tip: 'Boka bord i förväg på helger.',
        bookingUrl: 'https://www.ljusteroviardshus.se',
      },
    ],
    resources: [
      { label: 'SL: buss 626 tidtabell', url: 'https://sl.se' },
      { label: 'Ljusterö Värdshus', url: 'https://www.ljusteroviardshus.se' },
    ],
    islandSlugs: ['ljustero'],
  },

  {
    slug: 'gustavsberg-porslin-och-skargard',
    title: 'Gustavsberg: porslin, design och Hemmesta sjöäng',
    tagline: 'Buss till Värmdö, porslinets hemort och ett av Stockholms bästa friluftsområden.',
    duration: 'Halvdag till heldag (5 till 8 timmar)',
    startPoint: 'Slussen, Stockholm',
    transport: 'Buss',
    transportTags: ['buss'] as TransportTag[],
    season: 'Hela året',
    difficulty: 'lätt',
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v474.pdf — "Slussen–Hemmesta", "Gustavsbergs centrum ank", "Giltig 13 december 2026–20 juni 2027 samt 16 augusti–11 december 2027" (läst 2026-12-13) Räknat ur tabellen: Slussen–Gustavsbergs centrum 25–31 min måndag–fredag och 25–28 min lördag, söndag och helgdag, dagtid flera turer i timmen alla dagar.
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v428.pdf — "Gustavsbergs centrum–Björkvik", "Giltig 13 december 2026–20 juni 2027 samt 16 augusti–11 december 2027" (läst 2026-12-13)
    description: 'Gustavsberg ligger en halvtimme från Slussen med buss 474. Porslinsmuseet berättar om ett av Sveriges mest kända varumärken, och Hemmesta sjöäng är ett fantastiskt naturområde med bad och vandring.',
    stops: [
      {
        name: 'Buss 474 från Slussen',
        type: 'transport',
        desc: 'Buss 474 mot Hemmesta tar 25 till 31 minuter från Slussen till Gustavsbergs centrum enligt SL:s tabell 13 december 2026 till 20 juni 2027, och dagtid går den flera gånger i timmen alla dagar.',
        tip: 'SL-kort gäller hela vägen.',
        bookingUrl: 'https://sl.se',
      },
      {
        name: 'Gustavsbergs Porslinsmuseum',
        type: 'kultur',
        desc: 'Historien om det ikoniska Gustavsbergsporslinet och nutida design. Butik på plats.',
        tip: 'Öppettider varierar, verifiera via museets hemsida.',
        bookingUrl: 'https://www.porslinsmuseet.se',
      },
      {
        name: 'Lunch i Gustavsberg centrum',
        type: 'mat',
        desc: 'Flera caféer och restauranger i närheten av museet.',
      },
      {
        name: 'Hemmesta sjöäng',
        type: 'natur',
        // Hemmesta sjöäng är INTE naturreservat — kommunalt skött våtmarks-/rekreationsområde (KÄLLA: Värmdö kommun, naturreservat, läst 2026-09-14). Ordet borttaget.
        desc: 'Vackert våtmarksområde med vandringsleder och badmöjligheter. Ca 3 km buss/promenad från centrum.',
        tip: 'Bra för barnfamiljer, grunt och barnvänligt bad.',
      },
    ],
    resources: [
      { label: 'SL: buss 474 tidtabell', url: 'https://sl.se' },
      { label: 'Gustavsbergs Porslinsmuseum', url: 'https://www.porslinsmuseet.se' },
    ],
    islandSlugs: [],
  },

  {
    slug: 'runmaro-obefort-skargard',
    title: 'Runmarö: orörd skärgård och klippbad',
    tagline: 'En av Stockholms skärgårds mest underskattade öar: vacker, lugn och utan folkmassor.',
    duration: 'Heldag',
    startPoint: 'Stavsnäs, Värmdö (bil)',
    transport: 'Bil + båt',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'medel',
    description: 'Runmarö nås med Waxholmsbåten från Stavsnäs och ger en autentisk skärgårdsupplevelse utan de stora turistflödena. Bra vandringsleder och fantastiska klippbad.',
    stops: [
      {
        name: 'Bil till Stavsnäs + båt',
        type: 'transport',
        desc: 'Ca 1 timme bil till Stavsnäs. Waxholmsbolagets båt avgår därifrån till Runmarö.',
        // KÄLLA: https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/kop-biljett-i-sl-appen-och-res-med-waxholmsbolaget — "Waxholmsbolagets app avvecklad. Våren 2025 stängdes Waxholmsbolagets app. Funktioner som turbeställning och störningsinformation flyttades in i SL-appen." (läst 2026-12-21)
        tip: 'Köp biljett och beställ turer i SL-appen, Waxholmsbolagets egen app finns inte längre. Schema kan variera, verifiera tidtabell.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Vandring på Runmarö',
        type: 'natur',
        desc: 'Välmarkerade leder genom lummig natur och ut på klippor med havsutsikt.',
      },
      {
        name: 'Klippbad på östra sidan',
        type: 'bad',
        desc: 'Öppna klippor med klart vatten. Solexponerade och bra för längre bad.',
      },
      {
        name: 'Picknick eller Runmarö Butik',
        type: 'mat',
        desc: 'Enkel lanthandel på ön med grundvaror. Ta gärna med egen mat.',
        tip: 'Öppettider kan vara begränsade, verifiera lokalt.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
    ],
    islandSlugs: ['runmaro'],
  },

  {
    slug: 'orno-stor-och-varierad',
    title: 'Ornö: Stockholms hemliga stora ö',
    tagline: 'Stor, varierad och relativt okänd, perfekt för er som vill ha ön lite för er själva.',
    duration: 'Heldag eller övernattning',
    startPoint: 'Dalarö (bil)',
    transport: 'Bil + färja',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Maj till September',
    difficulty: 'medel',
    description: 'Ornö är en av de större öarna i Stockholms södra skärgård och nås med färja från Dalarö. Varierad natur, bra vandringsleder och en handfull lokala ställen.',
    stops: [
      {
        name: 'Bil till Dalarö + färja till Ornö',
        type: 'transport',
        desc: 'Ca 1 timme bil från Stockholm. Färjan till Ornö avgår från Dalarö.',
        tip: 'Schema kan variera, verifiera avgångstider via Waxholmsbolaget.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Vandring längs Ornöleden',
        type: 'natur',
        desc: 'Markerade leder som täcker öns olika biotoper: skog, öppen mark och kust.',
      },
      {
        name: 'Bad vid Ornös östra klippor',
        type: 'bad',
        desc: 'Välbearbetade klippor mot öppet hav. Sällan folksamlingar.',
      },
      {
        name: 'Ornö Lanthandel',
        type: 'mat',
        desc: 'Enkel butik med lokala produkter. Grillkorv och glass sommartid.',
        tip: 'Öppettider varierar. Kolla lokalt.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
    ],
    islandSlugs: ['orno'],
  },

  {
    slug: 'galo-sandstrand-och-sol',
    title: 'Gålö: sandstrand och familjedags-pärla',
    tagline: 'En av få sandstränder i Stockholms skärgård. Barnvänligt och lättillgängligt med bil.',
    duration: 'Halvdag till heldag (4 till 7 timmar)',
    startPoint: 'Stockholm (bil via Nynäsvägen)',
    transport: 'Bil',
    transportTags: ['bil'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'lätt',
    description: 'Gålö är ett undantag i klippskärgården. Här finns faktisk sandstrand. Nås med bil och kort färja. Perfekt för barnfamiljer och de som vill ha lite mer "strandkänsla".',
    stops: [
      {
        name: 'Bil till Gålö',
        type: 'transport',
        desc: 'Ca 45 minuter söder om Stockholm via Nynäsvägen. Skyltat från Handen.',
        tip: 'Parkering kan ta slut tidiga lördagar i juli. Kom före 10.',
      },
      {
        name: 'Gålö Sandstrand',
        type: 'bad',
        desc: 'En av Stockholmsregionens få sandstränder med grunt och barnvänligt vatten.',
        tip: 'Saniteter och enkel kiosk på plats sommar.',
      },
      {
        name: 'Naturvandring på Gålö',
        type: 'natur',
        desc: 'Vandringsleder genom tallskog och ut mot klippkusten.',
      },
      {
        name: 'Picknick eller lunch vid stranden',
        type: 'mat',
        desc: 'Begränsad servering vid stranden. Ta med egen mat och dryck.',
      },
    ],
    resources: [
      { label: 'Haninge kommuns info om Gålö', url: 'https://www.haninge.se' },
    ],
    islandSlugs: ['galo'],
  },

  {
    slug: 'kymmendo-strindbergs-o',
    title: 'Kymmendö: Strindbergs ö i skärgården',
    tagline: 'Den lilla ö där August Strindberg hämtade inspiration till Hemsöborna.',
    duration: 'Heldag',
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf — "19A DALARÖ – ORNÖ (ÖSTRA SIDAN) – MEFJÄRD: MÅNDAG / TISDAG / FREDAG / LÖRDAG / SÖNDAG" (läst 2026-12-21)
    startPoint: 'Dalarö (bil + båt)',
    transport: 'Bil + Waxholmsbåt',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'krävande',
    description: 'Kymmendö är en liten ö söder om Stockholm med stark litterär koppling, August Strindberg bodde här och hämtade inspiration till Hemsöborna. Nås med Waxholmsbolagets linje 19 från Dalarö.',
    stops: [
      {
        name: 'Waxholmsbåt från Dalarö',
        type: 'transport',
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf — "1903: Dalarö 16.35, Kymmendö 16.50 … Mefjärd 17.20; 1921: Dalarö 11.55, Kymmendö 12.15b … Mefjärd 12.57" (läst 2026-12-21)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf — "19A DALARÖ – ORNÖ (ÖSTRA SIDAN) – MEFJÄRD: MÅNDAG / TISDAG / FREDAG / LÖRDAG / SÖNDAG" (läst 2026-12-21)
        desc: 'Waxholmsbolagets linje 19 går från Dalarö till Kymmendö. I vintertabellen 13 december 2026–11 april 2027 tar resan 12 till 40 minuter beroende på tur, och båten går måndag (bara när det är isfritt), tisdag, fredag, lördag och söndag. På vissa turer måste stoppet vid Kymmendö beställas i förväg.',
        tip: 'Det finns reguljär båt från Dalarö, men den går inte alla dagar. Kolla Waxholmsbolagets tidtabell för linje 19 innan du åker.',
      },
      {
        name: 'Strindbergs Kymmendö',
        type: 'kultur',
        desc: 'Platsen där Hemsöborna utspelar sig. Vandra runt och låt litteraturen möta verkligheten.',
      },
      {
        name: 'Klippbad och stillhet',
        type: 'bad',
        desc: 'Ön är liten men har fina klippor. Förvänta dig tystnad och natur.',
      },
      {
        name: 'Medtagen picknick',
        type: 'mat',
        desc: 'Ingen servering på ön. Ta med allt du behöver.',
        tip: 'Handla med dig mat och dryck innan du tar båten från Dalarö.',
      },
    ],
    resources: [
      // KÄLLA: https://www.haninge.se/uppleva-och-gora/lekplatser-natur-och-sevardheter/platser-att-besoka/kymmendo/ — "Waxholmsbolaget har turer till Kymmendö från både Dalarö och Strömkajen i Stockholm." (läst 2026-12-21)
      { label: 'Haninge kommun om Kymmendö', url: 'https://www.haninge.se/uppleva-och-gora/lekplatser-natur-och-sevardheter/platser-att-besoka/kymmendo/' },
    ],
    islandSlugs: ['kymmendo'],
  },

  {
    slug: 'svartso-ost-och-lantliv',
    title: 'Svartsö: ostpigan och äkta lantliv',
    tagline: 'En liten ö känd för sin lokala ostproduktion och genuina skärgårdskaraktär.',
    duration: 'Heldag',
    startPoint: 'Strömkajen, Stockholm',
    transport: 'Båt',
    transportTags: ['båt'] as TransportTag[],
    season: 'Maj till September',
    difficulty: 'lätt',
    description: 'Svartsö är liten, vacker och känd för sin lokala ostproducent. Waxholmsbåten tar dig hit från Strömkajen. En perfekt ö om du vill ha autentisk skärgård utan att ta dig för långt.',
    stops: [
      {
        name: 'Waxholmsbåten till Svartsö',
        type: 'transport',
        desc: 'Från Strömkajen med Waxholmsbolaget. Restiden skiljer sig mycket mellan turer och säsonger, så läs tidtabellen för den dag du reser. Begränsat antal avgångar.',
        tip: 'Ta morgonbåten, kvällsbåten kan vara tidig.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Svartsö Lanthandel',
        type: 'mat',
        desc: 'Charmig butik med lokala produkter, ost och delikatessen från ön.',
        tip: 'Öppettider varierar säsongsvis, verifiera i förväg.',
      },
      {
        name: 'Ostpigan: lokal ostproduktion',
        type: 'kultur',
        desc: 'Lokal ostproducent på ön. Köp med dig handgjord ost direkt från producenten.',
        tip: 'Kontakta i förväg om du vill besöka, öppet för besök kan variera.',
      },
      {
        name: 'Vandring och klippbad',
        type: 'natur',
        desc: 'Leder runt ön genom blandad skog och ut mot klippor.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
    ],
    islandSlugs: ['svartso'],
  },

  {
    slug: 'furusund-klassisk-sommar',
    title: 'Furusund: klassisk sommarskärgård i norr',
    tagline: 'Charmig samhälle i norra Stockholms skärgård med bryggliv och sommarstämning.',
    duration: 'Halvdag till heldag',
    startPoint: 'Norrtälje (bil)',
    transport: 'Bil',
    transportTags: ['bil'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'lätt',
    description: 'Furusund är ett av norra skärgårdens mest levande sommarsamhällen. Bil hela vägen, bra parkering och ett trevligt hamn- och bryggsliv när det är som bäst.',
    stops: [
      {
        name: 'Bil till Furusund',
        type: 'transport',
        desc: 'Ca 1,5 timme norr om Stockholm via E18 och Norrtälje.',
        tip: 'Parkeringen vid hamnen kan vara full på sommarlördagar. Kom tidigt.',
      },
      {
        name: 'Furusunds hamn',
        type: 'kultur',
        desc: 'Levande gästhamn med segelYachts och motorbåtar. Flanera längs kajen.',
      },
      {
        name: 'Bad vid Furusund',
        type: 'bad',
        desc: 'Klippbad nära hamnen. Populärt men sällan överfullt.',
      },
      {
        name: 'Lunch eller middag på Furusund Värdshus',
        type: 'mat',
        desc: 'Klassiskt skärgårdsvärdshus i Hotell Furusund, byggnaden är ett tullhus från 1800-talet som började serva mat 1950. Hög kvalitet (86 p i Falstaff Guide Nordics 2026) och fin utsikt.',
        tip: 'Boka bord i förväg på helger.',
        bookingUrl: 'https://hotellfurusund.se',
      },
    ],
    resources: [
      { label: 'Norrtälje turistinfo', url: 'https://www.norrtalje.se/uppleva' },
    ],
    islandSlugs: ['furusund'],
  },

  {
    slug: 'ingarso-klassisk-skargard',
    title: 'Ingmarsö: klassisk skärgård utan bilar',
    tagline: 'Bilfri ö med cyklar, naturhamnar och ett lugn som är sällsynt nära stan.',
    duration: 'Heldag eller övernattning',
    // KÄLLA: https://waxholmsbolaget.linjetidtabeller.se/ — "16 Stavsnäs - Sandhamn - Hagede; 17 Stavsnäs - Nämdö - Mörtö; 23 Stavsnäs - Runmarö" (läst 2026-12-21)
    startPoint: 'Åsättra brygga, Ljusterö (bil)',
    transport: 'Bil + båt',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'lätt',
    description: 'Ingmarsö är en bilfri ö i Stockholms skärgård. Hyr cykel vid bryggan och utforska ön på egna villkor: naturhamnar, klippbad och lokalt café.',
    stops: [
      {
        name: 'Bil till Åsättra + båt',
        type: 'transport',
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf — "1005 ON,TO Åsättra brygga 14.05, Norra Svartsö 14.25b, Norra Ingmarsö 14.35b" (läst 2026-12-21)
        desc: 'Kör till Åsättra brygga på Ljusterö. Därifrån går Waxholmsbolagets linje 10 till Norra Ingmarsö, cirka 30 minuter i vintertabellen 13 december 2026–11 april 2027 när det är isfritt. Från Stavsnäs går ingen Waxholmsbåt till Ingmarsö.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Cykelhyra vid bryggan',
        type: 'aktivitet',
        desc: 'Cyklar hyrs vid bryggan, perfekt sätt att utforska ön utan bil.',
        tip: 'Begränsat antal cyklar. Kom tidigt eller ring i förväg.',
      },
      {
        name: 'Naturhamn och klippbad',
        type: 'bad',
        desc: 'Flera skyddade naturhamnar med klart vatten runt ön.',
      },
      {
        name: 'Ingmarsö Café',
        type: 'mat',
        desc: 'Litet café med hembakat och enkel lunch. Sommaröppet.',
        tip: 'Öppettider varierar, verifiera lokalt.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
    ],
    islandSlugs: ['ingmarso'],
  },

  {
    slug: 'nando-tradition-och-tystnad',
    title: 'Nämdö: tradition, tystnad och äkta skärgårdsliv',
    tagline: 'En av Stockholms skärgårds mest avskilda öar med fast befolkning och lång historia.',
    duration: 'Heldag',
    startPoint: 'Stavsnäs, Värmdö (bil)',
    transport: 'Bil + båt',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'medel',
    description: 'Nämdö är en storslagen ö med fast befolkning, gamla fiskelägen och fantastisk natur. En av de öar i Stockholms skärgård som fortfarande känns genuint levande.',
    stops: [
      {
        name: 'Bil till Stavsnäs + båt',
        type: 'transport',
        desc: 'Ca 1 timme bil. Waxholmsbåten till Nämdö.',
        tip: 'Begränsat med avgångar. Kolla tidtabellen noga.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Nämdö kyrka och fiskeläget',
        type: 'kultur',
        desc: 'Liten träkyrka och ett bevarat fiskeläge från förra seklet.',
      },
      {
        name: 'Vandring på Nämdö',
        type: 'natur',
        desc: 'Leder genom gammal kulturmark och ut mot klippkusten. Ca 5 till 8 km.',
      },
      {
        name: 'Bad och picknick',
        type: 'bad',
        desc: 'Ta med mat, begränsad service på ön. Bad från klippor längs sydkusten.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
    ],
    islandSlugs: ['namdo'],
  },

  {
    slug: 'smaadalaro-sol-och-hav',
    title: 'Smådalarö: det lilla samhällets charm',
    tagline: 'Pittoreskt samhälle söder om Dalarö med gästhamn, krog och klippbad.',
    duration: 'Halvdag till heldag',
    startPoint: 'Stockholm (bil)',
    transport: 'Bil',
    transportTags: ['bil'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'lätt',
    description: 'Smådalarö är en liten pärla i Stockholms södra skärgård. Bil hela vägen, charmig gästhamn och ett av de trevligaste klippbaden i södra skärgården.',
    stops: [
      {
        name: 'Bil till Smådalarö',
        type: 'transport',
        desc: 'Ca 1 timme söder om Stockholm. Skyltat från Handen via Västerhaninge.',
      },
      {
        name: 'Smådalarö Gård Hotell & Spa',
        type: 'mat',
        // KÄLLA: https://www.smadalarogard.se — "Ett av Sveriges största spahotell i Stockholms skärgård" (läst 2026-12-21)
        desc: 'Smådalarö Gård beskriver sig som ett av Sveriges största spahotell i Stockholms skärgård, med restaurangen Brasserie & Bränneri som har skärgårdsmeny och egen brännerikällare.',
        tip: 'Boka bord i förväg på helger, populärt resmål.',
        bookingUrl: 'https://www.smadalarogard.se',
      },
      {
        name: 'Klippbad vid Smådalarö',
        type: 'bad',
        desc: 'Tillgängliga klippbad strax utanför samhället. Populärt men hanterbart.',
      },
      {
        name: 'Promenad längs hamnen',
        type: 'kultur',
        desc: 'Kika på gästbåtar och ta in sommarstemningen vid bryggan.',
      },
    ],
    resources: [
      { label: 'Smådalarö Gård Hotell & Spa', url: 'https://www.smadalarogard.se' },
    ],
    islandSlugs: ['smadalaro'],
  },

  {
    slug: 'vindo-badparadiset',
    title: 'Vindö: skärgårdens badparadis med bro',
    tagline: 'Bilfritt paradis nära Stavsnäs med fantastiska klippbad och sandstränder.',
    duration: 'Halvdag till heldag',
    startPoint: 'Stavsnäs, Värmdö (bil)',
    transport: 'Bil + kort bro/båt',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'lätt',
    description: 'Vindö nås via Stavsnäs och är känt för sina varierade badmöjligheter: klippbad, naturhamnar och en av de bättre "hängplatserna" i skärgårdens inre delar.',
    stops: [
      {
        name: 'Bil till Stavsnäs + bro/färja till Vindö',
        type: 'transport',
        desc: 'Ca 1 timme bil till Stavsnäs. Kort överfart till Vindö.',
        tip: 'Verifiera överfartsmöjligheter lokalt. Det finns både privat och kommunal trafik.',
      },
      {
        name: 'Klippbad på Vindö',
        type: 'bad',
        desc: 'Välbearbetade klippor med klart vatten och vackra vyer mot Stavsnäs-sidan.',
      },
      {
        name: 'Vandring på Vindö',
        type: 'natur',
        desc: 'Enkla leder runt ön som passar familjer. Vacker havsutsikt längs delar av sträckan.',
      },
      {
        name: 'Picknick',
        type: 'mat',
        desc: 'Begränsad service på ön. Ta med mat. Stavsnäs på fastlandet har caféer och restauranger som alternativ före/efter besöket.',
      },
    ],
    resources: [],
    islandSlugs: ['vindo'],
  },

  {
    slug: 'husaro-avskild-parla',
    title: 'Husarö: en av skärgårdens mest avskilda öar',
    tagline: 'Liten, tyst och vacker, Husarö kräver lite mer planering men ger det tillbaka dubbelt.',
    duration: 'Heldag',
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf — "Strömkajen 07.30 … Boda brygga 10.10/10.15 … Södra Ingmarsö 12.00b … Finnhamn 12.25b, Husarö 12.40" (läst 2026-12-21)
    startPoint: 'Åsättra (Ljusterö) eller Strömkajen',
    transport: 'Bil + båt',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'medel',
    description: 'Husarö är en liten ö i mellersta Stockholms skärgård med begränsade båtförbindelser. Det gör den avskild och tyst, perfekt för er som söker en dag utan folkmassor.',
    stops: [
      {
        name: 'Bil till Åsättra + Waxholmsbåt till Husarö',
        type: 'transport',
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf — "1005 ON,TO Åsättra brygga 14.05, Norra Svartsö 14.25b, Norra Ingmarsö 14.35b, Husarö 14.55" (läst 2026-12-21)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf — "Strömkajen 07.30 … Boda brygga 10.10/10.15 … Södra Ingmarsö 12.00b … Finnhamn 12.25b, Husarö 12.40" (läst 2026-12-21)
        // KÄLLA: https://waxholmsbolaget.linjetidtabeller.se/ — "godstabell 63 Stavsnäs - Möja - Husarö - Ingmarsö, 2026-01-02 till 2026-12-31" (läst 2026-12-21)
        desc: 'Snabbast: kör till Åsättra brygga på Ljusterö (ca 1 tim 15 min från Stockholm) och ta Waxholmsbolagets linje 10 över till Husarö, cirka 50 minuter i vintertabellen 13 december 2026–11 april 2027 när det är isfritt. Alternativt går linje 13 direkt från Strömkajen, en resa på drygt fem timmar. Från Stavsnäs går ingen passagerarbåt till Husarö.',
        tip: 'Begränsade avgångar, verifiera tidtabellen via Waxholmsbolaget innan avfärd.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Vandring runt Husarö',
        type: 'natur',
        desc: 'Liten ö med enkel vandringsled runt hela ön. Ca 3 till 4 km.',
      },
      {
        name: 'Klippbad',
        type: 'bad',
        desc: 'Välbearbetade klippor med klart vatten. Förvänta dig lugn och ro.',
      },
      {
        name: 'Medtagen mat',
        type: 'mat',
        desc: 'Ingen service på ön. Ta med allt du behöver för hela dagen.',
        tip: 'Handla med dig mat och dryck innan du tar båten från Åsättra.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
      // KÄLLA: https://www.osteraker.se/upplevagora/sevardheter/oariosterakersskargard/husaroby.4.77723db318514fad117e383.html — "Du tar dig till Husarö med Waxholmsbolaget som utgår från Strömkajen." (läst 2026-12-21)
      { label: 'Österåkers kommun om Husarö', url: 'https://www.osteraker.se/upplevagora/sevardheter/oariosterakersskargard/husaroby.4.77723db318514fad117e383.html' },
    ],
    islandSlugs: ['husaro'],
  },

  {
    slug: 'rodloga-ytterskargard-aventyr',
    title: 'Rödlöga: ytterskärgård och vind i håret',
    tagline: 'En av Stockholmsskärgårdens yttersta öar. Vild, vacker och värd varje timme det tar att ta sig dit.',
    duration: 'Heldag (tidigt start krävs)',
    startPoint: 'Furusund (bil + båt)',
    transport: 'Bil + båt',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'krävande',
    description: 'Rödlöga ligger i ytterskärgårdens norra del. Det kräver planering att ta sig dit, men belöningen är en av de mest storslagna naturupplevelserna i hela Stockholms skärgård.',
    stops: [
      {
        name: 'Bil till Furusund + lång båttur',
        type: 'transport',
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf — "2851 LÖRDAG (Yxlan): Furusund 11.20 … Söderöra 12.40b, Bromskär (Blidö) |, Svartlöga 13.10bh, Rödlöga 13.40h" (läst 2026-12-21)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf — "2871 SÖNDAG: Furusund 09.35 … Svartlöga 11.20ch, Rödlöga 11.50h" (läst 2026-12-21)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf — "h Vid kraftig isläggning kan trafiken till och från bryggan komma att ställas in." (läst 2026-12-21)
        desc: 'Waxholmsbolagets linje 28 går från Furusund till Rödlöga. I vintertabellen 13 december 2026–11 april 2027 går båten dit bara fredag, lördag och söndag, och resan tar 2 tim 15 min till 2 tim 20 min. Vid kraftig is kan turerna till Rödlöga ställas in.',
        tip: 'Avgångarna är mycket begränsade. Planera minst en vecka i förväg och verifiera via Waxholmsbolaget.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Vandring på Rödlöga',
        type: 'natur',
        desc: 'Öppen hällmark, klippor och vyer mot öppet hav åt alla håll.',
      },
      {
        name: 'Klippbad i ytterskärgården',
        type: 'bad',
        desc: 'Öppna klippor med riktigt klart vatten. Inga turister, bara du och havet.',
      },
      {
        name: 'Medtagen mat',
        type: 'mat',
        desc: 'Ingen service på ön. Packa mat för hela dagen.',
        tip: 'Ta med rejäl matsäck. Du är långt från närmaste butik.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell (norra Roslagen)', url: 'https://waxholmsbolaget.se/tidtabeller' },
    ],
    islandSlugs: ['rodloga'],
  },

  {
    slug: 'fejan-fyr-och-havsutsikt',
    title: 'Fejan: sjökrog, gammal karantänstation och havsutsikt',
    tagline: 'Liten ö i Roslagens skärgård med historisk karantänstation, idag sjökrog och pensionat.',
    duration: 'Heldag eller övernattning',
    startPoint: 'Norrtälje / Räfsnäs (bil + båt)',
    transport: 'Bil + båt',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Maj till September',
    difficulty: 'medel',
    description: 'Fejan ligger i Roslagens skärgård utanför Norrtäljeviken nära Ålands hav. Karantänstationen byggdes på 1800-talet och var i drift fram till 1930-talet. Sedan 2013 driver Skärgårdsstiftelsen ön som sjökrog, pensionat och konferensanläggning.',
    stops: [
      {
        name: 'Bil till Räfsnäs + båt till Fejan',
        type: 'transport',
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf — "3105 (H): Räfsnäs 10.05, Tjockö ångbåtsbrygga 10.10, Lidö 10.15b, Tyvö Xb, Rovholmen 10.25b, Enskär 10.30b … Fejan 11.00" (läst 2026-12-21)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf — "31A RÄFSNÄS – TJOCKÖ – FEJAN; 3139 (I): Räfsnäs 15.20, Tjockö 15.35, Enskär 15.50, Fejan 16.10" (läst 2026-12-21)
        desc: 'Waxholmsbolagets linje 31 går från Räfsnäs via Tjockö till Fejan och tar cirka 50–55 minuter i vintertabellen 13 december 2026–11 april 2027. Verifiera aktuell tidtabell.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Fejans karantänhistoria',
        type: 'kultur',
        desc: 'Karantänstationen anlades på 1800-talet pga öns läge nära riksgränsen vid Ålands hav. Bevarade byggnader berättar historien.',
      },
      {
        name: 'Vandring och klippbad',
        type: 'natur',
        desc: 'Enkel vandring runt ön med bad från klippor. Frodig natur.',
      },
      {
        name: 'Lunch eller middag på Fejan',
        type: 'mat',
        desc: 'Sjökrog med skärgårdsmat och fina vyer mot vattnet. Pensionat med övernattningsmöjligheter.',
        tip: 'Boka i förväg, populärt resmål.',
        bookingUrl: 'https://fejan.com',
      },
    ],
    resources: [
      { label: 'Fejan sjökrog & pensionat', url: 'https://fejan.com' },
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
    ],
    islandSlugs: ['fejan'],
  },

  {
    slug: 'landsort-sydligaste-fyren',
    title: 'Landsort: Stockholmsskärgårdens sydligaste punkt',
    tagline: 'Fyren vid världens ände, en av landets vackraste öar och ett historiskt fyrsläge.',
    duration: 'Heldag (tidigt start)',
    // Rättad 2026-11-09 (P0 21): båten till Landsort går från Ankaruddens brygga, inte från Nynäshamn.
    // KÄLLA: https://waxholmsbolaget.se/reseplanering/resmal/landsort — "Båtarna till Landsort går från Ankaruddens brygga. Den ligger strax söder om Nynäshamn, och det går SL-trafik mellan Nynäshamn och Ankarudden." (läst 2026-11-09)
    // KÄLLA: https://nynashamn.se/uppleva/skargard--batliv/turbatar — "I södra Nynäshamn finns Ankarudden, där du kan ta båten till Landsort, den sydligaste utposten av vår skärgård. Ankarudden är enkelt att nå med buss eller egen bil." (läst 2026-11-09)
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v852.pdf — "Nynäshamns station–Torö", "ANKARUDDEN", "Giltig 13 december 2026–20 juni 2027 samt 16 augusti–11 december 2027" (läst 2026-12-08)
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v4343x.pdf — "Bålsta–Nynäshamn", "Giltig från och med 13 december 2026 till och med 20 juni 2027." (läst 2026-12-08)
    startPoint: 'Ankaruddens brygga (bil, eller pendeltåg till Nynäshamn + buss 852)',
    transport: 'Tåg/bil + båt',
    transportTags: ['tåg', 'bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'krävande',
    description: 'Landsort är den sydligaste bebodda punkten i Stockholms skärgård med en av Sveriges vackraste fyrstationer. Lång resväg men en upplevelse utöver det vanliga.',
    stops: [
      {
        // Rättad 2026-11-09 (P0 21): båten går från Ankarudden, dit buss 852 går från Nynäshamn. Restiderna är uppmätta i tabellerna.
        // KÄLLA: https://waxholmsbolaget.se/reseplanering/resmal/landsort — "Båtarna till Landsort går från Ankaruddens brygga. Den ligger strax söder om Nynäshamn, och det går SL-trafik mellan Nynäshamn och Ankarudden.", "Landsort ligger på ön Öja." (läst 2026-11-09)
        name: 'Tåg och buss till Ankarudden + båt till Landsort',
        type: 'transport',
        // KÄLLA: https://kund.printhuset-sthlm.se/sl/h4343x.pdf — "Bålsta–Nynäshamn", "Giltig från och med 17 augusti till och med 12 december 2026."; uppmätt i tabellen: avg Stockholm City–Nynäshamn 59–65 min (läst 2026-11-09)
        // KÄLLA: https://kund.printhuset-sthlm.se/sl/v4343x.pdf — "Bålsta–Nynäshamn", "Giltig från och med 13 december 2026 till och med 20 juni 2027."; uppmätt i tabellen: avg Stockholm City–Nynäshamn 59–65 min (måndag–fredag 59 eller 65 min, lördag, söndag och helgdag 65 min) (läst 2026-12-08)
        // KÄLLA: https://kund.printhuset-sthlm.se/sl/h852.pdf — "Nynäshamns station–Torö", "ANKARUDDEN", "Giltig 17 augusti–12 december 2026"; uppmätt i tabellen: Nynäshamns station–Ankarudden 35–43 min (läst 2026-11-09)
        // KÄLLA: https://kund.printhuset-sthlm.se/sl/v852.pdf — "Nynäshamns station–Torö", "ANKARUDDEN", "Giltig 13 december 2026–20 juni 2027 samt 16 augusti–11 december 2027"; uppmätt i tabellen: Nynäshamns station–Ankarudden 35–43 min (måndag–fredag 37–43, lördag, söndag och helgdag 35–40) (läst 2026-12-08)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/h29.pdf — "GÄLLER 2 APRIL 2026 – 18 JUNI 2026 OCH 17 AUGUSTI 2026 – 12 DECEMBER 2026", "29A ANKARUDDEN – LANDSORT"; uppmätt i tabellen: Ankarudden–Landsort 30 min på alla turer (läst 2026-11-09)
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w29.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "29A ANKARUDDEN – LANDSORT"; uppmätt i tabellen: Ankarudden–Landsort 40 min på alla turer (läst 2026-12-08)
        desc: 'Pendeltåg från Stockholm City till Nynäshamn (59 till 65 min), buss 852 till Ankarudden (35 till 43 min) och Waxholmsbolagets båt till Landsort på ön Öja (30 min enligt vår- och hösttabellen 2026 för linje 29, som gällde till 12 december 2026, och 40 min enligt vintertabellen 13 december 2026 till 11 april 2027).',
        tip: 'Mycket begränsat med avgångar. Planera och verifiera tidtabellen noga. Tur-och-retur samma dag kräver tidigt start.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Landsorts fyr',
        type: 'kultur',
        desc: 'En av Östersjöns viktigaste fyrstationer sedan 1600-talet. Stilrent och historiskt.',
        tip: 'Fyren och museet kan ha begränsade öppettider, verifiera via Landsorts Fyrby.',
        bookingUrl: 'https://www.landsort.com',
      },
      {
        name: 'Vandring längs kusten',
        type: 'natur',
        desc: 'Öppen hällmark och utsikt mot Östersjön åt söder. Känslan av att vara vid jordens ände.',
      },
      {
        name: 'Bad vid Landsort',
        type: 'bad',
        desc: 'Klippbad med rent Östersjövatten. Sällan folksamlingar.',
      },
      {
        name: 'Medtagen matsäck',
        type: 'mat',
        desc: 'Begränsad service på ön. Ta med mat för hela dagen.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
      { label: 'SL: pendeltåg till Nynäshamn', url: 'https://sl.se' },
      { label: 'Landsorts Fyrby', url: 'https://www.landsort.com' },
    ],
    islandSlugs: ['landsort'],
  },

  {
    slug: 'grinda-paddling-och-lunch',
    title: 'Grinda: kajak, lunch och naturhamn',
    tagline: 'Paddla runt ön på förmiddagen, ät lunch på wärdshuset och ta ett dopp på eftermiddagen.',
    duration: 'Heldag',
    startPoint: 'Strömkajen, Stockholm',
    transport: 'Båt',
    transportTags: ['båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'medel',
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf — "1301 MÅNDAG Strömkajen 07.30 … Södra Grinda 09.50; 1421 FREDAG Strömkajen 08.30 … Södra Grinda 11.00" (läst 2026-12-21)
    // KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ — "Grinda 1 tim 30 min" (läst 2026-12-21)
    // KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/ — "30 apr - 26 sep 2027" (läst 2026-12-21)
    description: 'Grinda är en av de mest kompletta dagsmålen i Stockholms skärgård: kajak, vandring, lunch och bad allt på samma ö. Med Waxholmsbåten direkt från Strömkajen tar resan 2 tim 20 min till 2 tim 40 min i vintertabellen 13 december 2026–11 april 2027, och Cinderellabåten från Strandvägen är framme på 1,5 timme under säsongen 30 april–26 september 2027.',
    stops: [
      {
        name: 'Waxholmsbåten till Grinda',
        type: 'transport',
        // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf — "1351 LÖRDAG Strömkajen 08.20 … Södra Grinda 10.50; 1371 SÖNDAG Strömkajen 08.45 … Södra Grinda 11.25" (läst 2026-12-21)
        desc: 'Linje 11 från Strömkajen till Södra Grinda. I vintertabellen 13 december 2026–11 april 2027 går direktbåten måndag, fredag, lördag och söndag och tar 2 tim 20 min till 2 tim 40 min. Cinderellabåten från Strandvägen tar 1,5 timme under säsongen 30 april–26 september 2027.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Kajaktur runt Grinda',
        type: 'aktivitet',
        desc: 'Guidning och uthyrning från Grinda Wärdshus brygga. Ca 3 timmar runt ön.',
        tip: 'Boka i förväg, kajaker tar slut tidigt på högsommar.',
        bookingUrl: 'https://grinda.se/aktiviteter',
      },
      {
        name: 'Lunch på Grinda Wärdshus',
        type: 'mat',
        desc: 'Skärgårdskök med fokus på lokala råvaror och havsutsikt.',
        tip: 'Boka bord om du är fler än 4 personer.',
        bookingUrl: 'https://grinda.se',
      },
      {
        name: 'Eftermiddagsdopp i naturhamnen',
        type: 'bad',
        desc: 'Klippor och klart vatten på östra sidan. Perfekt efter lunch.',
      },
    ],
    resources: [
      { label: 'Waxholmsbolagets tidtabell', url: 'https://waxholmsbolaget.se/tidtabeller' },
      { label: 'Grinda Wärdshus: bokning och kajak', url: 'https://grinda.se' },
    ],
    islandSlugs: ['grinda'],
  },

  {
    slug: 'morko-sodra-skargarden',
    title: 'Mörkö: södra skärgårdens dolda pärla',
    tagline: 'Stor ö i Södertäljeskärgården med fin natur och lugn stämning, nås med bil och bro.',
    duration: 'Halvdag till heldag',
    startPoint: 'Södertälje (bil)',
    transport: 'Bil',
    transportTags: ['bil'] as TransportTag[],
    season: 'Maj till September',
    difficulty: 'lätt',
    description: 'Mörkö nås med bil via bro och erbjuder fin natur och klippbad utan de stora turistflödena. En bra dagsutflykt för dem som bor söder om Stockholm.',
    stops: [
      {
        name: 'Bil till Mörkö via Södertälje',
        type: 'transport',
        desc: 'Ca 1 timme från Stockholm via E4 och Södertälje. Bro till ön.',
        tip: 'Parkering finns vid flera badplatser och naturområden.',
      },
      {
        name: 'Klippbad på Mörkö',
        type: 'bad',
        desc: 'Välbearbetade klippbad längs öns östra och södra kust.',
      },
      {
        // Inget naturreservat på Mörkö gick att belägga (Södertälje kommun, sökt 2026-09-14) — ordet borttaget.
        name: 'Vandring på Mörkö',
        type: 'natur',
        desc: 'Leder genom gammal ädellövskog och ut mot klippkusten.',
      },
      {
        name: 'Picknick',
        type: 'mat',
        desc: 'Begränsad servering på ön. Ta med mat. Södertälje har bra matbutiker längs vägen.',
      },
    ],
    resources: [
      { label: 'Södertälje kommuninfo', url: 'https://www.sodertalje.se/uppleva-och-gora' },
    ],
    islandSlugs: ['morko'],
  },

  {
    slug: 'bullero-naturreservat',
    title: 'Bullerö: orörd nationalparksö i ytterskärgården',
    // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/nationalparker/namdoskargardens-nationalpark.html — "Bullerö är nationalparkens entré." (läst 2026-12-21)
    tagline: 'Ett av Stockholms skärgårds bäst bevarade naturområden och entrén till Nämdöskärgårdens nationalpark, vild natur och nästan inga turister.',
    duration: 'Heldag',
    startPoint: 'Stavsnäs, Värmdö (bil)',
    transport: 'Bil + båt',
    transportTags: ['bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'krävande',
    // KÄLLA: Naturvårdsverket 2025-09-05 — Nämdöskärgårdens nationalpark invigd; Bullerö naturreservat uppgick i parken (läst 2026-08-23)
    // KÄLLA: https://www.sverigesnationalparker.se/sv/upptack-nationalparkerna/namdoskargardens-nationalpark — "När nationalparken bildades år 2025" (läst 2026-12-21)
    // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/nationalparker/namdoskargardens-nationalpark.html — "Bullerö är nationalparkens entré." (läst 2026-12-21)
    description: 'Bullerö är entrén till Nämdöskärgårdens nationalpark, som bildades 2025, och nås med privat båt eller chartrad tur från Stavsnäs. Ön är skyddad och känd för sitt rika fågelliv, öppna hällmarker och storslagna havsvyer.',
    stops: [
      {
        name: 'Båt från Stavsnäs',
        type: 'transport',
        desc: 'Bullerö trafikeras sommartid av Waxholmsbolaget från Stavsnäs vinterhamn. Verifiera aktuell tidtabell innan avfärd. Privat båt eller charter är alternativ.',
        tip: 'Avgångarna kan vara begränsade. Planera resan i förväg.',
        bookingUrl: 'https://waxholmsbolaget.se/tidtabeller',
      },
      {
        name: 'Vandring på Bullerö',
        type: 'natur',
        // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/nationalparker/namdoskargardens-nationalpark.html — "Bullerö är nationalparkens entré." (läst 2026-12-21)
        desc: 'Öppna hällmarker, gammal skog och fågelkolonier. Markerade leder runt ön.',
        tip: 'Håll dig till lederna under häckningstiden för att inte störa fåglarna: perioderna varierar mellan områden, vanligen någon gång mellan 1 februari och 31 augusti.',
      },
      {
        name: 'Fågelskådning',
        type: 'natur',
        desc: 'En av Stockholms skärgårds bästa platser för fågelskådning. Ta med kikare.',
      },
      {
        name: 'Klippbad i ytterskärgården',
        type: 'bad',
        desc: 'Öppna klippor med riktigt klart vatten och vind i håret.',
      },
      {
        name: 'Medtagen matsäck',
        type: 'mat',
        desc: 'Ingen service på ön. Packa mat och vatten för hela dagen.',
        tip: 'Köp med dig mat i Stavsnäs eller Gustavsberg på vägen.',
      },
    ],
    resources: [
      { label: 'Sveriges Nationalparker: Nämdöskärgårdens nationalpark', url: 'https://www.sverigesnationalparker.se/sv/upptack-nationalparkerna/namdoskargardens-nationalpark' },
      { label: 'Stockholms skärgårdsstiftelse', url: 'https://www.skargardsstiftelsen.se' },
    ],
    islandSlugs: ['bullero'],
  },

  {
    slug: 'huvudskar-fyrstationen',
    title: 'Huvudskär: ytterskärgårdens fyrtorn',
    tagline: 'En av Stockholmsskärgårdens mest dramatiska fyrstationer, mitt i öppet hav.',
    duration: 'Heldag (tidigt start krävs)',
    // Rättad 2026-11-09 (P0 21): ingen båt går från Nynäshamn till Huvudskär. Sommarbåten gick från Dalarö.
    // KÄLLA: https://www.dalarosjotransporter.se/kontakt/ — "Avg från Dalarö Hotellbrygga" (läst 2026-11-09)
    // KÄLLA: https://skargardsstiftelsen.se/omraden/huvudskar/ — "Hit tar du dig med egen båt eller taxibåt. Under sommaren finns även vissa säsongsanpassade båtturer från Dalarö." (läst 2026-11-09)
    startPoint: 'Dalarö (sommarbåt) eller egen båt/taxibåt',
    transport: 'Tåg/bil + båt',
    transportTags: ['tåg', 'bil', 'båt'] as TransportTag[],
    season: 'Juni till Augusti',
    difficulty: 'krävande',
    // Rättad 2026-11-09 (P0 21): Waxholmsbolaget har ingen tabell med Huvudskär och båten gick inte från Nynäshamn. "Lång resväg men en unik upplevelse" är struket (obelagd restid och värdeord).
    // KÄLLA: https://www.dalarosjotransporter.se/kontakt/ — "Under sommaren 2026 kommer vi återigen att trafikera Dalarö - Huvudskär på torsdagar och söndagar mellan 14 juni-16 augusti i samband med att vandrarhemmet byter gäster." (läst 2026-11-09)
    // KÄLLA: https://skargardsstiftelsen.se/omraden/huvudskar/ — "Hit tar du dig med egen båt eller taxibåt. Under sommaren finns även vissa säsongsanpassade båtturer från Dalarö." (läst 2026-11-09)
    // KÄLLA: https://www.dalarosjotransporter.se/kontakt/ — "Under sommaren 2027 kommer vi återigen att trafikera Dalarö - Huvudskär på torsdagar och söndagar mellan 20 juni - 22 augusti i samband med att vandrarhemmet byter gäster."; "Vi kommer även att trafikera Huvudskär:" 27/8, 29/8, 3/9, 5/9, 9/9 och 12/9 (läst 2026-12-31)
    description: 'Huvudskär är en liten ö med ett imponerande fyrtorn i ytterskärgården söder om Stockholm. Sommaren 2027 går Dalarö Sjötransporters båt från Dalarö till Huvudskär på torsdagar och söndagar mellan 20 juni och 22 augusti; annars tar man sig hit med egen båt eller taxibåt.',
    stops: [
      {
        // Rättad 2026-11-09 (P0 21): båten till Huvudskär gick från Dalarö, inte från Nynäshamn, och Waxholmsbolaget har ingen tabell med Huvudskär.
        // KÄLLA: https://www.dalarosjotransporter.se/kontakt/ — "Avg från Dalarö Hotellbrygga" (läst 2026-11-09)
        name: 'Båt från Dalarö',
        type: 'transport',
        // KÄLLA: https://www.dalarosjotransporter.se/kontakt/ — "Under sommaren 2026 kommer vi återigen att trafikera Dalarö - Huvudskär på torsdagar och söndagar mellan 14 juni-16 augusti i samband med att vandrarhemmet byter gäster.", "Avg från Dalarö Hotellbrygga" (läst 2026-11-09)
        // KÄLLA: https://kund.printhuset-sthlm.se/sl/v839.pdf — "Handens station–Dalarö (–Smådalarö)", "Giltig 13 december 2026–20 juni 2027 samt 16 augusti–11 december 2027" (läst 2026-12-08)
        // KÄLLA: https://skargardsstiftelsen.se/omraden/huvudskar/ — "Hit tar du dig med egen båt eller taxibåt. Under sommaren finns även vissa säsongsanpassade båtturer från Dalarö." (läst 2026-11-09)
        // KÄLLA: https://www.dalarosjotransporter.se/kontakt/ — "Under sommaren 2027 kommer vi återigen att trafikera Dalarö - Huvudskär på torsdagar och söndagar mellan 20 juni - 22 augusti i samband med att vandrarhemmet byter gäster."; "Vi kommer även att trafikera Huvudskär:" 27/8, 29/8, 3/9, 5/9, 9/9 och 12/9 (läst 2026-12-31)
        desc: 'Sommaren 2027 kör Dalarö Sjötransporter båt från Dalarö Hotellbrygga till Huvudskär på torsdagar och söndagar mellan 20 juni och 22 augusti. Till Dalarö går SL:s buss 839. Utanför båtens säsong tar du dig hit med egen båt eller taxibåt.',
        // KÄLLA: https://www.dalarosjotransporter.se/kontakt/ — "Under sommaren 2026 kommer vi återigen att trafikera Dalarö - Huvudskär på torsdagar och söndagar mellan 14 juni-16 augusti i samband med att vandrarhemmet byter gäster.", "Bokningen är ej giltig förrän betalning erlagts.", "Om rederiet ställer in turen pga av hårda vindar/haveri" (läst 2026-11-09)
        tip: 'Båten gick bara två dagar i veckan, platserna bokades och betalades i förväg, och turen kunde ställas in vid hård vind. Kontrollera Dalarö Sjötransporters sida inför nästa säsong.',
        bookingUrl: 'https://www.dalarosjotransporter.se/kontakt/',
      },
      {
        name: 'Huvudskärs fyrtorn',
        type: 'kultur',
        desc: 'Kraftfull fyr med utsikt över öppet Östersjön. Historisk fyrmiljö med välbevarade byggnader.',
        tip: 'Verifiera om fyren är öppen för besökare. Det varierar säsong till säsong.',
      },
      {
        name: 'Vandring runt ön',
        type: 'natur',
        desc: 'Liten ö med öppen hällmark och storslagna vyer åt alla håll.',
      },
      {
        name: 'Klippbad i ytterskärgården',
        type: 'bad',
        desc: 'Friskt och klart Östersjövatten från välbearbetade klippor.',
      },
      {
        name: 'Medtagen matsäck',
        type: 'mat',
        // Rättad 2026-11-09 (P0 21): avfärden till Huvudskär är inte från Nynäshamn.
        desc: 'Ingen service. Ta med allt. Köp mat innan avfärd.',
      },
    ],
    resources: [
      // Rättad 2026-11-09 (P0 21): Waxholmsbolagets tabell och pendeltåget till Nynäshamn leder inte till Huvudskär.
      // KÄLLA: https://www.dalarosjotransporter.se/kontakt/ — "RESA TILL HUVUDSKÄR", "Under sommaren 2026 kommer vi återigen att trafikera Dalarö - Huvudskär på torsdagar och söndagar mellan 14 juni-16 augusti i samband med att vandrarhemmet byter gäster." (läst 2026-11-09)
      // KÄLLA: https://skargardsstiftelsen.se/omraden/huvudskar/ — "Hit tar du dig med egen båt eller taxibåt. Under sommaren finns även vissa säsongsanpassade båtturer från Dalarö." (läst 2026-11-09)
      { label: 'Dalarö Sjötransporter: resa till Huvudskär', url: 'https://www.dalarosjotransporter.se/kontakt/' },
      { label: 'Skärgårdsstiftelsen: Huvudskär', url: 'https://skargardsstiftelsen.se/omraden/huvudskar/' },
    ],
    islandSlugs: ['huvudskar'],
  },
]

export const TRIPS: Trip[] = ALLA_RESETIPS.filter(t => !DOLDA_RESETIPS.has(t.slug))

export function getTrip(slug: string): Trip | undefined {
  return TRIPS.find(t => t.slug === slug)
}

export function getFeaturedTrips(): Trip[] {
  return TRIPS.filter(t => t.featured)
}

export function getTripsByDifficulty(difficulty: TripDifficulty): Trip[] {
  return TRIPS.filter(t => t.difficulty === difficulty)
}
