/**
 * Skärgårdens datum: en lista för både /skargardsdatum och startsidans "Just nu i skärgården".
 *
 * Max 2026-11-27: "desto mer bra info desto bättre i kalendern". Raderna togs fram av fyra
 * researchagenter och granskades var för sig av tre oberoende granskare (Truth Pipeline).
 * GUL ändrades enligt granskarna, RÖD ströks (Gotlandsfärjornas nya tider: oklar riktning).
 *
 * Regler:
 *  - Varje rad har en KÄLLA med citat och läsdatum. Inga nya påståenden utan källa.
 *  - iso är första dagen, slut sista dagen (för perioder). Sidan visar rader till och med slut,
 *    startsidan visar de fyra närmaste som inte har börjat än.
 *  - Datum med år skrivs om eller tas bort när året passerat. Regeln står bredvid.
 *  - Inga bindestreck eller tankstreck i publicerad text.
 *  - Bör kontrolleras igen före datumet: evenemang (julmarknader, ÖTILLÖ), Strömmas säsong,
 *    fiskeregler (HaV har en remiss om nya regler från 1 januari 2027).
 */

export type Skargardsdatum = {
  iso: string
  slut?: string
  nar: string
  vad: string
  /** Kortare text i startsidans remsa. Utelämnas när vad är kort nog. */
  kort?: string
  regel: string
  lank: { href: string; text: string }
}

