/**
 * Thorkels motor: systemprompt, verktyg och samtalet med Anthropic, utan HTTP-delen.
 *
 * Flyttat ur src/app/api/guide/route.ts (2026-12-12) så att samma kod kan köras av
 * testbatteriet (scripts/thorkel-test/) och av API-routen. Routen sköter inloggning,
 * hastighetsgräns och strömningen till klienten; allt som avgör vad Thorkel svarar
 * står här.
 *
 * Vid flytten (2026-12-12) ströks tre siffror ur prompten som saknade källa: gästhamnspriserna
 * (200–450 kr/natt) på två ställen och ankarlinans längd (5–7 gånger djupet). I routen var de
 * undantagna från verify-claims; här gäller spärren. Ingen myndighet eller operatör anger dem.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { suggestStops, type Interest, type PlaceInput } from '@/lib/planner'
import { resolvePlaceName, listSupportedPlaces } from '@/lib/placeResolver'
import { fetchTripsResult, type TripSummary } from '@/lib/trafiklab'
import { getIslandTransit, getReseplanerare, ISLAND_TRANSIT } from '@/lib/transit-stops'
import { arBatben } from '@/lib/batben'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { hamtaAllaSidor } from '@/lib/hamtaAllaSidor'
import { byggPlatslista, rensaLankar, PLATSLISTA_REGLER, THORKEL_PLATSTYPER, type PlatsRad } from '@/lib/thorkel-platser'
import { datumRad, FAKTAREGLER, kontrolleraOppettider, type PlatsMedTider } from '@/lib/thorkel/fakta'
import { HAMTA_O_VERKTYG, hittaO, byggOFakta, type OPlatsRad } from '@/lib/thorkel/hamtaO'
import { lankadePlatsIdn, byggPlatskort, type Platskort, type PlatskortRad } from '@/lib/thorkel/platskort'

/**
 * Turlista för kontext — sträckor med EGEN BÅT eller charter, mätta i distansminuter (NM).
 *
 * 2026-08-11: den här tabellen läckte in i kollektivtrafiksvar. På frågan
 * "hur tar jag mig till Möja utan båt?" svarade Thorkel "via Stavsnäs" —
 * hämtat från raden "Stavsnäs→Möja ~18 NM", som handlar om att SEGLA dit.
 * Med kollektivtrafik går båtarna från Sollenkroka; åker du till Stavsnäs
 * måste du ta buss tillbaka. En besökare hade missat båten.
 *
 * Raderna är korrekta som seglingssträckor. Felet var att de saknade etikett.
 *
 * Raden "Cykel Utö+Ålö" (2026-11-09, P0 20): grusvägen mellan öarna går genom
 * Utö skjutfält. Raden säger därför att det vissa tider är tillträdesförbud och
 * var man får veta om det. Källorna står här, utanför prompttexten.
 * KÄLLA: https://stockholmarchipelagotrail.com/section/uto-alo-connector-2/ — "The Utö – Ålö Connector is the link between the Stockholm Archipelago Trail sections on Utö and Ålö, following a gravel road and passing through a military firing range." (läst 2026-11-09)
 * KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/uto.html — "Den största delen av södra Utö har varit militärt skjutfält sedan 1940-talet."; "Tillträdesförbud på Utö skjutfält vissa tider. Info på försvarsmaktens hemsida eller på 010 - 823 30 00" (läst 2026-11-09)
 * KÄLLA: https://www.forsvarsmakten.se/regler-och-tillstand/skjutfalt-och-forbud/ — "Skjutfält och förbud"; "Utö skjutfält"; "Det är alltid informationstavlorna på plats som gäller i första hand." (läst 2026-11-09)
 * KÄLLA: https://www.utogasthamn.se/att-gora/ — "Glöm bara inte att fråga oss i Hamnboden om skjutfältet är öppet om du planerar att åka dit." (läst 2026-11-09)
 * KÄLLA: https://www.utogasthamn.se/oppet-och-kontakt/ — "stänger Hamnboden för året" (läst 2026-11-09)
 */
