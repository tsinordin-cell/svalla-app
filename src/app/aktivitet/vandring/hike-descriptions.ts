/**
 * hike-descriptions.ts
 * Längre beskrivningar per vandring — importeras av [slug]/page.tsx
 * Nyckel = hike.slug från hike-data.ts
 */

export const HIKE_DESCRIPTIONS: Record<string, { body: string; tips?: string[] }> = {

  // ── STOCKHOLMS SKÄRGÅRD ────────────────────────────────────────────────

  uto: {
    // KÄLLA: Stockholms läns museum (stockholmslansmuseum.se/besoksmal/uto) — brytning från medeltiden, möjligen redan 1100-talet, nedlagd 1879; möjligen Sveriges äldsta järngruvor.
    // KÄLLA: Stockholm Archipelago Trail, stockholmarchipelagotrail.com (läst 2026-09-18):
    // Utö-etappen är 18,4 km och klassas som krävande. Öns egen rundslinga är ~8 km.
    body: 'Utö har Stockholms skärgårds mest varierade vandringsstig. De ~8 km passerar järngruvor med anor från medeltiden, möjligen Sveriges äldsta, en gammal kvarn, öppna skogspartier och havsklippor mot Östersjön, allt på en och samma ö. En fullständig dag som kombinerar historia, naturreservat och möjligheten att avsluta med middag på Utö Värdshus. Vill du gå längre går Stockholm Archipelago Trail över ön i en 18,4 km lång etapp.',
    tips: [
      // Rättad 2026-11-09 (P0 20 del 3): båten till Utö går från Årsta brygga, inte från Nynäshamn.
      // KÄLLA: https://kund.printhuset-sthlm.se/sl/h4343x.pdf — "Bålsta–Nynäshamn", "Västerhaninge" (läst 2026-11-09)
      // KÄLLA: https://kund.printhuset-sthlm.se/sl/h846.pdf — "Västerhaninge station–Årsta (–Årsta slott)", "Årsta brygga" (läst 2026-11-09)
      // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/uto.html — "Kollektivtrafik: Pendeltåg till Västerhaninge. Buss till Årsta brygga. Waxholmsbåt året om till Gruvbryggan." (läst 2026-11-09)
      // KÄLLA: https://waxholmsbolaget.se/reseplanering/resmal/uto — "Men från Årsta brygga i Haninge går det att resa till Utö sju till åtta gånger om dagen sommartid, lite mer sällan övrig tid på året." (läst 2026-11-09)
      'Pendeltåg linje 43 till Västerhaninge, buss 846 till Årsta brygga och sedan Waxholmsbolagets båt till Gruvbryggan, ingen bil krävs.',
      'Boka bord på Utö Värdshus i förväg under juni till augusti.',
      'Gruvorna är markerade längs leden. Ta en paus och läs skyltarna.',
      'Bönsäckan-stranden är ett bra badbetapp halvvägs.',
    ],
  },

  finnhamn: {
    // KÄLLA: Stockholm Archipelago Trail, stockholmarchipelagotrail.com (läst 2026-09-18):
    // Finnhamn-etappen är 10,1 km, klassad som medel. Öns egen rundslinga är ~4 km.
    // KÄLLA: https://www.svenskaturistforeningen.se/boende/stf-finnhamns-vandrarhem/ — "Juni till augusti är allt öppet på Finnhamn" (läst 2026-12-21)
    body: 'Finnhamn i mellersta skärgården är den ö folk rekommenderar för vänner som aldrig vandrat i skärgården. De 4 km är välmarkerade, stigarna är tydliga och utsikten mot omgivande öar är svår att slå. Juni till augusti, när allt på Finnhamn har öppet, gör STF-vandrarhemskaféet att du kan ta det lugnt med lunch utan att behöva planera matsäck. Resten av året är öppethållningen begränsad, så ta med egen mat då. Stockholm Archipelago Trail går också över ön, i en längre etapp på 10,1 km.',
    tips: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf — "1301 MÅNDAG (Dalarö HG): Strömkajen 07.30 … Boda brygga 10.10/10.15 … Södra Ingmarsö 12.00b … Finnhamn 12.25b, Husarö 12.40" (läst 2026-12-21)
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "10A ÅSÄTTRA – NORRA INGMARSÖ – HUSARÖ – MÖJA", "GÄLLER ISFRI PERIOD"; uppmätt tur för tur Åsättra brygga till Finnhamn i 10A: 30 till 55 min (MÄTT) (läst 2026-12-24)
      'Waxholmsbolaget linje 13 från Strömkajen tar 4 tim 50 min till 5 tim 40 min i vintertabellen 13 december 2026–11 april 2027. Snabbare är linje 10 från Åsättra på Ljusterö, 30 till 55 minuter när det är isfritt.',
      'Klippbadet på öns södra sida passar utmärkt som avslutning.',
      'Hundar är välkomna. Kolla STF:s regler för vandrarhemsområdet.',
    ],
  },

  grinda: {
    body: 'Grinda är öen som gör konverteringen, folk som aldrig vandrat i skärgården förstår det direkt när de kliver av färjan. Den 3 km långa leden kombinerar öppen tallskog med havsvy och slutar vid en av de få sandstränder som finns i Stockholms skärgård. STF-gästgården i hamnen är en av de bästa i skärgården.',
    tips: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf — "1301 MÅNDAG Strömkajen 07.30 … Södra Grinda 09.50; 1421 FREDAG Strömkajen 08.30 … Södra Grinda 11.00" (läst 2026-12-21)
      // KÄLLA: https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor — "Om du till exempel ska resa från Strömkajen till Grinda kan du resa på SL-biljett mellan Strömkajen och Vaxholm och sedan resa på en Waxhomsbolaget-biljett för sträckan mellan Vaxholm och Grinda." (läst 2026-12-21)
      // KÄLLA: https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten — "Under lågsäsong kan du resa med Waxholmsbolaget med SL:s periodbiljetter som gäller för 30 dagar eller längre." (läst 2026-12-21)
      'Waxholmsbolaget linje 11 från Strömkajen till Södra Grinda tar 2 tim 20 min till 2 tim 40 min i vintertabellen 13 december 2026–11 april 2027. SL-biljett gäller till Vaxholm, och för sträckan Vaxholm–Grinda behövs en Waxholmsbolaget-biljett, utom under lågsäsong 14 september–29 april då SL:s periodbiljetter för 30 dagar eller längre räcker hela vägen.',
      'Sandstranden är sällsynt i skärgårdssammanhang. Passa på att bada.',
      // KÄLLA: https://grinda.se/en/the-heart-of-the-archipelago-is-set-to-receivesome-love-in-return/ — "In May 2027, we expect to be able to unveil our gem ... Our hotel annexes and the rest of the island remain open as always" (läst 2026-12-21)
      'Boka lunch på STF Grinda Wärdshus i förväg under högsommar. Värdshuset renoveras och väntas öppna igen i maj 2027, men hotellannexen och resten av ön är öppna som vanligt.',
    ],
  },

  sandhamn: {
    body: 'Sandhamn i yttre skärgården är lika mycket en plats som en vandring. Rundan runt ön (~5 km) bjuder på färgglada fiskebyggnader, Trouvillestranden och miljöer som inte förändrats sedan segelns guldålder. Avsluta med middag på Sandhamns Värdshus för en dag som sitter kvar länge.',
    tips: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf — "16A STAVSNÄS – SANDHAMN – HAGEDE: tur 1603 Stavsnäs 09.45 … Sandhamn 10.45bz" (läst 2026-12-21)
      // KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ — "Sandhamn 2 tim 30 min" (läst 2026-12-21)
      // KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/ — "30 apr - 26 sep 2027" (läst 2026-12-21)
      'Waxholmsbolaget linje 16 från Stavsnäs, cirka en timme i vintertabellen 13 december 2026–11 april 2027. Under säsongen 30 april–26 september 2027 går Cinderellabåten från Strandvägen på 2,5 timmar.',
      'Undvik midsommar och första julihelen, ön är då fullpackad.',
      'Trouvillestranden är populär. Ta en tidig morgonpromenad dit.',
    ],
  },

  nattaro: {
    // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/nattaro.html — "Skyddat sedan: 2008 | Förvaltare: Skärgårdsstiftelsen" (läst 2026-12-21)
    body: 'Nåttarö naturreservat är vad Stockholms skärgård var innan den moderniserades. Inget folktoget, ingen bryggrestaurang: bara gammal barrskog, klippor och havet längs en ~8 km led. En av de få öar i Stockholms skärgård som fortfarande ger en känsla av verklig vildmark.',
    tips: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf — "22A NYNÄSHAMN – NÅTTARÖ – ÅLÖ: DAG ONSDAG / FREDAG / LÖRDAG / SÖNDAG; tur 2201 Nynäshamn 10.10, Nåttarö 10.40b … Ålö 11.10" (läst 2026-12-21)
      'Waxholmsbolagets linje 22 från Nynäshamn, cirka en halvtimme. I vintertabellen 13 december 2026–11 april 2027 går båten bara onsdag, fredag, lördag och söndag, så kontrollera tidtabellen.',
      'Packa med all mat och dryck, ingen service på ön.',
      'Delar av reservatet har restriktioner för hundar. Kontrollera Länsstyrelsens webbplats.',
    ],
  },

  moja: {
    body: 'Möja är en av få öar i Stockholms skärgård med ett levande, helårsbebott samhälle. Vandringen längs öns vägar och stigar ger en inblick i ett skärgårdsliv som försvunnit från de flesta turistöar: bakgårdar, fiskebryggor och en gammal skola. En vandring som berättar en historia.',
    tips: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf — "Tur 1405 MÅ,TI,TO: Sollenkroka 17.57 … Norra Stavsudda 18.25b … Korsö (vid Möja) 18.45b … Möjaström (Möja) 19.10" (läst 2026-12-21)
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf — "Tur 1421 FREDAG (Gällnö G): Strömkajen 08.30 … Boda brygga 11.19/11.30, Sollenkroka 11.50/11.55 … Möjaström (Möja) 13.25, Berg (Möja) 13.40" (läst 2026-12-21)
      'Waxholmsbolaget linje 14 från Sollenkroka, 1 tim 10 min till 1 tim 25 min. Direkt från Strömkajen går båten bara på fredagar i vintertabellen 13 december 2026–11 april 2027 och tar då nästan 5 timmar.',
      'Möja Krog har enklare lunch sommartid.',
      'Leden är mer varierad än på Grinda och Finnhamn, bra bekväma skor rekommenderas.',
    ],
  },

  arholma: {
    // KÄLLA: sjofartsverket.se, Arholma båk — känningsbåk från 1768 som aldrig haft fyrljus och som tjänade som lotsutkik fram till 1875. Ön har ingen fyr.
    body: 'Arholma är norra skärgårdens yttersta ö och en hel dag i sig. Båken från 1768, en känningsbåk utan fyrljus, som tjänade som lotsutkik fram till 1875, och havsklipporna mot öppet hav skapar en stämning som är svår att hitta närmre Stockholm.',
    tips: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w30.pdf — "30A SIMPNÄS – ARHOLMA GÄLLER ISFRI PERIOD: 3001 Simpnäs (Björkö) 07.05, Arholma 07.20" (läst 2026-12-21)
      // KÄLLA: https://waxholmsbolaget.linjetidtabeller.se/ — "Linjelistan "Gäller: 2026-12-13 till 2027-04-11" hoppar från 25 till 28 (ingen linje 26 eller 27)" (läst 2026-12-21)
      'Räkna med 3 till 4 timmars restid vardera väg. Sista biten är Waxholmsbolagets linje 30 från Simpnäs, 15 minuter, och ingen båt går från Strömkajen i vintertabellen 13 december 2026–11 april 2027. Planera för en tidig start.',
      'Ta med extra mat, utbudet på ön är begränsat.',
      'Kontrollera aktuella reservatsregler för hundar.',
    ],
  },

  ingmarso: {
    body: 'Ingmarsö naturreservat i mellersta skärgården erbjuder välhållen kustnatur utan turistbroschyrer. De ~6 km stigarna tar dig genom omväxlande skog och ut på klipphällar mot havet. En lugn halvdag för den som vill ha skärgårdskaraktär utan folkmassor.',
    tips: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf — "1301 Strömkajen 07.30 … Södra Ingmarsö 12.00b; 1351 Strömkajen 08.20 … Södra Ingmarsö 12.55b; 1374 Strömkajen 08.45 … Södra Ingmarsö 13.40b" (läst 2026-12-21)
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf — "1005 ON,TO Åsättra brygga 14.05, Norra Svartsö 14.25b, Norra Ingmarsö 14.35b" (läst 2026-12-21)
      'Waxholmsbolaget linje 13 från Strömkajen till Södra Ingmarsö tar 4 tim 30 min till 4 tim 55 min i vintertabellen 13 december 2026–11 april 2027. Snabbare är linje 10 från Åsättra på Ljusterö till Norra Ingmarsö, cirka 30 minuter när det är isfritt.',
      'Perfekt att kombinera med ett klippbad på öns sydöstra sida.',
      'Bra för familjer med yngre barn, stigarna är tydliga och terrängen hanteras.',
    ],
  },

  gallno: {
    body: 'Gällnö naturreservat har ett tydligt dubbelliv: tät barrskog inåt ön och öppna havsklippor mot yttersidan. Den ~5 km långa leden tar dig igenom båda, en kontrast som är karaktäristisk för mellersta skärgården. Bra kafévagnsdrift vid hamnen sommartid.',
    tips: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf — "1301 MÅNDAG Strömkajen 07.30 … Boda brygga 10.10/10.15, Puttisholmen |, Gällnö 10.25b; 1351 LÖRDAG Strömkajen 08.20 … Gällnö 11.25b; 1371 SÖNDAG Strömkajen 08.45 … Gällnö 11.55bz" (läst 2026-12-21)
      'Waxholmsbolaget linje 11 från Strömkajen, 2 tim 55 min till 3 tim 10 min i vintertabellen 13 december 2026–11 april 2027. På direktturerna från Strömkajen måste stoppet vid Gällnö beställas i förväg.',
      'Reservatets regler är specifika. Läs skyltarna vid bryggan.',
      'Leden är lättgången och passar familjer.',
    ],
  },

  landsort: {
    body: 'Landsort är Östersjöns sydligaste punkt och en av Stockholms skärgårds historiskt rikaste öar. Den korta leden (~4 km) tar dig till fyren och ut på klippor där havsbilden öppnar sig åt alla håll. En unik kombination av marinhistoria och dramatisk natur.',
    tips: [
      // Rättad 2026-11-09 (P0 21): båten till Landsort går från Ankaruddens brygga, inte från Nynäshamn.
      // KÄLLA: https://waxholmsbolaget.se/reseplanering/resmal/landsort — "Båtarna till Landsort går från Ankaruddens brygga. Den ligger strax söder om Nynäshamn, och det går SL-trafik mellan Nynäshamn och Ankarudden." (läst 2026-11-09)
      // KÄLLA: https://kund.printhuset-sthlm.se/sl/v852.pdf — "Nynäshamns station–Torö", "ANKARUDDEN", "Giltig 13 december 2026–20 juni 2027 samt 16 augusti–11 december 2027" (läst 2026-12-08)
      'Båten går från Ankaruddens brygga strax söder om Nynäshamn, dit buss 852 går från Nynäshamns station. Kontrollera tidtabell.',
      'Fyren kan besökas. Kolla öppettider.',
      'Bra badplatser längs södra klippkusten.',
    ],
  },

  // ── BOHUSLÄN ──────────────────────────────────────────────────────────

  nordkoster: {
    // KÄLLA: https://www.lansstyrelsen.se/vastra-gotaland/besoksmal/nationalparker/kosterhavets-nationalpark.html — "Kosterhavet är Sveriges första marina nationalpark." (läst 2026-12-21)
    body: 'Nordkoster är centrum av Sveriges första marina nationalpark och en av landets bästa vandringsöar. De ~8 km längs leden tar dig runt dramatiska klippavsatser mot Västerhavet, ett landskap som ser ut som det är hämtat från en atlantisk nationalpark. Kombineras bäst med ett besök på systerön Sydkoster.',
    tips: [
      'Tåg Göteborg → Strömstad, sedan båt till Koster (~3 till 4h totalt).',
      'Boka boende i god tid, ön är populär under sommaren.',
      'Ta med alla väder-alternativ, havsvindar kan vara starka.',
    ],
  },

  sydkoster: {
    body: 'Sydkoster är bilfri och har välmarkerade leder längs Kosterhavets nationalparkslandskap. De ~6 km tar dig förbi kvällsdoppsplatser och ut på klippor som fångar Västerhavets kvällsljus. En perfekt komplement till Nordkoster samma dag.',
    tips: [
      'Samma båt som till Nordkoster stannar på Sydkoster.',
      'Kvällsdoppet väster om ön är legendariskt i rätt väder.',
      'Fler restauranger och caféer än på Nordkoster.',
    ],
  },

  fjallbacka: {
    body: 'Fjällbacka och Grötöarkipelagen kombinerar dramatisk bohuslänsklippor med kulturhistoria och skärgårdsatmosfär. Kändisbyns hamn är bara starten, vandringen fortsätter ut mot exponerade havsbranter med vy mot de yttersta kobbarna. En av Bohusläns bästa halvdagar.',
    tips: [
      'Buss 875 från Göteborg (~2h30) eller bil.',
      'Besök Kungsklyftan, en imponerande klippspricka i bykärnan.',
      'Ingrid Bergmans minnesplats vid hamnen är ett välkänt stopp.',
    ],
  },

  marstrand: {
    body: 'Marstrand är en bilfri ö med Carlstens fästning som dominerande landmärke och en av Bohusläns mest välbevarade stadsmiljöer. Rundan runt ön (~3 km) kombinerar fästningshistoria med havsvy och en av de bästa matscenerna i regionen. Nås enkelt med buss och färja.',
    tips: [
      // KÄLLA: https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014630200000/ — "Marstrand - Ytterby - Kungälv | Marstrands färjeläge A | Ytterby station B | Kungälv resecentrum 2" (läst 2026-12-21)
      'Buss 302 mot Ytterby, sedan tåg in till Göteborg, eller ta Marstrandsexpressen direkt. Marstrandsfärjan ingår i Västtrafikbiljetten.',
      'Boka bord på restaurang i god tid under midsommar och regattaveckor.',
      'Fästningen kan besökas med guidade turer sommartid.',
    ],
  },

  'vrango-bohuslan': {
    body: 'Vrångö i södra Göteborgs skärgård är ett bilfritt naturreservat med råa klippor som möter Västerhavet direkt. De 4 km är korta men intensiva: strandklippor, havsstrimma och marin natur i varje steg. En av de bäst tillgängliga vilda öarna i Sverige.',
    tips: [
      'Spårvagn linje 11 → Saltholmen, sedan båt linje 281.',
      'Klipporna på öns västra sida är fantastiska vid solnedgång.',
      'Ingen servering på ön. Ta med mat och vatten.',
    ],
  },

  kladedsholmen: {
    body: 'Klädesholmen på Tjörn är ett välbevarat fiskebysamhälle med en historia kopplad till sillfiskets guldålder. Kustpromenaden tar dig förbi gamla fabriker, båtvarv och röda sjöbodar längs en charmig hamnmiljö. En annorlunda vandring som berättar om Bohusläns maritima arv.',
    tips: [
      'Buss 870/871 från Göteborg → Tjörn (~1h30), sedan lokalbuss.',
      'Saltö mathantverk i byn är känt för sill och lokala produkter.',
      'Bra att kombinera med Pilane skulpturpark på fastlandet.',
    ],
  },

  'mollosund': {
    body: 'Mollösund på Orust är en av Bohusläns bäst bevarade gamla fiskehamnar. De snävt packade trähusen, de målade sjöbodarna och den lugna hamnen ger en autentisk känsla som är sällsynt längs den annars turistifierade kusten. Vandringen följer kustlinjen med omväxlande vy.',
    tips: [
      'Bil eller lokal buss från Stenungsund.',
      'Restaurang och café i byn, bra matupplevelse.',
      'Inre Kustleden passerar Mollösund om du vill vandra längre.',
    ],
  },

  hamburgsund: {
    body: 'Hamburgsund norrut längs Bohuslän har havsklippor med Norges kust på horisonten och en kustled som följer den exponerade yttersidan av Bohuslän. En av de mer dramatiska halvdagslederna i regionen, känslan av öppet hav är konstant.',
    tips: [
      'Buss 875 från Göteborg (~3h) eller bil.',
      'Café och restaurang i byn.',
      'Kombinera gärna med Fjällbacka på samma tur. De ligger nära.',
    ],
  },

  grebbestad: {
    body: 'Grebbestad är Bohusläns ostroncentrum och kustlederna runt byn kombinerar klipplandskap med havsvy och en stark matkultur. Vandringen längs klipporna ger en känsla av exponerat Västerhav, och det finns gott om ursäkter att avsluta med ostron i byn.',
    tips: [
      'Buss 878 från Göteborg (~3h) eller bil.',
      'Grebbestads ostronodlingar är besöksvärda.',
      'Kustleden norrut mot Tanumshede är välmarkerad.',
    ],
  },

  smogen: {
    body: 'Smögens välkända brygga är utgångspunkten för en kort vandring (~3 km) längs klippor med Västerhavets dramatiska ljus. Välbesökt men med god anledning, utsikten och den bohuslänskaffekultur som väntar i byn rättfärdigar trängsel.',
    tips: [
      'Buss 861 från Göteborg Nils Ericsonterminalen (~2h) eller bil.',
      'Bryggan är störst under midsommar och juli. Kom tidigt.',
      'Havsbadsanläggningen Smögens Hafvsbad är ett välkänt stopp.',
    ],
  },

  // ── GÖTEBORGS SKÄRGÅRD ────────────────────────────────────────────────

  'vrango-goteborg': {
    body: 'Vrångö längst söderut i Göteborgs skärgård är ett bilfritt naturreservat med direktkontakt med Västerhavet. Klipporna på öns västra sida är råa och obearbetade, en känsla av vildmark som är svår att tro att den nås med spårvagn och pendelbåt från centrala Göteborg.',
    tips: [
      // KÄLLA: https://tidtabeller.vasttrafik.se/5281__0__LINE__20261213__20270606__95d872ec-b99b-40c5-b0db-6cda6c7d2b17__1,0__2871349.html — "281Vrångö–Saltholmen och omvänt | Gäller 13 dec 2026 – 6 jun 2027" (läst 2026-12-21)
      'Spårvagn linje 11 → Saltholmen, båt linje 281.',
      'Ta med mat, ingen servering på ön.',
      'Stranden på öns södra del är populär för bad.',
    ],
  },

  styrso: {
    body: 'Styrsö i södra Göteborgs skärgård har ett välkänt värdshus och badklippor som gör sig bäst i kvällsljuset. Den 3 km långa leden tar dig runt öns mjuka natur, böljande landskap i kontrast mot Vrångös råa klippor. Bra alternativ för en kortare dag.',
    tips: [
      'Spårvagn linje 11 → Saltholmen, båt linje 282.',
      'Styrsö Skäret värdshus är välkänt för mat med havsutsikt.',
      'Bilfri ö, Göteborgsborna tar sig hit för att koppla av.',
    ],
  },

  donso: {
    body: 'Donsö är Göteborgs skärgårds fiskehamn par excellence. Rökeriet, bystigarna och den äkta skärgårdsatmosfären skiljer den från de mer turistifierade öarna. En vandring som lär dig mer om hur Göteborgs skärgård faktiskt lever än om hur den ser ut på Instagram.',
    tips: [
      'Spårvagn linje 11 → Saltholmen, båt linje 281.',
      'Donsö Rökeri säljer lokalt rökt fisk, ett naturligt stopp.',
      'Ön är aktiv med fiskebåtstrafik, en annan stämning än grannöarna.',
    ],
  },

  'aspero': {
    body: 'Asperö är den lugna grannen i södra skärgården: bilfri, enkel och med välvalda badklippor längs den korta leden. Perfekt för en halvdag när du vill ha skärgårdskaraktär utan att planera för en hel dag.',
    tips: [
      // KÄLLA: https://tidtabeller.vasttrafik.se/5281__0__LINE__20261213__20270606__95d872ec-b99b-40c5-b0db-6cda6c7d2b17__1,0__2871349.html — "281Vrångö–Saltholmen och omvänt | Gäller 13 dec 2026 – 6 jun 2027" (läst 2026-12-21)
      'Spårvagn linje 11 → Saltholmen, båt linje 281.',
      'Ingen servering. Ta med matsäck.',
      'Lätt att kombinera med Styrsö på samma tur.',
    ],
  },

  brando: {
    body: 'Brännö är en av de minsta bilfria öarna i södra Göteborgs skärgård med en enkel strandpromenad och vy mot Göteborg. En trivsam halvdag för den som vill ha lugn utan att resa långt.',
    tips: [
      'Spårvagn linje 11 → Saltholmen, båt linje 282.',
      'Perfekt att kombinera med Styrsö eller Asperö.',
      'Ingen servering. Ta med mat.',
    ],
  },

  hono: {
    body: 'Hönö / Klåva nås med buss och erbjuder en varierad kustlinje med gott om service i byn. En bra halvdagsvandring i norra Göteborgs skärgård som passar dem som inte vill ta sig lika långt söderut.',
    tips: [
      'Buss 301 från Göteborg → Öckerö (~1h).',
      'Bra serviceutbud i byn, restaurang och café.',
      'Kombinera gärna med Öckerö eller Björkö på fastlandet.',
    ],
  },

  'tjorn-pilane': {
    body: 'Tjörns Pilane skulpturpark kombinerar samtidskonst med ett dramatiskt bohuslänslandskap på ett sätt som är unikt i Sverige. Leden tar dig förbi skulpturer placerade direkt i klippterrängen med havsutsikt som bakgrund. En annorlunda vandring som blandar natur och kultur.',
    tips: [
      'Buss 870/871 från Göteborg C (~1h30).',
      'Kontrollera öppettider för skulpturparken innan besöket.',
      'Bra att kombinera med Klädesholmen på Tjörn.',
    ],
  },

  'orust-mollosund-goteborg': {
    body: 'Mollösund på Orust är en välbevarad gammal fiskebyatmosfär längs Bohusläns inre kustled med charm i varje detalj. Vandringen längs kustlinjen ger en inblick i ett bohuslänskt fiskeliv som annars är svårt att hitta.',
    tips: [
      'Buss eller bil från Göteborg.',
      'Restaurang och café i byn.',
      'Inre kustleden passerar här för den som vill vandra längre.',
    ],
  },

  'marstrand-goteborg': {
    body: 'Marstrand med Carlstens fästning är Bohusläns klassiskaste dagsmål och en av de bäst tillgängliga historiska miljöerna i västra Sverige. Rundan runt den bilfria ön (~3 km) kombinerar fästningshistoria med havsvy och ett rikt restaurangutsläpp.',
    tips: [
      // KÄLLA: https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014630200000/ — "Marstrand - Ytterby - Kungälv | Marstrands färjeläge A | Ytterby station B | Kungälv resecentrum 2" (läst 2026-12-21)
      'Buss 312 från Göteborg C eller buss 302 från Kungälv eller Ytterby station till Marstrands färjeläge, sedan Marstrandsfärjan (ingår i Västtrafikbiljetten).',
      'Boka restaurang i förväg under sommarsäsongen.',
      'Fästningen erbjuder guidade turer sommartid.',
    ],
  },

  kungsbackafjord: {
    body: 'Kungsbackafjorden vid gränsen Göteborg till Halland erbjuder fjordnatur i en lugn halvdagsled längs vattenlinjen. Nästintill turistfritt och genuint grönt, ett bra alternativ när de mer välkända öarna känns överfulla.',
    tips: [
      'Pendeltåg Göteborg → Kungsbacka (~30 min), sedan vandring mot fjorden.',
      'Bra för tidig vår och höst när skärgårdsöarna är stängda.',
    ],
  },

  // ── GOTLAND ──────────────────────────────────────────────────────────

  'digerhuvud-faro': {
    body: 'Digerhuvud på Fårö har de mest dramatiska raukarna i Sverige, kalkstenskolonner upp till tio meter höga som reser sig ur havet som ett surrealistiskt landskap. Den korta leden (~3 km) tar dig längs strandlinjen förbi formationer som ser ut som skulpturer. En halvdag som stannar kvar länge.',
    tips: [
      'Destination Gotland Nynäshamn → Visby, sedan bil till Fårö (nödvändigt).',
      // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/farosundsleden/ — "The Fårösund route runs between Fårösund on northern Gotland and Broa on Fårö. | the crossing time is six minutes. | The journey with the road ferry is free of charge." (läst 2026-12-21)
      'Fåröfärjan, Trafikverkets Fårösundsleden mellan Fårösund och Broa på Fårö, är avgiftsfri och överfarten tar sex minuter.',
      'Maj och september är bäst, sommaren är het och torr.',
    ],
  },

  lickershamn: {
    body: 'Vid Lickershamn på Gotlands nordvästkust reser sig Jungfrun, Gotlands mest fotograferade raukar, ensam ur havet som ett landmärke. Den korta leden (~2 km) tar dig längs strandlinjen med kalkstenslandskapet som konstant sällskap. Nås med buss från Visby utan bil.',
    tips: [
      'Buss från Visby (~45 min) eller bil.',
      'Parkeringen vid Lickershamn kan vara full i juli.',
      'Kombinera gärna med Lummelundagrottorna som ligger nära.',
    ],
  },

  lummelunda: {
    body: 'Lummelundagrottorna norr om Visby är en av Gotlands bästa upplevelser och kombineras naturligt med en kort promenad i omgivande naturmark. Grottorna sträcker sig kilometerlångt under marken och guidning ingår i entréavgiften. Perfekt för barn och för kalla eller regniga dagar.',
    tips: [
      'Buss 61 från Visby (~30 min).',
      'Boka entré i förväg under högsommar.',
      'Ta med ett lager extra, grottan håller ca 8°C oavsett utomhustemperatur.',
    ],
  },

  'holmhallar-gotland': {
    body: 'Holmhallar på södra Gotland ger känslan av att befinna sig i världens ände. Ett gammalt fyr, råa stränder och vidsträckt naturmark längs Östersjön skapar en stämning som är svår att hitta på öns mer turistifierade delar. En halvdagsvandring för den som söker ensamhet.',
    tips: [
      'Bil eller cykel från Visby (~1h söderut).',
      'Ingen servering. Ta med mat och vatten.',
      'Stranden är bra för bad men nå dit tidigt i juli.',
    ],
  },

  'sudersand-faro': {
    body: 'Sudersand på Fårö är öns bästa strand med ett karaktäristiskt dynlandskap och badvatten som upplevs annorlunda mot fastlandet. Vandringen längs strandlinjen kombinerar badmöjligheter med det öppna, vindpinade fårölandskapet.',
    tips: [
      'Bil krävs för att ta sig till Fårö och Sudersand.',
      'Sommarcaféet vid stranden har öppet under sommarsäsongen.',
      'Sandstormar kan förekomma. Ta med solskydd.',
    ],
  },

  'langhammars-faro': {
    body: 'Langhammars på Fårö är öns vildaste rauklandskap: tystare och mer exponerat än Digerhuvud, och nästan alltid folktomt. Raukarna här är lägre men spridda längs en längre strandremsa, vilket ger en annan känsla av vandring i ett unikt landskap.',
    tips: [
      'Bil krävs, Langhammars nås via väg på Fårö.',
      'Kombinera med Digerhuvud och Sudersand för en full Fårödag.',
      'Ingen servering. Ta med matsäck.',
    ],
  },

  'hellvi-gotland': {
    body: 'Hellvi på norra Gotland är en lugn och välmarkerad kustsida med bra badmöjligheter och enkel tillgänglighet från Visby med buss. Landsbygdskaraktären och det stilla kustlandskapet gör den till en bra halvdag utan turistträngsel.',
    tips: [
      'Buss från Visby norrut (~1h), kontrollera aktuell linje på gotlandskollektivtrafik.se.',
      'Hellvi kyrka är en av Gotlands välbevarade medeltidskyrkor.',
    ],
  },

  'petesviken-gotland': {
    body: 'Petesviken på Gotlands östkust är ett stilla landskap med fågelrika strandängar och havsvy mot fastlandet. Lite känt och genuint fint, en av de platser på Gotland som ännu inte blivit turistifierade.',
    tips: [
      'Bil (~45 min från Visby).',
      'Bra för fågelskådning under vår och höst.',
      'Ta med kikare.',
    ],
  },

  'gnisvard-gotland': {
    body: 'Gnisvärd söder om Visby är känt för sina kittade sten och raukar längs Gotlands västkust. Den korta vandringen (~3 km) kombineras naturligt med ett kaféstopp i byn och är lätt att nå med cykel från Visby.',
    tips: [
      'Buss från Visby söderut (~30 min) eller cykel, kontrollera linje på gotlandskollektivtrafik.se.',
      'Gnisvärd har ett välkänt café.',
      'Solnedgången över havet är fantastisk härifrån.',
    ],
  },

  'frojel-gotland': {
    body: 'Fröjel / Klintebys kust längs Gotlands västra kustlinje kombinerar en medeltida kyrka med en av öns finare halvdagsleder. Leden går längs kalkstensklippor med havsutsikt och är bra välmarkerad.',
    tips: [
      'Buss (~1h) eller bil från Visby.',
      'Fröjels kyrka är en av Gotlands välbevarade ringmurskyrkor.',
    ],
  },

  // ── HÖGA KUSTEN ───────────────────────────────────────────────────────

  skuleskogen: {
    // KÄLLA: https://www.sverigesnationalparker.se/sv/upptack-nationalparkerna/skuleskogens-nationalpark — "Bildades 1984 | Här kan du lära dig mer om nationalparken och världsarvet" (läst 2026-12-21)
    // KÄLLA: https://www.lansstyrelsen.se/vasternorrland/besoksmal/skuleskogens-nationalpark.html — "(sammanfattat) more than 30 kilometers of marked trails / över 30 km" (läst 2026-12-21)
    // KÄLLA: https://www.lansstyrelsen.se/vasternorrland/besoksmal/varldsarvet-hoga-kusten.html — "Höga Kusten blev utsedd till världsarv år 2000." (läst 2026-12-21)
    body: 'Skuleskogen är Höga kustens hjärta och en av de mest dramatiska nationalparkerna i Skandinavien. UNESCO-klassade bergsidor reser sig direkt ur havet, ett landskap format av landisens avsmältning och landets fortsatta landhöjning. Spårnätet på mer än 30 km markerade leder rymmer allt från korta utflykter till flerdagsvandringar.',
    tips: [
      'SJ/Norrtåg → Härnösand eller Kramfors, sedan lokal buss eller bil.',
      // KÄLLA: SVT Västernorrland 2023-05-22 "Vandringsled genom Slåttdalsskrevan stängs av säkerhetsskäl" (Länsstyrelsen Västernorrland: risk för fallande sten, leden omdragen) + sverigesnationalparker.se (200 m lång, 30 m djup)
      'Slåttdalsskrevan, en 200 m lång och 30 m djup klippspricka, är ett måste, men leden GENOM skrevan är stängd sedan 2023 av säkerhetsskäl. Den ses från norra och södra änden.',
      'Planera minst en heldag; etapperna längs Höga kustenleden är krävande.',
      'Ta med övernattningsutrustning för ett autentiskt naturupplevelse.',
    ],
  },

  rotsidan: {
    body: 'Rotsidan längs Höga kustenleden är en av ledens finaste delar, strandnära urskog med dramatisk bergskaraktär och havsvy hela vägen. De ~8 km är tekniskt medel men belönar med ett landskap som är unikt i Sverige.',
    tips: [
      'SJ/Norrtåg → Härnösand, sedan lokal buss eller bil.',
      'Del av Höga kustenleden. Kan ingå i en längre etappvandring.',
      'Bra skor är viktiga; terrängen är ojämn längs klippkusten.',
    ],
  },

  trysunda: {
    // KÄLLA: Länsstyrelsen Västernorrland (lansstyrelsen.se, naturreservatet Trysunda) — fiskeläget grundat av Gävlefiskare på 1500-talet, kapell från 1600-talet, Ångermanlandskustens bäst bevarade fiskeläge. Även Maringuiden.
    // KÄLLA: https://www.mfulvon.se/download/18.4c79dab71a0f7d3d19e19fb/1790929130231/%C3%96vik_HAMN_Tidtabell_Ulvon_202609_1nov-23dec.pdf — "M/F Ulvön avgår från Köpmanholmen | Turlista 1 november–23 december 2026" (läst 2026-12-21)
    body: 'Trysunda är en liten fiskehamnsö med Ångermanlandskustens bäst bevarade fiskeläge, grundat av Gävlefiskare på 1500-talet, med fiskarkapell från 1600-talet, nådd med båt från Köpmanholmen. Den korta leden (~3 km) ger stor känsla: tyst, välhållen och med en hamnatmosfär som är genuint annorlunda. En av de starkaste upplevelserna längs Höga kusten.',
    tips: [
      // KÄLLA: https://www.mfulvon.se/download/18.4c79dab71a0f7d3d19e19fb/1790929130231/%C3%96vik_HAMN_Tidtabell_Ulvon_202609_1nov-23dec.pdf — "M/F Ulvön avgår från Köpmanholmen | Turlista 1 november–23 december 2026" (läst 2026-12-21)
      'Båten M/F Ulvön från Köpmanholmen. Den går även på vintern enligt turlistan för 1 november–23 december 2026. Kontrollera aktuella tidtabeller.',
      'Restaurang och café öppet sommartid.',
      'Boka boende i god tid, ön har begränsad kapacitet.',
    ],
  },

  ulvon: {
    body: 'Ulvön är mest känd för surströmming men vandringen runt ön (~6 km) är en av Höga kustens bästa. Leden går längs dramatisk klippkust med vy mot Bottenhavet och passerar det välbevarade fiskeläget Ulvöhamn.',
    tips: [
      // KÄLLA: https://www.mfulvon.se/turlistor — "M/F Ulvön avgår från Köpmanholmen | Turen går endast med förbokade biljetter" (läst 2026-12-21)
      'Båten M/F Ulvön från Köpmanholmen, med turlistor även för hösten och vintern 2026. Vissa turer går bara med förbokade biljetter. Kontrollera tidtabell.',
      'Ulvöhamns kapell är ett av de vackraste i Norrland.',
      'Surströmmingens säsong är i slutet av augusti.',
    ],
  },

  'hogakustenleden': {
    // KÄLLA: https://www.lansstyrelsen.se/vasternorrland/besoksmal/varldsarvet-hoga-kusten.html — "Höga Kusten blev utsedd till världsarv år 2000." (läst 2026-12-21)
    body: 'Höga kustenleden (130 km, UNESCO) är ett av Sveriges mest kompletta vandringsäventyr längs havslinjen. Leden sträcker sig från Härnösand till Örnsköldsvik längs dramatisk kustterräng med extrema höjdskillnader och urskogssektioner.',
    tips: [
      'Dela upp i etapper. De flesta vandrar 2 till 5 dagar.',
      'Tjockeby, Noraström och Bönhamn är bra basstationer.',
      'Maj och september ger bäst förhållanden.',
    ],
  },

  'norahamn-hoga-kusten': {
    body: 'Norrfällsviken och Norahamn längs Höga kustenleden kombinerar dramatisk kustterräng med välbevarad fiskemiljö. Klipporna reser sig direkt från havet och leden bjuder på kontinuerliga vyer mot Bottenhavet.',
    tips: [
      'Del av Höga kustenleden. Kan ingå i etappvandring.',
      'Norahamn är ett pittoreskt fiskeläge med gästbrygga.',
    ],
  },

  'bonhamn': {
    body: 'Bönhamn är ett välbevarat fiskeläge vid Höga kustenleden med karaktäristiska röda bodar längs klippbrynet. Vandringen runt halvön är kort men dramatisk med havsutsikt åt båda håll.',
    tips: [
      'Bil rekommenderas eller del av längre etappvandring längs Höga kustenleden.',
      'Rödbodsmiljön fotograferas flitigt. Kom tidigt på morgonen.',
    ],
  },

  'forsvik-hoga-kusten': {
    body: 'Forsvik längs Höga kusten ger tillgång till typisk kustterräng med djup skog och havsklippor som omväxlar. En bra halvdagsdel av Höga kustenleden för den som inte vill ta hela etappen.',
    tips: [
      'Del av Höga kustenleden.',
      'Bra för nybörjare som vill prova Höga kustens terräng.',
    ],
  },

  'ornskoldsvik-hoga-kusten': {
    body: 'Örnsköldsvik är norra ändpunkten av Höga kustenleden och har ett tydligt naturreservatsnät runt staden. Skuleskogens södra entré nås härifrån och ger direkttillgång till ledens mest dramatiska sektioner.',
    tips: [
      'Tåg till Örnsköldsvik, bra förbindelser från Stockholm och Umeå.',
      'Skuleskogen börjar precis söder om staden.',
    ],
  },

  // ── BLEKINGE ──────────────────────────────────────────────────────────

  'hano': {
    // KÄLLA: https://www.blekingetrafiken.se/reseinformation/skargardstrafik/solvesborg-skargard/ — "Mellan den 1 september och 31 maj körs trafiken mellan Nogersund och Hanö som en båtpendel." (läst 2026-12-21)
    body: 'Hanö är Blekinges mest mytomspunna ö: en unik engelsk kyrkogård från Napoleonskrigen, fågelrika strandängar och råa ankringsplatser längs en orörd kustlinje. Nås med båt från Nogersund och ger en känsla av att ha kommit till en annan tid.',
    tips: [
      // KÄLLA: https://www.blekingetrafiken.se/reseinformation/skargardstrafik/solvesborg-skargard/ — "Mellan den 1 september och 31 maj körs trafiken mellan Nogersund och Hanö som en båtpendel. | Under den perioden gäller samma priser, biljetter och rabatter som på buss och tåg" (läst 2026-12-21)
      'Båt från Nogersund med M/F Vitaskär, 25 minuter. Mellan 1 september och 31 maj går den som båtpendel med samma biljetter som på buss och tåg. Kontrollera aktuell tidtabell.',
      'Den engelska begravningsplatsen är ett unikt historiskt stopp.',
      'Ingen permanent service på ön. Ta med matsäck.',
    ],
  },

  'aspo-blekinge': {
    // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/aspoleden/ — "mellan Karlskrona och Aspö | Resan med vägfärjan är avgiftsfri." (läst 2026-12-21)
    body: 'Aspö är en välbevarad skärgårdsö nära Karlskrona med gästbrygga och byatmosfär som är annorlunda mot Stockholms skärgård. Vägfärjan tar dig dit på kort tid och leden (~4 km) ger en fin genomgång av öns kustlandskap.',
    tips: [
      // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/aspoleden/ — "mellan Karlskrona och Aspö | Resan med vägfärjan är avgiftsfri." (läst 2026-12-21)
      'Trafikverkets avgiftsfria vägfärja Aspöleden från Karlskrona.',
      'Gästbrygga för de som tar sig dit med egen båt.',
    ],
  },

  'tjurko-blekinge': {
    body: 'Tjurkö utanför Karlskrona är lättillgängligt med pendelbåt och har en vacker klippkust längs den korta leden. En bra halvdag för den som är i Karlskrona och vill kombinera UNESCO-världsarvet med en naturupplevelse.',
    tips: [
      'Blekingetrafiken pendelbåt från Karlskrona.',
      'Kombinera med en stadsvandring i Karlskrona.',
    ],
  },

  'hasslo-blekinge': {
    body: 'Hasslö är en bilfri ö nära Karlskrona med välskött natur och byatmosfär. En enkel och lättillgänglig halvdag för den som vill se Blekinges skärgård på ett avslappnat sätt.',
    tips: [
      'Blekingetrafiken pendelbåt från Karlskrona.',
      'Bra för familjer med barn.',
    ],
  },

  'sturko-blekinge': {
    body: 'Sturkö är Blekinges mest varierade skärgårdsö med leder längs en omväxlande kustlinje som ger olika karaktär åt varje etapp. Naturreservat, badplatser och öppen natur längs ~5 km.',
    tips: [
      'Blekingetrafiken pendelbåt från Karlskrona.',
      'Bra badplatser längs ledens södra del.',
    ],
  },

  'ronneby-skargard': {
    body: 'Ronneby skärgård är geologiskt unik med sin serpentinsten: en rödbrun, skimrande bergart som ger kustlandskapet en dramatisk karaktär som saknar motstycke längs den svenska kusten. En sevärdhet för naturintresserade.',
    tips: [
      'SJ → Ronneby, sedan bil eller lokal buss.',
      'Ta med kamera, serpentinstenen är fotogenisk.',
    ],
  },

  'karlskrona-stadsvandring': {
    body: 'Karlskrona är Unescovärldsarv och en av Europas bäst bevarade örlogsstäder. Stadsvandringen (~3 km) tar dig förbi Amiralitetskyrkan, marinmuseerna och ut mot den yttre skärgårdens siluett. En kulturvandring som är lika informativ som vacker.',
    tips: [
      'Direkt tåg till Karlskrona C (~4h30 från Stockholm).',
      'Marinmuseum och Blekinge museum är bra komplement till vandringen.',
      'Stortorget är ett av Europas största barockstorg.',
    ],
  },

  'solvesborg-kust': {
    // KÄLLA: eurovelo.com/ev10 + solvesborg.se (lästa 2026-08-23): Östersjöleden = EuroVelo 10, en cykelled — ingen vandringsled
    body: 'Sölvesborg på Blekinges västra kust är en bra utgångspunkt vid cykelleden EuroVelo 10 (Östersjöleden), med en enkel kustpromenad och gott om service. Halvstaden har ett charmigt centrum och strandlinjen ger direkt havsutsikt.',
    tips: [
      'SJ → Sölvesborg (~3h30 från Stockholm).',
      'Cykelleden EuroVelo 10 (Östersjöleden) passerar här, havsnära etapper åt båda håll.',
    ],
  },

  'tromto-blekinge': {
    body: 'Tromtö nära Karlskrona är en lugn ö med hamnmiljö och naturreservat som kombineras i en kort vandring. Bra för den som vill ha Blekinges skärgårdskaraktär utan att ta sig till de yttersta öarna.',
    tips: [
      'Bil rekommenderas.',
      'Gästbrygga för båtbesök.',
    ],
  },

  nogersund: {
    body: 'Nogersund är avresehamnen för Hanöbåten och en charmig fiskehamn i sig med en kort promenad längs vattnet. En bra uppvärmning eller avslutning för en Hanödag.',
    tips: [
      'SJ → Sölvesborg, sedan buss.',
      // KÄLLA: https://www.blekingetrafiken.se/reseinformation/skargardstrafik/solvesborg-skargard/ — "Mellan den 1 september och 31 maj körs trafiken mellan Nogersund och Hanö som en båtpendel." (läst 2026-12-21)
      'Båten till Hanö avgår härifrån, även vintertid. Kolla tidtabell.',
      'Restaurang och café i byn.',
    ],
  },

  // ── ÖLAND ─────────────────────────────────────────────────────────────

  'trollskogen-oland': {
    body: 'Trollskogen på norra Öland är ett av Sveriges märkligaste naturlandskap: gammal urskog med vridna, vindpinade träd precis vid strandlinjen, som om skogen håller på att trilla ut i havet. Kontrasten mellan den knotiga granskogen och det öppna alvaret utanför är unik i Sverige.',
    tips: [
      'Tåg → Kalmar, sedan buss KLT norrut på Öland.',
      'Tillgängligheten är god, bra för alla åldrar.',
      'Kombinera med ett stopp vid Böda campingområdet.',
    ],
  },

  'ottenby-oland': {
    // KÄLLA: https://www.lansstyrelsen.se/kalmar/besoksmal/naturreservat/ottenby.html — "under tiden 04-01 - 08-31 beträda det på bilagd karta" (läst 2026-12-21)
    body: 'Ottenby naturreservat på södra Öland är Europas bästa fågelskådningslokal och en av de viktigaste rastplatserna för migrande fåglar i hela Skandinavien. Leden (~5 km) går längs strandängar och kalkstenshällar med Östersjön på ena sidan och alvaret på den andra. Tänk på att det är tillträdesförbud i ett kartmarkerat område söder om allévägen 1 april–31 augusti.',
    tips: [
      'Tåg → Kalmar, sedan buss KLT söderut på Öland.',
      'Ottenby fågelstation har öppet och erbjuder ringmärkning.',
      'Bäst under vår- och höstmigration (april till maj, aug till okt).',
    ],
  },

  'borgholm-oland': {
    body: 'Borgholm och det dramatiska ruinslottet dominerar centrala Ölands kustlinje. Vandringen runt slottsruinen och längs Borgholms strandkant kombinerar kulturhistoria med kustvy mot Kalmarsund och Gotland i fjärran.',
    tips: [
      'Tåg → Kalmar, sedan buss KLT till Borgholm.',
      // KÄLLA: https://borgholmsslott.se/en/opening-hours/ — "Opening hours 2027: March 20 – April 30: Daily 10 a.m. – 4 p.m. … Oktober 1 – November 7: Daily 10 a.m. – 4 p.m." (läst 2026-12-21)
      'Borgholms slott kan besökas. Säsongen 2027 är det öppet 20 mars–7 november.',
      'Solliden-palatset (kungafamiljen) ligger intill, kan ses utifrån.',
    ],
  },

  'stora-alvaret': {
    body: 'Ölands alvar är UNESCO-klassat och ett av Europas mest unika öppna landskap, ett kalkstensflak utan träd som sträcker sig mil efter mil med vidsträckt himmel och en natur som saknar motstycke i Sverige. Midsommarblomstringen är legendarisk.',
    tips: [
      'Bil rekommenderas för att nå de bästa alvarpartierna.',
      'Bäst i maj till juni under blomsterperioden.',
      'Känslig flora. Håll dig till markerade stigar.',
    ],
  },

  'byrum-oland': {
    body: 'Bysrum rassbrant på nordvästra Öland är ett dramatiskt naturlandskap med sandraviner som rasat ut mot havet. En geologisk kuriosa som ger en annorlunda känsla: vind och sand i ett öppet, exponerat landskap.',
    tips: [
      'Bil rekommenderas.',
      'Kombinera med Trollskogen som ligger nära.',
    ],
  },

  'kapelludden-oland': {
    body: 'Kapelludden på sydöstra Öland är ett välkänt fyrlandskap med strandängar och ett av Ölands bästa fågeltorns- och rastplatsskydd. Bra halvdagsvandring längs kalmarsundssidan.',
    tips: [
      'Bil rekommenderas.',
      'Fågeltornet ger bra överblick under migrationstid.',
    ],
  },

  'eketorp-oland': {
    body: 'Eketorps borg på södra Öland är en rekonstruerad fornborg från folkvandringstiden med guidade turer och levande historia. Vandringen runt borgen och det omgivande naturlandskapet kombinerar arkeologi med alvarnatur.',
    tips: [
      'Tåg → Kalmar, sedan buss söderut.',
      'Eketorps borg har guidade visningar sommartid.',
      'Kombinera med Ottenby fågelstation för en full dag.',
    ],
  },

  'grönhögen-oland': {
    body: 'Grönhögen på sydvästra Öland är en liten fiskeby med välbevarad miljö och kalkstenshällar längs kustlinjen. En lugn halvdag bort från Ölands mer välbesökta platser.',
    tips: [
      'Bil rekommenderas.',
      'Kombinera med södra Ölands övriga sevärdheter.',
    ],
  },

  'lerkaka-oland': {
    body: 'Lerkaka på östra Öland är känt för en av öns bäst bevarade väderkvarnsrader, sju vindkvarnar i rad längs alvarkanten med havsvy mot Kalmarsund. Inte en lång vandring men en stark visuell upplevelse.',
    tips: [
      'Bil rekommenderas.',
      'Fotografera i morgon- eller kvällsljus för bäst effekt.',
    ],
  },

  'kopingsvik-oland': {
    body: 'Köpingsvik på nordvästra Öland erbjuder en enkel kustpromenad med havsvy och tillgång till den norra alvarnaturen. Bra för en kortare halvdag.',
    tips: [
      'Tåg → Kalmar, sedan buss KLT norrut.',
    ],
  },

  // ── SKÅNE ─────────────────────────────────────────────────────────────

  kullaberg: {
    body: 'Kullaberg i nordvästra Skåne är ett av Sveriges mest dramatiska kustlandskap: 70 meter höga klippavsatser mot Öresund och Kattegatt, fyrar och en unik geologi som inte finns någon annanstans i Sverige. Naturreservatet är välskött med ett nätverk av markerade leder.',
    tips: [
      'Bil rekommenderas; kollektivtrafik finns men är gles.',
      'Mölle fyren ger en av de bästa utsikterna längs hela Skåneleden.',
      'Kullabergs marina centrum har guidning om platsens geologi.',
    ],
  },

  'hovs-hallar': {
    body: 'Hovs Hallar i nordvästra Skåne är ett dramatiskt klipplandskap längs Skåneleden med klippformationer och havsklippor som ger en oväntad vildmarkskänsla i södra Sverige.',
    tips: [
      'Bil rekommenderas.',
      'Del av Skåneleden. Kan kombineras med Kullaberg.',
    ],
  },

  'sandhammaren-skane': {
    body: 'Sandhammaren på sydöstra Skåne är ett dynamiskt dynlandskap med ständigt rörlig sand och ett av Skånes bäst kända havslandskap. Vandringen längs stranden och dynerna ger en vild, exponerad känsla.',
    tips: [
      'Bil eller buss från Ystad.',
      'Bra fågelskådning, Sandhammarens fågelstation är aktiv.',
      'Dynerna förflyttas. Håll dig till markerade stigar.',
    ],
  },

  'stenshuvud': {
    // KÄLLA: sverigesnationalparker.se — Stenshuvuds nationalpark bildad 1986 (läst 2026-09-14)
    body: 'Stenshuvuds nationalpark i sydöstra Skåne kombinerar ett av Skånes få bergslandskap med kustnatur. Klättringen upp till toppen (~97 m) belönar med vy över Hanöbukten och östersjölandskapet.',
    tips: [
      'Buss från Simrishamn.',
      'Nationalparkscentrum vid ingången ger information om flora och fauna.',
      'Bra för familjer, lagom svår klättring.',
    ],
  },

  'ales-stenar': {
    body: 'Ales stenar på sydkusten av Skåne är ett av de mest imponerande forntidsminnena i Sverige, ett stenskepp om 67 meter längs krönet av en klippa med panorama mot Östersjön. Kortvandringen dit är enkel men upplevelsen är stark.',
    tips: [
      'Buss från Ystad eller Simrishamn.',
      'Informationscenter nere vid parkeringen.',
      'Soluppgången härifrån är en populär upplevelse.',
    ],
  },

  'osterlen-kust': {
    body: 'Österlen i sydöstra Skåne är ett kulturlandskap med välmarkerade kustleder, rapsfält och ett oändligt öppet landskap mot Östersjön. Skåneleden Österlenrutten tar dig längs kustlinjen med regelbundna stopp i charmerande fiskebyar.',
    tips: [
      'Bil rekommenderas för att nå olika startpunkter.',
      'Bäst i maj under rapssäsongen.',
      'Simrishamn och Kivik är bra baser.',
    ],
  },

  'sofiero-skane': {
    body: 'Sofieros slottspark norr om Helsingborg kombinerar slottsmiljö med kustvy mot Öresund och en dramatisk klipphavsträdgård. En kulturpromenad med stark natur.',
    tips: [
      'Buss från Helsingborg.',
      'Entreavgift till parken sommartid.',
      'Rododendronblomning i maj är spektakulär.',
    ],
  },

  'falsterbo': {
    body: 'Falsterbo halvö i sydvästra Skåne är en av Europas viktigaste fågelstationer under höstmigration. Vandringen längs strandlinjen kombineras naturligt med ett besök vid fågelstationen för den som är intresserad av natur.',
    tips: [
      'Buss från Malmö (~50 min), linje 100 eller SkåneExpressen 15.',
      'Bäst under september till oktober för fågelskådning.',
      'Ljunghusen och Skanör är charmiga byar längs halvön.',
    ],
  },

  'bjärehalvön-skane': {
    body: 'Bjärehalvön norr om Ängelholm är ett av Skånes bäst bevarade kustlandskap med röda strandklippor och en varierad topografi som ger en annorlunda känsla mot det flackare Skåne.',
    tips: [
      'Bil rekommenderas.',
      'Torekov är en charmig liten by på halvöns västra sida.',
    ],
  },

  'vattenriket-skane': {
    body: 'Kristianstads Vattenrike är ett UNESCO-biosphärsreservat med fågelrika våtmarker längs Helgeån. Vandringen längs ledens träspångar och fågeltorn ger en upplevelse som är olik alla andra i södra Sverige.',
    tips: [
      'Tåg → Kristianstad, sedan cykel eller buss.',
      'Naturum Vattenriket i Kristianstad är besökscentrum.',
      'Bäst vår och höst under fågelflyttningen.',
    ],
  },

  // ── SÖRMLAND ──────────────────────────────────────────────────────────

  stendorren: {
    body: 'Stendörren naturreservat i Sörmland är ett av de mest dramatiska kustlandskapen längs Östersjöns västra kust. En hängbro, klippstränder och hav som omger ett labyrinthiskt ölandskap, känt bland vandrare men ännu inte massbetucket.',
    tips: [
      'Tåg → Nyköping, sedan lokal buss (kontrollera tidtabell).',
      'Hängbron är ett fotograferat landmärke, gå tidigt för lugn.',
      'Bra för mer erfarna vandrare, terrängen är utmanande på delar.',
    ],
  },

  'trosa-skargard': {
    body: 'Trosa är Sörmlands minsta stad och en av de charmigaste hamnarna längs kusten. Strandpromenaden och de korta skärgårdsutflykterna ger en behaglig halvdag i ett landskap som är lättillgängligt utan att vara turistifierat.',
    tips: [
      'Tåg → Vagnhärad, sedan buss till Trosa (~1h20 totalt).',
      'Trosa ström, den lilla kanalen genom bykärnan, är ett mysigt stopp.',
      'Båtturer till skärgårdens öar avgår från Trosa hamn sommartid.',
    ],
  },

  'morko-sormland': {
    body: 'Mörkö nås via bro från fastlandet och har en blandad skog och klippkust som är genuint Sörmlandsk. Lite känt utanför regionen men välkomnande för den som söker lugn vandring utan färjor och planering.',
    tips: [
      'Tåg → Södertälje, sedan buss via bron till ön.',
      'Ingen servering. Ta med matsäck.',
    ],
  },

  'asko-sormland': {
    body: 'Askö är Naturvårdsverkets forskningsstation och öppen för besök under sommarhalvåret. En stilla och nästan folktomt ö med välhållen natur och ett unikt läge som en av Östersjöns bäst dokumenterade öar.',
    tips: [
      'Båt från Nyköpingshållet. Kontrollera aktuell tidtabell.',
      'Forskarstationen är synlig från leden.',
      'Ta med mat och vatten.',
    ],
  },

  'bergholmen-trosa': {
    body: 'Bergholmen / Trosaön nära Trosa är en lättillgänglig kustpromenad med havsvy och skog som sträcker sig mot strandlinjen. Bra som ett kortare tilläggsalternativ till ett Trosabesök.',
    tips: [
      'Tåg → Vagnhärad, sedan buss till Trosa.',
    ],
  },

  'sormlandsleden-kust': {
    body: 'Sörmlandsledens kustdel är ett av de mer krävande och belönande vandringsalternativen längs Östersjöns västra sida. De välkarterade etapperna tar dig längs kust och inlandsvatten i en natur som är relativt okänd utanför regionen.',
    tips: [
      'Ta del av Sörmlandsledens kartmaterial.',
      'Planera övernattning, etapperna är långa.',
      'Bäst maj till juni och september.',
    ],
  },

  'bravikenbranten': {
    // KÄLLA: Länsstyrelsen Östergötland, Bråvikenbranten naturreservat (2007, 181,6 ha), läst 2026-09-14
    body: 'Bråvikenbranten är Bråvikens branta nordsida i Norrköpings kommun, naturreservat sedan 2007. Här står grova tallar och knotiga torrträd på klippängar med kalkgynnad flora, och två grottor, Rövargrottan och Kopparbogrottan, ligger längs leden. Sörmlandsleden går genom området; leden från parkeringen till Kopparbo är 5,5 km och beskrivs av Länsstyrelsen som särskilt krävande, med branta stigningar. Utsiktsplats med vindskydd och grillplats på vägen.',
    tips: [
      'Parkering Skvättan har bara sju platser. Kom tidigt eller ta bussen Krokek till Kvarsebo (600 m promenad).',
      'Kopparbogrottan har djupa sprickor och trånga passager, gå inte in ensam.',
      'Ca 6 km från Kolmårdens djurpark via väg 903.',
    ],
  },

  'braviken-sormland': {
    body: 'Breviks klint längs Bråviken norra strand erbjuder en karaktäristisk Sörmlandskust med klippstränder och havsutsikt mot fjorden. En kort men givande vandring.',
    tips: [
      'Tåg → Norrköping, sedan buss.',
    ],
  },

  // ── ÖSTERGÖTLAND ──────────────────────────────────────────────────────

  'sant-anna-kust': {
    body: 'S:t Anna skärgård är en av Sveriges vackraste: 6 000 öar och kobbar i ett öppet, vindpinat landskap utan motorvägar och massolyckor. Vandringen längs kusten och på de tillgängliga öarna ger en känsla av äkta skärgård långt från turistflöden.',
    tips: [
      'Bil eller buss till S:t Anna-hållet, sedan sommarbåt.',
      'Boka båt i förväg under sommarsäsong.',
      'Bäst juni och september.',
    ],
  },

  'gryt-fyrudden': {
    body: 'Gryts skärgård söder om Valdemarsvik är ett genuint och relativt okänt skärgårdslandskap i Östergötland med välhållen kustterräng och sommarbåtar till de yttersta öarna.',
    tips: [
      'Bil rekommenderas till utgångspunkten.',
      'Sommarbåtar avgår från Fyrudden.',
    ],
  },

  'valdemarsviken': {
    body: 'Valdemarsviken är en dramatisk naturhamn djupt inhuggad i Östgötaskärgårdens fastlandskedja. Vandringen runt viken ger kontinuerlig havsvy och en känsla av ett landskap format av istiden.',
    tips: [
      'Bil rekommenderas.',
      'Kombinera med en båttur i S:t Anna skärgård.',
    ],
  },

  'arko': {
    body: 'Arkösund vid Bråvikens mynning är en av Östergötlands mest välbesökta kustpunkter med en pittoresk hamnmiljö och vandring längs klippkusten ut mot havet.',
    tips: [
      'Bil rekommenderas.',
      'Café och restaurang i hamnen.',
    ],
  },

  'harstena': {
    body: 'Härstena i S:t Anna skärgård är en kringelformad ö med välbevarad byatmosfär och leder längs en dramatisk klippkust. En av de mer avlägsna men belönande öar att nå med sommarbåt.',
    tips: [
      'Sommarbåt från Fyrudden.',
      'Byns historia som fiskesamhälle är välbevarad.',
    ],
  },

  'tyrislöt': {
    body: 'Tyrislöt vid S:t Annas inlopp är utgångspunkten för flera skärgårdsutflykter och har en enkel kustled med havsvy och klippstränder.',
    tips: [
      'Bil rekommenderas.',
      'Bra startpunkt för längre paddelutflykter också.',
    ],
  },

  'slatbaken': {
    body: 'Slätbaken är en lång, smal fjord söder om Norrköping med dramatiska klippsidor och en stilla inre vattenyta. Vandringen längs fjordkanten ger en annorlunda östgötsk kustupplevelse.',
    tips: [
      'Bil rekommenderas.',
      'Bra vår- och höstdestination.',
    ],
  },

  'atvidaberg-kust': {
    body: 'Åtvidabergs kust är en östgötsk kustsida med varierat landskap och leder längs Östersjöns västra fjordar. Lugnt och genuint, bra alternativ för den som söker östgötsk natur utan turistbroschyrer.',
    tips: [
      'Bil rekommenderas.',
    ],
  },
  'oxelosund-kust': {
    body: 'Oxelösund på Sörmlandskusten har ett unikt industriellt kustlandskap med järnverkets siluett som kontrast mot havet och en välmarkerad kuststig runt den industriella halvön.',
    tips: [
      'Tåg → Oxelösund.',
      'En annorlunda kombination av industri och natur.',
    ],
  },

  // ── SMÅLAND ───────────────────────────────────────────────────────────

  'vastervik-hasselo': {
    body: 'Västervik har ett av Sveriges bäst outforskade skärgårdsarkipelag med tusentals öar och kobbar i ett landskap som är lika dramatiskt som Stockholms skärgård men med en bråkdel av besökarantalet. Vandringslederna kring Västervik och på de närmaste öarna ger en äkta skärgårdsupplevelse.',
    tips: [
      'Tåg → Västervik.',
      'Sommarbåtar till de närmaste öarna avgår från Västervik hamn.',
      'Bra fiske- och paddelmöjligheter för den aktive.',
    ],
  },

  'kvadofjarden': {
    body: 'Kvädöfjärden i norra Småland är ett stilla och bortglömt kustlandskap med välhållen natur och liten turistaktivitet. En bra halvdag för den som vill utforska Smålandskusten bortom de välkända destinationerna.',
    tips: [
      'Bil rekommenderas.',
      'Kombinera med Gamleby för ett kulturhistoriskt inslag.',
    ],
  },

  'figeholm': {
    body: 'Figeholm vid Kalmarsund erbjuder skärgårdslandskap med utsikt mot Öland och en kustled som kombinerar skog och kust i ett lättgånget, välmarkerat spår.',
    tips: [
      'Bil rekommenderas.',
      'Tydlig ölandsvy längs hela leden.',
    ],
  },

  'kalmarsund-kustled': {
    body: 'Kalmarsundkusten ger havsutsikt mot Öland med varje steg längs leden. Bra markerade leder norrut och söderut från Kalmar kombineras med tillgängligheten av en av Sveriges starkaste kulturstäder.',
    tips: [
      'Tåg → Kalmar.',
      'Kombinera med Kalmar slott för en kulturhistorisk dag.',
      'Bron till Öland syns hela vägen längs kustsidan.',
    ],
  },

  'kristdala-kust': {
    body: 'Kristdala på Smålandskusten är ett lugnt kustlandskap med kortare leder och kustvy mot Kalmarsund. En bra halvdag bortom turistströmmarna.',
    tips: [
      'Bil rekommenderas.',
    ],
  },

  'mörbylånga-kust': {
    body: 'Mörbylånga på västra Öland har ett flackt kustlandskap längs Kalmarsund med alvarnaturen bakom och vattnet framför, en ölandsk kustupplevelse i en mer lättgången terräng.',
    tips: [
      'Tåg → Kalmar, sedan buss på Öland.',
    ],
  },

  'oskarshamn-farbo': {
    body: 'Fårbo på norra Smålandskusten är ett litet fiskesamhälle med kustpromenad och naturmark längs Östersjön. En enkel, trivsam halvdag.',
    tips: [
      'Bil rekommenderas.',
    ],
  },

  'blankaholm': {
    body: 'Blankaholm norr om Västervik är ett litet kustsamhälle med kustled och havsvy i ett typiskt Smålandskaraktärslandskap.',
    tips: [
      'Bil rekommenderas.',
    ],
  },

  'oskarshamn-kust': {
    // KÄLLA: sverigesnationalparker.se + Länsstyrelsen Kalmar — Blå Jungfrun nationalpark sedan 1926 (läst 2026-09-14)
    body: 'Oskarshamn är porten till Blå Jungfrun nationalpark och har kustleder runt hamnen som ger havsutsikt och en tydlig känsla av Kalmarsunds karaktär.',
    tips: [
      'Tåg → Oskarshamn.',
      'Sommarbåt till Blå Jungfrun avgår härifrån.',
    ],
  },

  'blå-jungfrun': {
    // KÄLLA: sverigesnationalparker.se — Blå Jungfrun nationalpark sedan 1926 (läst 2026-09-14)
    body: 'Blå Jungfrun nationalpark i Kalmarsund är en magisk granit-ö med forntida labyrint och dramatiska berghällar. Nås med sommarbåt och ger en stark naturupplevelse i ett unikt ölandskap.',
    tips: [
      'Sommarbåt från Oskarshamn eller Byxelkrok på Öland.',
      'Guidning på ön sommartid.',
      'Begränsad tillgång. Kolla antal besökare.',
    ],
  },

  // ── HALLAND ───────────────────────────────────────────────────────────

  'haverdal': {
    body: 'Haverdal naturreservat norr om Halmstad är ett dramatiskt dynlandskap längs Kattegatts kust med vandringsleder genom dynerna och längs den exponerade sandstranden. En av Hallands bästa naturupplevelser.',
    tips: [
      'Tåg → Halmstad, sedan buss norrut (~30 min).',
      'Dynerna är känsliga. Håll dig till markerade spår.',
      'Badmöjligheter längs stranden sommartid.',
    ],
  },

  'tylosand-halmstad': {
    body: 'Tylösand väster om Halmstad är en av Sveriges mest kända sandstränder med kustpromenad längs dynlandskapet och havsvy mot Kattegatt. En välbesökt men vacker halvdag.',
    tips: [
      'Buss från Halmstad (~20 min).',
      'Badmöjligheter är utmärkta sommartid.',
      'Tylösand Hotel är ett välkänt landmärke.',
    ],
  },

  'kungsbackafjord-halland': {
    body: 'Kungsbackakusten söder om Göteborg har en varierad kustlinje med klippstränder och leder som ansluter till Kattegattleden, en av Sveriges nyare kustleder längs hela Hallands kuststräcka.',
    tips: [
      'Pendeltåg Göteborg → Kungsbacka.',
      'Del av Kattegattleden för den som vill vandra längre.',
    ],
  },

  'fjärås-bräcka': {
    body: 'Fjärås Bräcka söder om Kungsbacka är ett dramatiskt isräfsat backlandskap med havsvy och en känsla av forntid i ett unikt geologiskt landskap längs Hallands kust.',
    tips: [
      'Bil rekommenderas.',
      'Geologiskt intressant. Ta med karta.',
    ],
  },

  'varberg-fastning': {
    body: 'Varberg har en av Sveriges bäst bevarade kustsoldater i Varbergs fästning och en kustpromenad längs Kattegatt med stråk mot naturreservaten söder om staden.',
    tips: [
      'Tåg → Varberg.',
      'Fästningen och Morokulien kallbadhus är besöksvärda.',
    ],
  },

  'falkenberg-kust': {
    body: 'Falkenbergs kustled längs Kattegatts sandiga strandlinje kombinerar lättvandrad kustterräng med god service i den charmiga kuststaden.',
    tips: [
      'Tåg → Falkenberg.',
      'Laxfiske i Ätran är välkänt, bra komplement till vandringen.',
    ],
  },

  'laholm-kust': {
    body: 'Laholmsbukten söder om Falkenberg är Hallands mest exponerade sandstrandssträcka med kattegattsvindarna som konstant sällskap längs kustleden.',
    tips: [
      'Bil rekommenderas.',
      'Bäst under lågsäsong, populärt sommarområde.',
    ],
  },

  'halmstad-kust': {
    body: 'Halmstad är Hallands kuststad par excellence med kustleder norrut mot Haverdal och söderut mot Tylösand. Kombinationen av stadspromenad och kustled ger ett brett utbud.',
    tips: [
      'Tåg → Halmstad.',
      'Kattegattleden löper längs kusten.',
    ],
  },

  'bastad-kust': {
    body: 'Båstads kust i södra Halland är känd för tennis men kustleden runt halvön Bjäre ger ett av Hallands mest dramatiska kustlandskap med rödlera-klippor och havsvy mot Laholmsbukten.',
    tips: [
      'Tåg → Båstad.',
      'Norrvikens trädgårdar är ett besöksvärt komplement.',
    ],
  },

  'tjoloholm': {
    body: 'Tjolöholms slottspark söder om Kungsbacka kombinerar ett engelskgotiskt slott med kustvy mot Kattegatt och välskött parkmark med naturstigar.',
    tips: [
      'Bil eller pendeltåg → Kungsbacka, sedan buss.',
      'Slottet kan besökas under guidade turer.',
    ],
  },
}