export const SKARGARDSDATUM: Skargardsdatum[] = [
  // KÄLLA: https://www.sandhamn.com/sv/kalender/julmarknad och /en/kalender/julmarknad — "Visit Sandhamn's Christmas market on 28 November 2026.", tid 11.00 till 15.00 (läst 2026-11-27)
  {
    iso: '2026-11-28', nar: '28 november 2026', vad: 'Julmarknad på Sandhamn',
    regel: 'Arrangeras av Sandhamn Seglarhotell. Lördag 11 till 15.',
    lank: { href: '/o/sandhamn', text: 'Sandhamn' },
  },
  // KÄLLA: https://marstrandsmarknad.com/ — "Julmarknad · 28–29 november 2026", "Lördag 28 november kl. 11.00–16.00 och söndag 29 november kl. 11.00–15.00." (läst 2026-11-27)
  {
    iso: '2026-11-28', slut: '2026-11-29', nar: '28 och 29 november 2026', vad: 'Julmarknad inomhus i Strandverket på Marstrand',
    kort: 'Julmarknad i Strandverket på Marstrand',
    regel: 'Lördag 11 till 16 och söndag 11 till 15.',
    lank: { href: '/o/marstrand', text: 'Marstrand' },
  },
  // Befintlig rad: /farjor FAQ (waxholmsbolaget.se och sl.se). Perioden som pågår nu.
  {
    iso: '2026-09-14', slut: '2027-04-29', nar: '14 september 2026 till 29 april 2027', vad: 'SL:s periodbiljetter på 30 dagar eller mer gäller i hela Waxholmsbolagets trafik',
    regel: 'Resten av året gäller biljett från SL bara mellan Strömkajen och Vaxholm med omnejd. Linje 17, 18 och 19 tar inte biljett från SL.',
    lank: { href: '/farjor', text: 'Färjetider' },
  },
  // KÄLLA: HaV fredningstider (se raden för oktober 2027). Perioden som pågår nu.
  {
    iso: '2026-10-01', slut: '2027-03-31', nar: '1 oktober 2026 till 31 mars 2027', vad: 'Lax och öring är fredade i kustvattnet i Skagerrak och Kattegatt',
    regel: 'Återkommande fredningstid enligt HaV:s nuvarande regler.',
    lank: { href: '/blogg/fiske-skargard-guide', text: 'Fiske i skärgården' },
  },
  // Befintlig rad: guides-data.ts hummerpremiar-bohuslan (havochvatten.se)
  {
    iso: '2026-11-30', nar: '30 november 2026', vad: 'Sista dagen för fritidsfiske efter hummer',
    regel: 'Yrkesfiskare får fiska till och med 31 december.',
    lank: { href: '/guider/hummerpremiar-bohuslan', text: 'Hummerpremiär och regler' },
  },
  // KÄLLA: https://www.destinationvaxholm.se/en/sv/julmarknad — "Saturday and Sunday, December 5–6, 2026", "around Rådhustorget" (läst 2026-11-27)
  {
    iso: '2026-12-05', slut: '2026-12-06', nar: '5 och 6 december 2026', vad: 'Julmarknad kring Rådhustorget i Vaxholm',
    kort: 'Julmarknad i Vaxholm',
    regel: 'Vaxholms traditionella julmarknad, lördag och söndag.',
    lank: { href: '/o/vaxholm', text: 'Vaxholm' },
  },
  // KÄLLA: https://artipelag.se/julmarknad-pa-artipelag/ — "12–13 december 2026, inomhus i Artboxen på Artipelag." (läst 2026-11-27)
  {
    iso: '2026-12-12', slut: '2026-12-13', nar: '12 och 13 december 2026', vad: 'Julmarknad på Artipelag',
    regel: 'Inomhus i Artboxen.',
    lank: { href: '/guider/jul-skargarden', text: 'Jul i skärgården' },
  },
  // KÄLLA: http://kund.printhuset-sthlm.se/wa/w16.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "Vid jul, nyår, påsk, midsommar samt övriga storhelger förekommer förändringar i trafiken." Linjelistan https://waxholmsbolaget.linjetidtabeller.se/ — "Gäller: 2026-12-13 till 2027-04-11" (läst 2026-11-27)
  {
    iso: '2026-12-13', slut: '2027-04-11', nar: '13 december 2026 till 11 april 2027', vad: 'Waxholmsbolagets vintertidtabell',
    kort: 'Waxholmsbolagets vintertidtabell börjar',
    regel: 'Gäller linjerna som går i vinter. Flera linjer har kortare sträckning än i höst. Vid jul, nyår och påsk förekommer förändringar i trafiken, så kontrollera din linje.',
    lank: { href: '/vintertidtabeller', text: 'Vintertidtabeller' },
  },
  // KÄLLA: https://styrsobolaget.se/kollektivtrafik-till-sjoss-med-vasttrafik/ — "Vintertidtabell L 281-282 20261213-20270606"; https://transdev.se/wp-content/uploads/sites/5/2026/11/L-283-vintertidtabell.pdf — "Vinter- och vårtidtabell: L 283, Södra Skärgården 13/12 2026 - 06/06 2027", "Julafton trafikeras som en söndag men med nattrafik som en lördag natten mot juldagen", "Nyårsafton trafikeras som en lördag" (läst 2026-11-27)
  {
    iso: '2026-12-13', slut: '2027-06-06', nar: '13 december 2026 till 6 juni 2027', vad: 'Styrsöbolagets tidtabell för vinter och vår i Göteborgs södra skärgård',
    kort: 'Styrsöbolagets vintertidtabell börjar',
    regel: 'Linje 281 till 284. Julafton trafikeras som en söndag men med nattrafik som en lördag. Nyårsafton trafikeras som en lördag.',
    lank: { href: '/o/styrso', text: 'Styrsö' },
  },
  // KÄLLA: https://www.trafikverket.se/om-oss/nyheter/nationella-nyheter/2026/september/tagens-tidtabeller-klara-for-2027--battre-forutsagbarhet-starker-sveriges-konkurrenskraft/ — "De nya tidtabellerna för 2027 börjar gälla den 13 december."; https://via.tt.se/pressmeddelande/4432413/vasttrafik-satsar-79-miljoner-kronor-pa-tatare-avgangar?lang=sv — "De flesta trafikförändringar börjar gälla den 13 december 2026 men några genomförs under 2027." (läst 2026-11-27)
  {
    iso: '2026-12-13', nar: '13 december 2026', vad: 'Nya tidtabeller för tåg och för Västtrafik',
    regel: 'Kolla tiderna för resan till bryggan. Några av Västtrafiks ändringar kommer först under 2027.',
    lank: { href: '/farjor', text: 'Färjetider' },
  },
  // KÄLLA: https://grundskola.stockholm/terminer-och-lov/ — "Höstterminens sista dag: 18 december", "Vårterminens första dag: 11 januari"; https://goteborg.se/wps/portal/aktuelltarkiv?id=8c56b66d-3b2e-48a2-87d5-c57380c78409 — "Höstterminen slutar den 18 december", "Vårterminen startar den 11 januari" (läst 2026-11-27)
  {
    iso: '2026-12-18', nar: '18 december 2026', vad: 'Sista dagen på höstterminen i Stockholms och Göteborgs kommunala grundskolor',
    kort: 'Sista skoldagen före jul i Stockholm och Göteborg',
    regel: 'Vårterminen börjar 11 januari 2027. Fristående skolor kan ha andra datum.',
    lank: { href: '/guider/jul-skargarden', text: 'Jul i skärgården' },
  },
  // KÄLLA: https://www.trafikverket.se/om-oss/nyheter/lansnyheter/blekinge/2026/november/ny-tidtabell-okar-tillgangligheten-pa-aspo/ — "Den 1 januari börjar den nya tidtabellen gälla." (publicerad 2026-11-09, läst 2026-11-27)
  {
    iso: '2027-01-01', nar: '1 januari 2027', vad: 'Ny tidtabell för Aspöleden i Blekinge',
    regel: 'Nattrafik införs. Vissa turer sena kvällar och nätter körs bara om någon har beställt dem.',
    lank: { href: '/farjor', text: 'Färjetider' },
  },
  // KÄLLA: https://www.havochvatten.se/fiske-och-handel/regler-och-lagar/fredningstider-minimimatt-och-maximimatt/fredningstider-i-skagerrak-kattegatt-och-ostersjon.html — "Torsk, lyrtorsk (bleka) och kolja | 1 januari - 31 mars | Innanför trålgränsen i Skagerrak och Kattegatt" (läst 2026-11-27)
  {
    iso: '2027-01-01', slut: '2027-03-31', nar: '1 januari till 31 mars 2027', vad: 'Fiske efter torsk, lyrtorsk och kolja är förbjudet innanför trålgränsen i Skagerrak och Kattegatt',
    kort: 'Torskfredning på västkusten börjar',
    regel: 'Återkommande fredningstid enligt HaV:s nuvarande regler. I Kattegatt är fritidsfiske efter torsk förbjudet hela året.',
    // KÄLLA: https://www.havochvatten.se/fiske-och-handel/regler-och-lagar/arter-regler-for-fiske-och-rapportering/torsk---regler-for-fritidsfiskare.html — "Fritidsfiske efter torsk i Kattegatt är förbjudet under hela året." (läst 2026-12-27, sidan uppdaterad 2026-12-18). Länken går hit eftersom Svalla saknar egen text om torskfisket (Max 2026-12-27).
    lank: { href: 'https://www.havochvatten.se/fiske-och-handel/regler-och-lagar/arter-regler-for-fiske-och-rapportering/torsk---regler-for-fritidsfiskare.html', text: 'Torskregler för fritidsfiskare hos HaV' },
  },
  // KÄLLA: https://www.lulea.se/boende--gator/gator-och-trafik/isvagar.html — "I regel öppnas vägarna i slutet av januari eller i början av februari.", "För att vägarna ska öppnas måste de tåla en belastning på minst 2 ton." (läst 2026-11-27). Inget fast datum, därför ingen plats i startsidans remsa. iso och slut används bara för sortering och för hur länge raden visas.
  {
    iso: '2027-01-25', slut: '2027-02-10', nar: 'Slutet av januari eller början av februari', vad: 'Isvägarna i Luleå skärgård brukar öppna',
    regel: 'Inget fast datum. Isen måste bära minst 2 ton innan vägarna öppnas.',
    lank: { href: '/guider/vinter-i-skargarden', text: 'Vinter i skärgården' },
  },
  // KÄLLA: goteborg.se (som ovan) — "Sportlov den 15 – 19 februari (vecka 7)" (läst 2026-11-27)
  {
    iso: '2027-02-15', slut: '2027-02-19', nar: '15 till 19 februari 2027', vad: 'Sportlov i Göteborgs Stads grundskolor (vecka 7)',
    kort: 'Sportlov i Göteborg',
    regel: 'Fristående skolor kan ha andra datum.',
    lank: { href: '/guider/sportlov-skargarden', text: 'Sportlov i skärgården' },
  },
  // KÄLLA: grundskola.stockholm — "Sportlov, vecka 9: 1–5 mars"; https://www.varmdo.se/barnochutbildning/skolbarn/lovledigheter.4.5108a8bb16e40e092a3e966a.html — "Sportlov (v.9) 1–7 mars"; https://www.norrtalje.se/info/barn-och-skola/grundskola/terminer-ledighet-grundskola/ — "1–5 mars 2027 | Sportlov, vecka 9" (läst 2026-11-27)
  {
    iso: '2027-03-01', slut: '2027-03-05', nar: '1 till 5 mars 2027', vad: 'Sportlov i kommunala grundskolor i Stockholm, Värmdö och Norrtälje (vecka 9)',
    kort: 'Sportlov i Stockholm, Värmdö och Norrtälje',
    regel: 'Fristående skolor kan ha andra datum.',
    lank: { href: '/guider/sportlov-skargarden', text: 'Sportlov i skärgården' },
  },
  // Befintlig rad: guides-data.ts hund-skargarden (jordbruksverket.se, lansstyrelsen.se Stockholm)
  {
    iso: '2027-03-01', slut: '2027-08-20', nar: '1 mars till 20 augusti', vad: 'Hundar får inte springa lösa i naturen',
    kort: 'Hundar får inte springa lösa i naturen, till 20 augusti',
    regel: 'Samma datum varje år, där det kan finnas vilda djur. I många naturreservat ska hunden vara kopplad hela året.',
    lank: { href: '/guider/hund-skargarden', text: 'Skärgård med hund' },
  },
  // KÄLLA: HaV fredningstider (som ovan) — "Abborre och gädda | 1 mars - 31 maj | Kustvattenområdet inom Gotlands län" samt området Torhamns udde, Ölands östkust, Emåns mynning (läst 2026-11-27)
  {
    iso: '2027-03-01', slut: '2027-05-31', nar: '1 mars till 31 maj 2027', vad: 'Fiske efter gädda och abborre är förbjudet i Gotlands kustvatten',
    kort: 'Fredning av gädda och abborre på Gotland börjar',
    regel: 'Återkommande fredningstid enligt HaV:s nuvarande regler. Gäller också ett avgränsat område i Kalmarsund och längs Ölands östkust.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: goteborg.se — "Påsklov den 26 mars – 2 april (vecka 13)"; grundskola.stockholm — "Påsklov, vecka 13: 30 mars–2 april" (läst 2026-11-27). Inget veckonummer publiceras: 26 mars ligger i vecka 12.
  {
    iso: '2027-03-26', slut: '2027-04-02', nar: '26 mars till 2 april 2027', vad: 'Påsklov i Göteborgs och Stockholms kommunala grundskolor',
    kort: 'Påsklov i Göteborg och Stockholm',
    regel: 'Göteborg 26 mars till 2 april, Stockholm 30 mars till 2 april. Fristående skolor kan ha andra datum.',
    lank: { href: '/sasong/var', text: 'Skärgården på våren' },
  },
  // KÄLLA: https://kalender.se/helgdagar/2027/ — "26 mars Långfredagen", "28 mars Påskdagen", "29 mars Annandag påsk"; lag (1989:253) om allmänna helgdagar; förordning (2001:127) om sommartid — "Sommartiden börjar klockan 02.00 normaltid den sista söndagen i mars." (läst 2026-11-27)
  {
    iso: '2027-03-26', slut: '2027-03-29', nar: '26 till 29 mars 2027', vad: 'Påskhelgen',
    regel: 'Långfredag till annandag påsk. Natten mot påskdagen ställs klockan fram en timme.',
    lank: { href: '/sasong/var', text: 'Skärgården på våren' },
  },
  // KÄLLA: https://www.naturvardsverket.se/vagledning-och-stod/skyddad-natur/djur--och-vaxtskyddsomraden/ — "Den vanligaste förbudsperioden för fågel är 1 april till 15 juli. I norr 1 maj–31 juli.", "För skydd av säl är det en stor variation på skyddstider, men 1 februari–31 augusti är vanligast." (läst 2026-11-27). Ingen egen guide finns, länken går till vårsidan.
  {
    iso: '2027-04-01', slut: '2027-07-15', nar: '1 april till 15 juli', vad: 'Den vanligaste perioden med tillträdesförbud i fågelskyddsområden',
    kort: 'Fågelskyddsområden stänger för besök',
    regel: 'Varje område har eget beslut, så kontrollera hos länsstyrelsen. I norr är 1 maj till 31 juli vanligast. För sälskyddsområden varierar tiderna mycket, men 1 februari till 31 augusti är vanligast.',
    lank: { href: '/sasong/var', text: 'Skärgården på våren' },
  },
  // KÄLLA: https://www.stromma.com/en-se/stockholm/cinderella-boats/ — "Season: 30 Apr - 26 Sep 2027" (läst 2026-11-27)
  {
    iso: '2027-04-30', slut: '2027-09-26', nar: '30 april till 26 september 2027', vad: 'Cinderellabåtarnas säsong',
    kort: 'Cinderellabåtarnas säsong börjar',
    regel: 'Enligt Strömma. Kontrollera tidtabellen för din ö.',
    lank: { href: '/cinderella-baaten', text: 'Cinderellabåten' },
  },
  // KÄLLA: https://kalender.se/helgdagar/2027/ — "6 maj Kristi himmelfärdsdag torsdag"; lag (1989:253); lovdag 7 maj i goteborg.se och grundskola.stockholm (läst 2026-11-27)
  {
    iso: '2027-05-06', nar: '6 maj 2027', vad: 'Kristi himmelsfärdsdag',
    regel: 'Torsdag, sjätte torsdagen efter påskdagen. Fredagen 7 maj är lovdag i Göteborgs och Stockholms kommunala grundskolor.',
    lank: { href: '/sasong/var', text: 'Skärgården på våren' },
  },
  // KÄLLA: grundskola.stockholm — "Läsårets sista dag: 11 juni"; goteborg.se — "Vårterminen slutar den 10 juni" (läst 2026-11-27)
  {
    iso: '2027-06-11', nar: '11 juni 2027', vad: 'Sista skoldagen före sommarlovet i Stockholms kommunala grundskolor',
    kort: 'Sista skoldagen före sommarlovet i Stockholm',
    regel: 'I Göteborg slutar vårterminen 10 juni. Fristående skolor kan ha andra datum.',
    lank: { href: '/sasong/sommar', text: 'Skärgården på sommaren' },
  },
  // KÄLLA: https://otilloswimrun.com/races/uto-sweden/ — "June 12, 2027" (läst 2026-11-27)
  {
    iso: '2027-06-12', nar: '12 juni 2027', vad: 'ÖTILLÖ Swimrun på Utö',
    regel: 'Arrangeras av ÖTILLÖ.',
    lank: { href: '/o/uto', text: 'Utö' },
  },
  // KÄLLA: https://kalender.se/aftnar/2027/ — "25 juni Midsommarafton fredag"; https://kalender.se/helgdagar/2027/ — "26 juni Midsommardagen lördag"; lag (1989:253) (läst 2026-11-27)
  {
    iso: '2027-06-25', nar: '25 juni 2027', vad: 'Midsommarafton',
    regel: 'Fredagen före midsommardagen, som är den lördag som infaller 20 till 26 juni.',
    lank: { href: '/sasong/sommar', text: 'Skärgården på sommaren' },
  },
  // KÄLLA: https://otilloswimrun.com/races/gothenburg-sweden/ — "July 24, 2027", start och mål vid Styrsö Bratten (läst 2026-11-27)
  {
    iso: '2027-07-24', nar: '24 juli 2027', vad: 'ÖTILLÖ Swimrun i Göteborgs skärgård',
    regel: 'Start och mål på Styrsö.',
    lank: { href: '/o/styrso', text: 'Styrsö' },
  },
  // Befintlig rad: guides-data.ts kraftskiva-skargarden (isof.se)
  {
    iso: '2027-08-04', nar: '4 augusti 2027', vad: 'Kräftpremiär enligt traditionen',
    kort: 'Kräftpremiär enligt traditionen, klockan 17',
    regel: 'Första onsdagen i augusti klockan 17. Ingen officiell premiär sedan 1994, men dagen lever kvar.',
    lank: { href: '/guider/kraftskiva-skargarden', text: 'Kräftpremiär och kräftskiva' },
  },
  // Befintlig rad: guides-data.ts surstrommingspremiar (isof.se)
  {
    iso: '2027-08-19', nar: '19 augusti 2027', vad: 'Surströmmingspremiär',
    regel: 'Tredje torsdagen i augusti, sedan 1940.',
    lank: { href: '/guider/surstrommingspremiar', text: 'Surströmmingspremiär' },
  },
  // KÄLLA: https://otilloswimrun.com/races/otillo-swimrun-world-championship-sweden/ — "September 06, 2027", start i Sandhamn, mål vid Utö Värdshus (läst 2026-11-27)
  {
    iso: '2027-09-06', nar: '6 september 2027', vad: 'ÖTILLÖ Swimrun World Championship, från Sandhamn till Utö',
    kort: 'ÖTILLÖ världsmästerskap, Sandhamn till Utö',
    regel: 'Arrangeras av ÖTILLÖ.',
    lank: { href: '/o/sandhamn', text: 'Sandhamn' },
  },
  // Befintlig rad: /farjor FAQ (waxholmsbolaget.se och sl.se)
  {
    iso: '2027-09-14', slut: '2028-04-29', nar: '14 september 2027 till 29 april 2028', vad: 'SL:s periodbiljetter på 30 dagar eller mer gäller i hela Waxholmsbolagets trafik',
    kort: 'SL:s periodbiljett gäller i hela Waxholmsbolagets trafik',
    regel: 'Resten av året gäller biljett från SL bara mellan Strömkajen och Vaxholm med omnejd. Linje 17, 18 och 19 tar inte biljett från SL.',
    lank: { href: '/farjor', text: 'Färjetider' },
  },
  // Befintlig rad: guides-data.ts hummerpremiar-bohuslan (havochvatten.se)
  {
    iso: '2027-09-27', nar: '27 september 2027 klockan 07.00', vad: 'Hummerpremiär',
    kort: 'Hummerpremiär, klockan 07.00',
    regel: 'Första måndagen efter 20 september, enligt HaV, myndigheten som sätter fiskereglerna.',
    lank: { href: '/guider/hummerpremiar-bohuslan', text: 'Hummerpremiär och regler' },
  },
  // KÄLLA: HaV fredningstider (som ovan) — "Lax och öring | 1 oktober - 31 mars | Kustvattenområdet i Skagerrak och Kattegatt" (läst 2026-11-27)
  {
    iso: '2027-10-01', slut: '2028-03-31', nar: '1 oktober 2027 till 31 mars 2028', vad: 'Lax och öring är fredade i kustvattnet i Skagerrak och Kattegatt',
    kort: 'Lax och öring fredade på västkusten',
    regel: 'Återkommande fredningstid enligt HaV:s nuvarande regler.',
    lank: { href: '/blogg/fiske-skargard-guide', text: 'Fiske i skärgården' },
  },
  // KÄLLA: förordning (2001:127) om sommartid — "Sommartiden upphör klockan 03.00 sommartid den sista söndagen i oktober." Sista söndagen i oktober 2027 = 31 oktober (läst 2026-11-27)
  {
    iso: '2027-10-31', nar: '31 oktober 2027', vad: 'Vintertid, klockan ställs tillbaka en timme',
    regel: 'Sista söndagen i oktober.',
    lank: { href: '/sasong/host', text: 'Skärgården på hösten' },
  },
  // KÄLLA: grundskola.stockholm — "Höstlov, vecka 44: 1–5 november" (hösten 2027, läst 2026-11-27)
  {
    iso: '2027-11-01', slut: '2027-11-05', nar: '1 till 5 november 2027', vad: 'Höstlov i Stockholms stads grundskolor (vecka 44)',
    kort: 'Höstlov i Stockholm',
    regel: 'Fristående skolor kan ha andra datum.',
    lank: { href: '/guider/hostlov-vid-havet', text: 'Höstlov vid havet' },
  },
  // KÄLLA: grundskola.stockholm — under "Höstterminen 2027": "Läsårets sista dag: 21 december" (läst 2026-11-27)
  {
    iso: '2027-12-21', nar: '21 december 2027', vad: 'Sista dagen på höstterminen i Stockholms kommunala grundskolor',
    kort: 'Sista skoldagen före jul i Stockholm',
    regel: 'Fristående skolor kan ha andra datum.',
    lank: { href: '/guider/jul-skargarden', text: 'Jul i skärgården' },
  },
  // ---- Evenemang, runda 2 (Max 2026-11-27: "stora konserter, festivaler"). Granskade av tre granskare. ----
  // KÄLLA: https://www.medeltidsveckan.se/jul/ — "Välkommen till en historisk julstämning i S:t Nicolai ruin 4-6 december 2026." (läst 2026-11-27)
  {
    iso: '2026-12-04', slut: '2026-12-06', nar: '4 till 6 december 2026', vad: 'Medeltida julmarknad i S:t Nicolai ruin i Visby',
    kort: 'Medeltida julmarknad i Visby',
    regel: 'Arrangeras av Medeltidsveckan.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://www.utovardshus.se/julbord/ — "Julbord 2026 … 27 november – 19 december"; https://www.stromma.com/sv-se/stockholm/julbord/jul-pa-kastellet/ — "Eftermiddagssittning … 26 november - 22 december, 2026", "Kvällssittning … 25 november - 21 december, 2026", "vissa datum blir snabbt fullbokade"; https://www.sandhamn.com/sv/kalender/julbord — "Julbord 2026: 26 november – 24 december", "v. 52: 24 december (julafton)" (läst 2026-11-27)
  {
    iso: '2026-12-19', slut: '2026-12-24', nar: '19 till 24 december 2026', vad: 'Sista julborden på Utö, Vaxholms Kastell och Sandhamn',
    kort: 'Sista julborden i skärgården',
    regel: 'Utö Värdshus serverar till 19 december, Vaxholms Kastell till 22 december (kvällssittning till 21 december) och Sandhamn Seglarhotell till julafton. Boka i förväg.',
    lank: { href: '/guider/julbord-skargarden', text: 'Julbord i skärgården' },
  },
  // KÄLLA: https://paskonoland.nu/ — "Välkommen till Påskön på Öland 25-29 mars 2027!" (läst 2026-11-27)
  {
    iso: '2027-03-25', slut: '2027-03-29', nar: '25 till 29 mars 2027', vad: 'Påskön på Öland',
    regel: 'Påskfirande över hela Öland med öppna gårdar och ateljéer.',
    lank: { href: '/oland', text: 'Öland' },
  },
  // KÄLLA: https://olandspirar.nu/ — "Välkommen till Öland Spirar 14-16 maj 2027!", "Invigning torsdag 13 maj kl 18 i Årets Ölandsby." (läst 2026-11-27)
  {
    iso: '2027-05-14', slut: '2027-05-16', nar: '14 till 16 maj 2027', vad: 'Öland Spirar',
    kort: 'Öland Spirar, vårhelg med öppna trädgårdar',
    regel: 'Vårhelg med öppna trädgårdar och gårdar. Invigning torsdag 13 maj.',
    lank: { href: '/oland', text: 'Öland' },
  },
  // KÄLLA: https://gotland.se/rg/almedalsveckan/det-har-ar-almedalsveckan/almedalsveckan-in-english — "In 2027, Almedalsveckan will be held in Visby from June 28 to July 2.", "Admission is free" (läst 2026-11-27)
  {
    iso: '2027-06-28', slut: '2027-07-02', nar: '28 juni till 2 juli 2027', vad: 'Almedalsveckan i Visby',
    regel: 'Politisk mötesplats i Visby med fri entré.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://gotlandrunt.se — "4 juli 2027 Sandhamn", "Anmälan öppen", "The entry for the Gotland Runt 2027 is now open and Notice of Race is published."; https://www.ksss.se/nyheter/nyheter/2026/gotland-runt-fyller-90-ar-2027/ — KSSS 16 december 2026: "Starten går den 4 juli i Sandhamn och anmälan är öppen.", Gotland Runt fyller 90 år och EM i Double Handed seglas 29 juni till 7 juli (läst 2026-12-17). Visit Stockholms evenemangssida anger 25 till 30 juni 2027, vilket är fel enligt KSSS.
  {
    iso: '2027-07-04', nar: '4 juli 2027', vad: 'Gotland Runt startar i Sandhamn',
    regel: 'Start i Sandhamn. Gotland Runt fyller 90 år och 2027 seglas samtidigt EM i Double Handed. Anmälan är öppen. Enligt KSSS.',
    lank: { href: '/o/sandhamn', text: 'Sandhamn' },
  },
  // KÄLLA: https://via.tt.se/pressmeddelande/4605433/gronwall-pa-stor-sommarturne-2027?publisherId=3237072 — "20 juli – Borgholm, Slottsruinen" (läst 2026-11-27); https://www.borgholmsslott.se/evenemang/ — "Arrangör Nöjet Konsert", "20 juli 2027" (läst 2026-12-17)
  {
    iso: '2027-07-20', nar: '20 juli 2027', vad: 'Erik Grönwall i Borgholms slottsruin',
    regel: 'Arrangör är Nöjet Konsert.',
    lank: { href: '/oland', text: 'Öland' },
  },
  // KÄLLA: https://via.tt.se/pressmeddelande/4609626/the-cardigans-gor-comeback-pa-den-svenska-turnescenen-fem-exklusiva-konserter-sommaren-2027?publisherId=3237072 — "THE CARDIGANS – SOMMAREN 2027 … 29 juli – Borgholm, Slottsruinen" (läst 2026-11-27)
  {
    iso: '2027-07-29', nar: '29 juli 2027', vad: 'The Cardigans i Borgholms slottsruin',
    regel: 'En av fem svenska sommarkonserter.',
    lank: { href: '/oland', text: 'Öland' },
  },
  // KÄLLA: https://via.tt.se/pressmeddelande/4607089/erik-gronwall-tillbaka-till-naturscen-2027?publisherId=3237109 — "Den 30 juli står han på nytt på Naturscen Skuleberget som en del av en omfattande sommarturné 2027" (läst 2026-11-27)
  {
    iso: '2027-07-30', nar: '30 juli 2027', vad: 'Erik Grönwall på Naturscen Skuleberget i Höga kusten',
    kort: 'Erik Grönwall vid Skuleberget i Höga kusten',
    regel: 'En del av Grönwalls sommarturné 2027.',
    lank: { href: '/guider/hoga-kusten-guide', text: 'Höga kusten' },
  },
  // KÄLLA: https://karlskronaskargardsfest.se/ — "Karlskrona Skärgårdsfest 3–8 augusti 2027"; https://karlskronaskargardsfest.se/program/roxette/ — "Tisdag 3 augusti 2027 … på Stora Scenen på Stortorget" (läst 2026-11-27)
  {
    iso: '2027-08-03', slut: '2027-08-08', nar: '3 till 8 augusti 2027', vad: 'Karlskrona Skärgårdsfest',
    regel: 'Sex dagars stadsfest med musik, mat och skärgård. Roxette spelar på Stortorget 3 augusti.',
    lank: { href: '/blekinge-skargard', text: 'Blekinge skärgård' },
  },
  // KÄLLA: https://www.hallberg-rassy.com/news/open-yard — "Open Boatyard/Öppet Varv in Ellös will take place 27-29 August 2027.", "Scandinavia's largest sailboat show" (läst 2026-11-27)
  {
    iso: '2027-08-27', slut: '2027-08-29', nar: '27 till 29 augusti 2027', vad: 'Öppet Varv hos Hallberg Rassy i Ellös på Orust',
    kort: 'Öppet Varv i Ellös på Orust',
    regel: 'Stor segelbåtsmässa i varvets hamn.',
    lank: { href: '/o/orust', text: 'Orust' },
  },
  // KÄLLA: https://ostronakademien.se/ — "Ostronets Dag i Grebbestad firas numera alltid lördag v37! År 2027 blir det 18 september." (läst 2026-11-27)
  {
    iso: '2027-09-18', nar: '18 september 2027', vad: 'Ostronets dag i Grebbestad',
    regel: 'Lördag vecka 37 varje år, enligt Ostronakademien.',
    lank: { href: '/o/grebbestad', text: 'Grebbestad' },
  },
  // KÄLLA: https://skordefest.nu/ — "Välkommen till Ölands Skördefest 29/9 – 3/10 2027 då vi firar 30-årsjubiléum!", "Ölands Skördefest pågår 30/9 – 3/10 2027." (läst 2026-11-27)
  {
    iso: '2027-09-29', slut: '2027-10-03', nar: '29 september till 3 oktober 2027', vad: 'Ölands Skördefest fyller 30 år',
    kort: 'Ölands Skördefest',
    regel: 'Invigning 29 september, festen pågår 30 september till 3 oktober.',
    lank: { href: '/oland', text: 'Öland' },
  },
  // KÄLLA: https://www.utovardshus.se/oppettider/ — "Öppet alla dagar från 30 april till 3 oktober 2027." (läst 2026-11-27)
  {
    iso: '2027-04-30', slut: '2027-10-03', nar: '30 april till 3 oktober 2027', vad: 'Utö Vandrarhem har öppet alla dagar',
    kort: 'Utö Vandrarhem öppnar för säsongen',
    regel: 'Säsongen enligt Utö Värdshus.',
    lank: { href: '/o/uto', text: 'Utö' },
  },
  // ---- Runda 3, skärgårdskalendern 2027 del 2 (Max 2026-12-17). 50 poster ur "SKÄRGÅRDSKALENDERN 2027 granskning
  // (2026-12-17)" och 17 ur "SKÄRGÅRDSKALENDERN 2027 runda 3 visit-sajter (2026-12-17)", båda i Drive 04_Rapporter.
  // Varje källa öppnad och citerad 2026-12-17. Sweden Rock och Rock the Night ströks av Max. ----
  // KÄLLA: https://www.stromma.com/en-se/stockholm/excursions/day-trips/boat-trip-to-vaxholm-from-stockholm/ — "2027: January 2 – 6: Saturday–Sunday: 12:00". 2 januari 2027 är en lördag och 6 januari en onsdag, så turerna går 2 och 3 januari (läst 2026-12-17)
  {
    iso: '2027-01-02', slut: '2027-01-03', nar: '2 och 3 januari 2027', vad: 'S/S Stockholm går till Vaxholm första helgen i januari',
    kort: 'S/S Stockholm går till Vaxholm',
    regel: 'Avgång klockan 12 från Strandvägen. Enligt Strömma.',
    lank: { href: '/o/vaxholm', text: 'Vaxholm' },
  },
  // KÄLLA: https://via.tt.se/pressmeddelande/4686022/kosteroarna-blir-en-del-av-zon-c — "Från och med 7 januari 2027 ingår Kosteröarna helt i Västtrafiks zon C.", "De särskilda biljetter som funnits i Kostertrafiken slutar att säljas den 6 januari." (läst 2026-12-17)
  {
    iso: '2027-01-07', nar: '7 januari 2027', vad: 'Kosteröarna blir en del av Västtrafiks zon C',
    regel: 'Specialbiljetterna i Kostertrafiken slutar säljas 6 januari. Enligt Västtrafik.',
    lank: { href: '/o/kosterhavet', text: 'Kosterhavet' },
  },
  // KÄLLA: https://www.trafikverket.se/om-oss/nyheter/lansnyheter/gotland/2026/2026-11/uppdaterad-tidtabell-for-farjetrafiken-till-och-fran-gotland-fran-den-1-februari-2027/ — "alla eftermiddagens avgångar under lågsäsong måndag till torsdag ändras med 15 minuter tidigare avgång för färjan till Nynäshamn och med 20 min för färjan till Oskarshamn", "de nya avgångstiderna från och med den 1 februari 2027 kommer att vara 16.15 för Nynäshamn och 16.30 för Oskarshamn" (läst 2026-12-17)
  {
    iso: '2027-02-01', nar: '1 februari 2027', vad: 'Ny tidtabell för Gotlandsfärjorna',
    regel: 'Måndag till torsdag under lågsäsong går eftermiddagens färjor från Gotland klockan 16.15 till Nynäshamn och 16.30 till Oskarshamn. Enligt Trafikverket.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://www.stromma.com/en-se/stockholm/excursions/day-trips/boat-trip-to-vaxholm-from-stockholm/ — "February 13 – March 24: Saturday–Sunday: 12:00" (läst 2026-12-17)
  {
    iso: '2027-02-13', nar: '13 februari 2027', vad: 'S/S Stockholm börjar gå till Vaxholm igen',
    regel: 'Helgturer klockan 12 från Strandvägen. Enligt Strömma.',
    lank: { href: '/o/vaxholm', text: 'Vaxholm' },
  },
  // KÄLLA: https://www.lulea.se/uppleva--gora/evenemang/lulea-on-ice.html — "26 februari - 28 februari 2027. Have an ice day!", "Under tre dagar", "Program till Luleå on Ice släpps i början på februari." (läst 2026-12-17)
  {
    iso: '2027-02-26', slut: '2027-02-28', nar: '26 till 28 februari 2027', vad: 'Luleå On Ice',
    regel: 'Tre dagar på isbanan och Södra hamnplan i Luleå. Programmet släpps i början av februari. Enligt Luleå kommun.',
    lank: { href: '/guider/norrbottens-skargard', text: 'Norrbottens skärgård' },
  },
  // KÄLLA: https://visitlulea.se/evenemang/2027/sea-ice-marathon-lulea-2027-lopning-pa-havsis-28-feb-2027/ — "Den 28 februari 2027 arrangeras Sea Ice Marathon i Luleå, ett löplopp där hela banan går på naturlig havsis.", "Banan och tiderna kan ändras beroende på väder och isförhållanden." (läst 2026-12-17)
  {
    iso: '2027-02-28', nar: '28 februari 2027', vad: 'Sea Ice Marathon på havsisen i Luleå',
    regel: 'Lopp på 42, 21, 10 och 5 kilometer där hela banan går på naturlig havsis. Banan kan ändras efter isläget. Enligt Visit Luleå.',
    lank: { href: '/guider/norrbottens-skargard', text: 'Norrbottens skärgård' },
  },
  // KÄLLA: https://via.tt.se/pressmeddelande/4686022/kosteroarna-blir-en-del-av-zon-c — "Sista giltighetsdatum för biljetterna är den 28 februari", "Från och med 1 mars gäller endast resa med biljetter från Västtrafiks ordinarier biljettsortiment." (läst 2026-12-17)
  {
    iso: '2027-02-28', nar: '28 februari 2027', vad: 'Sista dagen för Kosterbåtarnas gamla specialbiljetter',
    kort: 'Sista dagen för Kosterbåtarnas specialbiljetter',
    regel: 'Från 1 mars gäller bara Västtrafiks ordinarie biljetter. Enligt Västtrafik.',
    lank: { href: '/o/kosterhavet', text: 'Kosterhavet' },
  },
  // KÄLLA: https://www.osthammar.se/roslagen/evenemang/oregrundsveckan-15-21-mars-2027/ — "Öregrundsveckan 2027 börjar 15 mars och avslutas 21 mars.", "Öregrundsveckan pågår samma vecka som Öregrund firar födelsedag den 18 mars." /o/oregrund finns inte, Gräsö nås med färja från Öregrund (läst 2026-12-17)
  {
    iso: '2027-03-15', slut: '2027-03-21', nar: '15 till 21 mars 2027', vad: 'Öregrundsveckan',
    regel: 'Veckan kring Öregrunds födelsedag den 18 mars. Företag och föreningar i staden står för programmet. Enligt Östhammars kommun.',
    lank: { href: '/o/graso', text: 'Gräsö' },
  },
  // KÄLLA: https://www.borgholmsslott.se/evenemang/ — "Säsongsöppning 2027 2027-03-20" (läst 2026-12-17)
  {
    iso: '2027-03-20', nar: '20 mars 2027', vad: 'Borgholms slott öppnar säsongen',
    regel: 'Säsongsöppning på slottet. Enligt Borgholms slott.',
    lank: { href: '/oland', text: 'Öland' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "Easter Witches, bunnies and chickens", "to the streets of Visby", "March 25, 2027" (läst 2026-12-17)
  {
    iso: '2027-03-25', nar: '25 mars 2027', vad: 'Påskmarschen i Visby',
    regel: 'Utklädda påskkärringar, harar och kycklingar på Visbys gator. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "24/4-2/5: Outdoorveckan (Gotland outdoor week)" (läst 2026-12-17)
  {
    iso: '2027-04-24', slut: '2027-05-02', nar: '24 april till 2 maj 2027', vad: 'Outdoorveckan på Gotland',
    regel: 'En vecka med friluftsliv på Gotland. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "30/4: Valpurgis celebrations" (läst 2026-12-17)
  {
    iso: '2027-04-30', nar: '30 april 2027', vad: 'Valborg på Gotland',
    regel: 'Valborgsfirande på Gotland. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "culture, markets, flea markets, fashion shows, city walks", "World Heritage city of Visby", "April 30 – May 2, 2027" (läst 2026-12-17)
  {
    iso: '2027-04-30', slut: '2027-05-02', nar: '30 april till 2 maj 2027', vad: 'Visby Vårdagar',
    regel: 'Marknader, loppis, modevisningar och stadsvandringar i världsarvsstaden. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://www.stromma.com/en-se/stockholm/excursions/day-trips/fjaderholmarna/ — "Timetable 2027 May 1 – June 17 & August 16 – September 12", "June 18 – August 15" "Every 30 min: 10:30–17:00" "Daily" (läst 2026-12-17)
  {
    iso: '2027-05-01', slut: '2027-09-12', nar: '1 maj till 12 september 2027', vad: 'Strömmas båt till Fjäderholmarna går',
    regel: 'Från Strandvägen. Mellan 18 juni och 15 augusti går båten var 30:e minut på dagen. Enligt Strömma.',
    lank: { href: '/o/fjaderholmarna', text: 'Fjäderholmarna' },
  },
  // KÄLLA: https://www.stromma.com/en-se/stockholm/excursions/day-trips/boat-trip-to-artipelag/ — "2027" "May 1–June 18 and August 30–September 19: Saturday–Sunday" / "June 19–August 29: Tuesday–Sunday". GUL i runda 3: tidtabellen läst en gång, den svenska sidan säger "Från maj 2027" (läst 2026-12-17)
  {
    iso: '2027-05-01', slut: '2027-09-19', nar: '1 maj till 19 september 2027', vad: 'Strömmas båt till Artipelag går',
    regel: 'M/S Gustafsberg VII går från Strandvägen genom Skurusundet och Baggenstäket till Artipelag på Värmdö. Helger i maj, juni och september, tisdag till söndag 19 juni till 29 augusti. Enligt Strömma.',
    lank: { href: '/stockholms-skargard', text: 'Stockholms skärgård' },
  },
  // KÄLLA: https://www.gotakanal.se/sv/batsemester/oppettider-tidsatgang — "2027 är farleden öppen 4 maj till 30 september", "Försäsong: 4 maj - 14 juni" "Högsäsong: 15 juni - 19 augusti" "Eftersäsong: 20 augusti - 30 september". Ingen Göta kanalsida finns, länken går till /regioner (läst 2026-12-17)
  {
    iso: '2027-05-04', slut: '2027-09-30', nar: '4 maj till 30 september 2027', vad: 'Göta kanal är öppen för fritidsbåtar',
    regel: 'Försäsong 4 maj till 14 juni, högsäsong 15 juni till 19 augusti och eftersäsong till 30 september. Under för och eftersäsong går båtarna i konvoj. Enligt Göta kanalbolag.',
    lank: { href: '/regioner', text: 'Regioner' },
  },
  // KÄLLA: https://www.stromma.com/globalassets/sweden/stockholm/product_timetables/02_excursions/2027/v44_birka_tidtabell_stockholm_a3s.pdf — "5 MAJ – 24 OKTOBER, 2027", "5 – 31 maj Torsdag Lördag - söndag", "20 sep - 24 okt - Lördag - söndag", "Klara Mälarstrand" "Björkö/Birka" (läst 2026-12-17)
  {
    iso: '2027-05-05', slut: '2027-10-24', nar: '5 maj till 24 oktober 2027', vad: 'Båten till Birka går',
    regel: 'M/S Mälar Victoria går från Klara Mälarstrand till Björkö och Birka. I maj går båten torsdagar, lördagar och söndagar, och sista turen är 24 oktober. Enligt Strömmas tidtabell.',
    lank: { href: '/o/birka', text: 'Birka' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "6-9/5: Öppna Ateljéer (open studios)" (läst 2026-12-17)
  {
    iso: '2027-05-06', slut: '2027-05-09', nar: '6 till 9 maj 2027', vad: 'Öppna ateljéer på Gotland',
    regel: 'Konstnärer på Gotland öppnar sina ateljéer. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://www.goteborg.com/en/arts-culture/fairs — "Gothenburg Floating Docks 2027 May 14–16 2027 Place:Eriksbergs Färjeläge", "Located at the entrance to Gothenburg's harbour" (läst 2026-12-17)
  {
    iso: '2027-05-14', slut: '2027-05-16', nar: '14 till 16 maj 2027', vad: 'Gothenburg Floating Docks vid Eriksbergs färjeläge',
    kort: 'Båtmässan Gothenburg Floating Docks',
    regel: 'Göteborgs flytande båtmässa vid hamninloppet, där du kan gå ombord på båtarna i vattnet. Enligt Göteborg & Co.',
    lank: { href: '/goteborg-skargard', text: 'Göteborgs skärgård' },
  },
  // KÄLLA: https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/drottningholm/ — "Avgångar 2027" "15–28 maj: Lördag-söndag" … "20 september–24 oktober: Lördag-Söndag" (läst 2026-12-17)
  {
    iso: '2027-05-15', slut: '2027-10-24', nar: '15 maj till 24 oktober 2027', vad: 'Båten till Drottningholm går',
    regel: 'M/S Prins Carl Philip går över Mälaren från Klara Mälarstrand till Drottningholms slott. Helger i maj och från 20 september, dagligen 29 maj till 19 september. Enligt Strömma.',
    lank: { href: '/malaren', text: 'Mälaren' },
  },
  // KÄLLA: https://gkss.se/sv/nyheter/sail-rally-5-juni-2027-en-seglarfest-alla — "Datum: Lördag 5 juni 2027", "Start och målgång sker vid GKSS i Långedrag.", "genom Göteborgs södra skärgård" (läst 2026-12-17)
  {
    iso: '2027-06-05', nar: '5 juni 2027', vad: 'Sail Rally Göteborg',
    regel: 'Segling för alla genom Göteborgs södra skärgård, med start och mål vid GKSS i Långedrag. En cruisingklass och en kappseglingsklass. Enligt GKSS.',
    lank: { href: '/goteborg-skargard', text: 'Göteborgs skärgård' },
  },
  // KÄLLA: https://www.ksss.se/kappsegling/ksss-kappseglingar-2027/ — "SANDHAMN OPEN Datum: 11-13 juni Plats: Sandhamn Klasser: Havskappsegling & (SRS) Fullcrew och Havskappsegling (SRS) Shorthanded." (läst 2026-12-17)
  {
    iso: '2027-06-11', slut: '2027-06-13', nar: '11 till 13 juni 2027', vad: 'Sandhamn Open',
    regel: 'Havskappsegling vid Sandhamn för fullbesatta båtar och shorthanded. Enligt KSSS.',
    lank: { href: '/o/sandhamn', text: 'Sandhamn' },
  },
  // KÄLLA: https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/sandhamn/ — "Tidtabell 2027" "12 juni – 22 augusti: Tisdag – söndag" "Avgångstid från Nybrokajen: 09:45" "Tid på Sandhamn: 2 timmar" (läst 2026-12-17)
  {
    iso: '2027-06-12', slut: '2027-08-22', nar: '12 juni till 22 augusti 2027', vad: 'Strömmas kanaltur till Sandhamn',
    regel: 'Guidad båtresa från Nybrokajen genom Strömma kanal till Sandhamn, med två timmar på ön. Går tisdag till söndag. Enligt Strömma.',
    lank: { href: '/o/sandhamn', text: 'Sandhamn' },
  },
  // KÄLLA: https://www.stromma.com/en-se/stockholm/excursions/day-trips/boat-trip-to-vaxholm-from-stockholm/ — "June 19 – September 12: Monday–Sunday: 12:00 and 15:00" (läst 2026-12-17)
  {
    iso: '2027-06-19', slut: '2027-09-12', nar: '19 juni till 12 september 2027', vad: 'S/S Stockholm går två turer om dagen till Vaxholm',
    kort: 'S/S Stockholm går till Vaxholm varje dag',
    regel: 'Avgångar klockan 12 och 15 från Strandvägen varje dag. Enligt Strömma.',
    lank: { href: '/o/vaxholm', text: 'Vaxholm' },
  },
  // KÄLLA: https://www.visitkarlskrona.se/sv/l%C3%B6vmarknadsinfo — "Karlskrona Lövmarknad 24 juni 2027", "I Karlskrona startar midsommar redan på torsdagen", "Skärgårdstrafiken erbjuder extra turer med M/F Axel mellan Fisktorget - Nättraby, samt med Hasslöpendeln och Sturköpendeln." (läst 2026-12-17)
  {
    iso: '2027-06-24', nar: '24 juni 2027', vad: 'Karlskrona Lövmarknad',
    regel: 'Midsommar börjar redan på torsdagen när Stortorget fylls med omkring 500 marknadshandlare. Hantverksmarknad i Amiralitetsparken, där midsommarstången kläs. Extra skärgårdsbåtar går under dagen. Enligt Visit Karlskrona.',
    lank: { href: '/blekinge-skargard', text: 'Blekinge skärgård' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "We celebrate the Swedish holiday Midsummer on Paviljongsplan in Visby with dancing around the Midsummer pole, flowers and music.", "June 25, 2027" (läst 2026-12-17)
  {
    iso: '2027-06-25', nar: '25 juni 2027', vad: 'Midsommar på Paviljongsplan i Visby',
    regel: 'Dans kring midsommarstången med musik. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://www.stromma.com/en-se/stockholm/excursions/day-trips/midsummer-cruise-to-grinda/ — "Date 2027: June 25 (Midsummer Eve)", "Departure from Stockholm: 11:00", "Departures from: Nybrokajen" (läst 2026-12-17)
  {
    iso: '2027-06-25', nar: '25 juni 2027', vad: 'Midsommarkryssning till Grinda',
    regel: 'Båt från Nybrokajen till midsommarfirande på Grinda. Enligt Strömma.',
    lank: { href: '/o/grinda', text: 'Grinda' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "Bergman Week will be arranged on Fårö, the Baltic isle that for 40 years was the home of Ingmar Bergman.", "June 28 – July 2, 2027" (läst 2026-12-17)
  {
    iso: '2027-06-28', slut: '2027-07-02', nar: '28 juni till 2 juli 2027', vad: 'Bergmanveckan på Fårö',
    regel: 'Bergmanveckan arrangeras på Fårö, ön som i 40 år var Ingmar Bergmans hem. Enligt Region Gotland.',
    lank: { href: '/o/faro', text: 'Fårö' },
  },
  // KÄLLA: https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/tusen-oars-kryssning/ — "Tidtabell 2027" "1 juli–15 augusti: Tisdag–lördag" "16–29 augusti: Lördag–söndag", "stopp på skärgårdsöarna Bullerö, Sandhamn och Kymmendö." (läst 2026-12-17)
  {
    iso: '2027-07-01', slut: '2027-08-29', nar: '1 juli till 29 augusti 2027', vad: 'Tusen öars kryssning till Kymmendö, Bullerö och Sandhamn',
    kort: 'Tusen öars kryssning börjar gå',
    regel: 'Heldagstur med M/S Waxholm III från Nybrokajen genom Nämdöskärgårdens nationalpark, med guidade stopp på tre öar. Tisdag till lördag till 15 augusti, sedan helger. Enligt Strömma.',
    lank: { href: '/o/kymmendo', text: 'Kymmendö' },
  },
  // KÄLLA: https://www.ksss.se/kappsegling/ksss-kappseglingar-2027/ — "ETON ARCHIPELAGO RACE Datum: 2 juli Plats: Jaktstart från Saltsjöbaden till Sandhamn", "ORC DOUBLE HANDED EUROPEAN CHAMPIONSHIP 2027 Datum: 29 juni-7 juli Plats: Saltsjöbaden och Sandhamn"; https://www.ksss.se/nyheter/nyheter/2026/gotland-runt-fyller-90-ar-2027/ — "kappseglingen från Saltsjöbaden till Sandhamn är öppen även för båtar som inte deltar i Gotland Runt" (läst 2026-12-17)
  {
    iso: '2027-07-02', nar: '2 juli 2027', vad: 'Eton Archipelago Race från Saltsjöbaden till Sandhamn',
    kort: 'Eton Archipelago Race till Sandhamn',
    regel: 'Jaktstart från Saltsjöbaden med mål i Sandhamn, öppen även för båtar som inte seglar Gotland Runt. Första delseglingen i EM i Double Handed, som pågår 29 juni till 7 juli. Enligt KSSS.',
    lank: { href: '/o/sandhamn', text: 'Sandhamn' },
  },
  // KÄLLA: https://via.tt.se/pressmeddelande/4661503/tomas-ledin-atervander-till-lovvik-exklusiv-konsertsommar-med-hoga-kusten-kapellet-2027 — "Premiär: 8 juli 2027 Spelperiod: 8 juli–8 augusti 2027 Plats: Höga Kusten Friluftsteater, Lövvik", "Arrangör: Live Nation, 2Entertain och Vicky Nöjesproduktion" (läst 2026-12-17)
  {
    iso: '2027-07-08', slut: '2027-08-08', nar: '8 juli till 8 augusti 2027', vad: 'Tomas Ledin och Höga Kusten Kapellet i Lövvik',
    kort: 'Tomas Ledin i Lövvik i Höga Kusten',
    regel: 'Konserter på Höga Kusten Friluftsteater, premiär 8 juli. Enligt arrangörerna Live Nation, 2Entertain och Vicky Nöjesproduktion.',
    lank: { href: '/hoga-kusten', text: 'Höga Kusten' },
  },
  // KÄLLA: https://www.vastsverige.com/amal/evenemang/amals-bluesfest/ — "Åmål's Blues Fest 8-10 juli 2027 - The 35th annual Blues Fest", "Allt ligger centralt beläget vid Vänerns vackra strand."; bluesfest.net/hem/biljetter.html — "2027-07-08 Torsdag" … "2027-07-10 Lördag". Ingen Vänernsida finns, länken går till /regioner (läst 2026-12-17)
  {
    iso: '2027-07-08', slut: '2027-07-10', nar: '8 till 10 juli 2027', vad: 'Åmåls Blues Fest',
    regel: 'Sveriges största bluesfestival för 35:e gången, på gator, torg och i Bluesterminalen, centralt vid Vänerns strand. Enligt Visit Åmål.',
    lank: { href: '/regioner', text: 'Regioner' },
  },
  // KÄLLA: https://www.tv4.se/artikel/tt-261204-oregrundfestival1-5e1dc49f/elin-rombo-till-oregrunds-musikfestival — "2027 fyller Öregrunds musikfestival fem år.", "under festivalen som pågår 9–11 juli", "Temat för 2027 års festival är ”Eld och lågor”." GUL i runda 3: datumet finns bara hos TT, därför "Enligt TT" (läst 2026-12-17)
  {
    iso: '2027-07-09', slut: '2027-07-11', nar: '9 till 11 juli 2027', vad: 'Öregrunds musikfestival fyller fem år',
    regel: 'Hovsångerskan Elin Rombo är hedersgäst. Konserter i Öregrunds kyrka, Gröna Huset och Societetshuset. Temat är Eld och lågor. Enligt TT.',
    lank: { href: '/o/graso', text: 'Gräsö' },
  },
  // KÄLLA: https://www.lackoslott.se/evenemang/lackovarvet/ — "Datum 10 juli 2027" "Plats Läckö Slott", "21 km – Kållandsö runt". Ingen Vänernsida finns, länken går till /regioner (läst 2026-12-17)
  {
    iso: '2027-07-10', nar: '10 juli 2027', vad: 'Läckövarvet runt Kållandsö',
    regel: 'Löpning med start och mål vid Läckö slott, längs Vänerns strand. Barnlopp, 5, 10 och 21 kilometer, där den längsta banan går runt Kållandsö. Enligt Läckö slott.',
    lank: { href: '/regioner', text: 'Regioner' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "14-18/7: Stångaspelen (Gotland's own annual Olympics, featuring traditional games)" (läst 2026-12-17)
  {
    iso: '2027-07-14', slut: '2027-07-18', nar: '14 till 18 juli 2027', vad: 'Stångaspelen på Gotland',
    regel: 'Gotlands egna årliga olympiska spel med traditionella grenar. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: Naturscen Skuleberget (Krall Entertainment) — "den 16 juli återvänder han till Höga Kusten och Naturscen Skuleberget", "med sig som support har han inga mindre än Sahara Hotnights"; turnélistan https://via.tt.se/pressmeddelande/4663448/lars-winnerback-kommer-till-sofiero-pa-sommarturnen-2027-med-special-guest-sahara-hotnights — "16/7 Höga Kusten, Naturscen Skuleberget" (läst 2026-12-17)
  {
    iso: '2027-07-16', nar: '16 juli 2027', vad: 'Lars Winnerbäck på Naturscen Skuleberget',
    regel: 'Med Sahara Hotnights. Enligt Naturscen Skuleberget.',
    lank: { href: '/hoga-kusten', text: 'Höga Kusten' },
  },
  // KÄLLA: https://www.lackoslott.se/en/events/les-genies/ — "Sommaren 2027 firar Läcköoperan 30 år", "Mademoiselle Duvals Les Génies är en fransk operabalett", "Samtliga speldatum 2027: 16,17, 20, 21, 23, 24, 27, 28, 30, 31 juli, samt 3, 4, 6, 7 augusti.", "Borggården Läckö Slott". Ingen Vänernsida finns, länken går till /regioner (läst 2026-12-17)
  {
    iso: '2027-07-16', slut: '2027-08-07', nar: '16 juli till 7 augusti 2027', vad: 'Läcköoperan fyller 30 år med Les Génies',
    regel: 'Den franska operabaletten Les Génies av Mademoiselle Duval spelas i borggården på Läckö slott. Premiär 16 juli. Enligt Läckö slott.',
    lank: { href: '/regioner', text: 'Regioner' },
  },
  // KÄLLA: https://www.borgholmsslott.se/evenemang/ — "Albin Lee Meldau 2027-07-17" (läst 2026-12-17)
  {
    iso: '2027-07-17', nar: '17 juli 2027', vad: 'Albin Lee Meldau i Borgholms slottsruin',
    regel: 'Konsert. Enligt Borgholms slott.',
    lank: { href: '/oland', text: 'Öland' },
  },
  // KÄLLA: https://via.tt.se/pressmeddelande/4663448/lars-winnerback-kommer-till-sofiero-pa-sommarturnen-2027-med-special-guest-sahara-hotnights — "20/7 Visby, Krusmyntagården"; TT (tv4.se) — "20 juli, Visby". Ingen arrangör i Visby bekräftar, därför "enligt turnélistan" (läst 2026-12-17)
  {
    iso: '2027-07-20', nar: '20 juli 2027', vad: 'Lars Winnerbäck i Krusmyntagården i Visby',
    regel: 'Med Sahara Hotnights. Enligt turnélistan i Sofiero slotts pressmeddelande.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://www.borgholmsslott.se/evenemang/ — "Lars Winnerbäck 2027-07-24"; https://via.tt.se/pressmeddelande/4663448/lars-winnerback-kommer-till-sofiero-pa-sommarturnen-2027-med-special-guest-sahara-hotnights — "24/7 Borgholm, Slottsruinen" (läst 2026-12-17)
  {
    iso: '2027-07-24', nar: '24 juli 2027', vad: 'Lars Winnerbäck i Borgholms slottsruin',
    regel: 'Med Sahara Hotnights. Enligt Borgholms slott.',
    lank: { href: '/oland', text: 'Öland' },
  },
  // KÄLLA: https://via.tt.se/pressmeddelande/4685593/amerikanske-countrystjarnan-drake-milligan-till-naturscen-2027 — "Den amerikanske countrystjärnan Drake Milligan kommer till Naturscen den 24 juli 2027 – hans enda spelning i Sverige." (läst 2026-12-17)
  {
    iso: '2027-07-24', nar: '24 juli 2027', vad: 'Countryfesten med Drake Milligan på Naturscen Skuleberget',
    kort: 'Drake Milligan på Naturscen Skuleberget',
    regel: 'Den amerikanske countryartistens enda spelning i Sverige. Enligt Naturscen Skuleberget.',
    lank: { href: '/hoga-kusten', text: 'Höga Kusten' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "26-30/7: Gotland Chamber Music Festival" (läst 2026-12-17)
  {
    iso: '2027-07-26', slut: '2027-07-30', nar: '26 till 30 juli 2027', vad: 'Gotland Chamber Music Festival',
    regel: 'Kammarmusikfestival på Gotland. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://visitpitea.se/evenemang/pitea-dansar-och-ler-pdol-2027/ — "Nästa tillfälle: 28 juli – 1 augusti 2027", "har PDOL sedan 2014 varit entréfritt". GUL i runda 3: stadsfest i en kuststad (läst 2026-12-17)
  {
    iso: '2027-07-28', slut: '2027-08-01', nar: '28 juli till 1 augusti 2027', vad: 'Piteå Dansar och Ler',
    regel: 'Gratis folkfest på gator och torg i centrala Piteå med musik, dans, marknad och mat. Enligt Visit Piteå.',
    lank: { href: '/guider/norrbottens-skargard', text: 'Norrbottens skärgård' },
  },
  // KÄLLA: https://via.tt.se/pressmeddelande/4663448/lars-winnerback-kommer-till-sofiero-pa-sommarturnen-2027-med-special-guest-sahara-hotnights — "29/7 Smögen, Ocean Concert"; TT — "29 juli, Smögen". Ingen arrangör på Smögen bekräftar, därför "enligt turnélistan" (läst 2026-12-17)
  {
    iso: '2027-07-29', nar: '29 juli 2027', vad: 'Lars Winnerbäck på Ocean Concert på Smögen',
    regel: 'Med Sahara Hotnights. Enligt turnélistan i Sofiero slotts pressmeddelande.',
    lank: { href: '/o/smogen', text: 'Smögen' },
  },
  // KÄLLA: https://karlskronaskargardsfest.se/program/ — "Gratis färja" "3 aug" "Aspö, Lökanabben" "12:00", "traditionsenligt inleder festen ute på vackra Aspö", "allt från loppis och löplopp till lokala smaker och musik", "gratis färja från Handelshamnen" (läst 2026-12-17)
  {
    iso: '2027-08-03', nar: '3 augusti 2027', vad: 'Aspödagen',
    regel: 'Karlskrona Skärgårdsfest inleds på Aspö med loppis, löplopp, lokala smaker och musik. Gratis färja från Handelshamnen. Enligt Karlskrona Skärgårdsfest.',
    lank: { href: '/o/aspo-blekinge', text: 'Aspö' },
  },
  // KÄLLA: https://karlskronaskargardsfest.se/program/oluffa-i-karlskrona-skargard/ — "3 aug, 4 aug, 5 aug, 6 aug, 7 aug, 8 aug" "Fisktorget", "Hoppa ombord på någon av skärgårdsbåtarna och upptäck pärlor som Aspö, Hasslö, Sturkö, Tjurkö, Stenshamn eller Ytterön." (läst 2026-12-17)
  {
    iso: '2027-08-03', slut: '2027-08-08', nar: '3 till 8 augusti 2027', vad: 'Öluffa i Karlskrona skärgård',
    regel: 'Under Skärgårdsfesten går skärgårdsbåtarna från Fisktorget och Handelshamnen till bland annat Aspö, Hasslö, Sturkö, Tjurkö, Stenshamn och Ytterön, och flera öar går att kombinera samma dag. Enligt Karlskrona Skärgårdsfest.',
    lank: { href: '/blekinge-skargard', text: 'Blekinge skärgård' },
  },
  // KÄLLA: https://karlskronaskargardsfest.se/program/ — "Hasslödagen" "5 aug" "Hasslö" "12:00", "frossa i lokala delikatesser, fynda på loppisar, njuta av kultur och musik eller bara ta ett dopp" (läst 2026-12-17)
  {
    iso: '2027-08-05', nar: '5 augusti 2027', vad: 'Hasslödagen',
    regel: 'Lokala delikatesser, loppis, kultur och musik på Hasslö under Karlskrona Skärgårdsfest. Enligt Karlskrona Skärgårdsfest.',
    lank: { href: '/blekinge-skargard', text: 'Blekinge skärgård' },
  },
  // KÄLLA: https://karlskronaskargardsfest.se/program/ — "Lars Winnerbäck" "5 aug" "Stortorget" "Tid meddelas senare" (läst 2026-12-17)
  {
    iso: '2027-08-05', nar: '5 augusti 2027', vad: 'Lars Winnerbäck på Stortorget i Karlskrona',
    regel: 'En av konserterna under Karlskrona Skärgårdsfest. Enligt Karlskrona Skärgårdsfest.',
    lank: { href: '/blekinge-skargard', text: 'Blekinge skärgård' },
  },
  // KÄLLA: https://karlskronaskargardsfest.se/program/ — "Örlogsstaden Poker Run" "6 aug, 7 aug" "Fisktorget" "11:00" (läst 2026-12-17)
  {
    iso: '2027-08-06', slut: '2027-08-07', nar: '6 och 7 augusti 2027', vad: 'Örlogsstaden Poker Run',
    regel: 'Poker Run från Fisktorget under Karlskrona Skärgårdsfest. Enligt Karlskrona Skärgårdsfest.',
    lank: { href: '/blekinge-skargard', text: 'Blekinge skärgård' },
  },
  // KÄLLA: https://karlskronaskargardsfest.se/program/ — "Royal Republic" "6 aug" "Stortorget" "Tid meddelas senare", "Anis Don Demina" "6 aug" "Stortorget" (läst 2026-12-17)
  {
    iso: '2027-08-06', nar: '6 augusti 2027', vad: 'Royal Republic på Stortorget i Karlskrona',
    regel: 'Konsert under Karlskrona Skärgårdsfest. Samma kväll spelar Anis Don Demina. Enligt Karlskrona Skärgårdsfest.',
    lank: { href: '/blekinge-skargard', text: 'Blekinge skärgård' },
  },
  // KÄLLA: https://karlskronaskargardsfest.se/program/ — "Icona Pop" "7 aug" "Stortorget", "Dante" "7 aug", "Korslagda" "7 aug", "Sinn Fenn" "7 aug" (läst 2026-12-17)
  {
    iso: '2027-08-07', nar: '7 augusti 2027', vad: 'Icona Pop på Stortorget i Karlskrona',
    regel: 'Konsert under Karlskrona Skärgårdsfest. Samma dag spelar Dante, Korslagda och Sinn Fenn. Enligt Karlskrona Skärgårdsfest.',
    lank: { href: '/blekinge-skargard', text: 'Blekinge skärgård' },
  },
  // KÄLLA: https://karlskronaskargardsfest.se/program/ — "8 aug" "Kristianopel" "11:00", "Avsluta Skärgårdsfesten traditionsenligt med marknad, musik och havsluft" (läst 2026-12-17)
  {
    iso: '2027-08-08', nar: '8 augusti 2027', vad: 'Kristianopels Hamnfest',
    regel: 'Avslutar Karlskrona Skärgårdsfest. Enligt Karlskrona Skärgårdsfest.',
    lank: { href: '/blekinge-skargard', text: 'Blekinge skärgård' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "August 8-15, 2027"; https://www.medeltidsveckan.se/ — "Välkomna till Medeltidsveckan 2027 tema Sport, spel och lekar!", "främst i Visby men även på landsbygden"; https://tickets.nortic.se/ticket/event/88920 — "INVIGNING!" sön 8 aug (läst 2026-12-17)
  {
    iso: '2027-08-08', slut: '2027-08-15', nar: '8 till 15 augusti 2027', vad: 'Medeltidsveckan på Gotland',
    regel: 'Medeltidsfestival i Visby och på landsbygden, invigning söndag 8 augusti. Temat 2027 är sport, spel och lekar. Enligt Medeltidsveckan.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://www.ksss.se/ssyr-2027/ — "Preliminary Regatta Data" "11-14 August 2027" "Superyacht, >80 feet", "Official Notice of Race will be published later.", "Courses designed around the islands and open waters surrounding Sandhamn." (läst 2026-12-17)
  {
    iso: '2027-08-11', slut: '2027-08-14', nar: '11 till 14 augusti 2027', vad: 'Sandhamn Superyacht Regatta (preliminärt datum)',
    regel: 'Preliminärt datum enligt KSSS. Kappsegling för superyachter över 80 fot, med banor runt öarna och på öppet vatten kring Sandhamn. Inbjudan publiceras senare.',
    lank: { href: '/o/sandhamn', text: 'Sandhamn' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "21/8: Barndagen (events for children in Almedalen)" (läst 2026-12-17)
  {
    iso: '2027-08-21', nar: '21 augusti 2027', vad: 'Barndagen i Almedalen',
    regel: 'Aktiviteter för barn i Almedalen i Visby. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "28-29/8: Market in Slite" (läst 2026-12-17)
  {
    iso: '2027-08-28', slut: '2027-08-29', nar: '28 och 29 augusti 2027', vad: 'Slite marknad',
    regel: 'Marknad i Slite på Gotland. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "food artisans" "exhibitions of both animals and machines and a large, lovely food market", "September 4-5, 2027" (läst 2026-12-17)
  {
    iso: '2027-09-04', slut: '2027-09-05', nar: '4 och 5 september 2027', vad: 'Gotlands skördefestival i Roma',
    regel: 'Matmarknad, mathantverkare och djur och maskiner. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "11/9: Market in Kräklingbo" (läst 2026-12-17)
  {
    iso: '2027-09-11', nar: '11 september 2027', vad: 'Kräklingbo marknad',
    regel: 'Marknad i Kräklingbo på Gotland. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://www.ksss.se/kappsegling/ksss-kappseglingar-2027/skargardsrallygrand-prix-mal-sandhamn-hostmarknad/ — "KSSS välkomnar till premiären av Skärgårdsrally / Grand Prix 2027. En ny kappsegling genom Stockholms skärgård med målgång i Sandhamn i samband med den traditionsrika höstmarknaden.", "DATUM: 11 september" (läst 2026-12-17)
  {
    iso: '2027-09-11', nar: '11 september 2027', vad: 'Skärgårdsrally med mål vid höstmarknaden i Sandhamn',
    kort: 'Skärgårdsrally med mål i Sandhamn',
    regel: 'Ny kappsegling genom Stockholms skärgård som går i mål i Sandhamn samma dag som den traditionsrika höstmarknaden. Premiär 2027. Enligt KSSS.',
    lank: { href: '/o/sandhamn', text: 'Sandhamn' },
  },
  // KÄLLA: https://malaromilen.se/ — "Ekerö 12 september 2027", "Den 12 september 2027 är vi tillbaka på Träkvistavallen."; visitstockholm.com/events/malaromilen-2/2027-09-12/ — "On September 12, 2027, runners of all levels are welcomed" (läst 2026-12-17)
  {
    iso: '2027-09-12', nar: '12 september 2027', vad: 'Mälarömilen på Ekerö',
    regel: 'Löplopp för alla åldrar med start och mål på Träkvistavallen, från knattelopp till tio kilometer. Enligt arrangören Mälarö SOK.',
    lank: { href: '/malaren', text: 'Mälaren' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "18/9: Fårönatta (events on Fårö the whole day and evening)" (läst 2026-12-17)
  {
    iso: '2027-09-18', nar: '18 september 2027', vad: 'Fårönatta',
    regel: 'Evenemang över hela Fårö hela dagen och kvällen. Enligt Region Gotland.',
    lank: { href: '/o/faro', text: 'Fårö' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "we set the table for the best that Gotland's autumn has to offer", "September 24-26, 2027" (läst 2026-12-17)
  {
    iso: '2027-09-24', slut: '2027-09-26', nar: '24 till 26 september 2027', vad: 'Gotland Taste Festival',
    regel: 'Gotlands höstmat i fokus. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "market, music, dance, shopping, fashion shows, flea markets", "World Heritage City", "October 1-3, 2027" (läst 2026-12-17)
  {
    iso: '2027-10-01', slut: '2027-10-03', nar: '1 till 3 oktober 2027', vad: 'Visbydagarna',
    regel: 'Marknad, musik, dans och loppis i världsarvsstaden. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://www.gotlandgrandnational.se/ — "Tillbaka 29-30 oktober 2027", "Välkommen till världens största endurotävling", "Gotland Grand National i Hejdeby och på Gotland sedan 1984", "arrangeras av Nordic Sport & Event" (läst 2026-12-17)
  {
    iso: '2027-10-29', slut: '2027-10-30', nar: '29 och 30 oktober 2027', vad: 'Gotland Grand National',
    regel: 'Världens största endurotävling, i Hejdeby på Gotland. Enligt arrangören Nordic Sport & Event.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "Lots of lovely vendors in the market stalls on Stora Torget and traditional dancing around the tree.", "November 28, 2027" (läst 2026-12-17)
  {
    iso: '2027-11-28', nar: '28 november 2027', vad: 'Första advent och julmarknad i Visby',
    regel: 'Marknadsstånd på Stora torget och dans kring granen. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "with concerts, shows, theaters, Glühwein and of course: the Christmas Market", "December 3-5, 2027" (läst 2026-12-17)
  {
    iso: '2027-12-03', slut: '2027-12-05', nar: '3 till 5 december 2027', vad: 'Medeltida jul i Visby',
    regel: 'Medeltida julmarknad och konserter. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
  // KÄLLA: https://gotland.com/major-events-on-gotland/ (Region Gotland, ändrad 2026-12-10) — "4/12: Tomteparaden (Christmas parade)" (läst 2026-12-17)
  {
    iso: '2027-12-04', nar: '4 december 2027', vad: 'Tomteparaden i Visby',
    regel: 'Julparad genom Visby. Enligt Region Gotland.',
    lank: { href: '/gotland', text: 'Gotland' },
  },
]

const MAN_KORT = ['jan', 'feb', 'mars', 'april', 'maj', 'juni', 'juli', 'aug', 'sep', 'okt', 'nov', 'dec']
const MAN_LANG = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']

/** Rader som inte har passerat (sista dagen är idag eller senare), i tidsordning. */
export function aktuellaDatum(idag: string): Skargardsdatum[] {
  return SKARGARDSDATUM.filter(d => (d.slut ?? d.iso) >= idag).sort((a, b) => a.iso.localeCompare(b.iso))
}

/** Startsidans remsa: de närmaste som inte har börjat än. Isvägarna saknar fast datum och visas inte där. */
export function kommandeDatum(idag: string, antal = 4): Skargardsdatum[] {
  return SKARGARDSDATUM.filter(d => d.iso >= idag && !d.nar.startsWith('Slutet av'))
    .sort((a, b) => a.iso.localeCompare(b.iso)).slice(0, antal)
}

export function datumBricka(iso: string): { dag: string; man: string } {
  return { dag: String(Number(iso.slice(8, 10))), man: MAN_KORT[Number(iso.slice(5, 7)) - 1] ?? '' }
}

/** Rubrik per månad på /skargardsdatum, till exempel "December 2026". */
export function manadsRubrik(iso: string): string {
  const m = MAN_LANG[Number(iso.slice(5, 7)) - 1] ?? ''
  return m.charAt(0).toUpperCase() + m.slice(1) + ' ' + iso.slice(0, 4)
}