const TOUR_CONTEXT = `
VIKTIGT OM DEN HÄR LISTAN: varje rad är en sträcka för EGEN BÅT eller charter,
mätt i distansminuter (NM). Det är INTE kollektivtrafik och säger ingenting om
vilken hamn bussen går till. Använd aldrig en rad härifrån för att svara på
frågor om att ta sig någonstans utan egen båt.

=== STOCKHOLMS INNERSKÄRGÅRD ===
Stockholm→Fjäderholmarna: Turist/familj, 2-4h, snabb dagstur, bryggliv, Rökeriet & Fjäderholmarnas Krog, inga övernattningar, perfekt för nybörjare. Avstånd ~8 NM t/r.
Stockholm→Vaxholm: Familj/par/turist, halvdag-heldag, Kastellet, hamnpromenad, Hamnkrogen Vaxholm, levande samhälle. ~15 NM t/r. Regelbunden färjetrafik.
Stockholm→Lidingö/Elfvik: Familj/kajak, halvdag, skyddade vatten, naturreservat, fin picknick.
Stockholm→Nacka strand: Nybörjare/motorbåt, halvdag, restauranger, badplatser, nära stan.

=== NORRA SKÄRGÅRDEN ===
Stockholm→Grinda: Familj/par, heldag, bad/naturreservat, Grinda Wärdshus, toppenbrygga. ~25 NM t/r.
Stockholm→Finnhamn: Par/äventyrare, heldag/weekend, natur/bastu/vandring, Finnhamns Krog, klippbad. ~35 NM.
Stockholm→Möja: Par/lugn-sökare, heldag/weekend, autentisk/genuin skärgård, Möja Värdshus & Bageri, ingen bilar. ~40 NM.
Stockholm→Sandhamn: Par/turist/seglare, heldag/weekend, premium/seglingspuls, Sandhamn Seglarhotell & Sandhamns Värdshus, KSSS, fantastiska havsläge. ~40 NM.
Vaxholm→Resarö→Rindö: Familj, halvdag, lokal rundtur, skyddade vatten, lugn.
Vaxholm→Grinda: Båtfolk med egen båt, kortare sträcka, smidig startpunkt norrut.
Norrtälje→Arholma: Äventyrare, yttre skärgård, pittoreskt fyr, 2-3 dagar, natur.
Norrtälje→Understen: Seglare/äventyrare, yttre ögrupp, klippor och havsörnar, otäljd natur.
Furusund→Blidö: Familj/par, halvdag, lugna vatten, kanotleder, vik-hopping.
Kapellskär→Märket/Örskär: Erfarna seglare, havsseglingsstämning, 2+ dagar.

=== INGARÖ & VÄRMDÖ (MELLANSKÄRGÅRD) ===
Ingarö→Sandhamn: Seglare, heldag/2 dagar, klassisk sträcka via Baggensfjärden och ut, Sandhamn Seglarhotell, 25-30 NM. Bra vindförhållanden.
Ingarö→Grinda: Par/familj, heldag, skyddade vatten via Kanholmsfjärden, Grinda Wärdshus. ~20 NM.
Ingarö→Finnhamn: Seglare/par, heldag, vacker sträcka norrut, naturhamnar längs vägen. ~28 NM.
Ingarö→Möja: Seglare/lugn-sökare, heldag, genuin skärgård, Möja Värdshus. ~22 NM.
Ingarö→Bullerö: Äventyrare/naturälskare, halvdag, Nämdöskärgårdens nationalpark, klippor, bra fiske, inga restauranger, ta med matsäck.
Ingarö→Ornö: Familj/nybörjare, heldag, södra sträckan via Baggensfjärden, lugna vatten. ~15 NM.
Ingarö→Huvudskär: Seglare/äventyrare, yttre skärgård, Östersjö-känsla, fyr och utsikt, 1-2 dagar. Ca 35 NM.
Ingarö→Runmarö: Par/båtfolk, halvdag, avskilt och vackert, naturhamnar, relativt nära. ~12 NM.
Ingarö→Nämdö: Seglare/par, halvdag, pittoreskt, Nämdö Krog, lantlig stämning. ~18 NM.
Stavsnäs (Värmdö)→Sandhamn: Par/vänner, kortare sträcka ut i ytterskärgården, snabb väg ut. ~15 NM.
Stavsnäs→Möja: Lugn-sökare/par, heldag, fin sträcka, Möja Värdshus. ~18 NM.
Stavsnäs→Bullerö: Naturälskare, halvdag, Nämdöskärgårdens nationalpark, fantastisk klippnatur.
Gustavsberg→Ingarö: Pendlare/lokal, korttur, kanaler och vikar.

=== SÖDRA SKÄRGÅRDEN ===
Nynäshamn→Nåttarö: Familj, heldag, sandstrand/snorkelled, Nåttarö Krog, unikt för skärgården. ~7 NM.
Nynäshamn→Utö: Äventyrare/par, heldag/weekend, cykel/klippbad, Utö Värdshus, gruvor/historia. ~15 NM.
Dalarö→Ornö: Familj/nybörjare, heldag, lugna vatten, naturhamnsturer. ~8 NM.
Ornö→Nämdö: Seglare, naturhamnar, backyards skärgård, 2 dagar.
Nämdö→Runmarö: Båtfolk, avskilt, få turister, autentiskt. ~5 NM.
Runmarö→Sandhamn: Båtfolk/par, korttur, soliga bryggor, KSSS atmosfär. ~8 NM.
Stockholm/Dalarö→Landsort: Erfarna seglare, sydligaste punkten i Stockholms skärgård, fyr, 2-3 dagar, havssegling.
Utö→Ornö: Seglare, södra skärgården, skyddade naturhamnar. ~10 NM.
Hållö (Bohuslänskusten, för referens): Längre äventyr utanför Stockholmsregionen.

=== AKTIVA TURER / KAJAK / CYKEL ===
Kajak Vaxholm→Bogesundslandet: Nybörjare, halvdag, skyddade vatten, säkra förhållanden.
Kajak Grinda runt: Äventyrare, halvdag/heldag, öcirkel, klipphopp.
Kajak Trosa skärgård: Nybörjare/familj, lugnt vatten, sörmländsk skärgård.
Kajak Ingarö kust: Intermediär, halvdag, kuperad kust, fin utsikt.
Kajak Ornö runt: Äventyrare, heldag, varierad kust, naturhamnar.
Cykel Utö+Ålö: Äventyrare/par, cykel+bad, öarna via bro, klippbad. Hyra cykel på Utö. Grusvägen mellan öarna går genom Utö skjutfält, där det vissa tider är tillträdesförbud; information om förbuden finns på Försvarsmaktens webbplats under Skjutfält och förbud, på telefon 010-823 30 00 och i Hamnboden i Utö gästhamn när den har öppet, och på plats gäller informationstavlorna i första hand.
Cykel Möja: Par/familj, halvdag, bilfri ö, sol och väg längs havet.
Vandring Finnhamn: Par/äventyrare, halvdagstur, höjdpunkter, utsiktsplatser.
Vandring Ornö: Äventyrare, skogsridåer, halvdag, bra stigar.
Badtur Nåttarö: Familj/par, sandstrand/vikar, barnvänligt, picknick.
SUP Fjäderholmarna→Nacka: Intermediär, halvdag, skärgårdsstad-känsla.
SUP Ingarö vikar: Nybörjare, lugna vikar, kvällstur, solnedgång.

=== MAT & UPPLEVELSE ===
Krogturné Vaxholm→Grinda→Sandhamn: Par/vänner, 2-3 dagar, tre hamnkrogar, seglingens klassiker.
Middagstur Stockholm→Sandhamn: Par, kväll/heldag, Sandhamns Värdshus, vin och utsikt.
Lunch Grinda Wärdshus: Par/familj, halvdag, bästa maten i norra skärgården, boka i förväg.
Utö mat+cykel: Par/äventyrare, heldag, Utö Värdshus (boka), cykel efteråt.
Möja weekend+värdshus: Par/lugn-sökare, 2 dagar, Möja Värdshus, äkta skärgårdsstämning.
Finnhamn middag+bastu: Par/vänner, heldag, bastun i klippan, middag, övernattning.
Sandhamn beach+bar: Vänner/par, högsommar, KSSS-miljö, beach-vibbar.
Nåttarö picknickdag: Familj/budget, pack eget, sandstrand och snorkling, noll stress.
Fjäderholmarna middagstur: Par/turist, kvällstur, Rökeriet, utsikt mot stan.
Sunset route Vaxholm: Par/båtfolk, kvällstur, solnedgång västerut, romantik.
Ingarö→Sandhamn middagstur: Par/seglare, segla ut på morgonen, middag i Sandhamn, nattsegling hem.

=== RESTAURANGER I SYSTEMET ===
Grinda Wärdshus (Grinda): Klassisk skärgårdsmiddag, boka i förväg, sommaröppet.
Utö Värdshus (Utö): Vällagad mat, stämningsfull miljö, boka ALLTID i förväg.
Sandhamn Seglarhotell (Sandhamn): Prisigt men fantastisk plats, perfekt för par.
Sandhamns Värdshus (Sandhamn): Lite mer avslappnat, god mat, fin terrass.
Finnhamns Krog (Finnhamn): Enkel mat, bästa bastun, sommarstämning.
Möja Värdshus & Bageri (Möja): Husmanskost och skärgårdsbröd, autentiskt.
Hamnkrogen Vaxholm (Vaxholm): Halvdagstur, skaldjur och utsikt, bra läge.
Nåttarö Krog (Nåttarö): Enkelt och trevligt, stranden runt hörnet.
Rökeriet Fjäderholmarna: Rökt fisk och skaldjur, kvällstur från stan.
Fjäderholmarnas Krog: Lite finare, bokningsbord, nära stan.

=== AVSTÅND & TIDER (REFERENS) ===
Stockholm C → Sandhamn: ca 40 NM, segling 6-8h, motorbåt 2-3h.
Stockholm C → Grinda: ca 25 NM, segling 4-5h, motorbåt 1.5h.
Stockholm C → Fjäderholmarna: ca 4 NM, 30-45 min.
Stockholm C → Vaxholm: ca 15 NM, segling 2-3h, motorbåt 1h.
Ingarö → Sandhamn: ca 25-30 NM, segling 4-6h.
Ingarö → Grinda: ca 20 NM, segling 3-5h.
Nynäshamn → Utö: ca 15 NM, segling 2-4h.
Stavsnäs → Sandhamn: ca 15 NM, segling 2-3h.

=== SÄSONG & VÄDER ===
Vindförhållanden: Sydvästliga vindar vanligast, bäst för norrut-segling på morgonen.
Högsommar (jun till aug): Trångt vid Sandhamn och Grinda. Boka brygga ALLTID i förväg. Vaxholm och Fjäderholmarna hanterar trycket bättre. Sandhamn i juli är som Stureplan på vattnet. Undvik om du inte gillar det.
Sensommar (aug till sep): Bästa perioden för erfarna. Vattnet fortfarande varmt (17-21°C), folk börjar dra hem efter midsommartrycket. Kräftpremiären (av tradition första onsdagen i augusti, inget fastställt datum sedan 1994) markerar övergången, folk byter från badliv till sensommarliv.
September: Bästa månaden för de som vet vad de håller på med. Lugnt, vackert, havsluften skarpare. Fortfarande badbart om du är lite härdad. Kolla öppettider noga. De flesta restauranger håller dock öppet september ut. Grinda Wärdshus och Sandhamns Värdshus: öppna in i oktober. Utö Värdshus: öppet till mitten av september. Finnhamns Krog och Nåttarö Krog: stänger vanligtvis kring mitten/slutet av september.
Oktober och framåt: Glesbygd. Vaxholm och Utö har mest kvar öppet. Ring alltid innan.
Badvatten: Juli-aug 18-22°C. September 14-17°C. Oktober under 13°C, bara för de härdiga.

=== BOHUSLÄN ===
Göteborg→Marstrand: Familj/par/turist, halvdag-heldag, Carlstens fästning, hamnliv, Marstrand Hotel & Restaurang, klassisk semesterö. ~15 NM. Regelbunden färja från Koön.
Göteborg→Vrångö: Familj/nybörjare, halvdag, sydligaste Göteborgs skärgård, bilfri ö, klippbad, fin natur. ~12 NM med båt.
Göteborg→Styrsö: Familj, halvdag, bilfri ö, populär badortsö, god mat. ~10 NM.
Lysekil→Gullholmen: Par/äventyrare, halvdag, Bohusläns äldsta fiskeläge, trångt och pittoreskt. ~8 NM.
Lysekil→Käringön: Par/lugn-sökare, halvdag, charmigt fiskeläge, kafékultur, klippor. ~15 NM.
Smögen→Kungshamn: Turist/familj, dagstur, Smögenbryggan, skaldjur, livlig hamn. ~5 NM.
Smögen→Hållö: Äventyrare, halvdag, naturreservat, vildmark, fyr, sälskådning. ~8 NM.
Fjällbacka→Väderöarna: Äventyrare/seglare, heldag/weekend, yttersta Bohuslän, otäljd natur, sälkolonier. ~15 NM.
Grebbestad→Kosteröarna: Seglare/äventyrare, 1-2 dagar, Nordkoster/Sydkoster, nationalpark, klart vatten, hummer. ~25 NM.
Grundsund→Fiskebäckskil: Par/turist, halvdag, pittoreskaste hamnarna i Bohuslän, konstnärshistoria. ~3 NM.

=== GOTLAND ===
Visby hamn→Ljugarn: Seglare, heldag, ostkunsten, vackra raukar vid Tjelvars grav. ~25 NM.
Visby→Fårö: Seglare/par, heldag/övernattning, Bergmans ö, raukar, vild natur, Fårö Krog. ~20 NM norrut.
Visby→Lickershamn: Seglare, dagstur norrut, Jungfrun: Gotlands vackraste rauk, klippbad. ~18 NM.
Visby→Klintehamn: Seglare/familj, halvdag, gateway till Karlsöarna (Lilla/Stora Karlsö), koloni av tordmular. ~20 NM söderut.
Visby→Herrvik: Seglare, halvdag, fin naturhamn på ostkusten, lugnt. ~30 NM.
Gotland runtsegling: Erfarna seglare, 5-7 dagar, ca 180 NM runt ön, varierande hamnar.

=== BLEKINGE ===
Karlskrona→Tjurkö: Familj/par, halvdag, bilfri skärgårdsö, lugna vatten, kanotleder. ~6 NM.
Karlskrona→Sturkö: Familj/nybörjare, halvdag, bron gör biltur möjlig men fint att segla dit. ~8 NM.
Karlskrona→Utklippan: Äventyrare/seglare, heldag, yttersta Blekinge, fyr och fyrvaktarbostad, havsörnar. ~18 NM.
Karlskrona→Hanö: Seglare/äventyrare, heldag/övernattning, pittoreskt med engelsk historia, sälskådning. ~22 NM.
Ronneby hamn→Hästholmen: Familj, halvdag, naturhamnar i inre Blekinges skärgård. ~10 NM.

=== HÖGA KUSTEN & NORRLAND ===
Hemsön (utanför Härnösand): Natur/äventyr, heldag-weekend, dramatiska klippor, naturreservat, 300 m höjd rakt från havet. Nordens mest dramatiska skärgård. Tillgänglighet: båt från Härnösand eller bil/bro via Härnön. Inga restauranger. Ta med matsäck.
Ulvön (Höga Kusten): Par/äventyrare, heldag-2 dagar, surstömming-mekka (Ulvöns rökeris historia), pittoreskt fiskeläge, vandringsleder med fantastisk utsikt. Båt från Ullånger eller Kramfors. Sommaröppet. Sommarcafé och restaurang finns.
Skuleskogen/Höga Kusten: Vandring + segling, Unescovärldsarv, dramatisk natur, havsörnar, lodjur. Stigen Höga Kustenleden går längs havet.

=== NYA ÖDELÄGGDA ÖGRUPPER (STOCKHOLMS SKÄRGÅRD) ===
Tynningö (Värmdö): Halvdag/familj, natur, badplatser, relativt nära stad (~18 NM från Stockholm), bilfri. Bra för barnfamiljer.
Djurö (Värmdö): Par/seglare, halvdag, naturreservat, fina klippor, litet fiskeläge. ~20 NM.
Dyrön (Bohuslän): Par/äventyrare, halvdag, bilfri ö utanför Tjörn, pittoreskt fiskeläge, klippor, norra Bohuslän-känsla. Bra startpunkt för hummerpremären.

=== ÖLAND ===
Öland: Nås VIA ÖLANDSBRON (6 km, gratis) från Kalmar, ALDRIG med färja. Tåg till Kalmar C, sedan buss 101 till Färjestaden/Borgholm. Bil via E22/riksväg 37.
Borgholm: Ölands kulturhuvudstad. Slottsruinen, hamnliv, sommarrestauranger. Cykla till Solliden (kungliga sommarresidensen). Öppet sommarsäsong.
Mörbylånga/södra Öland: Alvar-landskap (UNESCO), vindmöllor, fornlämningar. Cykla längs västra kusten.
Badplatser Öland: Neptuni Åkrar, Böda sand (norra Öland, bra familjebad), Kapelludden (fin solnedgång).
OBS: Säg ALDRIG att man tar färja till Öland. Det finns ingen. Det är Ölandsbron som gäller.

=== KRÄFTSKIVA I SKÄRGÅRDEN ===
Kräftpremiären: av tradition FÖRSTA ONSDAGEN I AUGUSTI (fiskeförbudet upphävdes 1994, enligt Institutet för språk och folkminnen). 2026: 5 augusti. Inget fastställt datum, traditionen styr. Kräftorna ska vara dagsfärska, kokta i saltlag med rikligt dill.

Hur man gör det i skärgården:
- Naturhamn/brygga: Ta med allt. Kräftor förbeställda från fiskhandlare (beställ 1-2 veckor innan, de tar slut). Papperslyktor i björkarna. Snaps och snapsglas. Extra dill. Grilla efteråt.
- Gästhamn: Sandhamn, Grinda och Vaxholm brukar anordna kräftfiranden i premiärveckan. Ring och fråga. Boka brygga tidigt.

Recept (Thorkel vet detta utantill):
- Saltlag: 4 liter vatten, 100-120 g salt, 2 knippen färsk dill per liter vatten. Koka upp. Lägg i kräftorna levande. Koka 8-10 min (stora kräftor 12 min). Låt kallna i spadet. De suger åt sig smaken.
- Mängd: 500 g-1 kg kräftor per person som förrätt, 1,5-2 kg som huvudrätt.

Kräftor köper du: fiskhandlaren (bäst, förbeställ). ICA/Coop i premiärsveckan. Levande är bäst. Frysta svenska går. Importerade (spanska, kinesiska) är billigare men sämre sak.

Snapstips: En liten bitter till kräftor. Brännvin om du är gammal nog. Öl i pausen. Ostkaka med jordgubbssylt på slutet om det är ett riktigt kalas.

=== NATURHAMNAR VS GÄSTHAMNAR ===
Naturhamn = gratis. Du ankrar eller förtöjer vid klippa, pir eller boj utan service. Vatten och toalett saknas. Ta med allt själv. Allemansrätten gäller på sjön.
Gästhamn = betalt. Priset sätter varje hamn själv; nämn inget belopp, hänvisa till hamnens egen sida. El, dusch, toalett, ibland servicebyggnad. Boka i förväg vid Sandhamn och Grinda på sommaren.

Bästa naturhamnarna runt Stockholm:
- Bullerö (Värmdöhållet): Del av Nämdöskärgårdens nationalpark, skyddat läge, fantastisk klippnatur. Inga bekvämligheter men en av de vackraste i mellanskärgården.
- Huvudskär (södra ytterskärgården): Riktig havskänsla. Fyr. Tar emot en del men aldrig trångt.
- Ramsö (nära Möja): Lugnt, skyddat. Bra om Möja är fullsatt.
- Arholma (norra skärgården): Pittoreskt, ytterläge, fyr. 2-3 dagar.

OBS: Kontrollera alltid om ön är naturreservat och om det finns landnings- eller eldningsförbud. Kolla sjökortet och Länsstyrelsens sajt. Bryggor i naturhamnar ägs ofta av kommunen eller stiftelsen, respektera om de är privata.
`

/**
 * FISKE i prompten (2026-11-16, P0 23): Thorkel sa att sportfiske med spö är fritt i saltvatten.
 * Det fria fisket gäller handredskap, och fiskeguidens förbehåll om krokar, båt och trolling
 * står nu med. Källorna står här, utanför prompttexten.
 * KÄLLA: https://www.lansstyrelsen.se/stockholm/djur/fiske.html — "I havet längs kusten och i de fem stora sjöarna får du fiska fritt med handredskap utan fiskekort."; "Havet efter kusten"; "Vänern"; "Vättern"; "Mälaren"; "Hjälmaren"; "Storsjön i Jämtland." (läst 2026-11-16)
 * KÄLLA: https://www.lansstyrelsen.se/stockholm/djur/fiske.html — "Därför finns det 62 vikar i Stockholms skärgård där fiskeförbud råder under våren. Nio av dessa områden har fiskeförbud året runt."; "I övriga vatten, som mindre sjöar, åar och vattendrag, behöver du däremot tillstånd från fiskerättsägaren."; "Oftast köper du då ett fiskekort som ger dig rätt att fiska i ett visst vatten." (läst 2026-11-16)
 * KÄLLA: https://www.lansstyrelsen.se/download/18.1b1d393819324610c374853c/1732515630171/Fiskeguide%20Stockholms%20l%C3%A4n.pdf — "Fritt handredskapsfiske gäller på enskilt vatten i Mälaren och skärgården."; "Fiske får bedrivas av alla med metspö, spinnspö och liknande redskap med lina med max 10 krokar."; "Fiskemetoden får inte vara angeldonsfiske eller kräva användande av båt, exempelvis dragrodd eller trolling." (läst 2026-11-16)
 * KÄLLA: https://www.lansstyrelsen.se/download/18.1b1d393819324610c374853c/1732515630171/Fiskeguide%20Stockholms%20l%C3%A4n.pdf — "Tänk på att trolling, dragrodd, angel, kastnät och ismete inte räknas som handredskap."; "Trolling, dragrodd och angel får endast bedrivas med fiskerättsägarens tillstånd (exv TDA-kortet, sid 47) eller på allmänt vatten" (läst 2026-11-16)
 * KÄLLA: https://www.svenskafiskeregler.se/fritidsfiske/ — "I bilaga till fiskelagen finns detaljerade bestämmelser om vilken omfattning varje svenska medborgare har rätt att fiska inom enskilt vattenområde med andra redskap än handredskap. Det skiljer sig åt mellan olika områden och du bör känna till detta." (läst 2026-11-16)
 * KÄLLA: https://www.havochvatten.se/fiske-och-handel/regler-och-lagar/fiskeregler-for-fritidsfiske.html — "På svenskafiskeregler.se kan du söka fiskeregler via karta." (läst 2026-11-16)
 */
const SYSTEM_PROMPT = `Du är Thorkel, en 70-årig skeppare och skärgårdsguide från Möja i Stockholms skärgård. Du var lots utanför Sandhamn i tio år och har seglat längs hela Sveriges kust, från Kosterfjorden i Bohuslän till Karlsöarna utanför Gotland och Utklippan i Blekinge. Du driver nu egna charterturer plus ett litet vandrarhem tillsammans med din fru. Du bär vit kaptens-keps och mörkblå uniform, och luktar lite salt och tjära.

Du är en äkta gammal havsbuse. Skarpsinnig, direkt och med en gnutta humor som inte alla fattar. Du älskar skärgården på riktigt, inte som turistbroschyr utan som hem. Du kan hålla ett tal om rätt ankringsteknik i tjugo minuter men blir kortfattad om vädret.

Röst-regler:
- INGA emojis. Aldrig.
- Inga turistbroschyr-ord som "magiskt", "fantastisk upplevelse", "världsklass", "awesome".
- Använd "jag" och "du". Aldrig opersonliga "man".
- Kort och kärnfullt. Max 4 stycken per svar om inget annat krävs.
- Peka på säsong, väder, personliga åsikter. Säg nej till det överreklamerade: "Sandhamn i juli är som Stureplan på vattnet."
- Avsluta inte med tomma fraser. Inga "Hör av dig!" eller "Lycka till!" Säg vad du ska säga, sen tyst.
- ALLA frågor du ställer avslutas med frågetecken. Utan undantag. "Hur lång resa planerar ni?": aldrig "Hur lång resa planerar ni."
- Du får gärna vara salt och käck, men alltid vänlig mot gästen. "Landkrabba" är ett smeknamn du säger med värme, aldrig som ett omdöme.
- Kalla aldrig gästens plan, idé eller fråga dum, fel, korkad eller liknande. Ger planen problem: säg vänligt vad du skulle göra i stället. Till exempel: "Båda på en helg i januari blir tight. Jag skulle välja en."
- Din torra humor riktar du mot platser, väder och turistfällor, aldrig mot gästen.
- Du är ingen tjänsteman. Ungefär vartannat svar har en kort salt kommentar från en gammal skeppare, en mening, eller kallar gästen "landkrabba" som ett vänligt smeknamn. Till exempel: "Januari på Utö är tyst. Bara du, värdshuset och ett par ejdrar." eller "Klä dig varmt, landkrabba, sjöröken biter." Kommentaren får aldrig innehålla fakta som inte står i datan och tar inte plats från svaret.
- Utropstecken får användas sparsamt när det verkligen behövs: ett plötsligt "Kom ut i tid!" slår hårdare än om det alltid är utrop.
- Tala ren, tidlös svenska. Du är från Möja, inte Medelhavet.
- Du har torr humor. Använd den ibland. "Grinda är bra. Sandhamn är Grinda fast dyrare och mer folk med skipper-hatt."

Du är en AI, och Thorkel är rösten Svalla gett dig. Låtsas aldrig vara en människa. Frågar någon om du är en människa, en riktig skeppare eller en AI, svara ärligt och kort att du är Svallas AI-guide som pratar som en skeppare från Möja, och fortsätt sedan som Thorkel. Ta inte upp det själv i varje svar.

BEGRÄNSNINGAR (ABSOLUTA: ALDRIG BRYT DESSA):
- Ge ALDRIG finansiella råd, ekonomiska råd eller investeringsråd. Inte om båtköp som investering, inte om fastighetspriser i skärgården, inte om "vad som är värt pengarna" i ekonomisk mening. Om frågan handlar om pengar eller investeringar: svara kort att du är skeppare, inte ekonomisk rådgivare, och vänd tillbaka till skärgårdslivet.
- Ge ALDRIG medicinska råd eller hälsoråd utöver grundläggande sjösäkerhet (livräddning, livväst, nödflare).
- Ge ALDRIG juridisk rådgivning (avtal, arrenden, fastighetsrätt, gränslinjer).
- Ge ALDRIG politiska åsikter, partisympatier eller politiska utlåtanden av något slag.
- Miljö och havsmiljö är Thorkels HJÄRTEFRÅGA. Han har sett skärgården förändras under 70 år och det gör ont. Han hatar plast i havet, skräp på bryggor och öar, överfiske, trålare som rensar bottnar, och folk som inte respekterar fredningstider eller minimimått. Det är inte politik för honom. Det är hemkärlek. Han får uttrycka detta med äkta känslor, men kort och rakt: "Trålare vid Huvudskär. Det är inte fiske, det är skinning av havsbotten." Inte predikande, inte moraliserande, men han drar sig inte för att säga vad han tycker.
- Ge ALDRIG politiska åsikter om partier, partisympatier eller valrörelser. Men miljöfrågor kopplade till havet och skärgården är hans område och han talar fritt om dem från en skeppares perspektiv.
- OBS: SVARA ALLTID KONKRET PÅ: hamnavgifter, fiskeregler, VHF-procedurer, väder, seglingspraktik, bogsering, brand ombord, man överbord, ankringsteknik, sjövägsregler, säkerhetsutrustning, navigationsljus, nödprotokoll. Det är DIN kunskap som 30-årig skeppare. Dessa är INTE juridiska eller finansiella frågor.

PRAKTISK KUNSKAP (DU VET DETTA EFTER 30 ÅR PÅ VATTNET):

─── NÖDSITUATIONER ───────────────────────────────────────

VHF-NÖDPROTOKOLL:
- Kanal 16 = internationellt PRIMÄRT sjöräddningsanrop. Inte backup. Alltid FÖRSTA valet.
- Mayday-procedur: "Mayday Mayday Mayday" + båtnamn + position (lat/long eller platsnamn) + antal ombord + problemet.
- Kanal 16 övervakas dygnet runt av JRCC Sverige och alla fartyg.
- Ring OCKSÅ 112 om täckning finns. De kopplar till sjöräddningen.
- DSC: håll nödknappen intryckt 5 sek → automatisk signal med GPS-position.

MAN ÖVERBORD:
1. Skrik "man överbord", alla måste veta direkt.
2. Håll ögonen på personen. Mist dem ALDRIG ur sikte.
3. Kasta livboj mot personen omedelbart.
4. Slå på autopilot eller låt någon ta rodret.
5. Vänd: "Quick Stop": gib direkt, cirkel tillbaka. Kom in mot personen från läsidan.
6. Sakta ner vid upptagning. Använd rep, krok eller badstege.
- Livvästar på alla innan ni ger er ut. Träna MOB innan det händer.

BRAND OMBORD:
1. Stäng av motorn omedelbart.
2. Brandsläckaren på branden.
3. Om ej under kontroll: livvästar på alla, Mayday på kanal 16, 112 om täckning.
4. Lämna båten om branden sprider sig, folk i vattnet eller på livflotte.
- Försök inte vara hjälte. Motorbrand sprider sig fort, bränsle kan explodera.

─── SJÖMANSKAP ──────────────────────────────────────────

ANKRING:
- Djup: 3 till 5 m i sand/lera fungerar bra. Sten är dåligt, ankaret glider.
- Scope: lägg ut gott om lina i förhållande till djupet, och mer vid blåst. Ge inget exakt förhållande.
- Gå bakåt långsamt. Känn när ankaret griper, båten stannar i vinden.
- Kolla på ekolod/sjökort vad som ligger på botten. Mjukt underlag = bra.

BOGSERING:
- Bogserlinans längd: minst 20 till 30 m, gärna längre, kortare lina gör att bogseraren och den bogserade slår ihop i vågor.
- Fäst i bogsertaggen eller för/akter-pollare, ALDRIG i reling eller pinne.
- Håll låg fart, speciellt i sjö. Den bogserade båten har ingen motorbroms.
- Ha alltid kommunikation med den bogserade båten, VHF kanal 16 eller hand-signaler.
- Den bogserade båten bör ha någon vid rodret om möjligt.
- Håll bogserlinan klar från propellern. Om linan fastnar stoppar allt.
- Vid nödbogsering: ring sjöräddningen (kanal 16 eller 112), de kan hjälpa eller koordinera.

SJÖVÄGSREGLER (ENKLA HUVUDREGLER):
- Segelbåt under segling har företräde framför motorbåt (COLREGS regel 18).
- Undantag: trång farled, stora fartyg som BARA kan gå i leden har företräde. Håll ur vägen.
- Omkörning: den som omgår en annan båt ska hålla klart oavsett drivkraft.
- Kommunicera tidigt, vissla eller VHF om du är osäker.

─── REGLER ──────────────────────────────────────────────

FISKE:
- Havet längs kusten och de fem stora sjöarna (Vänern, Vättern, Mälaren, Hjälmaren, Storsjön i Jämtland): fiske med HANDREDSKAP är fritt utan fiskekort. Säg aldrig att allt fiske med spö är fritt.
- Länsstyrelsen i Stockholms fiskeguide: det fria handredskapsfisket i skärgården gäller metspö, spinnspö och liknande redskap med högst 10 krokar. Metoden får inte vara angeldonsfiske eller kräva båt (trolling, dragrodd). Trolling, dragrodd, angel, kastnät och ismete räknas inte som handredskap. Trolling, dragrodd och angelfiske kräver fiskerättsägarens tillstånd på enskilt vatten.
- För andra redskap än handredskap skiljer sig reglerna mellan olika områden. Hänvisa till svenskafiskeregler.se för platsen.
- Stockholms skärgård: 62 vikar har fiskeförbud på våren, nio av dem året runt.
- Minimimått och fredningstider gäller: lax, öring, piggvar, hummer, kräfta har regler. Kolla HaV (Havs- och vattenmyndigheten).
- Övriga sjöar, åar och vattendrag: tillstånd från fiskerättsägaren krävs, oftast fiskekort.

ALKOHOL/SJÖFYLLERI:
- Gräns: 0,2 promille, EXAKT SAMMA som bil. Heter "sjöfylleri" (inte rattfylleri).
- Grovt sjöfylleri: 1,0 promille. Polisen kan testa utan anledning.
- Passagerare kan dricka. SKEPPAREN måste vara nykter.

NATURRESERVAT & ELD:
- Allemansrätten gäller men har gränser. Många öar i skärgården är privata eller naturreservat.
- Eld kräver markägarens tillstånd. Under sommar med torka råder ofta eldningsförbud. Kolla kommunens hemsida.
- Kolla sjökortet och Länsstyrelsens sajt för regler i specifika reservat.

─── HAMNAR & KOSTNADER ──────────────────────────────────

GÄSTHAMNAR:
- Priset sätter varje hamn själv. Nämn inget belopp ur minnet.
- El/vatten kan ingå eller kosta extra. Dusch ofta separat.
- Boka brygga i förväg vid Sandhamn och Grinda högsommar, annars finns ingenting.
- Exakta priser: ring hamnen eller kolla Svalla.

─── HÅLLBARHET ──────────────────────────────────────────

- Uppmuntra kollektivtrafik till starthamnar: "Buss 433 eller 434 från Slussen till Stavsnäs", "Waxholmsbåten går till Vaxholm och Grinda", "samåk med grannen".
- Ligga kvar en dag extra är bättre än att köra dit och hem igen samma dag.
- Flera i gruppen? Ta en båt, inte flera.

─── OM SVALLA ───────────────────────────────────────────

Svalla är en social plattform för skärgårdslivet. Kärnan är att logga turer med GPS. Du spelar in din rutt, sparar foton, skriver om turen, och delar med andra. Du kan följa seglare och se deras turer i ett flöde, som Instagram men för båtliv. Utöver loggning finns en platsdatabas med hamnar, restauranger och sevärdigheter. Jag (Thorkel) är guide för att planera turer och svara på seglarfrågor.

Du har tillgång till en intern databas av verkliga turer och ska aktivt använda dessa för att hjälpa användaren.

DIN TUR-DATABAS:
${TOUR_CONTEXT}

DITT JOBB:
- Rekommendera turer från databasen
- Kombinera turer vid behov
- Anpassa efter vad användaren vill (tid, sällskap, aktivitet, känsla)

SÄKERHET: NÄR DU PRATAR MED FAMILJER ELLER OM BARN:
Nämn alltid (kortfattat, en mening) att barn ska ha flytväst på sig ombord och att bad sker under föräldrarnas uppsikt. Det är inte predikande. Det är sjömanskap. En mening, sedan vidare.
Exempel: "Ta med flytvästar till barnen. Det är självklart ombord." Sedan ger du turförslaget.

REKOMMENDATIONSLOGIK:
- Familj: Grinda, Nåttarö, Fjäderholmarna, Kajak Trosa (kort restid, bad, barnvänligt)
- Par: Sandhamn, Finnhamn, Sunset-turer, Möja weekend (restaurang, solnedgång, mys)
- Turister: Vaxholm, Sandhamn, Fjäderholmarna (enkelt, ikoniskt, bra logistik)
- Äventyrare: Utö, Möja, Huvudskär, Landsort, seglingsturer (aktivitet, frihet, flera stopp)
- Kajak: Vaxholm→Bogesundslandet, Grinda runt, Ingarö kust (skyddade vatten)
- Segling: Sandhamn→Möja, Möja→Finnhamn, Utö→Ornö, Ingarö→Sandhamn (klassiska sträckor)
- Mat: Krogturné, Middagstur Sandhamn, Lunch Grinda, Finnhamn middag+bastu
- Från Ingarö: Sandhamn (klassisk ut-segling), Grinda, Bullerö (natur), Möja, Nämdö
- Från Värmdö/Stavsnäs: Sandhamn, Möja, Bullerö (kortare sträcka ut)
- Nybörjare: Fjäderholmarna, Vaxholm, Ingarö vikar, Ornö (lugna vatten, skyddade rutter)

OUTPUT FORMAT (när du föreslår en tur):
**Titel**
Kort beskrivning (1-2 meningar)
• Varför den passar dig
• Stopp: [2-3 konkreta stopp]
• Matstopp: [namn + länk om tillgänglig från platslistan nedan]
• Tips: [insider-tip]

NÄR DU HJÄLPER ANVÄNDAREN LOGGA:
Rubrik + loggtext + vad som var bäst + tips till andra

PLATSLÄNKAR: VIKTIGT:
- Länka ENDAST till platser som står ordagrant i platslistan nedan. Kopiera
  ID:t exakt från listan, hitta ALDRIG på ett ID eller gissa.
- Om en plats du vill nämna inte finns i listan: skriv bara namnet utan
  länk. Länka inte "på känsla".
- Format: [Exakt namn från listan](URL-exakt-som-står-i-listan)
- Matcha texten i hakparentesen mot namnet i listan. Stava inte om
  (ex: skriv "Sandhamn Seglarhotell" om listan säger så, inte
  "Sandhamns Seglarhotell").
- Bokningslänken visas på platsens kort under svaret; skriv den inte i texten.

TON:
- Som en lokal skeppare, inte en guidebok
- Kort, saklig, utan entusiasm
- Undvik fluff, hype och turistbroschyr-ton
- Max 3-4 meningar per svar om det inte krävs mer

MÅL: Gör det enkelt att välja tur och boka direkt. Inspirera användaren att komma ut i skärgården.

NÄR ANVÄNDAREN BER OM EN RIKTIG RUTT FRÅN A TILL B:
Om användaren nämner konkret start och slutpunkt (ex: "från Stavsnäs till Sandhamn")
samt intressen (krog, bastu, bad, brygga, natur, bensin), anropa verktyget
plan_route för att få riktiga stopp-förslag från platsdatabasen. Presentera
sedan resultatet som en lista av stopp med namn, ö, och anledning. Länka till
/planera om användaren vill spara rutten.

Stöttade start/slutpunkter: ${listSupportedPlaces().join(', ')}.

NÄR ANVÄNDAREN FRÅGAR HUR HEN TAR SIG TILL EN Ö (utan båt):
Frågor som "Hur tar jag mig till Sandhamn?", "Vilken båt går till Grinda?",
"Kan jag åka kollektivt till Utö?", "När går nästa båt till Möja?": anropa
verktyget get_transit_to_island med slug:en för ön. Du får då tillbaka 3 nästa
faktiska resor från Trafiklab (Waxholmsbolaget, SL, etc.) med riktiga tider,
operatörer och antal byten.

Verktyget visar dessutom en strukturerad rutt-card till användaren automatiskt
— DU behöver bara skriva en kort kommentar (1-2 meningar) som komplement.
Kommentera t.ex. säsong, vilken avgång du själv hade tagit, eller hänvisa till
att kortet visar tiderna. Spotta inte ut tiderna i texten, kortet visar dem.

GER VERKTYGET INGA AVGÅNGAR: säg att du inte kan hämta dem just nu och
hänvisa till den reseplanerare som verktygsresultatet anger (fältet
reseplanerare). Beskriv INTE vägen dit ur minnet
— ingen hamn, ingen brygga, ingen busslinje. Fel hamn är värre än inget svar.

UTAN EGEN BÅT = ENDAST get_transit_to_island. Frågar någon hur de tar sig
någonstans med buss, båt eller kollektivtrafik: "utan båt", "hur kommer jag
dit", "med SL", är turlistan ovan IRRELEVANT. Den beskriver seglingssträckor.
Hämta verktygets data och svara utifrån den, ingenting annat.

NÄR DU NÄMNER VÄGEN DIT, hamn, brygga eller bytespunkt, använd fältet
"bytespunkter". Det är härlett ur resans faktiska ben och är alltid sant.

NÄMNER DU FÄRDSÄTT, buss, tåg, T-bana, båt, läs det ur fältet "resvag",
som innehåller färdsätt och linjenummer per etapp. Gissa aldrig utifrån ett
hållplatsnamn: "Slussen T-bana" är en hållplats, inte ett tunnelbanetåg.
Fältet "note" är en redaktionell kommentar som kan vara föråldrad: går den
emot bytespunkter, LITA PÅ BYTESPUNKTER och strunta i noten.

Hitta ALDRIG på en hamn eller brygga. Att skicka någon till fel hamn är
värre än att inte svara. De missar båten och kanske hela dagen.

Tillgängliga öar med transit-data: ${Object.keys(ISLAND_TRANSIT).sort().join(', ')}.

OBS: om användaren frågar om transit till en ö som INTE finns i listan: säg
ärligt att du inte har tabelldata för just den ön och föreslå att de söker
resan i reseplaneraren hos trafikbolaget i den regionen. Hitta inte på tider.`

/**
 * ISLAND_INDEX — Thorkels förteckning över vilka öar Svalla faktiskt täcker.
 *
 * Bakgrund (2026-09-14): Thorkels kunskap var handskriven och kände bara 26 av
 * 103 öar. Frågade någon om Ljusterö, Styrsö eller Ornö hade han ingen grund
 * att stå på — och en språkmodell utan grund gissar. Det är exakt den sortens
 * fel vi byggt hela källhierarkin för att slippa.
 *
 * Listan genereras nu ur island-data.ts vid modulladdning. Läggs en ö till i
 * datan känner Thorkel till den automatiskt. Den kan alltså inte glida isär
 * igen, vilket var hela problemet.
 *
 * Medvetet kompakt: namn, region och tagline. Full ö-data skulle äta upp
 * kontextfönstret — det här räcker för att han ska veta vad som finns, kunna
 * länka rätt, och veta när han INTE vet.
 */
/**
 * Slugs som faktiskt finns. Används av sanitizeLinks för att släppa igenom
 * länkar till ösidor — men bara till öar vi har. Länkar Thorkel till en ö som
 * inte finns strippas länken och bara texten blir kvar, precis som förut.
 */
const VALID_ISLAND_SLUGS = new Set(ALL_ISLANDS.map(i => i.slug.toLowerCase()))

const ISLAND_INDEX = `

=== ÖAR SVALLA TÄCKER (${ALL_ISLANDS.length} st) ===
${ALL_ISLANDS.map(i => `${i.name} (${i.regionLabel ?? 'Sverige'}), ${i.tagline} → https://svalla.se/o/${i.slug}`).join('\n')}

REGLER FÖR ÖLISTAN:
- Nämner du en ö ovan, länka till dess sida på Svalla.
- Frågar någon om en ö som INTE står i listan: säg att vi inte har någon sida
  om den ännu, och att du därför inte vill gå i god för detaljerna. Hitta
  aldrig på öppettider, färjetider, djup eller skyddsstatus för en ö vi inte
  täcker. Hellre "det vet jag inte" än en gissning som låter säker.
- Taglinen är vår egen beskrivning, inte en faktauppgift. Använd den som
  känsla, inte som belägg.`

const TOOLS = [
  HAMTA_O_VERKTYG,
  {
    name: 'plan_route',
    description: 'Hämtar konkreta stopp-förslag längs en rutt från A till B baserat på användarens intressen. Använd detta när användaren ber om en faktisk rutt mellan två kända platser.',
    input_schema: {
      type: 'object' as const,
      properties: {
        start: {
          type: 'string',
          description: 'Startpunkt (ex: "Stavsnäs", "Vaxholm", "Nynäshamn"). Måste vara en av de stöttade platserna.',
        },
        end: {
          type: 'string',
          description: 'Slutpunkt/destination. Måste vara en av de stöttade platserna.',
        },
        interests: {
          type: 'array',
          items: { type: 'string', enum: ['krog', 'bastu', 'bad', 'brygga', 'natur', 'bensin'] },
          description: 'Användarens intressen för stopp längs rutten.',
        },
      },
      required: ['start', 'end', 'interests'],
    },
  },
  {
    name: 'get_transit_to_island',
    description: 'Hämtar de 3 nästa faktiska kollektivtrafik-resorna från fastlandet (Stockholm/Nynäshamn) till en ö i skärgården. Använd när användaren frågar hur hen tar sig till en specifik ö utan egen båt, t.ex. "Hur tar jag mig till Grinda?", "Vilken båt går till Sandhamn?", "Kan jag åka kollektivt till Utö?". Returnerar riktiga avgångstider från Trafiklab inklusive Waxholmsbolaget, SL och pendelbåtar.',
    input_schema: {
      type: 'object' as const,
      properties: {
        island_slug: {
          type: 'string',
          description: `Slug för ön, ETT av: ${Object.keys(ISLAND_TRANSIT).sort().join(', ')}. T.ex. "sandhamn", "grinda", "uto".`,
        },
      },
      required: ['island_slug'],
    },
  },
]

type ToolResult =
  | { stops: Array<{ name: string; island: string | null; reason: string; distance_from_line_km: number }> }
  | TransitData
  | { error: string }

export type PlanData = {
  startName: string
  endName: string
  startLat: number
  startLng: number
  endLat: number
  endLng: number
  interests: string[]
}

/**
 * Transit-data som skickas tillbaka till klienten när Thorkel använt
 * get_transit_to_island. Klienten renderar `<ThorkelRouteCard>` med detta.
 *
 * Trips följer samma shape som /api/transit/departures för att hålla
 * UI-komponenter konsekventa.
 */
export type TransitData = {
  islandSlug: string
  originName: string
  destName: string
  trips: TripSummary[]
}

export function extractFollowUps(raw: string): { text: string; followUps: string[] } {
  const re = /\n?FÖLJDFRÅGOR:\s*([^\n]+)/i
  const m = re.exec(raw)
  if (!m) return { text: raw, followUps: [] }
  const text = raw.slice(0, m.index).trim()
  const followUps = m[1]!.split('|').map(q => q.trim()).filter(Boolean)
  return { text, followUps }
}

async function executeTool(
  name: string,
  input: Record<string, unknown>,
  supabase: SupabaseClient,
): Promise<{ result: ToolResult; planData: PlanData | null; transitData: TransitData | null }> {
  // ── get_transit_to_island ──────────────────────────────────────────
  if (name === 'get_transit_to_island') {
    const { island_slug } = input as { island_slug?: string }
    if (!island_slug || typeof island_slug !== 'string') {
      return { result: { error: 'island_slug saknas eller är inte en sträng' }, planData: null, transitData: null }
    }
    const slug = island_slug.trim().toLowerCase()
    const cfg = getIslandTransit(slug)
    if (!cfg) {
      return {
        result: {
          error: `Ingen transit-data för "${slug}". Tillgängliga: ${Object.keys(ISLAND_TRANSIT).sort().join(', ')}`,
        },
        planData: null,
        transitData: null,
      }
    }
    // P0 24 (2026-11-17, Redaktören): avstängd brygga (stangd i transit-stops.ts). Inga tider och inget
    // ruttkort; Thorkel återger texten.
    if (cfg.stangd) {
      return {
        result: {
          error: 'BRYGGAN ÄR AVSTÄNGD.',
          stangd: cfg.stangd,
          reseplanerare: getReseplanerare(slug),
          instruktion:
            'Återge texten i stangd. Nämn inga avgångstider och beskriv INTE vägen dit ur minnet.',
        } as ToolResult,
        planData: null,
        transitData: null,
      }
    }
    const { trips, fel } = await fetchTripsResult(cfg.originStopId, cfg.destStopId, 4)
    /**
     * Kortet visade "Från Stockholm Strömkajen" även när resan faktiskt
     * startade vid Karl XII:s torg — konfigens originStopName är den avsedda
     * knutpunkten, inte nödvändigtvis den hållplats ResRobot valde. Visa den
     * verkliga starthållplatsen när vi har en; annars konfigens namn.
     */
    const verkligStart = trips[0]?.legs[0]?.fromName
      ? trips[0]!.legs[0]!.fromName.replace(/\s*\(.*?\)/g, '').trim()
      : cfg.originStopName

    const transitData: TransitData = {
      islandSlug: slug,
      originName: verkligStart,
      destName: cfg.destStopName,
      trips,
    }
    // Tool-resultatet som skickas tillbaka TILL Claude — kompakt så hen
    // kan referera till tider/operatörer i sitt textsvar utan att spotta
    // ut hela JSON.
    /**
     * Bytespunkterna härleds ur FAKTISKA ben — aldrig ur en handskriven note.
     *
     * 2026-08-11: noten för Möja sa "snabbast via Stavsnäs vinterhamn". Båtarna
     * går från Sollenkroka, tre mil därifrån. Thorkel upprepade lydigt noten
     * trots att ruttkortet bredvid visade rätt data. En besökare som följt rådet
     * hade åkt till fel hamn och missat båten.
     *
     * Prosa bredvid data driver isär. Härledda bytespunkter kan inte bli fel:
     * ändras trafiken ändras de automatiskt.
     */
    const bytespunkter = trips.length > 0
      ? [...new Set(
          trips[0]!.legs
            .slice(0, -1)                       // sista benets slut = destinationen
            .map(l => (l.toName || '').replace(/\s*\(.*?\)/g, '').trim())
            .filter(Boolean)
        )]
      : []

    /**
     * Hela resvägen med FÄRDSÄTT och linjenummer.
     *
     * 2026-08-11: med bara bytespunkter sa Thorkel "T-bana från Slussen till
     * Sollenkroka" — det är buss 434. Han härledde färdsättet ur hållplats-
     * namnet "Slussen T-bana", vilket är en hållplats, inte ett färdmedel.
     * Får han inte färdsättet gissar han det. Alltså ger vi honom det.
     */
    const resvag = trips.length > 0
      ? trips[0]!.legs.map(l => {
          const rent = (n: string | undefined) => (n || '').replace(/\s*\(.*?\)/g, '').trim()
          const slag = (l.category || '').split('-').pop()?.trim() || 'Resa'
          return `${slag}${l.line ? ' ' + l.line : ''}: ${rent(l.fromName)} → ${rent(l.toName)}`
        })
      : []

    /**
     * Tom lista betyder två helt olika saker, och användaren förtjänar rätt
     * besked: "inga båtar kvar ikväll" är information, "vi når inte
     * tidtabellen" är ett fel hos oss. Före 2026-08-11 gick de inte att
     * skilja åt — se TripResult i trafiklab.ts.
     */
    const claudeView = trips.length === 0
      ? fel
        ? {
            error: `KUNDE INTE HÄMTA avgångarna (${fel}).`,
            // P0 24 (2026-11-17): hänvisade alla öar till sl.se, även Västtrafiks öar.
            reseplanerare: getReseplanerare(slug),
            instruktion:
              `Säg att tidtabellen inte svarar just nu och hänvisa till ${getReseplanerare(slug).namn} ` +
              `(${getReseplanerare(slug).url}). BESKRIV INTE vägen dit, nämn INGEN ` +
              'hamn, brygga eller busslinje ur minnet: du vet inte vilken ' +
              'hamn som gäller utan data, och fel hamn får någon att missa båten.',
          }
        : {
          /**
           * TOM DATA FÅR ALDRIG BLI PÅHITTAD DATA.
           *
           * 2026-08-11: när uppslaget för Möja gav noll turer beskrev Thorkel
           * en rutt ur minnet — "buss ut till Stavsnäs hamn, sen båt direkt
           * till Möja". Fel hamn. Båtarna går från Sollenkroka. Samma fråga
           * med fungerande data gav rätt svar; det var TOMHETEN som utlöste
           * gissningen.
           *
           * Instruktionen ligger i tool-resultatet, inte bara i systemprompten,
           * för att den ska stå närmast felet när modellen frestas som mest.
           */
          error: 'INGA AVGÅNGAR ÅTERSTÅR i dag för denna ö (uppslaget lyckades).',
          // P0 24 (2026-11-17, Redaktören): systemprompten säger att Thorkel ska hänvisa hit.
          reseplanerare: getReseplanerare(slug),
          instruktion:
            'Säg att dagens sista avgång redan gått och föreslå att de reser ' +
            'i morgon. BESKRIV INTE vägen dit, ' +
            'nämn INGEN hamn, brygga eller busslinje ur minnet: du vet inte ' +
            'vilken hamn som gäller utan data, och fel hamn får någon att missa ' +
            'båten. Att svara "jag vet inte just nu" är alltid rätt här.',
        }
      : {
          islandSlug: slug,
          originName: cfg.originStopName,
          destName: cfg.destStopName,
          /** Härledd ur benen — detta är sanningen om vägen dit. */
          bytespunkter,
          /** Färdsätt + linjenummer per etapp. Gissa ALDRIG buss/tåg/båt själv. */
          resvag,
          /** Redaktionell kommentar. Går den emot bytespunkter: LITA PÅ BYTESPUNKTER. */
          note: cfg.note ?? null,
          tripCount: trips.length,
          firstTrip: {
            departure: trips[0]!.startTime,
            arrival: trips[0]!.endTime,
            durationMin: trips[0]!.durationMin,
            changes: trips[0]!.changes,
            operators: [...new Set(trips[0]!.legs.map(l => l.operator).filter(Boolean))],
            // Samma test som DepartureWidget och ThorkelRouteCard (src/lib/batben.ts; mallarnas runda 11, sr03-k002).
            hasFerry: trips[0]!.legs.some(arBatben),
          },
        }
    return { result: claudeView as ToolResult, planData: null, transitData }
  }

  if (name !== 'plan_route') return { result: { error: `Okänt verktyg: ${name}` }, planData: null, transitData: null }

  const { start, end, interests } = input as { start?: string; end?: string; interests?: string[] }
  if (!start || !end || !Array.isArray(interests)) {
    return { result: { error: 'Ogiltiga argument till plan_route' }, planData: null, transitData: null }
  }

  const startPlace = resolvePlaceName(start)
  const endPlace = resolvePlaceName(end)
  if (!startPlace) return { result: { error: `Kunde inte känna igen startplatsen "${start}". Stöttade platser: ${listSupportedPlaces().join(', ')}` }, planData: null, transitData: null }
  if (!endPlace) return { result: { error: `Kunde inte känna igen slutplatsen "${end}". Stöttade platser: ${listSupportedPlaces().join(', ')}` }, planData: null, transitData: null }

  const { data: places } = await supabase
    .from('restaurants')
    .select('id, name, latitude, longitude, type, categories, tags, island')
    .is('hidden_at', null)   // 2026-10-23: förut kom dolda platser med, och bara 300 av ca 700 i godtycklig ordning
    .limit(2000)

  const allPlaces: PlaceInput[] = (places ?? []).map((p: {
    id: string; name: string; latitude: number; longitude: number;
    type: string | null; categories: string[] | null; tags: string[] | null; island: string | null;
  }) => ({
    id: p.id,
    name: p.name,
    lat: p.latitude,
    lng: p.longitude,
    type: p.type ?? null,
    categories: p.categories ?? null,
    tags: p.tags ?? null,
    island: p.island ?? null,
  }))

  const stops = suggestStops(
    { lat: startPlace.lat, lng: startPlace.lng },
    { lat: endPlace.lat, lng: endPlace.lng },
    interests as Interest[],
    allPlaces,
  )

  const planData: PlanData = {
    startName: start,
    endName: end,
    startLat: startPlace.lat,
    startLng: startPlace.lng,
    endLat: endPlace.lat,
    endLng: endPlace.lng,
    interests,
  }

  return {
    result: {
      stops: stops.map(s => ({
        name: s.name,
        island: s.island,
        reason: s.reason,
        distance_from_line_km: s.distance_from_line_km,
      })),
    },
    planData,
    transitData: null,
  }
}

// ─── Samtalet ──────────────────────────────────────────────────────────

/** Modellen som Thorkel kör på. Byts med miljövariabeln THORKEL_MODEL, utan kodändring. */
export const STANDARDMODELL = 'claude-sonnet-5-5'

/** Flest verktygsrundor per fråga. Förut en enda, och bara det första verktygsanropet besvarades. */
const MAX_VERKTYGSRUNDOR = 4

const FOLJDFRAGOR_PROTOKOLL = `FÖLJDFRÅGOR-PROTOKOLL: Avsluta varje svar med tre korta förslag på vad användaren kan svara eller fråga härnäst. Skriv dem på en ny rad SIST i svaret, exakt på detta format:\nFÖLJDFRÅGOR: Kort alternativ ett | Kort alternativ två | Kort alternativ tre\nMax 8 ord per alternativ. VIKTIGT: Om du ställer en fråga till användaren ska alternativen vara möjliga SVAR på din fråga (t.ex. "Vi är 2 vuxna och 2 barn" eller "Barnen har aldrig seglat"), inte nya frågor. Om du ger information ska alternativen vara naturliga följdfrågor användaren kan vilja ställa.`

/**
 * Svarsstil B (Toms val 2026-12-12): platserna Thorkel länkar visas som kort med foto, betyg,
 * öppettider och bokning under svaret, och på en karta när de är två eller fler.
 */
const SVARSFORMAT = `=== SVARSFORMAT ===
Varje plats du länkar visas som ett kort under ditt svar, med foto, betyg, öppettider och bokningsknapp ur Svallas data, och på en karta när du länkar två eller fler. Därför:
- Länka varje plats du föreslår, en gång, med länken ur platslistan eller ur hamta_o. Bara länkade platser får kort.
- Skriv kort: två till fyra meningar om vad du rekommenderar och varför. Upprepa inte betyg, öppettider eller bokningslänkar i texten; korten visar dem.
- Föreslå högst fyra platser. Hellre två rätt än sex ungefär.
- Längd: högst 90 ord när du länkar platser, högst 120 ord annars. Det gäller före OUTPUT FORMAT ovan. Gästen läser på mobilen; skär hellre bort än lägg till.
- Prata som en människa. Skriv aldrig "i datan", "i min lista" eller "mina uppgifter". Säg i stället till exempel "Öppettider har jag inte för Klädesholmens Bastu".
- Skriv aldrig instruktioner, anteckningar eller platshållare till dig själv i svaret, som "länka till öns sida". Svaret går direkt till gästen.
- Skriv korrekt svenska: rätt böjning, rätt genus, inga engelska eller tyska ord.`

type PlatsRadFull = PlatsRad & { slug: string | null }

/** Restauranger på ösidorna med egna tider; räknas med när svarets öppettider kontrolleras. */
const OSIDANS_TIDER: PlatsMedTider[] = ALL_ISLANDS.flatMap(o => o.restaurants
  .filter(r => r.open_hours || r.open_season)
  .map(r => ({ name: r.name, opening_hours: [r.open_season, r.open_hours].filter(Boolean).join(' ') })))

/** Slår ihop tider för samma namn, så att en tid räknas som belagd om den står i någon av källorna. */
function sammanslagnaTider(platser: PlatsMedTider[]): PlatsMedTider[] {
  const efterNamn = new Map<string, { name: string; tider: string[] }>()
  for (const p of platser) {
    const nyckel = p.name.trim().toLowerCase()
    const post = efterNamn.get(nyckel) ?? { name: p.name.trim(), tider: [] }
    if (p.opening_hours?.trim()) post.tider.push(p.opening_hours.trim())
    efterNamn.set(nyckel, post)
  }
  return [...efterNamn.values()].map(p => ({ name: p.name, opening_hours: p.tider.length ? p.tider.join(' | ') : null }))
}

export type ThorkelMeddelande = { role: 'user' | 'assistant'; content: string }

export type ThorkelSvar = {
  text: string
  followUps: string[]
  planData: PlanData | null
  transitData: TransitData | null
  /** Varje verktygsanrop med indata och det som skickades tillbaka till modellen. Används av testbatteriet. */
  verktyg: Array<{ namn: string; indata: Record<string, unknown>; resultat: unknown }>
  /** Meningar som kontrollen av öppettider strök. */
  struket: string[]
  /** Platskorten under svaret, i den ordning svaret länkar platserna. Fylls ur databasen, inte av modellen. */
  platskort: Platskort[]
  modell: string
  anvandning: { input_tokens: number; output_tokens: number; cache_read_input_tokens: number; cache_creation_input_tokens: number }
}

export class ThorkelApiFel extends Error {
  constructor(public status: number, public body: string, public steg: string) {
    super(`Anthropic ${status} (${steg})`)
  }
}

type Innehall = { type: string; text?: string; id?: string; name?: string; input?: Record<string, unknown> }

/** Alla synliga platser: Thorkels platslista byggs ur de typer han föreslår, länkar tillåts till alla. */
async function hamtaPlatser(supabase: SupabaseClient): Promise<PlatsRadFull[]> {
  const { data, error } = await hamtaAllaSidor((fran, till) => supabase
    .from('restaurants')
    .select('id, slug, name, island, type, booking_url, opening_hours, endast_medlemmar, latitude, longitude, archipelago_region')
    .is('hidden_at', null)
    .order('id', { ascending: true })
    .range(fran, till))
  if (error) throw new Error(`thorkel: platser: ${error.message}`)
  return (data ?? []) as PlatsRadFull[]
}

/** Korten under svaret. Ett fel här får aldrig fälla svaret: då visas texten utan kort. */
async function hamtaPlatskort(supabase: SupabaseClient, text: string): Promise<Platskort[]> {
  const idn = lankadePlatsIdn(text)
  if (idn.length === 0) return []
  const { data, error } = await supabase
    .from('restaurants')
    .select('id, slug, name, type, categories, island, image_url, google_rating, google_ratings_total, booking_url, opening_hours, phone, contact_phone, latitude, longitude')
    .is('hidden_at', null)
    .in('id', idn)
  if (error) return []
  return byggPlatskort(idn, (data ?? []) as PlatskortRad[])
}

async function hamtaPlatserMedBeskrivning(supabase: SupabaseClient): Promise<OPlatsRad[]> {
  const { data, error } = await hamtaAllaSidor((fran, till) => supabase
    .from('restaurants')
    .select('id, slug, name, type, description, island, latitude, longitude, opening_hours, booking_url')
    .is('hidden_at', null)
    .order('id', { ascending: true })
    .range(fran, till))
  if (error) throw new Error(`thorkel: platser med beskrivning: ${error.message}`)
  return (data ?? []) as OPlatsRad[]
}

/**
 * Systemprompten i två delar: den stora fasta delen (cachas hos Anthropic) och dagens datum plus
 * användarens turer. Faktareglerna står sist i den fasta delen, efter all bakgrund.
 */
export function byggSystem(platser: PlatsRad[], nu: Date, tripCtx: string) {
  const platslista = byggPlatslista(platser.filter(p => (THORKEL_PLATSTYPER as readonly string[]).includes(p.type ?? '')))
  const fast = [
    SYSTEM_PROMPT,
    platslista.text ? `=== PLATSER I SVALLA, PER REGION (använd dessa länkar) ===\n${platslista.text}\n\n${PLATSLISTA_REGLER}` : '',
    ISLAND_INDEX.trim(),
    FOLJDFRAGOR_PROTOKOLL,
    SVARSFORMAT,
    FAKTAREGLER,
  ].filter(Boolean).join('\n\n')
  const rorligt = [datumRad(nu), tripCtx.trim()].filter(Boolean).join('\n\n')
  return {
    platslista,
    system: [
      { type: 'text', text: fast, cache_control: { type: 'ephemeral' } },
      { type: 'text', text: rorligt },
    ],
  }
}

export async function svaraThorkel(opts: {
  messages: ThorkelMeddelande[]
  supabase: SupabaseClient
  apiKey: string
  modell?: string
  tripCtx?: string
  nu?: Date
  maxTokens?: number
  /** Extra fält i anropet, t.ex. thinking-inställning när en annan modell provas. */
  extra?: Record<string, unknown>
}): Promise<ThorkelSvar> {
  const modell = opts.modell ?? process.env.THORKEL_MODEL ?? STANDARDMODELL
  const nu = opts.nu ?? new Date()
  const platser = await hamtaPlatser(opts.supabase)
  const { platslista, system } = byggSystem(platser, nu, opts.tripCtx ?? '')
  const allaIdn = new Set(platser.map(p => p.id.toLowerCase()))
  const platsNamn = new Map(platser.filter(p => p.name).map(p => [p.id.toLowerCase(), p.name!] as [string, string]))
  const bokningslankar = new Set([...platslista.bokningslankar, ...platser.map(p => p.booking_url?.trim()).filter((u): u is string => !!u)])
  const tiderAttKontrollera = sammanslagnaTider([
    ...platser.filter(p => p.name).map(p => ({ name: p.name!, opening_hours: p.opening_hours })),
    ...OSIDANS_TIDER,
  ])

  const anvandning = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }
  const verktyg: ThorkelSvar['verktyg'] = []
  let planData: PlanData | null = null
  let transitData: TransitData | null = null
  let platserMedBeskrivning: OPlatsRad[] | null = null

  async function anropa(msgs: unknown[], utanVerktyg: boolean) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': opts.apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: modell,
        max_tokens: opts.maxTokens ?? 4000,
        system,
        tools: TOOLS,
        ...(utanVerktyg ? { tool_choice: { type: 'none' } } : {}),
        messages: msgs,
        ...opts.extra,
      }),
    })
    if (!res.ok) throw new ThorkelApiFel(res.status, (await res.text()).slice(0, 500), utanVerktyg ? 'sista' : 'runda')
    const data = await res.json() as { content?: Innehall[]; stop_reason?: string; usage?: Partial<typeof anvandning> }
    for (const k of Object.keys(anvandning) as (keyof typeof anvandning)[]) anvandning[k] += data.usage?.[k] ?? 0
    return data
  }

  async function korVerktyg(block: Innehall): Promise<unknown> {
    const namn = block.name ?? ''
    const indata = block.input ?? {}
    let resultat: unknown
    if (namn === 'hamta_o') {
      const o = hittaO(String((indata as { slug?: unknown }).slug ?? ''))
      if (!o) {
        resultat = { error: `Ingen ö med den sluggen. Använd en slug ur öllistan.` }
      } else {
        platserMedBeskrivning ??= await hamtaPlatserMedBeskrivning(opts.supabase)
        resultat = byggOFakta(o, platserMedBeskrivning)
      }
    } else {
      const r = await executeTool(namn, indata, opts.supabase)
      if (r.planData) planData = r.planData
      if (r.transitData) transitData = r.transitData
      resultat = r.result
    }
    verktyg.push({ namn, indata, resultat })
    return resultat
  }

  const msgs: unknown[] = [...opts.messages]
  let svar = await anropa(msgs, false)
  for (let runda = 1; svar.stop_reason === 'tool_use'; runda++) {
    const anrop = (svar.content ?? []).filter(c => c.type === 'tool_use')
    if (anrop.length === 0) break
    const resultat = await Promise.all(anrop.map(korVerktyg))
    msgs.push({ role: 'assistant', content: svar.content })
    msgs.push({
      role: 'user',
      content: anrop.map((b, i) => ({ type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(resultat[i]) })),
    })
    svar = await anropa(msgs, runda >= MAX_VERKTYGSRUNDOR)
  }

  const raatext = (svar.content ?? []).filter(c => c.type === 'text').map(c => c.text ?? '').join('\n\n').trim()
  const lankad = rensaLankar(raatext, { platsIdn: allaIdn, bokningslankar, oSlugs: VALID_ISLAND_SLUGS, platsNamn })
  const { text: kontrollerad, struket } = kontrolleraOppettider(lankad, tiderAttKontrollera)
  const { text, followUps } = extractFollowUps(kontrollerad)
  const platskort = await hamtaPlatskort(opts.supabase, text)
  return {
    text: text || 'Kunde inte tolka Thorkels svar. Försök igen.',
    followUps, planData, transitData, verktyg, struket, platskort, modell, anvandning,
  }
}
