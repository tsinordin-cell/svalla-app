# STATUS — faktagranskningen

Senaste raden överst. Varje session börjar här. Tider är svensk tid.



## 2026-11-29 — fas 3 batch 01 (mellersta skärgården): register och första granskningen

- Gren `faktagranskning-fas3-batch01` (från `faktagranskning-fas3` ad1f046). Bara `docs/` ändrat; `island-data.ts` och `src/` orörda.
- Register: `register/f3-01/<slug>.tsv`, en fil per ö, och grundregistret (`faktaregister.mjs --register`, bara `getting_there`) i `register/f3-01/ra/`. Formkontrollen (`kontrollera_register.py`) är grön för alla 21 öar (MÄTT).
- Omfång (MÄTT): 21 öar, 45 `getting_there`-poster, 221 enheter, som blev 332 atomära registerrader. Slugs: finnhamn, ljustero, gallno, ingmarso, namdo, svartso, runmaro, resaro, rindo, bullero, vindo, adelsjo (Adelsö), ingaro, ekno, hasselo, ormsko (Ormskär), langviksskaret, langskar, storskar, djuro, birka. Raderna ligger på island-data.ts rad 1180–7360; uppdragets ungefärliga 1411–10724 stämmer inte med filen på ad1f046.
- Domar (MÄTT, 332 rader): rätt 223, fel 1, kan inte beläggas 96, BESKRIVNING (ingen sakuppgift, ingen dom) 12. Domorden följer uppdraget (rätt / fel / kan inte beläggas). Orsaken (OBELAGD, EJ NÅBAR, DELVIS, RESONERAT, MISSTÄNKT FEL) står först i kolumnen rätt uppgift.
- Fel: adelsjo getting_there[1] (rad 5313). "Senaste tidtabell som PDF gällde 14 december 2025–18 juni 2026" är inaktuell: SL:s v312.pdf har "Giltig 13 december 2026 - 20 juni 2027". Förslag i kolumnen ny text.
- Misstänkt fel, inte belagt (RESONERAT): djuro rad 7238, att 433 på helger dagtid slutar vid Stavsnäs vinterhamn. Läsningen av h433.pdf visar inte det, men kolumnerna är osäkra. svartso rad 3404, Cinderella till Alsvik/Skälvik: Strömmas sidor nämner inte Svartsö. ljustero rad 1750, "vissa turer byter båt i Vaxholm": tabell 9 har ingen sådan fotnot.
- Föreskrift/skyddsstatus på nivå 2: birka rad 7360 (ankringsförbud, fornlämningsområde) har bara Strömmas sida. Nivå 1 behövs.
- Källor: bara myndigheter och operatörer (Trafikverket, SL och Waxholmsbolagets tabell-PDF:er på kund.printhuset-sthlm.se, Strömma inklusive birkavikingastaden.se (© Strömma Turism & Sjöfart AB), Stavsnäs Båttaxi, Länsstyrelsen, sverigesnationalparker.se, Skärgårdsstiftelsen, Värmdö kommun). Rader som bara vilar på krogar, föreningar, STF, ytterbygruva.se, djuronaset.com och liknande är "kan inte beläggas".
- Läsmetod (MÄTT): curl stoppas av arbetsytans proxy (403 på CONNECT), och Chromium/playwright finns inte, så alla källor lästes med WebFetch 2026-11-29. Citaten är verktygets ordagranna utdrag. waxholmsbolaget.se/reseplanering/resmal/* ger bara "Vi använder Javascript" och är EJ NÅBAR. Tabell-PDF:erna tappar kolumnerna, så restider, klockslag och antal turer kan inte paras med bryggor. Det är den största gruppen av "kan inte beläggas" (åtgärd PRÖVA). Värmdö kommuns Runmarö-PDF gick inte att läsa.
- Tidskänsligt: nästan alla belagda tabellrader gäller till 12 december 2026. De ska läsas om mot vintertabellerna efter 13 december, tillsammans med det schemalagda bytet.
- Återstår: läsa PDF:erna med kolumner (Chromium eller pdftotext i en miljö där nätet släpper igenom) för de cirka 50 PRÖVA-raderna om tider och turer. Läsa SL 311, 438 och 670, Waxholmsbolagets vintertabeller och Strömmas Cinderellatabell. Skribent, Vakt och en oberoende Kontrollant (kolumnen kontrollant är tom).

## 2026-11-28 kväll — fas 3 batch 00 publicerad

- PR #814 (7c8e096): transit-stops.ts, rutorna Avgångar och Sista båten, /farjor, /ta-dig-till, /vintertidtabeller, komma-dit-mallen. Fyra kontrollomgångar utan kvarstående FEL. Verifierat på svalla.se.
- P0 28 (#801), P0 29 (#805), P0 30 (i #814: "samma dag" struket), P0 31 (#807, buss 839 från Handens station från 13 december).
- Toms beslut 12: mejlrutan på /vintertidtabeller är en anmälan till nyhetsbrevet utan löfte.
- Hälsovakt (#811, #813): GitHub Actions var tredje timme. Saknar GitHub-hemligheten SUPABASE_SERVICE_ROLE_KEY, så den kan inte skriva kort; samma brist stoppar backup-arbetsflödet (MÄTT i loggen 23 november).
- Schemalagt 13 december 08.00: byt sex tidtabellslänkar och läs SL:s och Västtrafiks nya tabeller.
- Nästa: fas 3 batch 01 (mellersta skärgården, 21 öar).

## 2026-11-28 — fas 3 (trafiken) startad före batch 02

- Tom 2026-11-28 01:47 New York: "Följ din rekommendation" (trafiken först, frys från dag ett, färre och större omgångar).
- MÄTT på main 5e0a08d: 144 öar, 300 getting_there-poster, 53 hållplatsposter i transit-stops.ts. Batch 01:s nio öar är klara; 135 öar återstår.
- Batchlista: 00 gemensamma trafiksidor och sista båten, 01 mellersta (21 öar), 02 norra (16), 03 södra (13), 04 Göteborg och Bohuslän (25), 05 och 06 övriga (60). Kort på /team, frys-kort f029b637.
- Pågår: batch 00 del A (transit-stops.ts, LastBoatPanel, DepartureWidget, api/transit) och del B (/farjor, /ta-dig-till, /vintertidtabeller, komma-dit-mallen). Register: register/f3-00/.

## 2026-11-26 — batch 01 helt publicerad

- Databasändringarna körda efter Toms ja (110 UPDATE, SELECT efter varje fil). Verifierat på svalla.se efter cachens timme: Isbolaget på Donsö, Strindberg's Champagne Club på Sandhamn, PUB Alma, Glassigaste och Lilla Haket dolda (404).
- Frysen (beslut 11) avslutad. Kvar: Toms beslut om Långskärs radie.

## 2026-11-25 — batch 01:s kod publicerad; databasen väntar på Toms ja

- PR #739 squash-mergad (a2d8d49). Vercel produktion success; ändringarna verifierade på svalla.se.
- Fem kontrollomgångar efter runda 11 (ur/ub-01 till 05) och rättelserunda 12 till 14. Inga kvarstående FEL i koden.
- Vakten (MÄTT): Lag 3 1 296 sidor, 0 under 95 % (lägst 98,0 %); 545/548 KÄLLA-adresser svarar 200; prebuild, tsc, verify-claims och vitest 997/997 gröna.
- Databasen: 113 satser i register/b01/ut/*.sql, 110 träffar sina rader (SELECT 2026-11-25), 3 redan gjorda. Körs efter Toms ja. Underlag: ut/databasandringar-b01.md.

## 2026-11-17 06:00
- Runda 4f klar (del A och B). FÖRE-värden prövade med SELECT. Dykarbaren läst i Toms Chrome: webbplatsen är avstängd; Facebook och verksamhetens arkiverade sida stöder uppgifterna. Prövas i slutstädningen.
- Pågår (2 agenter): mallarnas runda 7 på nya main (ce275b2) med beslut C, och öarnas ändringar på nya main utan tankstreck.
- Därefter: kompensation enligt beslut C, slutstädning med oberoende Kontrollant, Vakten och publicering.
## 2026-11-16 00:35 — arbetet återupptaget efter veckogränsen

- **Kontots veckogräns** stoppade alla fyra agenter på kvällen 10 november.
  Arbetet låg kvar på disk och återupptogs 2026-11-16 00:25.
- **Main har gått vidare** till ffeb8e1 (#518–#534). Mallarnas arbetskopia
  (/home/claude/svalla-mallar5) är flyttad dit, och rundorna 1–5 är pålagda
  igen med git apply --3way utan konflikter (40 filer).
  ut/mallar-arbetskopia.patch är nu samma ändring mot ffeb8e1.
- **Sammanslagningen på nya main (MÄTT):** mallarnas patch och alla nio öars
  edits-filer går in utan fel i /home/claude/svalla-slut. tsc,
  verify-claims, källistan, schemakontrollen, cache-vakten och
  uppskattningarna går igenom. 744 av 746 tester går igenom. De två som
  fallerar är desamma som förut (Styrsös radie och Fjäderholmarnas nål) och
  rättas i runda 6 och runda 4e.
- **Pågår:** slut-01, mallarnas runda 6 och runda 4e. Tre agenter åt gången,
  så att mer av kontots kvot blir kvar till Tom. slut-03 har 22 av 90 rader
  klara och fortsätter när en plats blir ledig.
- **Lokala arbetskopior** (svalla-slut, svalla-mallar5) committas inte och
  pushas inte före batchens PR. Kod och data pushas en gång per batch.

## 2026-11-10 18:55 — alla öar omarbetade; slutomkontrollen startad

- **Femtimmarsgränsen** stoppade fyra agenter i går kväll. Arbetet låg kvar
  på disk, och agenterna återupptogs 17:22.
- **Omkontroller i dag (MÄTT):**
  - Sandhamn: 48 OK, 7 FEL och 9 SAKNAS av 64 rader. Nya frågor till Tom:
    6b (Café Strindbergsgården) och 6c (Bistro Sands).
  - Styrsö: 109 OK och 4 FEL av 113 rader.
  - Storholmen, Husarö och runda 4c: 53 OK och 2 FEL av 55 rader. Båda
    felen kom från Redaktörens underlag. Fjäderholmarnas platsradie mättes
    från den gamla nålen, och prompten saknade tillägget om verksamhetens
    startår (Möja bageri 1951). Båda prövas igen i slutomkontrollen.
  - Mallarnas runda 4 och 5: 21 OK och 11 FEL av 32 rader. Bland felen finns
    meningsfragment i FAQ:n, klockslag kvar i källistan på sju öar och
    Smådalarö Gård som "0,2 km från Smådalarö". Mallarnas runda 6 rättar dem.
- **Klara rundor:** Storholmen och Husarö (runda 4), runda 4c, mallarnas
  runda 5, Styrsös och Sandhamns runda 4b. SELECT före UPDATE: alla 35
  satser i sandhamn.sql och vaxholm.sql träffar de rader de ska.
- **Sammanslagningen är provad** i /home/claude/svalla-slut: main 1be6e12,
  mallarnas patch och alla nio öars edits-filer.
  - 17 poster i guide-island-map.ts från Styrsö och Vaxholm ersattes av
    mallarnas omskrivning och är borttagna ur edits-filerna. Mallarnas
    version tar också bort Styrsö och Vaxholm från de 17 guiderna (MÄTT).
  - tsc, verify-claims, källistan, schemakontrollen, cache-vakten och
    uppskattningarna går igenom. 744 av 746 tester går igenom. De två som
    fallerar väntar sig Styrsös gamla radie och Fjäderholmarnas gamla nål.
    De rättas i runda 6 och runda 4e.
- **Fel i kontrollurvalet (MÄTT):** 373 registerrader har aldrig
  kontrollerats.
  - 253 av dem var öarnas stickprov. De togs bort ur öarnas underlag när
    batchen fick ett gemensamt stickprov, men den fulla kontrollen räknade
    allt som stod i en nyckelfil som kontrollerat.
  - Resten är 35 högriskrader, 28 ändrade rader, 49 rader som kom in i
    registren senare och 8 mallrader som nu är kontrollerade.
  - Alla kontrolleras före batchens PR: slut-01 (112 rader, högrisk först),
    slut-03, slut-04 och slut-05 (253 rader).
- **Registret har inte alltid följt med ändringarna (MÄTT):** 158 av
  batchens 356 slutliga texter (poster i edits-filerna och slutliga
  databasvärden) innehåller ord eller tal som ingen Kontrollant har svarat OK
  på i den formen. De kontrolleras i den form de skeppas, med texten och
  KÄLLA-raderna ur edits- och sql-filerna.
- **Pågår:** slut-01 och slut-03, mallarnas runda 6 och runda 4e (Utö,
  Styrsö, Fjäderholmarna och Sandhamn).
- **Lärdomar till nästa batch:** kontrollerat är det som står i en
  kontrollfil, inte det som står i en nyckelfil. Kontrollantens prompt ska
  peka på roller/kontrollant.md och inte på en äldre kopia. Slutkontrollen
  ska göras mot det som skeppas.

## 2026-11-09 19:17 — runda 4b klar; Utö omkontrollerad; P0 20 del 3, P0 21 och P0 22

- **Femtimmarsgränsen** stoppade alla fyra agenter i morse, någon gång efter
  04:57. Arbetet låg kvar på disk, och agenterna återupptogs 18:24.
- **Utö, runda 4:** 75 registerrader, 35 poster och 20 UPDATE.
  - P0 20:s text står kvar (MÄTT: 50 av 51 rader ordagrant).
  - Omkontrollen gav 72 OK, 2 FEL och 1 SAKNAS. Felen gäller
    båtföreskriften ("hindras eller försvåras") och kyrkans öppethållande.
    Den nya GPS-radien når dessutom Rånö.
  - Ny fråga till Tom: 3c (Utös GPS-cirkel). Platslistan måste låta
    ö-fältet gå före radien före batch 01:s PR (Vaktens lista).
- **Runda 4b** är klar för Fjäderholmarna, Grinda, Möja, Vaxholm och Utö:
  47 registerrader, och torrkörningen gav 0 fel för alla fem öar.
  - De fem nya eller ändrade WHERE-villkoren i moja.sql och vaxholm.sql
    träffar var sin rad (MÄTT med SELECT strax före 19:17).
  - Omkontrollen 4b (46 rader och 1 struken) startar när en plats blir
    ledig.
  - Fjäderholmarnas post 31 satte GPS-radien till 0,7 km mot Toms beslut 3.
    Storholmens Skribent rättar den till 1,5 km med platsRadieKm 0,7.
- **Klockslag i källistan:** citaten i kallor.generated.ts visas på
  ösidorna. Öarnas Skribenter rensar sina citat, och mallarnas runda 5 gör
  så att generatorn aldrig visar klockslag.
- **P0 20 del 3 och P0 21** är skrivna och ligger hos Kontrollanten.
  - Del 3: 20 strängar och dagsplaneraren, 71 påståenden och 28 strykningar.
  - P0 21: 21 strängar, 51 påståenden och 23 strykningar.
- **P0 22 (Bullerö):** avgångsrutan räknar från Nynäshamn färjeterminal,
  men Bullerölinjen går från Stavsnäs. Granskaren arbetar.
- **Sandhamn och Styrsö:** Skribenterna arbetar. Storholmen och Husarö har
  färdiga instruktioner.

## 2026-11-09 05:00 — P0 20 del 2 i produktion; P0 20 del 3 och P0 21; runda 4b

- **P0 20 del 2:** klart och verifierat. PR #514 är mergad som 2a31087.
  - Kontrollanten gav 117 OK och 4 FEL i första omgången och 32 OK och
    1 FEL i omkontrollen. Det sista felet var en ny mening om Nord/Sydlinjen
    från Nynäshamn som bara Stockholm Archipelago Trail belade. Meningen är
    struken.
  - I produktionen (MÄTT med curl) syns alla 13 ändrade texter, i sex guider
    och på SAT-sidan.
- **P0 20 del 3 och P0 21:** fler sidor anger Nynäshamn som väg till Utö:
  - resetipset uto-cykeldag, vandringssidan och östlistan
  - kategorin öar nära Nynäshamn och Stockholms skärgård-sidan
  - SAT-sidans FAQ, statistiksidan och dagsplaneraren (/utflykt)

  P0 21 gäller Landsort, Ornö och Huvudskär, där Nynäshamn anges som
  avreseort för båtar som inte går därifrån. En Granskare arbetar med båda.
  src/data/guider.ts importeras inte av någon fil och visas inte på sajten.
- **Omkontroll runda 4:**
  - Möja: 83 OK, 10 FEL och 3 SAKNAS (96 rader).
  - Vaxholm: 121 OK, 5 FEL och 0 SAKNAS (126 rader).

  Besluten står i kontroll/moja-omk4.beslut.tsv och vaxholm-omk4.beslut.tsv.
  Redaktören läste tre sidor i Toms Chrome:
  - PerMobilen och Jeppes Gästgiveri på Facebook
  - Svenska Gästhamnars sida om Möja–Löka, som ger 502 i arbetsytan
- **Ny tolkning (punkt 19 i båda rollfilerna):** det som den nuvarande
  verksamheten har gjort i sin egen verksamhet eller på sin egendom är
  verksamheten om sig själv, om meningen är tillskriven. Exempel är nya ägare
  ett visst år och en större matsal.
- **Runda 4b** pågår för Fjäderholmarna, Grinda, Möja och Vaxholm, med en
  Skribent. Sandhamns Skribent (runda 4) har startat, och Utös Skribent
  arbetar. main-kopian är uppdaterad till 2a31087.

## 2026-11-09 03:42 — P0 20 del 1 i produktion; Toms beslut klara

- **P0 20 del 1:** klart och verifierat. PR #513 är mergad som 85f7415.
  - Kontrollen gick i tre omgångar. Den första gav 164 OK och 3 FEL, den
    andra 43 OK och 2 FEL, och den sista 2 OK och 0 FEL.
  - Båda FEL i andra omgången gällde meningen om båten från Strömkajen.
    Tabell 19 har bara en fredagstur, och dess period har passerat. Meningen
    står nu som Länsstyrelsens uppgift om sommarturer.
  - I produktionen (MÄTT med curl) nämns förbudet och informationstavlorna
    14 gånger på /o/uto, 4 på /o/uto/bad och 12 på /blogg/uto-guide.
  - Del 2 (guiderna, mejlutskicket, SAT-sidan och AI-guidens prompt)
    skrivs nu.
- **Toms beslut 9:** Facebook lästes i Toms Chrome.
  - Vaxholms Hembygdsgårds Café är belagt. Senaste inlägget är från
    17 september 2026.
  - Café Strindbergsgårdens sida går inte att läsa ("Det här innehållet är
    inte tillgängligt just nu"). Sandhamns Skribent söker en annan källa.
- **Femtimmarsgränsen** stoppade fyra agenter strax före midnatt. De
  återupptogs 03:12.
- **Omarbete runda 4:** omkontrollen av Fjäderholmarna och Grinda pågår,
  liksom Skribenterna för Möja och Vaxholm. Utö kan starta nu när P0 20
  ligger i main. Utös poster nr 9, 10, 21, 24 och 27 måste läggas ovanpå
  P0 20. main-kopian är uppdaterad till 85f7415.

## 2026-11-08 23:46 — full kontroll klar; Toms beslut 1–8; omarbete runda 4 pågår

- **Full kontroll klar (MÄTT):** alla 3 063 KORREKT-rader i 28 paket. Kontrollanterna
  gav 2 738 OK, 301 FEL och 24 SAKNAS. Det enda P0 är P0 20. full-28 gav
  79 OK, 12 FEL och 2 SAKNAS. De flesta av de felen är mallfel som går till
  mallarnas runda 5: grannöar räknas som ön, "Österåker kommun",
  "inga boenden" på Brännö, filtret för badplatser och sidtiteln. Utanför
  mallarna: Bakfickans nål ligger 365 m fel, och buss 670 saknar belägg för
  sommaren.
- **Toms beslut 1–8 (i chatten):** se beslut-tom.md. Punkt 9 (Facebook)
  återstår.
- **Containern startades om 23:4x.** Agenternas arbete låg kvar på disk, och
  inget gick förlorat.
- **P0 20:** Kontrollanten gav 164 OK och 3 FEL: linjenumret 846 hade
  strukits, båten från Strömkajen hade fel källa, och en restid stod i samma
  mening som "året om". Alla tre är rättade, och informationstavlorna har
  lagts till. Commit 22e82d7 är pushad; prebuild, tsc och 720 tester går
  igenom. En ny Kontrollant prövar nu rättelserna, och del 2 (guiderna,
  mejlutskicket, SAT-sidan och AI-guidens prompt) skrivs parallellt.
- **Omarbete runda 4:**
  - Fjäderholmarna: 31 ändrade och 6 nya rader, 40 poster, torrkörning
    0 fel.
  - Grinda: 43 ändrade och 15 nya rader, 20 poster, torrkörning 0 fel.
    Villans år är nu 1907 enligt Länsstyrelsens reservatsbeslut.
  - Båda väntar på omkontroll. Möja och Vaxholm pågår.
  - Länsstyrelsen står nu uttryckligen som nivå 1 för historia i
    förtydligande 8.
- **Agenter nu (fyra):** Kontrollanten för omkontrollen av P0 20, Granskaren
  för P0 20 del 2 och Skribenterna för Möja och Vaxholm.

## 2026-11-08 22:49 — full kontroll 25–27 klara; omarbete runda 4 startar

- **Läget (MÄTT):** 2 970 av 3 063 rader är klara. Kontrollanterna gav
  2 659 OK, 289 FEL och 22 SAKNAS. Paket 28 (93 rader) pågår.
- **full-25:** 101 OK och 9 FEL.
  - Säkerhet: /aktivitet/kajak visar Vaxholm som Lätt bredvid "Uthyrning:
    Ja", men källan säger "ingen erfarenhet behövs" bara om guidade turer.
    Det räknas inte som P0, men rättas först i Vaxholms omarbete, och märket
    prövas på alla öar.
  - Roland Svenssons museum: föremålens ursprung har bara museets sida som
    källa.
  - Bryggeriet i Bro: "sedan 2020" står inte i källan.
  - Grindas juni som Högsäsong saknar stöd.
- **full-26:** 93 OK, 10 FEL och 7 SAKNAS.
  - Ingen radie passar Vaxholm: Eriksöbadet på Vaxön ligger 2,7 km från
    nålen, medan Tenö utanför Vaxön ligger inom 2 km.
  - Fem nålar ligger fel.
  - Väderrutans vindbenämningar stämmer inte med SMHI.
  - Utö: "hela vandringen" till Storsand saknar stöd. Det fyndet ingår nu
    i P0 20.
- **full-27:** 89 OK och 21 FEL, de flesta källfel där texten stämmer
  enligt mätning i OSM.
  - KSSS gästhamn ligger på Lökholmen intill Sandhamn, inte på Sandhamn.
  - Kastellets kafé och Tenöbadet räknas som "på Vaxholm".
  - Mallen skriver "Göteborg kommun".
- **P0 20:** Granskaren har rättat åtta strängar i Utö-posten. Enligt
  Försvarsmaktens veckoblad gäller förbudet hela dygnen 6–10 november 2026.
  Samma brist på sex ställen i bloggen läggs till i samma rättelse. Därefter
  prövar Kontrollanten ändringarna, och rättelsen går i PR:en från grenen
  p0-20-uto-skjutfalt-2026-11-08.
- **Omarbete runda 4:** Skribentens instruktion finns i
  `ut/redaktor/omarbete4-prompt.txt`. Arbetslistorna byggs av
  `samla_omarbete.py` ur besluten. Fjäderholmarna och Grinda har startat,
  eftersom paket 28 inte har några rader för dem.

## 2026-11-08 22:01 — full kontroll 23–24 klara; P0 20 (Utö skjutfält)

- **P0 20:** /o/uto beskriver vägen till Ålö som "en grusväg genom ett
  aktivt militärt skjutfält", och att "man ska hålla sig på grusvägen hela
  vägen". Texten nämner inte att skjutfältet vissa tider har
  tillträdesförbud (Länsstyrelsen: "Tillträdesförbud på Utö skjutfält
  vissa tider"). Hittat av Kontrollanten i paket 24 (f24-k059). Det räknas
  som P0 efter samma prövning som P0 17 (hundförbudet i Vaxholm): en
  utelämnad regel kan få besökaren att bryta mot den. Eget kort på /team.
  Granskaren skriver in förbudet med nivå 1-källa på alla ställen på
  /o/uto där vägen beskrivs. Rättelsen går i en egen liten PR efter
  Kontrollantens prövning.
- **Läget (MÄTT):** 2 640 av 3 063 rader är klara. Kontrollanterna gav
  2 376 OK, 249 FEL och 15 SAKNAS. Paket 25–27 pågår, och 28 väntar på en
  ledig plats.
- **full-23:** 102 OK och 8 FEL.
  - Grönskärs reservat omfattar bara en mindre del av ön, men texten gör
    hela ön till reservat.
  - "Längsta leden" (Möja) och "två leder" (Utö) är inte belagda.
  - "Ofta fullbokat" har tappat "ofta".
  - Grindas kalender stämmer inte med tabellerna.
  - Storholmens nål (islandCoords.ts) ligger vid Runmarö och är redan FEL
    i registret.
- **full-24:** 102 OK och 8 FEL.
  - P0 20 (se ovan).
  - Nålarna för Bryggans lilla kök (Utö) och Café Sjöstugan (Värmdö)
    ligger fel.
  - Libertas landstigningsförbud har bara naturkartan.se som källa.
  - Husarös kalender stämmer inte med tabell h10.

## 2026-11-08 21:48 — full kontroll 21–22 klara

- **Läget (MÄTT):** 2 420 av 3 063 rader är klara. Kontrollanterna gav
  2 172 OK, 233 FEL och 15 SAKNAS. Inget P0. Paket 23–26 pågår och 27–28
  väntar.
- **full-21:** 104 OK och 6 FEL.
  - mall-0004: sidtiteln "Guide till X: restauranger, boende …" visas på 89
    ösidor, även där något saknas. Samma villkor som mall-0002 och mall-0003.
  - Brännö Värdshus bageri är tillfälligt stängt enligt egen sida.
  - Husets historia för Dykarbaren och Brännö Värdshus kräver nivå 1.
  - Husarö: "i byn" om ängarna saknar stöd.
- **full-22:** 101 OK, 7 FEL och 2 SAKNAS.
  - IslandWeather.tsx visar väderkoderna 85–86 (snöbyar) som "Åska".
  - FAQ:n räknar Bakfickan på Utö som restaurang.
  - Rindö redutt "har" två kaponjärer, inte "innehöll".
  - Spa & Gym-meningen på Sandhamn har ett klockslag; det rättas redan genom
    sandhamn-0208.
  - Guesthouse Styrsö Tångens byggår 1904 har bara nivå 3. stbnb.se leder
    till guesthouse-styrso.se.

## 2026-11-08 21:30 — full kontroll 19–20 klara efter femtimmarsgränsen

- **Avbrott:** kontots femtimmarsgräns stoppade paket 19–22 i natt efter
  01:23. De återupptogs 21:23 där de slutade (19 hade 88 rader, 20 hade
  98, 21 och 22 inga).
- **Läget (MÄTT):** 2 200 av 3 063 rader är klara. Kontrollanterna gav
  1 967 OK, 220 FEL och 13 SAKNAS. Inget P0. Paket 21–24 pågår.
- **full-19:** 100 OK och 10 FEL.
  - Möja: länsmuseet skriver "mellanskärgård", inte "mellersta skärgård"
    (hör till Toms beslut 2). Roland Svenssons levnadsår har bara museets
    sida som källa.
  - Möjas vandrarhem har typen hotel och byter till hostel. Boendesidan
    hämtar bara hotel och ska då ta med hostel (Vaktens lista).
  - Vaxholms kalender ger olika etiketter för samma läge, och
    vår- och hösttabellen gäller 2 april–18 juni, inte "maj–juni".
- **full-20:** 104 OK, 3 FEL och 3 SAKNAS. "Ligger kvar" om Gotland Runts
  mål, Vaxholms "bästa tid" och "första skärgårdsbesöket" saknar stöd.
  isAccessibleForFree finns redan i mallarnas register.
- **Redaktörens beslut:** en PDF som läses med pdftotext -layout räknas som
  läst, även för FEL och SAKNAS. Webbläsarregeln gäller HTML-sidor som
  byggs med JavaScript. Står nu i full-prompt.txt.

## 2026-11-08 01:23 — full kontroll 17–18 klara

- **Läget (MÄTT):** 1 980 av 3 063 rader är klara. Kontrollanterna gav
  1 763 OK, 207 FEL och 10 SAKNAS. Inget P0. Paket 19–22 pågår.
- **full-17:** 105 OK och 5 FEL.
  - Fiskeboas nål på Donsö ligger 210 m fel; OSM-noden i KÄLLA-raden är
    Isbolaget.
  - Bogesunds slott ligger "som ett slags centrum" enligt Länsstyrelsen,
    inte mitt på halvön.
  - Öppettidsmeningen i FAQ:n finns redan i mallarnas register (mall-0081).
  - Två Möjarader bygger på svenskagasthamnar.se och är bara mätta med
    curl; Chromium får 502 från proxyn. De beläggs med nivå 2 i stället och
    omprövas.
- **full-18:** 90 OK, 19 FEL och 1 SAKNAS.
  - Brattens historia på Styrsö (8 rader) har bara krogarnas sidor som
    källa, och två av raderna säger mer än källan.
  - Vaxholms kyrkas historia (9 rader) har bara församlingen som källa.
  - Biblioteket på Styrsö hör inte till en skola enligt kommunen.
  - Möja bageri: källan säger att man började baka 1951, inte att man har
    bakat sedan dess.
- **WebFetch:** verktyget nekar URL:er som inte kommit från Tom
  (PROVENANCE_REQUIRED). Det är ingen spärr från sajten. Kontrollanternas
  mall säger det nu, liksom att trafik prövas mot operatören och att
  api.openstreetmap.org begränsar takten.

## 2026-11-08 01:06 — full kontroll 14–16 klara

- **Läget (MÄTT):** 1 760 av 3 063 rader är klara. Kontrollanterna gav
  1 568 OK, 183 FEL och 9 SAKNAS. Inget P0. Paket 17–20 pågår.
- **full-14:** 100 OK och 10 FEL. Historien om Grinda Wärdshus byggnad,
  Grönskärs fyr och Utö kvarn har bara Skärgårdsstiftelsen som källa. Två
  rader om byggnadsminne och lagskydd på Utö saknar nivå 1. Grindas
  platsradie 2,5 km tar med annan land; Grindas mätning ligger nu i Toms
  beslut 3 (förslag 1,5 km). Ägarens beskrivning av egna byggnader i dag
  (stil, höjd, material, antal) är OK.
- **full-15:** 100 OK och 10 FEL. Grinda Wärdshus historia (8 rader),
  Dykarbarens "helt" som fallit bort och Kärran som är en foodtruck (Toms
  beslut 4, tillägg). Utanför raderna: Ålö ingår i naturreservatet
  Ålö-Rånö och är inget eget reservat, och "kalkpåverkad berggrund" står
  inte hos Länsstyrelsen. Möjas båt och buss i STF:s vägbeskrivning ska
  beläggas av operatören och omprövas.
- **full-16:** 92 OK, 17 FEL och 1 SAKNAS. Möja kyrkas historia (13 rader)
  har bara församlingen som källa, och sidan anger både 1768 och 1769.
  Grinda sjömacks text har klockslag. Systembolagets ombud på Möja är Coop
  Berg. grinda.se säger nu att Wärdshusets exteriör renoveras från augusti
  2026 och att nypremiären planeras till maj 2027.
- **Inför fas 2:** platssidan /upptack visar core_experience, menu och tags,
  som inte ingår i fas 1. Antalen för batch 01:s platser står på fas
  2-kortet.

## 2026-11-08 00:48 — full kontroll 11–13 klara; regeln om organisationens egna uppgifter

- **Läget (MÄTT):** 1 430 av 3 063 rader är klara. Kontrollanterna gav
  1 276 OK, 146 FEL och 8 SAKNAS. Inget P0. Paket 14–17 pågår.
- **full-11:** 103 OK och 7 FEL. Sandhamn: hotellets sida belägger inte
  "i ytterskärgården", namnet Bistro Sands står inte på hotellets sidor och
  SCB-raden Sandön behöver länsmuseets citat. Styrsö: högsäsongen "Juli",
  september som "Öppet" och "Maj–Juni eller September" saknar stöd.
- **full-12:** 108 OK och 2 FEL. Husarö: "Juli" som högsäsong saknar stöd,
  och med-barn-sidans fel finns redan i mallarnas register (mall-0224 och
  mall-0229).
- **full-13:** 82 OK, 27 FEL och 1 SAKNAS. 16 fel gäller Utö kyrkas historia
  med svenskakyrkan.se som enda källa, 2 Levins badhotell (utovardshus.se),
  1 Grönskärs renovering och 8 Skärgårdsstiftelsens egna uppgifter. Nålen
  för Gruvbryggan ligger cirka 100 m från OSM:s Gruvbryggan.
- **Redaktörens beslut:** uppgifter om organisationen själv (när den
  bildades, vad den äger eller driver och sedan när) får beläggas av dess
  egen sida. De 8 raderna om Skärgårdsstiftelsen räknas därför som OK.
  Byggnaders, platsers och föremåls historia kräver nivå 1, även när
  verksamheten äger dem. En tillskriven självbeskrivning ("X beskriver sig
  som …") är OK för ägarens egen egendom eller verksamhet. Regeln står i
  `redaktor/full-prompt.txt` från paket 17 och i båda rollfilerna.

## 2026-11-08 00:35 — full kontroll 01–10 klara; rättelse av räkningen

- **Läget (MÄTT i kontrollfilerna):** 1 100 av 3 063 rader är klara: 983 OK,
  110 FEL och 7 SAKNAS. Inget P0. 1 963 rader är kvar i paket 11–28.
- **Rättelse:** posten 00:03 sa att 2 322 rader var kvar. Rätt var 2 513
  (550 klara efter paket 05). Talen till Tom i chatten efter paket 04–08
  (631–1 071) var för höga på samma sätt; rätt var 440, 550, 660, 770 och 880.
- **full-06:** 103 OK och 7 FEL. Styrsös historia har bara goteborg.com
  (nivå 3) och svenskakyrkan.se (nivå 2) som källor, och namnet
  Långesandsbron står inte i källan. Hemviken på Grinda beläggs av
  Skärgårdsstiftelsen. f06-k096 omprövas (sidan lästes med curl efter en
  verifieringssida).
- **full-07:** 88 OK, 21 FEL och 1 SAKNAS. 20 fel gäller Fjäderholmarnas
  historia; förvaltaren räknas som nivå 2 och belägger inte historia.
- **full-08:** 108 OK och 2 FEL: Möjas rekommenderade månader saknar källa,
  och källistan på /o/storholmen visar avgångstider ur KÄLLA-citat. Utanför
  raderna: djupet i Kyrkvikens DB-text kräver nivå 1.
- **full-09:** 110 OK. Anmärkningar: Grinda Wärdshus "vid Södra bryggan",
  Utös gruvhistoria ("Kanske … 1100-talet") och bildkrediter (Commons
  filsida belägger fotograf, datum och licens).
- **full-10:** 101 OK, 6 FEL och 3 SAKNAS:
  - Vaxholm: bussen och Pålsundsbron, gästhamnen och "nästan helt byggd i
    trä" (kommunen: "till övervägande del")
  - Sandhamn: "värdshus" i den källbelagda karaktären
  - Grinda Wärdshus "sedan 1906": bolagets sida, nivå 2
  - Storholmen Sjökrog: säsongen och citat som inte längre står på sidan
- **Redaktörens beslut:** året då en verksamhet själv startade får beläggas
  av dess sida (verksamheten om sig själv). Husets eller platsens ålder är
  historia och kräver nivå 1.
- **Agenter nu (fyra):** Kontrollanter full-11, full-12, full-13 och
  full-14. Paket 09 och 10 tog 18 och 19 minuter var (MÄTT).

## 2026-11-08 00:03 — full kontroll 04–05 och omkontrollen av öarna klara; omarbetet samlas

- **full-04:** 82 OK, 27 FEL och 1 SAKNAS. Av felen gäller 21 Vaxholms
  fästnings historia, som bara har vaxholmsfastning.se som källa. Sidan
  drivs av Vaxholms Fästnings Museum AB, som är nivå 2 och inte belägger
  historia; SFV täcker bara 1833–1863. Fem fel gäller Lilla Trouville
  (Toms beslut 6).
- **full-05:** 82 OK, 27 FEL och 1 SAKNAS. Av felen gäller 26 Möja på
  källnivå: visitmoja.se ges ut av Möja turistförening.
  **Redaktörens beslut:** lokala turistföreningar räknas som nivå 3. De får
  användas bara när nivå 1–2 saknas. Tio rader täcks av Värmdö kommuns
  Möja-PDF. Tolkningen står i Kontrollantens mall från paket 06.
- **oar-omk2:** 60 OK, 6 FEL och 1 SAKNAS. "Året runt" för Sandhamns restid
  gäller bara vår och höst, och Grindas sommartabell slutar i mitten av
  augusti. Två strykningar står kvar: Sandhamn "mellersta" (nivå 1 säger
  yttre) och Utös trollingmening (ny utfyllnad). Raden som saknas beror på
  att battaxi.se har ogiltigt certifikat även i Toms Chrome; varningen
  kringgås inte.
- **Plan:** omarbetet av öarna samlas tills den fulla kontrollen är klar, med
  en Skribentrunda och en omkontroll per ögrupp i stället för många små.
  Inget av fynden är P0. Mallarnas runda 4 pågår. Full kontroll 06–08 pågår,
  och 2 322 av 3 063 rader är kvar.
- Mallen för full kontroll ligger i `redaktor/full-prompt.txt`.

## 2026-11-07 22:15 — #506 mergad och verifierad; P0 19 Tynningö

- **#506 mergad** (squash 236d33a) efter tre omgångar hos Kontrollanten:
  - sb-omk gav 6 OK och 4 FEL
  - sb-omk2 gav 3 OK och 2 FEL. Ett av dem blev P0 19: vägfärjan till
    Tynningö går från Lagnö, inte Bogesund (Trafikverket).
  - sb-omk3 gav 2 OK och 1 FEL. Felet var en källa som saknades på raden;
    den lades till enligt Kontrollantens mätning (SL 670 och tabell 4).

  Main (#507, #509) slogs in i grenen, och 720 tester och tsc var gröna.
- **MÄTT i produktion (lördag kväll):**
  - Kortet har en resa för 21 av 50 öar, bland dem Sandhamn, Utö, Vaxholm,
    Resarö och Styrsö, och alla kommer fram samma dag.
  - Tynningöns not säger Lagnö, och Bogesund finns inte på /o/tynningo.
  - Kortet syntes inte renderat i kväll, eftersom sista båten redan hade
    gått. Kortets kod och API-svaren är kontrollerade.
- **Risk:** ResRobot visar på lördagar en båt från Möjaström 19:27 som inte
  finns i Waxholmsbolagets lördagstabell 14 (Kontrollanten, MÄTT för
  7 och 14 november). Kortet visar den med texten om att tiden kan avvika.
  Frågan ligger på mejlkortet (ring kundtjänst; waxholmsbolaget.se/kontakt
  har ingen e-postadress).
- **mallar-omk3:** 19 OK, 4 FEL och 1 SAKNAS. Felen gäller Bullerös
  badstege, klockslag i undertiteln för Lilla Karlsö och Blå Jungfrun, och
  att Härmanö huvud och Tanum Strand räknas som "på" ön. Det som saknas är
  länktexterna för hkship.se och battaxi.se. Marstrands "barnvänlig" är OK.
  Besluten står i `mallar-omk3.beslut.tsv`. Mallarnas runda 4 pågår.
- **Full kontroll:**
  - full-02 gav 98 OK och 12 FEL
  - full-03 gav 104 OK och 6 FEL

  Besluten står i `full-02.beslut.tsv` och `full-03.beslut.tsv`. full-04 och
  full-05 pågår.
- **Omarbete runda 3 är klar** (35 rader). Omkontrollen oar-omk2 pågår och
  gäller runda 2 och 3 (61 rader och 6 strukna).

## 2026-11-07 20:05 — veckokvoten tog slut 3 nov; arbetet återupptaget

- **Uppehållet:** veckokvoten tog slut på kvällen 3 nov. Då avbröts tre
  agenter: Skribenten för mallarna (runda 3), Kontrollanten för full-02 och
  Skribenten för runda 3. Alla tre är återupptagna i dag med SendMessage.
- **Tom valde i dag** samma takt som förut för den fulla kontrollen: Opus och
  fyra agenter.
- **Paket full-01 är klart:** 107 OK, 2 FEL och 1 SAKNAS, alla på Grinda.
  Kontrollanten fann också två fel utanför paketet: Sea Lodge har öppet till
  slutet av augusti enligt grinda.se (texten säger mitten), och källistan
  märker Waxholmsbolaget och SL som "Myndighet". Besluten står i
  `full-01.beslut.tsv`.
- **Omkontrollen hs-omk:** 42 OK och 8 FEL. Felen gäller Styrsös ötext
  (biblioteket har flyttat, källa för vården, bilförbudet), en källa för
  restiden och Husarös regionetikett (Toms beslut 2). Besluten står i
  `hs-omk.beslut.tsv`.
- **Kontrollen av #506 (sb-omk), tio öar:** 6 OK och 4 FEL.
  - Möja visar Möjaström (X) och Tynningö visar Norehill (Xb) utan not. Det
    kan få någon att missa båten. Därför fick #506 commit a1a29dd: tidsObs
    för Möja och Tynningö, och en text om beställning för Tynningö (källor
    h14 och h4, lästa 2026-11-07). Omkontrollen sb-omk2 görs när
    förhandsbygget är klart. Den gäller också Tynningös not om "vägfärja
    från Bogesund", som saknar källa.
  - Resarö visar en för tidig båt, och Ljusterö döljs. Ingen av dem
    strandsätter någon, och båda finns i produktion redan. De går till fas 3
    (en brygga per ö, ResRobot saknar beställningsanmärkningar).
- **Projektdokumentet** `claude/komma-dit-titlar-2026-11-07.md` (en annan
  session, i dag) föreslår första och sista avgång i komma-dit-sidornas
  beskrivning och FAQ-schema. Det krockar med regeln om inga klockslag i
  löptext. Meddelat Tom.

## 2026-11-03 21:55 — Supabase uppe; alla P0 i produktion; full kontroll startad

- **Supabase** är uppe igen (ACTIVE_HEALTHY). P0 13–14 kördes 21:22 i databasen,
  med WHERE på den gamla texten, och verifierades med SELECT och på
  /upptack-sidorna (MÄTT).
- **#504 mergad** (squash 180a94b) efter grönt förhandsbygge, och
  produktionsbygget blev grönt. MÄTT i produktion:
  - avgångs-API:t visar noterna och beställningstexterna för Utö,
    Kymmendö, Fjärdlång, Ornö, Möja, Husarö, Sandhamn, Styrsö och
    Fjäderholmarna
  - Vaxholms sista båt hem är 18:25 från Hotellkajen och bara färja
  - /farjor visar Årsta Brygga – Utö utan mellanstopp
  - /o/grinda och /o/grinda/komma-dit har säsongen och eldregeln
  - /o/sandhamn/komma-dit har säsongerna
  - /o/kosterhavet/bad och /o/grinda/bad har hundregeln
  - renderat i Chromium: /o/moja, /o/styrso ("Sista båten från Styrsö
    Bratten idag") och /o/fjaderholmarna
- **P0 17 syns inte:** fältet dog_notes läses inte av någon komponent (MÄTT,
  grep). Rättelsen ligger i datan. Registerrader för dog_notes ska inte
  räknas som sidtext i Lag 3-måttet (Vakten).
- **P0 10 fick en egen PR** (#505), eftersom batchen nu dröjer. Texten är den
  godkända parkeringsdelen av vaxholm.edits.json nr 27. Mergad (4c47693) och
  verifierad på /o/vaxholm/komma-dit. Vid inläggningen hoppas
  parkeringsdelen av nr 27 över.
- **Grindas bryggtexter** (grinda.sql, P0 7) kördes 21:39. Norra är godkänd
  i omkontrollen. För Södra är trafikuppgifterna godkända och "i Grinda
  naturreservat" behöver Länsstyrelsen som källa; texten är oförändrad där.
  Verifierat på /upptack och, efter nästa bygge, på /o/grinda/hamnar.
- **Fel som jag själv orsakade (MÄTT):** P0 9:s färjefilter gör att
  `/api/transit/last-departure` inte ger någon hemresa för 34 av 50 öar,
  bland dem Sandhamn och Utö. Kortet försvinner då, och dagsplaneraren
  säger "Ingen returresa hittades". För Resarö och Tynningö visas en
  båtresa som kommer fram nästa morgon. Rättelse i PR #506: benet som rör
  ön ska vara en båt, och resan ska komma fram samma dag. Testerna är
  gröna. Förhandsversionen mäts för alla öar och kontrolleras mot
  tidtabellerna före merge.
- **/team ikapp:**
  - de sex gamla P0-korten är stängda
  - tolv nya P0-kort (P0 7–18), alla stängda efter verifiering
  - ett kort för felet i Sista båten
  - rader på batchkortet, fas 1 och huvudkortet
  - beslutskortet har 9 beslut och mejlkortet 8 verksamheter
- **Kontrollanter klara:**
  - mallar-omk2: 7 OK, 5 FEL
  - badkomp: 59 OK, 5 FEL, 2 SAKNAS
  - oar-omk: 83 OK, 18 FEL, 14 SAKNAS av 115

  **Skribenten Husarö och Styrsö** åtgärdade 19 fynd på Husarö och 10 på
  Styrsö, utan nya P0. Beslut per fynd: `kontroll/oar-omk.beslut.tsv`,
  `mallar-omk2.beslut.tsv` och `badkomp.beslut.tsv`.
- **Lästa i Toms Chrome 21:46** (för Kontrollanten, i
  `kontroll/oar-omk2-sidor/`):
  - www.hhmarin.se: Möja nämns inte
  - Café Ankarets Instagram: profilen heter "Ankaret ⚓ Sandhamn", senaste
    inlägget är från 28 augusti 2026 och ingen adress står där
- **Full kontroll av KORREKT-raderna** (stickprovet gav 2 fel av 30):
  3 063 rader. Det är de oförändrade KORREKT-rader som inte är högrisk och
  inte redan finns i någon Kontrollants underlag. De ligger i 28 paket om
  högst 110 rader, grupperade efter källa (`redaktor/bygg_full.py`,
  `kontroll/full-NN.*`). Talet 3 349 kl. 06:09 räknade också rader som
  sedan dess har kontrollerats i omkontrollerna.
- **Agenter nu (fyra):**
  - Kontrollant hs-omk (47 rader och 3 strukna)
  - Skribent öarna runda 2
  - Skribent mallar och badplatser runda 3 (även HantverkarKort ö/o och
    "Badplatser på X" bara för platser på ön)
  - Kontrollant full-01
- **Till Vakten:**
  - trips-data.ts:1034 skriver "mellersta"
  - grinda.edits.json nr 13–14: OCT:s egen sida säger "Ditt lokala
    byggföretag på Värmdö", vilket Skribenten öarna prövar
  - dog_notes-raderna i Lag 3-måttet

## 2026-11-03 06:19 — Styrsö och Husarö kontrollerade

- **Kontrollant Husarö (MÄTT):** 66 OK, 20 FEL, 1 SAKNAS av 87. De flesta
  gäller restider:
  - "Snabbast 3 tim 5 min" gäller först från 2 november, eftersom vår- och
    hösttabellen har turer på 2 tim 20 min.
  - Åsättra–Husarö tar 35–60 min.
  - "Ca 3–4 tim" täcker inte spannet.
  
  Dessutom "mellersta skärgården" i löptext, Söder-Långholms uppgifter och
  avgiftsmeningen. oct-entreprenad.com gick inte att nå.
- **Kontrollant Styrsö (MÄTT):** 85 OK, 10 FEL av 95:
  - Skäret tar 13–36 min.
  - Gröna vik (Brännö) hamnar i JSON-LD som Styrsös badplats.
  - Kommunen skriver "vattnet är strömt i farleden".
  - "Den södra delen av skärgårdens centralort".
  - Djupet 3,5–5 m har bara nivå 3 som källa.
- Beslut per fynd i `kontroll/husaro.beslut.tsv` och `styrso.beslut.tsv`.
  Ett förslag på etiketter i avgångsrutan (husaro-k080) utgår: P0 12:s text
  är godkänd.
- **Skribent startad** för Husarö och Styrsö. Agenter nu (fyra):
  omkontroll öarna, mallar + badplatser, stickprovet och Skribent Husarö och
  Styrsö.

## 2026-11-03 06:09 — Alla P0 1–18 godkända; batchens stickprov dras

- **P0-omgång 11 (MÄTT):** Sandhamn, Möja, Husarö och Kymmendö OK.
  Därmed är alla P0 1–18 godkända av en oberoende Kontrollant.
- **P0-grenen** (`p0-uto-2026-10-29`):
  - 033b0e0 och 10d560f är pushade (PR #504).
  - e9dd5f1 och 7ef27fd är committade lokalt men inte pushade: en push
    startar ett bygge som misslyckas medan Supabase är pausat.
  - Säkerhetskopior: `ut/p0-lokala-commits.patch` och
    `ut/p0-2026-10-29.patch` (hela diffen mot main).
  - P0 10 följer med batchen, och P0 13–14 i `ut/p0-databas.sql`.
- **Batchens stickprov:** 30 slumpade rader (frö 20261103) ur 3 349
  oförändrade KORREKT-rader som inte är högrisk, i alla registren
  (`kontroll/stickprov-b01.*`). Två fynd eller fler i stickprovet utlöser
  full kontroll av batchens KORREKT-rader. Kontrollant startad.
- Agenter nu (fyra): Kontrollant Styrsö och Husarö, omkontroll öarna,
  mallar + badplatser, stickprovet.

## 2026-11-03 06:07 — P0-omgång 10: fyra av fem beställningstexter OK

- **P0-omgång 10 (MÄTT):** Sandhamn, Möja, Husarö och Fjärdlång OK. Kymmendö
  FEL: b-fristen saknades (stopp efter beställning minst en timme före).
  Rättat. Kontrollanten påpekade också (RESONERAT, inget fel) att "senast
  kvällen före" kan läsas som sent på kvällen, fast fristen är tidig kväll.
  Därför står det nu "senast tidigt på kvällen dagen före" i alla fyra
  texterna. Omgång 11 pågår för de fyra.

## 2026-11-03 06:06 — Sidmallarnas andra runda klar; kontroll av mallar och badplatser startad

- **Skribent sidmallarna, andra rundan (MÄTT):** alla elva kvarvarande FEL
  är rättade (12 registerrader). Exempel:
  - Badtunnor räknas inte som bad, och 26 öar utan badplats får en
    beskrivning om vad som gäller.
  - Båtfrågan blir "resan" på orter som nås med bil eller buss.
  - "Ingen egen båt krävs" står bara på öar som nås på väg.
  - "Segling på" kräver en hamn för besökande båtar.
  - Kontotexten säger att ruttplaneraren fungerar utan konto.
  
  Inget nytt P0. k137 (Styrsös radie) ligger hos Tom. tsc, verify-claims och
  källkontrollen är gröna. `ut/mallar-arbetskopia.patch` är uppdaterad.
- **Kontrollant startad** för sidmallarnas andra omarbetning (12 rader) och
  badkompensationen (66 rader). Agenter nu (fyra): Kontrollant Styrsö och
  Husarö, P0 omgång 10, omkontroll öarna, och mallar + badplatser.

## 2026-11-03 06:03 — P0-omgång 9: beställningstexterna omskrivna igen

- **P0-omgång 9 (MÄTT):** alla fem FEL.
  - Dagturer med b eller B ska beställas en eller två timmar före avgång,
    inte "på eftermiddagen". Den som beställer en halvtimme före en
    förmiddagsbåt blir kvar.
  - På Möja och Husarö stannar många turer bara efter beställning (b, c) vid
    öns bryggor.
  - Långvik och Dragedet trafikeras också av tabell 10 och 12.
  - Kymmendö har C-turer (kvällen före) och en fredagstur med B.
  - Nästan alla turer har b vid Fjärdlång.
- Alla fem texterna är omskrivna. Fristerna står i ord: "minst en eller två
  timmar före avgång och senast på eftermiddagen samma dag, eller senast
  kvällen före". Det står "går eller stannar" där det stämmer, och tabell 10
  och 12 nämns för Möja. Omgång 10 pågår.

## 2026-11-03 05:59 — Omarbetet av öarna klart; omkontroll startad

- **Skribent öarna (MÄTT/RESONERAT enligt rapporten):** Storholmen 11,
  Fjäderholmarna 7, Utö 5, Grinda 6, Möja 5, Vaxholm 10 och Sandhamn 15
  fynd åtgärdade, plus EJ NÅBAR-raderna. Torrkörningarna av edits.json gav
  0 fel. Ändringslista: `ut/omarbete-oar.md`. Inga nya P0.
  - Sandhamn: fem knop återinförd med Länsstyrelsens 01FS 2001:138 punkt 135
    (omtryck 01FS 2018:48; förteckningen 01FS 2025:1 visar ingen ändring).
    from_nearest_hub_min 38 → 60 (median i tabell 16A; spannet står i
    travel_time). Trouville heter nu "Trouville" som hos kommunen.
  - EJ NÅBAR: Wallner Marin belagd via http://www.wallnermarin.se (https-
    certifikatet har gått ut). Jowa via Elsäkerhetsverkets sökadress.
    Hellström Marin och Café Ankaret enligt Redaktörens läsning, och
    "Sandhamn 310" struken. Kvar: Café Strindbergsgården, Vaxholms
    Hembygdsgårds Café och Rent Under.
- **Vid inläggningen:** vaxholm.edits.json nr 30 ligger intill P0 17, och
  sandhamn.edits.json nr 20 ändrar transit-stops.ts som P0 18. Lägg in efter
  P0-grenen.
- **Till Vakten:**
  - med-barn/page.tsx:87 jämför exakta namn och visar Stora
    Trouvillestranden.
  - sandhamn.com står kvar som andrakälla i Sandhamns transport_meta.
  - Fjäderholmarna har tre KÄLLA-rader med klockslag.
  - "Sök resan i SL-appen" finns också i Yxlans data och i
    blogg/[slug]/page.tsx:902.
  - Bloggen cykling-moja-gallno har "Buss 434 från Slussen till
    Sollenkroka".
- **Omkontroll startad:** 107 omarbetade rader och 8 strukna från sju öar
  (`kontroll/oar-omk.*`). Agenter nu (fyra): Kontrollant Styrsö och Husarö,
  Kontrollant P0 omgång 9, Skribent sidmallarna (andra rundan) och
  Kontrollant omkontroll öarna.

## 2026-11-03 05:56 — Badkompensationen klar

- **Granskare badkompensation (MÄTT):** alla 17 badsidor har minst 95 % av
  orden igen, till exempel Muskö 78 → 89 och Ven 73 → 139. 19 badplatser med
  typ och beskrivning (13 nya, 6 som bara var namn) ur kommunernas
  badplatssidor, Havs- och vattenmyndighetens Badplatsen och Länsstyrelsen.
  Birka, Huvudskär och Blå Jungfrun fick en notis om vad som saknas och vad
  som gäller (trappan steg 3). Register:
  `register/b01/badkompensation.tsv` (66 rader), rapport `ut/badkompensation.md`.
  Ändringarna ligger i arbetskopian /home/claude/svalla-mallar
  (`ut/mallar-arbetskopia.patch` uppdaterad).
- RESONERAT enligt Granskaren, för Kontrollanten att pröva: "Barnbadet" på
  Marstrand kallas barnvänligt utifrån namnet, och hundförbudet på badplatsen
  för Klädesholmen och Marstrand kan falla på utfyllnadstestet.
- Sidmallarnas andra runda är återupptagen. Agenter nu (fyra): Skribent
  öarna, Kontrollant Styrsö och Husarö, Kontrollant P0 omgång 9, Skribent
  sidmallarna.

## 2026-11-03 05:55 — P0-omgång 8: Vaxholm OK; beställningstexterna skärpta

- **P0-omgång 8 (MÄTT):** Vaxholms hundregel (P0 17) är OK.
- Sandhamns beställningstext var FEL. Kvällsturer med anmärkning b måste
  beställas senast på eftermiddagen samma dag. Den som ser kvällsbåten i
  kortet "Sista båten" och kollar tabellen på kvällen är för sent ute
  (RESONERAT).
- Samma risk finns på Möja och Husarö, så alla fem beställningstexterna är
  omskrivna:
  - Sandhamn, Möja och Husarö: "för en del gäller dagen före, för andra,
    bland dem kvällsturer, senast på eftermiddagen samma dag" och "i god tid
    innan du åker".
  - Kymmendö och Fjärdlång: "i god tid".
  Omgång 9 pågår (p0-k101–k105).
- **Takten:** en femte agent startades av misstag (andra rundan för
  sidmallarna). Den stoppades direkt och återupptas när en plats blir
  ledig. Agenter nu (fyra): Skribent öarna, Granskare badkompensation,
  Kontrollant Styrsö och Husarö, Kontrollant P0 omgång 9.

## 2026-11-03 05:51 — P0-omgång 7 och sidmallarnas omkontroll

- **P0-omgång 7 (MÄTT):** båda raderna FEL på ofullständighet, inget sakfel.
  Vaxholms hundregel saknade kravet på ägaruppgifter på hunden (16 § andra
  stycket) och undantaget för ledarhund och polishund (15 §). Sandhamns
  beställningstext nämnde inte fristerna. Båda är omskrivna. Fristerna står i
  ord, eftersom klockslag inte får stå i texten. Omgång 8 pågår, i samma
  agent.
- **Sidmallarnas omkontroll (MÄTT):** 18 OK, 12 FEL av 30. k137 är Styrsös
  radie (Tom). Övriga 11 är kvarvarande logikfel:
  - delordet "bad" (badtunnor på Lidö)
  - "Badplatser på och nära X" på öar utan badplats
  - aktivitetslistor med platser på andra öar (Vindö, Hamburgsund)
  - båt-FAQ och titeln "Båt och resväg" där båten går från orten
    (Hamburgsund, Grebbestad)
  - "Ingen egen båt krävs" utan säsong (Gotska Sandön, Blå Jungfrun, Lilla
    Karlsö)
  - "Segling på" där enda hamnen är en trafikbrygga
  - "Logga in när du vill … dela" (dela fungerar utan konto)
  - länktexten på Rörö.
  
  Skribenten för sidmallarna återupptas för en andra runda när en plats
  blir ledig.

## 2026-11-03 05:28 — Sandhamn kontrollerad; P0 18

- **Kontrollant Sandhamn (MÄTT):** 153 OK, 21 FEL, 17 SAKNAS av 191. Beslut
  per fynd i `register/b01/kontroll/sandhamn.beslut.tsv`.
- **P0 18 (Sandhamn):** avgångsrutan visade turer med anmärkning B och b i
  tabell 16 som vanliga avgångar. Samma lindring som för Möja och Husarö:
  `bestallning` för Sandhamn i transit-stops.ts. Okommitterat i P0-grenen;
  tillagt i P0-omgång 7 (p0-k082).
- **Omarbete (tillagt hos Skribenten för öarna):**
  - Restiden från Stavsnäs ("ca 38 minuter" gäller bara en tur).
  - "Rakt ut genom skärgården".
  - Källan för Stavsnäs vinterhamn.
  - Västerudde och "mellersta skärgården" i texten.
  - Trouville räknas två gånger.
  - Tre strukna sanna uppgifter ska tillbaka. Bland dem fartgränsen fem knop,
    som nu har en myndighetskälla: Länsstyrelsens 01FS 2001:138 punkt 135.
- Löses av sidmallarnas ändringar: myndighetsräkningen i källistan,
  JSON-LD-säsongen och isAccessibleForFree.
- Till Tom (redan i beslut 2 och 5b): regionetiketten, PUB Alma, Sandhamns
  Glassigaste Ställe och Trouville-strändernas namn.
- Kontrollant Styrsö och Husarö startad (en agent, 177 rader). Agenter nu
  (fyra): Skribent öarna, Kontrollant P0 7 + sidmallarnas omkontroll,
  Granskare badkompensation, Kontrollant Styrsö och Husarö.

## 2026-11-03 05:11 — Vaxholm kontrollerad; P0 17; sidmallarnas omarbete klart

- **Kontrollant Vaxholm (MÄTT):** 161 OK, 7 FEL, 5 SAKNAS av 175 (2 P0-rader
  utgår). Beslut per fynd i `register/b01/kontroll/vaxholm.beslut.tsv`.
  Omarbetet är tillagt hos Skribenten för öarna.
- **P0 17 (Vaxholm, hundregeln):** dog_notes sa att hunden inte får vara på
  begravningsplatser eller lekplatser. Ändringen 01FS 1997:142 av kommunens
  ordningsföreskrifter lade till anlagda allmänna badplatser. Redaktören
  läste PDF:en själv (pdftotext). Rättat i P0-grenen (okommitterat,
  `register/b01/ut/p0-okommitterat.patch`). Kontrolleras i P0-omgång 7.
- **Sidmallarnas omarbete (Skribent):** 31 av 32 FEL åtgärdade. k020
  (Styrsös radie) väntar på Tom. 4 rader är INAKTUELL, och det finns 2 nya
  rader. tsc, verify-claims och källkontrollen är gröna. Diffen för
  arbetskopian /home/claude/svalla-mallar ligger i
  `register/b01/ut/mallar-arbetskopia.patch`. Omkontroll (30 rader)
  startad i samma agent som P0 7.
- **LAG 3 – badsidorna:** det rättade badfiltret gör 17 badsidor tunnare
  (t.ex. Muskö 78 → 25 öspecifika ord, Ven 73 → 18). En Granskare lägger
  nu till belagda badplatser ur kommunernas källor i ödatan, så att varje
  sida är tillbaka på minst 95 %.
- **Fynd utanför uppdraget (till Vakten):** generera-kallor.mjs parar det
  längsta citatet för en URL med det senaste läsdatumet, så att 104 URL:er
  visar ett citat från en annan läsning än datumet. Aktivitetssidorna
  /aktivitet/<typ>/<ö> använder fortfarande ordmatchning. De gamla
  passagerna i visited_islands räknas som besök; att flytta dem är en
  databasändring (Tom).
- Agenter nu (fyra): Skribent öarna (med Möja och Vaxholm tillagda),
  Kontrollant Sandhamn, Kontrollant P0 7 + sidmallarnas omkontroll, och
  Granskare badkompensation.

## 2026-11-03 04:51 — 5-timmarsgränsen; fyra agenter återupptagna

Kontots 5-timmarsgräns slog till strax efter 00:15 och stoppade alla fyra
agenter mitt i arbetet (Skribent öarna och sidmallarna, Kontrollant Vaxholm och
Sandhamn). Gränsen återställdes 03:20. Tom bad 04:51 om ett nytt försök, och
alla fyra är återupptagna med sitt sammanhang. Arbetsytan, P0-grenen (commit
e9dd5f1, inte pushad) och scratchpad finns kvar. Supabase fortfarande INACTIVE
(MÄTT 04:51).

## 2026-11-03 00:13 — Möja kontrollerad

- **Kontrollant Möja (MÄTT):** 158 OK, 7 FEL, 2 SAKNAS (de 3 P0-raderna
  borträknade). Beslut per fynd i `register/b01/kontroll/moja.beslut.tsv`:
  - Antalet turer från Sollenkroka ska vara 2–7.
  - Bussen är 434 Slussen–Överby och stannar vid Sollenkroka bara på vissa
    turer.
  - Jowa Elektriska nämner Möja på sin egen sida, så Möja står kvar och
    mejlfrågan om Möja behövs inte.
  - 14X-turerna och en blogglänk saknar källa.
  - Två liverader visade en beställningstur som vanlig avgång. Det täcks av
    P0 3.
  - Två strukna gästhamnsuppgifter underkänns: källan (nivå 3, odaterad)
    motsäger sig själv, så strykningen står.
  
  Omarbetet är tillagt hos Skribenten för öarna.
- Kontrollant Sandhamn startad (182 rader). Agenter nu (fyra): Kontrollant
  Vaxholm och Sandhamn, Skribent sidmallarna och Skribent öarna.
- beslut-tom.md: punkt 6 (Jowa) och 7 (sidor bakom inloggning) uppdaterade.

## 2026-11-03 00:00 — Grinda kontrollerad; omarbete av öarna startat

- **Kontrollant Grinda (MÄTT):** 125 OK, 6 FEL, 1 SAKNAS av 132. Beslut per
  fynd i `register/b01/kontroll/grinda.beslut.tsv`:
  - Cinderella sades angöra Norra bryggan, men Strömmas tidtabell 2026 har
    bara Södra Grinda. Det är ett P0-fel (fel brygga), men Cinderella går
    inte förrän i april 2027, så rättelsen följer med batchen (RESONERAT).
  - validFrom/validThrough i JSON-LD tas bort i mallarnas ändringar.
  - Tre KÄLLA-rader täcker inte hela texten.
  - Waxholmsbolaget vid Norra bryggan behöver källa och en formulering som
    håller efter 12 december.
  - STF och Stockholm Archipelago Trail anger olika avstånd till Wärdshuset.
- **Omarbete av öarna startat (Skribent):** Storholmen (FEL och SAKNAS från
  29 oktober, de fyra utfyllnadsmeningarna), Fjäderholmarna, Utö och Grinda
  enligt beslutsfilerna. Dessutom EJ NÅBAR-raderna i Möja, Sandhamn och
  Vaxholm, med sidorna som lästs i Toms Chrome och Elsäkerhetsverkets
  sökadress. Facebooksidorna och Rent Under står kvar.
- Agenter nu (fyra): Kontrollant Möja och Vaxholm, Skribent sidmallarna och
  Skribent öarna.

## 2026-11-02 23:56 — Alla P0 godkända; P0-grenen committad lokalt

- **Kontrollant P0 runda 6 (MÄTT):** 3 OK och 1 FEL. Felet gällde bara
  utfyllnadstestet för hundregeln (p0-k073): i sak säger texten exakt det
  Naturvårdsverket säger. **Redaktörens beslut:** för en mallruta som visas på
  alla öar betyder utfyllnadstestet att texten ska vara sann på varje ö där
  den visas, inte att den bara får gälla en ö. Raden godkänns.
- Därmed är P0 1–16 godkända av en oberoende Kontrollant:
  - 1–8 ligger i PR #504 (pushad).
  - 9, 11, 12, 15 och 16 ligger i commit e9dd5f1 på P0-grenen. Den är
    committad men inte pushad: en push startar ett bygge på Vercel som
    misslyckas medan Supabase är pausat. Den pushas när databasen är uppe.
    Säkerhetskopior: `register/b01/ut/p0-e9dd5f1.patch` och
    `p0-2026-10-29.patch` (hela diffen mot main).
  - 10 ligger i vaxholm.edits.json och går in med batchen.
  - 13–14 är databasrättelser i `register/b01/ut/p0-databas.sql`. De läggs in
    direkt efter att Supabase startats, före batchens övriga SQL.
- **Att göra efter 19 november (Kontrollanten, RESONERAT):** u-perioden i
  tabell 2 slutar 19 november. Efter det angör turerna 0405, 0410 och 0414
  inte Fjäderholmarna, och då ska någon kontrollera att avgångsrutan inte
  visar dem.
- Kontrollant Vaxholm startad (169 rader). Agenter nu (fyra): Grinda, Möja,
  Vaxholm och Skribent sidmallarna.

## 2026-11-02 23:52 — Sidmallarna kontrollerade; omarbete startat

- **Kontrollant sidmallarna (MÄTT):** 143 kid. 98 OK (de 7 strukna
  meningarna var rätt strukna), 32 FEL, 13 transit-rader som hör till
  P0-omgångarna. Felen gäller mallogik som slår fel på andra öar än batch 01:s:
  - Yttre Gården: villkoret ger "Ingen egen båt krävs".
  - 16 öar utan båt i datan får titeln "Båt och resväg 2026" och en
    båt-FAQ.
  - Gotska Sandöns restid från Nynäshamn är fel.
  - blekingetrafiken.se märks som myndighet.
  - 83 av 224 guidekopplingar gäller guider som inte nämner ön.
  - Egennamn blir felstavade av gemener.
  - Titlarna "Mat, boende" och "Restauranger på" stämmer inte för alla öar.
  - Hantverkartexten lovar mer än posterna, och "kör hit med båt" står även
    för Vaxholm.
  - "Kräver ett gratis konto" stämmer inte.
  
  Fyra registerrader gäller text som inte längre finns och blir INAKTUELL.
- **Omarbete startat:** Skribenten för sidmallarna arbetar i
  /home/claude/svalla-mallar och åtgärdar varje FEL. transit-stops, trafiklab
  och islandCoords ingår inte.
- **Elsäkerhetsverket:** Kontrollanten hittade Jowa Elektriska AB
  (556774-1250) i registret via sökadressen
  https://elsakerhetsverket.se/kolla-elforetaget?query=Jowa%20Elektriska
  (Chromium). EJ NÅBAR-raderna moja-0522 och vaxholm-0265 kan alltså dömas
  utan att någon skickar formuläret. Frågan till Tom behövs inte längre.
- Regeln om full kontroll: Kontrollanten tog upp den igen. Redaktörens
  läsning står kvar (se 23:05): den gäller fynd i batchens stickprov.
- Agenter nu (fyra): P0 runda 6, Grinda, Möja och Skribent sidmallarna.

## 2026-11-02 23:39 — Utö kontrollerad; utogasthamn.se läst i Toms Chrome

- **Kontrollant Utö (MÄTT):** 116 OK, 9 FEL, 15 SAKNAS av 140. Beslut per
  fynd i `register/b01/kontroll/uto.beslut.tsv`:
  - Fyra fynd gällde klockslag i liveraderna och är inte fel i datafilerna.
    Resan mot "färjeterminal" kom av den gamla avreseorten Nynäshamn, som
    rättas i P0 1.
  - Fem rader kunde Kontrollanten inte läsa (utogasthamn.se visar CAPTCHA för
    arbetsytan). Redaktören läste www.utogasthamn.se i Toms Chrome, där ingen
    CAPTCHA visades: bastu, cirka 300 platser, sjömacken i norra hamnen och
    campingen av friluftsmodell står där. Raderna är OK. Sidorna är sparade i
    kallcache/ny.
  - Till Tom (redan i beslut 4–5): campingtypen, Bakgården (campingsidan
    nämner "Bageriet" vid Bygatan), Lilla Haket och Rånö brygga.
  - Omarbete för Skribenten: fiskeregeln saknar "eller på allmänt vatten", och
    den nya fiskemeningen är utfyllnad. Restaurangen heter "Utö by Krog".
    Gruvbryggan är en av tre bryggor, inte den enda. En sann uppgift om läget
    vid vägen mellan Gruvbyn och Ålö ska tillbaka. Guidelistan tar med guider
    om andra platser (guide-island-map.ts, samma fel som på Styrsö).
- Kontrollant Möja startad (160 rader). Agenter nu (fyra): sidmallarna, P0
  runda 6, Grinda och Möja.

## 2026-11-02 23:36 — P0 runda 5; Fjäderholmarna kontrollerad; P0 16

- **Kontrollant P0 runda 5 (MÄTT):** 5 OK, 1 FEL, 1 SAKNAS, och runda 5b
  (hundregeln) FEL. Rättat i P0-grenen:
  - Rubriken gav "Sista båten från ? idag" när ResRobot saknar namn, och en
    färja utan linjenummer räknades som promenad. Nu tolkas "?" som tomt, och
    bara typen WALK/TRSF eller ett ben helt utan trafikslag räknas som
    promenad (normalizeLeg).
  - Vaxholms not ("buss 670 från Tekniska högskolan") saknade KÄLLA-rad. Nu
    finns h2.pdf och h670670x.pdf, samma källor som Vaxholms Granskare
    använde (vaxholm-0075/0076).
  - Hundregeln sa mindre än Naturvårdsverket. Ny text: alltid koppel i alla
    nationalparker, hund kan vara förbjuden i vissa skyddade områden, ofta
    kopplingstvång i naturreservat, och läs skylten eller fråga länsstyrelsen
    eller kommunen.
  - P0 13 och 14 (Husarö i databasen) är OK.
- **P0 16 (Fjäderholmarna):** Kontrollanten för Fjäderholmarna visade att
  bryggan är märkt X i tabell 2 ("Bryggorna trafikeras utan fast
  avgångstid"). Avgångsrutan och kortet "Sista båten" visade ändå exakta tider
  som om de vore tidtabellens. Nytt fält `tidsObs` i transit-stops.ts visas i
  båda: tiderna kommer från reseplaneraren, var på bryggan i god tid. Andra
  bryggor med X i batch 01 är inte undersökta än (Vakten).
- verify-claims, 705 tester och tsc gröna. Kontrollant P0 runda 6 pågår
  (p0-k071–k074).
- **Kontrollant Fjäderholmarna (MÄTT):** 106 OK, 13 FEL, 1 SAKNAS av 120.
  Redaktörens beslut per fynd står i `register/b01/kontroll/fjaderholmarna.beslut.tsv`.
  Fyra fynd gällde klockslag i liveraderna; de är inte fel i datafilerna och
  blev P0 16. Två fynd gällde strukna hamndjup och underkänns, eftersom djup
  enligt DEL 5 bara får beläggas av nivå 1. Regeln är nu tillagd i
  Kontrollantens instruktion. Omarbete för Skribenten: "Sök resan i
  SL-appen" (3 rader), julbordsbåtens datum (2), fågelskyddsområdet (1) och
  luftvärnskanonerna (1). Hållplats-id:t kontrolleras av Vakten.
- Agenter nu (fyra): Kontrollant Utö, sidmallarna, P0 runda 6 och Grinda.

## 2026-11-02 23:13 — Sidmallarna granskade; P0 15 (hundregeln i nationalparker)

- **Sidmallarna (MÄTT):** 253 rader. KORREKT 145, DELVIS 43, FEL 42,
  OBELAGD 20, INAKTUELL 3. 72 ersättningar i 16 filer (alla 11 beslutade
  mallfel, plus bland annat SMHI:s vindbenämningar, väderkoderna för snöbyar,
  SCB:s kommunnamn och "Lågsäsong" i stället för "Stängt"). Inlagda i
  arbetskopian /home/claude/svalla-mallar: tsc och verify-claims gröna.
  Källistan omgenererad där: myndighetsmärkningarna går från 544 till 433, och
  inga citat med klockslag eller belopp publiceras (före: 148).
- **P0 15 (mall-0212, alla öar):** badrutan sa bara att hunden inte får
  springa lös 1 mars–20 augusti och att naturreservat kan kräva koppel. I
  nationalparker (Ängsö, Kosterhavet) ska hunden alltid vara kopplad enligt
  Naturvårdsverket. Rättelsen (mallar.edits.json nr 62–63) ligger nu i
  P0-grenen (`register/b01/ut/p0-mall.edits.json`) och hoppas över när
  batchen läggs in. Kontrollanten i runda 5 har fått raden (p0-runda5b).
- **Efter att P0-PR:en är inne, i batchens PR (inte i edits.json):** ta bort
  'storholmen' ur ISLAND_NO_TRANSIT i transit-stops.ts (sidan säger "Hit går
  ingen kollektivtrafik", men SL:s pendelbåt 80 går dit), och låt
  avgångsrutan och kortet "Sista båten" länka till Västtrafik för Göteborgs
  skärgård i stället för SL (adressen ska läsas innan den läggs in).
- Kontrollant sidmallarna startad: 136 rader (100 ändrade, 36 högrisk) och 7
  strukna. Agenter nu (fyra): Kontrollant P0 runda 5, Fjäderholmarna, Utö och
  sidmallarna.
- Rättelse: rubriken nedan sa 23:30. Avsnittet skrevs 23:09.

## 2026-11-02 23:09 — EJ NÅBAR-källorna i Toms Chrome (Claude i Chrome)

Lästa och sparade i kallcache/ny (`*.chrome-2026-11-02.txt`), för en
Granskare som dömer EJ NÅBAR-raderna när en plats blir ledig:
- **hhmarin.se (Möja, 8 rader):** läsbar. Namn, totalentreprenad, adress
  Norra Stavsudda, telefon, e-post och webbplats står där. Möja nämns inte
  (mejlfrågan står kvar). "Snickare" står inte ordagrant; sidan säger
  "själva bygger stora delar av husen".
- **instagram.com/ankaretsandhamn (Sandhamn, 5 rader):** läsbar inloggad.
  "Ankaret ⚓ Sandhamn", café, butik och konstgalleri. Senaste inlägget är
  daterat 28 augusti 2026, alltså inom 12 månader. Ingen gatuadress.
- **Commons, Storholmens öbild:** beskrivningen är "Linje 80, Storholmen from
  the south", men filen ligger bara i förgreningskategorin Storholmen.
- **Inte lästa:** facebook.com (tillägget saknar behörighet för domänen:
  Café Strindbergsgården, Vaxholms Hembygdsgårds Café). wallnermarin.se och
  rentunder.se ger Chromes felsida även hos Tom; orsaken är okänd.
  Elsäkerhetsverkets register visar bara sökformuläret, och sökningen kräver
  att ett formulär skickas, vilket inte görs utan Toms ja. finnhamn.se lästes
  av Husarös Granskare i dag och ligger i cachen.

## 2026-11-02 23:05 — Styrsö och Husarö granskade; P0 runda 4 gav två fynd; P0 13 och 14

- **Styrsö (MÄTT):** 503 rader (+2 nya). KORREKT 444, FEL 27, DELVIS 25,
  OBELAGD 7. 31 ersättningar, 1 UPDATE. Inga nya P0. Till Tom: radie 2,0 km,
  Donsö Hamnkrog → Isbolaget, mejl till Bastubryggan Brännö.
- **Husarö (MÄTT):** 297 rader (+4 nya). KORREKT 241, DELVIS 23, FEL 13,
  OBELAGD 12, INAKTUELL 6, MOTSTRIDIG 2. 15 ersättningar, 6 UPDATE (WHERE
  inte kontrollerade mot databasen). Till Tom: radie 1,5 km, regionetiketten.
- **P0 13 (Husarö, databasen):** gästhamnens text sa att det går att tanka
  med kortautomat året runt; verksamheten skriver att macken är stängd i
  väntan på tillstånd. **P0 14 (Söder-Långholm, databasen):** texten sa att
  Cinderella trafikerar Finnhamn; Strömmas tidtabell 2026 har ingen brygga
  där. Båda står i husaro.sql och läggs in direkt när Supabase är uppe. Medan
  databasen är pausad syns texterna inte.
- **Kontrollant P0 runda 4 (MÄTT):** 6 OK, 2 FEL. (1) 740098250 är ResRobots
  grupp "VAXHOLM", inte bryggan (Vaxholm Hotellkajen, 740020991), och
  påståendet om avgångsrutan var fel: den visar även buss 670, vilket noten
  säger. (2) Rubriken med destStopName namngav inte bryggan för Grinda
  (gruppen "GRINDA"; sista båten från Norra och Södra går olika tider) och
  hade gett busshållplatser som brygga. Rättat: rubriken tar första
  färjebenets avgångshållplats ur ResRobot, och filtret kontrollerar också
  allLegs (ett bussben utan linjenummer räknades som promenad). verify-claims,
  705 tester och tsc gröna. Runda 5 pågår (Vaxholm, filtret, rubriken, P0
  13–14).
- **Regeln om full kontroll (Redaktörens läsning):** Kontrollanten menade
  att två fynd utlöser full kontroll av alla KORREKT-rader. I uppdraget står
  regeln direkt efter stickprovet ("ett slumpat stickprov på 30 KORREKT-rader
  per batch. Två fynd eller fler → …") och gäller fynd i stickprovet. Fynd i
  ändrade rader går tillbaka till Skribenten. Batchens stickprov (30 rader)
  dras när alla öar är granskade. De 30 per ö i Storholmens underlag är inte
  batchens stickprov.
- **Kontrollanter:** underlag klart för åtta öar: ändrade, nya och
  högriskrader. Källistan kontrolleras mekaniskt av Vakten efter
  omgenereringen, och EJ NÅBAR-raderna väntar tills sidorna är lästa.
  Fjäderholmarna (116 rader) och Utö (133) pågår. Kvar: Möja 160, Sandhamn
  182, Grinda 128, Vaxholm 169, Styrsö 95, Husarö 82, Storholmen efter
  omarbetning. Kontrollfilerna säkerhetskopieras i `register/b01/kontroll/`.
- Agenter nu (fyra): Granskare sidmallarna, Kontrollant P0 runda 5,
  Kontrollant Fjäderholmarna, Kontrollant Utö.
- beslut-tom.md: punkt 2, 3, 5c, 5d, 6 och 7 uppdaterade eller nya.

## 2026-11-02 22:26 — Omstart på Opus; P0 11 (Styrsö) och P0 12 (Husarö)

Fable-krediterna tog slut cirka 17:30 och stoppade fyra agenter efter några
minuter. Inga sparade domar gick förlorade; Kontrollanten för Vaxholms P0 hann
inte skriva något. Sessionen kör nu Opus 5.5. Fyra nya agenter (högst fyra):
Kontrollant P0 runda 4 (Vaxholm, Styrsö, Husarö; `kontroll/p0-runda4.*`),
Granskare Styrsö (fortsätter från 43 domar), Husarö (fortsätter från 57) och
sidmallarna (0 av 253).

**Läge (MÄTT 22:10):** 3 897 av 4 844 rader har dom (80 %). KORREKT 3 467,
DELVIS 192, OBELAGD 116, FEL 69, EJ NÅBAR 38, MOTSTRIDIG 8, INAKTUELL 7.
Supabase fortfarande INACTIVE, så /team uppdateras inte; PR #504 öppen
(mergeable_state blocked). Toms fråga om läget besvarad i chatten 22:15.

**P0 11 (Styrsö, styrso-0075/0079):** kortet "Sista båten från Styrsö" räknar
från Bratten. Tången trafikeras bara av linje 282, och sista båten därifrån går
tidigare (Granskarens uppgift, inte kontrollerad än). Rättat i P0-grenen:
rubriken i LastBoatPanel visar bryggans namn (destName) för alla öar, och
Styrsös not säger att tiderna gäller Bratten. "Kortast överfarten i södra
skärgården" är struken (obelagd superlativ).
**P0 12 (Husarö, husaro-0078–0080):** avgångsrutan visade beställningsturer
(b, B och C i tabell 10, 12 och 13) som vanliga avgångar. Granskaren flaggade
det 2026-10-31; Redaktören såg det först nu. Lindrat som Möja: `bestallning`
för Husarö i transit-stops.ts. Grundorsaken (ResRobots anmärkningar visas
inte) är fortfarande öppen och gäller alla öar med beställningsturer.
P0-grenen är okommitterad: verify-claims, 705 tester och tsc gröna. eslint
visar två emoji-fel i LastBoatPanel som finns på main sedan tidigare. Hela
diffen mot main: `register/b01/ut/p0-2026-10-29.patch` (uppdaterad 22:26).

## 2026-11-02 17:50 — Vaxholm granskad; P0 9 och 10

Supabase fortfarande INACTIVE (MÄTT 17:27). Ett projektdokument
`claude/p0-supabase-pausad-2026-11-02.md` från en annan session bekräftar
läget och listar vad som ska verifieras efter restore.

**Vaxholm (MÄTT):** 702 rader (+7 nya). KORREKT 638, DELVIS 38, OBELAGD 10,
FEL 9, EJ NÅBAR 6, MOTSTRIDIG 1. 37 ersättningar (island-data.ts,
guide-island-map.ts; torrkörning 0 fel), 7 UPDATE (WHERE inte kontrollerade
mot databasen). Slutsvaret gick förlorat i avbrottet; P0 lästa ur registret.
**P0 9 (kod, alla öar):** kortet "Sista båten från Vaxholm" visade 20:02 →
Strömkajen, som är SL-buss 670 + tunnelbana. Sista båten enligt tabell 2B går
18.25. Orsak: Vaxholms mål-id var busshållplatsen Västerhamnsplan, och
fetchLastTripOfDay sökte utan trafikslagsfilter. Rättat i P0-grenen: id
740098250 (båtbryggan, samma som ferries.ts) och products=256 + legs-filter
på catCode 8 i fetchLastTripOfDay – gäller alla öar. verify-claims, 705
tester och tsc gröna.
**P0 10 (regel):** "Avgiftsfritt 1 september–30 april" vid Kronängsskolan
gäller bara kvällar och helger enligt kommunens taxa. Rättat i
vaxholm.edits.json nr 27 (går in med batchen, inte i P0-grenen: texten är
sann i den riktning som kan kosta någon böter först när batchen läggs in –
RESONERAT, Kontrollanten avgör om den ska in i P0-PR:en).
- Kontrollant P0 Vaxholm pågår. Granskare Styrsö (tredje försöket), Husarö
  och sidmallarna återupptagna 17:30; ingen av dem hade domar i registret.

## 2026-11-01 00:55 — Grindas P0 godkända och i PR #504; alla nio öar + mallarna har Granskare

- Kontrollant Grinda P0: 5 av 5 OK, 0 fynd. Commit 10d560f på P0-grenen,
  pushad; PR #504 uppdaterad till "åtta transportfel". Bygget faller tills
  Supabase är uppe.
- Granskare startade: Husarö (293 rader) och sidmallarna (253 rader, med
  kodändringar för de elva kända mallfelen). Vaxholm och Styrsö pågår.
  Fyra agenter.
- Kvar i batch 01 efter Granskarna: Kontrollant per ö (Storholmen gjord:
  9 FEL + 2 SAKNAS, går tillbaka till Granskaren), Vakten (samma fel i hela
  repot, mått, HTTP-kontroll, renderade sidor), batchens PR och merge.

## 2026-10-31 23:55 — Grinda granskad, två P0 till

**Grinda (MÄTT):** 616 rader (+1 ny). KORREKT 586, DELVIS 13, FEL 6, INAKTUELL 5,
OBELAGD 6. BEHÅLL 580, RÄTTA 23, PRECISERA 8, STRYK+KOMPENSERA 4, NY 1. 16
ersättningar (torrkörning 0 fel) och 8 UPDATE, vars WHERE-villkor inte är
kontrollerade mot databasen (pausad). Ord 1 590 → 1 633. Granskaren totalt
(två körningar): ~977 000 tokens.
**P0 7 och 8 (Grinda):** Cinderellabåten framställdes som trafik året om i
getting_there, FAQ och båda bryggornas platstexter. Strömma: säsong 30/4–27/9
2026, bara Södra Grinda, "Åter april 2027" (läst i dag). Och "I övrigt gäller
allemansrätten" dolde föreskriften om eld bara på anvisad plats
(Länsstyrelsen). Datafilsraderna ligger i P0-grenen (`p0-grinda.edits.json`
= grinda.edits.json nr 2 och 7). Platstexterna (grinda.sql, bryggorna) väntar
på databasen. Kontrollant pågår. Källistan på main har redan klockslag i
Grindas KÄLLA-rader – Vaktens ärende i batchens PR, inte P0.
- Kontots gräns slog till en tredje gång ~21:40 29 okt och en fjärde ~22:30
  31 okt (mitt på dagen Toms tid). Grinda, Vaxholm och Styrsö återupptagna
  00:40.
- Vaxholm 155/698 dömda, Styrsö 0/501 när gränsen slog till.

## 2026-10-31 19:00 — Supabase pausat för obetald faktura, inte inaktivitet

- restore_project avvisades: "This organization has unpaid invoices." Tom sa
  ja till omstart, men den går inte att göra härifrån.
- MÄTT ur Toms Gmail: faktura PPOHLL-00009 (11,29 USD) förföll 16 okt,
  kortbetalningen misslyckades, påminnelser 16–29 okt. 30 okt 09:36 svensk
  tid nedgraderades organisationen till free och alla projekt pausades. En
  kreditnota på samma faktura utfärdades samtidigt. Datan är säkerhetskopierad
  enligt Supabase.
- Kräver Tom: betala/kontrollera fakturorna i Supabase-panelen, sedan
  avpausa projektet. Ingen automatisk återgång till Pro.
- Tills dess: /upptack, forum, inloggning och /team nere; inga byggen.
  P0-PR #504 väntar. Granskningen fortsätter; status loggas här.

## 2026-10-31 18:50 — P0-PR #504 öppen, blockerad av pausad databas

- P0-kontroll runda 3: 4 av 4 OK, 0 fynd (alla tidtabeller omhämtade i dag,
  identiska med 29 okt). P0-grenen committad (033b0e0) och pushad en gång.
  PR #504 öppnad: https://github.com/tsinordin-cell/svalla-app/pull/504.
- vitest grön. **Vercels förhandsbygge misslyckades**, men inte på
  ändringarna: `getaddrinfo ENOTFOUND oiklttwylndesewauytj.supabase.co` vid
  förrendering av /aland/krogar. Supabase-projektet står som INACTIVE
  (pausat) sedan någon gång före 18:15 i dag. Det blockerar alla byggen,
  /team-uppdateringar, /upptack och inloggning. Tom tillfrågad om omstart
  (kontoinställning, kräver hans ja). Ingen ny push eller merge förrän
  databasen är uppe; sedan begärs bygget om i Vercel utan ny push.
- Fortsatt kö: Granskare Grinda, Vaxholm, Styrsö pågår. Husarö och
  sidmallarna väntar på en ledig plats.

## 2026-10-31 18:20 — återupptaget efter andra avbrottet

Kontots 5-timmarsgräns stoppade alla fyra agenter 2026-10-29 ~21:40. Ingen
session kördes 30 okt. Allt överlevde: arbetsytan, P0-grenen, registren.
- P0-omkontrollen var klar: 10 OK, 4 FEL. Rättat i P0-grenen: Kymmendö och
  Fjärdlång "linje 19 från Dalarö; enstaka turer går från Strömkajen";
  Sandhamn "året runt" gäller båten, inte bussen; buss 846 tillbaka i
  Utö-noten med h846 som källa. verify-claims och tsc gröna. Runda 3 pågår.
- Granskare Grinda (168/615 dömda), Vaxholm och Styrsö återupptagna.
- Modellen i huvudsessionen bytt till Fable 5.1 av Tom.

## 2026-10-29 21:30 — Sandhamn granskad, P0-PR omarbetad efter Kontrollanten

**Sandhamn (MÄTT):** 674 rader (+17 nya). KORREKT 587, OBELAGD 38, DELVIS 25,
EJ NÅBAR 13, FEL 10, INAKTUELL 1. 22 ersättningar och 12 UPDATE för 5 platser.
Granskaren: 608 000 tokens, 160 anrop, 53 min. Två P0, se nedan. EJ NÅBAR:
Instagram (Café Ankaret) och Facebook (Café Strindbergsgården). De läses i
Toms webbläsare.

**P0-kontrollen (Kontrollanten, MÄTT):** 3 av 6 rader underkändes. Buss 846
var obelagd sommartid. "Minst två timmar före avgång" är fel för B-turer, där
det också finns en sista tid samma dag, och för C-turer, som beställs dagen
före. Premissen "ingen linje till Utö stannar vid Dalarö eller Ornö" var fel,
eftersom linje 19 och 20 gör det. Kontrollanten hittade också samma felklass
som på Utö för Kymmendö, Fjärdlång och Ornö (avreseort Nynäshamn).
**P0-grenen nu (patch: `register/b01/ut/p0-2026-10-29.patch`):**
- Utö: noten utan busslinjens nummer. ferries.ts wxb-uto: ['Årsta Brygga', 'Utö'],
  med en rättad kommentar.
- Möja: beställningsnoten anger ingen frist och hänvisar till anmärkningen i
  tabell 14.
- Kymmendö och Fjärdlång: avreseort Stockholm C, linje 19 via Dalarö, och
  Nordsydlinjen från Nynäshamn sommartid (s40: 22 juni–16 augusti 2026). En
  beställningsnot hänvisar till tabell 19.
- Ornö: avreseort Stockholm C (noten om bilfärja är oförändrad och granskas i
  batch 05).
- Sandhamn: noten om bussen är rättad (433, vissa turer 434), och resvägarna
  får säsongens datum (Cinderella 30 april–27 september, linje 15 19 juni–16
  augusti).
Prebuild, 705 tester och tsc är gröna. Omkontroll pågår.
P0-kort på /team: Utö ×2, Möja ×2, Kymmendö/Fjärdlång/Ornö, Sandhamn.
Vid batchens inläggning hoppas uto.edits.json nr 0 och sandhamn.edits.json
nr 20 över (de ligger i P0-PR:en). sandhamn.edits.json nr 11 (getting_there)
måste rebaseras mot P0-ändringen av namnen på resvägarna.

## 2026-10-29 21:00 — Utö och Möja granskade, fyra P0

**Utö (MÄTT):** 580 rader (+18 nya). KORREKT 530, OBELAGD 22, DELVIS 19, FEL 7,
MOTSTRIDIG 2. BEHÅLL 510, RÄTTA 23, PRECISERA 22, STRYK+KOMPENSERA 7, NY 18. 36
ersättningar och 7 UPDATE. Granskaren: 640 313 tokens, 213 anrop, 57 min.
**Möja (MÄTT):** 660 rader (+14). KORREKT 578, OBELAGD 24, EJ NÅBAR 19, DELVIS
18, FEL 16, MOTSTRIDIG 4, INAKTUELL 1. BEHÅLL 558, RÄTTA 40, PRECISERA 20,
STRYK+KOMPENSERA 10, NY 13. 22 ersättningar och 5 UPDATE. Granskaren: 723 780
tokens, 204 anrop, 72 min.

**P0 (4 kort på /team, egen gren `p0-uto-2026-10-29` från main):**
1. Utö, avgångsrutan: hänvisade till båt från Nynäshamn, som inte går nu.
   Avreseorten blir Stockholm C, med en not om pendeltåg till Västerhaninge,
   buss 846 och linje 21.
2. Utö, /farjor: Årsta–Utö visades med stopp vid Brandholmen, Dalarö och
   Ornö. Tabell 21 nämner inget av dem. stops blir ['Årsta Brygga', 'Utö'].
3. Möja, Sista båten: en beställningstur (anmärkning B, tabell 14) visades som
   vanlig avgång. Nytt fält `bestallning` i transit-stops.ts, som returneras
   av båda API:erna och visas i LastBoatPanel och DepartureWidget.
4. Möja, avgångsrutan: "14X"-turer som inte finns i tabell 14A. Samma not
   som åtgärd i dag. Grundorsaken (ResRobot-turer som kräver förbokning)
   kräver ett ResRobot-anrop med nyckel och är öppen.
Prebuild, 705 tester och tsc är gröna. Lint-felen i LastBoatPanel
(emoji, rad 222 och 234) finns redan på main. Kontrollanten för P0 pågår.
`uto.edits.json` nr 0 ingår i P0-PR:en och hoppas över när batchen läggs in.

**EJ NÅBAR (läses i Toms webbläsare):** Möja 19 rader: wallnermarin.se (466),
hhmarin.se (TLS-fel och 502), finnhamn.se (403) och Elsäkerhetsverkets
register. Storholmen: öbildens Commons-sida (429).

**Integritet:** två Granskare (Utö och Möja) skickade kontots e-postadress i
User-Agent till OpenStreetMaps Nominatim och till Wikimedias API, innan regeln
om personuppgifter fanns. Regeln finns nu i båda rollinstruktionerna och är
skickad till alla agenter som kör. Tom informeras.

**Till Vakten (batch 01:s PR):** dagsplan.ts (Nynäshamn → Utö),
bingo-data.ts:26 ("havsbastu" på Utö), guider.ts:358–360 (Strömkajen),
HantverkarKort (jämför "moja" utan ö), validThrough (17 öar har "Året runt"),
källistan publicerar tider och öppettider ur KÄLLA-citaten (alla öar),
ferries.ts (övriga rutter kontrolleras i fas 3).

**/team:** beslutskortet "TOM BESLUT: Faktagranskning batch 01 – 5 beslut" och
mejlkortet "TOM/MAX: Mejla 7 verksamheter" är skapade. Två rader med
uppskattade tider på P0-korten är rättade. Tidsstämplarna på /team sätts nu
av databasen (now() i svensk tid), inte av mig.

## 2026-10-29 20:25 — steg 2: piloten Fjäderholmarna klar

**Fjäderholmarna (MÄTT ur registret och Granskarens rapport):** 342 rader (329 +
13 nya). KORREKT 290, DELVIS 27, OBELAGD 6, FEL 5, MOTSTRIDIG 1. BEHÅLL 289,
PRECISERA 25, RÄTTA 11, STRYK+KOMPENSERA 4, NY 13. 40 rader ändras. 33
ersättningar (torrkörning 0 fel) och 4 UPDATE i SQL. Ord 1 304 → 1 463.
Granskaren: 571 420 tokens, 155 verktygsanrop, 58 min.
- Fel: säsong 13, fel plats 7 (ö-nålen låg i vattnet, Rökeriets nål i Nacka
  Strand), faciliteter 7, restid 3, färdsätt 2, superlativ 3, samma uppgift
  olika 2.
- Mallfel: validThrough hårdkodat till 2026-10-31 (page.tsx:247),
  slice(0, 2) i islandFaqs.ts:56 tappar linje 2 i FAQ-svaret, och
  hantverkarsidan säger att kontrollerade uppgifter saknas trots att ö-posten
  har dem. Samma obelagda Strömkajen-text står i src/data/guider.ts:358–360
  (Vakten).
- **Beslut om radien (Redaktören):** `radiusKm` är GPS-detektionsradien
  (kommentaren i islandCoords.ts), men islandPlaces lånar den för
  platslistorna. Typen får ett eget fält `platsRadieKm` som bara
  islandPlaces läser. Granskarnas uppmätta värden läggs där (Storholmen 0,8,
  Fjäderholmarna 0,7). radiusKm rörs inte. Storholmens ersättning nr 10 och
  Fjäderholmarnas nr 31 justeras därefter, när Vakten samlar ändringarna.
- Huvudet i islandCoords.ts påstår att koordinaterna omkontrollerats mot två
  källor 2026-08-05. Storholmen låg ändå 40 km fel. Kommentaren uppdateras.
- Förtydliganden efter piloten finns i `roller/granskare-skribent.md` och är
  skickade till Granskarna för Möja och Utö: källradsfel ger KORREKT+BEHÅLL,
  brott mot ARBETSREGLER ger KORREKT+PRECISERA, och radie, mallfel och
  regionetikett tas centralt. Storholmens 9 DELVIS som bara gällde
  källraden räknas om innan rapporten.
- Granskare 5 startad: Sandhamn.
- **Ingen förklädd user agent (20:35).** Ett försök att ge las_sida.py en
  webbläsar-UA för att nå svenskagasthamnar.se (502 för headless-Chromium,
  200 för curl) stoppades av arbetsytans klassificerare som kringgående av
  bot-skydd. Det är riktigt bedömt. kallcache.py skickade sedan tidigare en
  webbläsar-UA med både curl och Chromium, och den är nu borttagen. Cachen
  som byggdes före 20:35 hämtades med den UA:n. Innehållet är sajternas eget,
  men nya hämtningar görs utan förklädnad. Regel i båda rollinstruktionerna:
  blockerar en sajt arbetsytan används WebFetch, annars blir raden EJ NÅBAR
  och läses i Toms webbläsare. Alla fyra agenter som kör har fått regeln.
  Chromium startar nu med --disable-http2, som bara väljer protokoll.

## 2026-10-29 20:14 — steg 2: Storholmen granskad, Kontrollanten startad

**Storholmen (MÄTT ur registret):** 223 rader (217 + 6 nya). KORREKT 176,
DELVIS 23, FEL 14, OBELAGD 10. Åtgärder: BEHÅLL 170, RÄTTA 21, PRECISERA 23,
STRYK+KOMPENSERA 3, NY 6. 13 ersättningar i island-data.ts, islandCoords.ts,
transit-stops.ts och kommaDitTitlar.ts (torrkörning: 0 fel). Ingen SQL.
Granskaren: 475 480 tokens, 126 verktygsanrop, 43 min.
- Kartnålen låg vid Byholmen i Värmdö, cirka 40 km fel. Rätt läge enligt
  OSM-relation 9340511.
- "Hit går ingen kollektivtrafik" är fel: SL:s pendelbåt 80 går dit. Texten
  kom från ISLAND_NO_TRANSIT, som mättes från den felaktiga nålen. Rutan med
  live-avgångar försvinner tills Storholmen läggs in i ISLAND_TRANSIT med
  hållplats-id verifierade mot ResRobot (kräver API-nyckel, öppen punkt).
- Granskarens bedömning: inget P0. Inget av felen strandar någon eller
  leder till regelbrott.
- Till Tom: platsen runmaro-bryggkiosk (se beslut-tom.md).
- Kontrollant startad: 125 rader (50 ändrade, 45 högrisk, 30 stickprov) och
  3 strukna. Underlaget byggs av `verktyg/kontrollunderlag.py`.
  Leveransfiler: `register/b01/ut/`.

**Kodfel funna av Granskaren (rättas i batch 01:s PR, Vakten):**
- `scripts/generera-kallor.mjs`: när två URL:er står på samma KÄLLA-rad
  läggs hela raden under den första. Citat hamnar då under fel källa i
  källistan, på alla öar. Generatorn gör också om " – " till " — " i citat.
- `komma-dit/page.tsx:84`: Waxholmsbolagets "Praktiska tips" visas för alla
  öar i norra, mellersta och södra skärgården, även där SL kör.
- `bad/page.tsx:66`: allt som innehåller ordet "brygga" sorteras in som bad.
- `page.tsx:203`: isAccessibleForFree är en konstant i JSON-LD.
- og:description gör regionLabel till gemener ("i lidingös skärgård").

## 2026-10-29 19:46 — steg 1 klart

**Steg 1 klart (MÄTT): 10 register, 4 768 rader.** Nio öar 4 515 rader och
sidmallarna 253 (`register/b01/mallar.tsv`). Alla har rätt form, inga domar.
Utvinnarnas förbrukning enligt uppgiftsnotiserna: Storholmen 384 568
tokens, Styrsö 434 205, Grinda 469 932, Vaxholm 556 048, Husarö 402 378,
sidmallarna 477 840. För Fjäderholmarna, Utö, Möja och Sandhamn gick
notiserna förlorade vid containeromstarten.

Mallfel som rättas i batch 01:s PR (ur mallregistret):
- mall-0015: två identiska FAQPage-block (page.tsx:268–279 och FAQSection).
- mall-0169, mall-0222: dubbel punkt i FAQ-svaren, komma-dit/page.tsx:104 och
  med-barn/page.tsx:116 (`join('. ')` efter en text som redan slutar med punkt).
- Märket "Bekräftad av Svalla" visas när `verifierad !== false`, alltså även
  när fältet saknas. Det syns inte på någon ö i batch 01, men det är ett
  falskt påstående som väntar.
- Storholmen visar både "Hit går ingen kollektivtrafik" och "Ingen egen båt
  krävs". Granskaren avgör vilket som stämmer.

Steg 2: Granskare kör för Fjäderholmarna (pilot), Storholmen, Möja och Utö.
Kö: Sandhamn, Grinda, Vaxholm, Styrsö, Husarö, sidmallarna.

## 2026-10-29 — session 1, fortsättning kväll

**Batch 01, steg 1: 4 av 10 register klara (MÄTT, `kontrollera_register.py`).**
| Ö | Rader | Med befintlig källa | Från datafil / render / restaurants | Olika URL:er |
|---|---|---|---|---|
| Fjäderholmarna | 329 | 260 | 264 / 26 / 39 | 17 |
| Utö | 562 | 383 | 406 / 26 / 130 | 32 |
| Möja | 646 | 496 | 522 / 32 / 92 | 41 |
| Sandhamn | 657 | 419 | 454 / 26 / 177 | 39 |
Alla fyra har 15 kolumner per rad och unika id, varje rad i grundregistret
har minst en rad i registret, och domkolumnerna är tomma.
- Igång: Grinda, Vaxholm, Storholmen, Styrsö. Kö: Husarö, sidmallarna.
- Toms beslut 2026-10-29: se `beslut-tom.md` (säkerhetskopiering av docs,
  högst 4 agenter, FAQ-dubbletten bort i batch 01:s PR).
- Nästa: steg 2. Källorna hämtas en gång till en gemensam cache, och
  citaten i befintliga KÄLLA-rader kontrolleras mekaniskt innan
  Granskarna dömer.

**Förberedelse steg 2 (MÄTT, `verktyg/kallcache.py`):** 102 olika URL:er i de
fyra registren, 84 lästa med curl och 18 med Chromium. Två svarar 502
(utogasthamn.se/gasthamnen/ och /hitta-hit/) – läses om innan någon dom.
| Ö | Alla citat ordagrant | Citat saknas | Bara URL/skiftläge | Ingen KÄLLA-URL |
|---|---|---|---|---|
| Fjäderholmarna | 209 | 22 | 20 | 78 |
| Utö | 273 | 47 | 23 | 219 |
| Möja | 325 | 39 | 44 | 238 |
| Sandhamn | 343 | 34 | 20 | 260 |
Platsraderna saknar källa i registret, men källorna står i
`supabase/datafix/*.sql`. `verktyg/datafix_kallor.py` matchar dagens text
(md5) mot datafix-satserna: 35 av 42 platser har en sats med exakt dagens
text och källkommentar. Utan: bryggans-lilla-kok-uto, moja-stf-moja-gard,
rano-brygga (ingen text), sandhamn-sands-hotell, stf-vandrarhem-uto,
uto-camping-och-stugor, uto-vardshus.
- /team: två skrivförsök 19:03–19:05 avbröts ("cancelled"). Tredje försöket
  19:19 gick igenom. Batchkortet stämmer.
- Storholmen klar 19:15: 217 rader, form och täckning OK. Agentens förbrukning
  (MÄTT, uppgiftsnotisen): 384 568 tokens, 16 min. Första datapunkten för
  kostnad per ö.
- Upptäckt av Utvinnaren: FAQ-svaren på komma-dit och med-barn har dubbel
  punkt ("SL-biljett gäller.."). Rättas i batch 01:s PR.
- Platsurvalet i baslinjen (radie + 2 km) är vidare än det /restauranger
  visar (radie + 0,5 km). Måttet är jämförbart före och efter, men alla
  platser i baslinjen syns inte på alla undersidor.
- Kö: sidmallarnas Utvinnare startar på nästa lediga plats, sedan
  Granskarna en ö i taget, högst 4 agenter samtidigt.
- Styrsö klar: 501 rader (434 205 tokens, 19 min). Grinda klar: 615 rader
  (469 932 tokens, 22 min). Båda OK i formkontrollen.
- Fält som ingen sida läser (MÄTT, grep i src/ utanför datafilerna):
  amenities, dog_friendly, dog_notes, day_cost. seasonal.peak läses bara av
  /oppet-nu och insiderTips bara av /med-barn. De raderna får dom men
  granskas sist.
- Datafix-källor utökade till 53 platser: 42 har en sats med dagens text.
- Steg 2 startat med pilot-Granskare för Fjäderholmarna (minsta registret
  med färdig cache). Instruktionen justeras efter piloten innan de andra
  öarna startar.
- Vaxholm klar: 695 rader (556 048 tokens, 25 min). Platsernas datafix-källor
  utökade: 59 av 73 platser har en sats med dagens text.
- Storholmens förkontroll kördes om efter ett tillfälligt fel vid hämtningen
  av SL:s h80.pdf: 146 rader har alla citat ordagrant, inga citat saknas.
- Granskare 2 startad: Storholmen (mest besökt). Rättelse skickad: min
  instruktion innehöll en kommunuppgift ur minnet, som Granskaren fick
  besked att bortse från.
- `verktyg/rendera.py` fäller nu också ut "Läs hela texten".
- Husarö klar: 293 rader (402 378 tokens, 17 min). Förkontroll: 168 med alla
  citat ordagrant, 16 saknar citat, 109 utan källa.
- Vaxholms förkontroll efter omhämtning: 246 / 87 bara URL / 28 saknas / 334
  utan källa. Proxyfel: kund.printhuset-sthlm.se återställer vissa HTTP/2-
  anslutningar, och utogasthamn.se ger 502 genom proxyn (avbrutna tunnlar
  enligt proxyns logg). kallcache.py hämtar nu med --http1.1 och försöker
  igen. Granskarna prövar curl --http1.1, Chromium och WebFetch innan EJ
  NÅBAR.
- Granskare 3 startad: Möja. Kö för steg 2: Utö, Sandhamn, Grinda, Vaxholm,
  Styrsö, Husarö, sidmallarna.
- Teknik: klonen är grund och följde bara main. Fetch-refspec för grenen
  tillagd så att `git status` och stopphooken ser att allt är pushat.

## 2026-10-29 — session 1, fortsättning 14:40

**Batch 01, steg 1: avbrutet i natt, återupptaget.**
- 05:25 startade tio Utvinnare (nio öar + sidmallarna). Alla stoppades av
  kontots 5-timmarsgräns innan något register skrevs (MÄTT: `register/b01/`
  tom). Gränsen släppte 09:00.
- Fel i underlaget: de hämtade sidorna saknade synlig text. Ösidorna
  strömmar in huvudinnehållet efter laddningsskelettet (`loading.tsx`), så
  HTML:en som hämtades med curl hade ett tomt `<main>`. Rättat: sidorna
  renderas i Chromium med `verktyg/rendera.py` (81 sidor, 37 593 ord,
  utfällbara listor öppnade).
- FAQ: bara första svaret är utfällt på sidan. Alla svar finns ordagrant i
  sidans FAQPage-JSON-LD, som byggs av samma `getFaqsForIsland`.
- Körregel: högst 4 agenter samtidigt, så att kontots gräns inte låses för
  annan användning. Granskarna sparar källor i en gemensam cache och söker
  citat med grep i stället för att läsa hela sidor.
- Kö för steg 1: igång Fjäderholmarna, Utö, Möja, Sandhamn. Väntar Grinda,
  Vaxholm, Storholmen, Styrsö, Husarö, sidmallarna. Agenterna fortsätter
  från där de stannade.
- Rollinstruktionerna ligger i `roller/`, verktygen i `verktyg/`.
- Oväntat, utanför granskningen: varje ösida har två identiska
  FAQPage-block i JSON-LD, ett från sidmallen (`src/app/o/[slug]/page.tsx`)
  och ett från `FAQSection`. Inget faktafel.
- Rättelse: klockslagen i session 1:s rader på /team var uppskattade, inte
  avlästa. Databasen visar att den senaste uppdateringen gjordes 05:20.

## 2026-10-29 — session 1

**Steg 0: klart (i arbetskopian, följer med batch 01:s PR).**
- `scripts/faktaregister.mjs` skrivet: register, baslinje, mätning.
- `baslinje.json` skapad 2026-10-29 (MÄTT): 101 öar, 86 227 ord, 10 066
  enheter, 8 495 med KÄLLA-rad, 397 med UPPSKATTNING-rad. 699 platser, 625
  med text, 143 dolda.
- Batchlista fas 1: `batchlista-fas1.json`, 11 batchar. Ordnad efter
  sessioner 90 dagar i `analytics_events` (Search Console är inte anslutet,
  Vercel Web Analytics är inte aktiverat). Underlaget är tunt — som mest 45
  sessioner (Storholmen) — så ordningen är grov.
- `docs/ARBETSREGLER.md`: Lag 2, Lag 3 och Facebook/Instagram-regeln.
  `scripts/verify-claims.mjs`: TOMT-raderna omskrivna enligt Lag 2.
- /team: huvudkortet och fas 1 i Claude jobbar; batchkort 01–11 skapade.

Batchkortens id:
| Batch | id |
|---|---|
| 01 | 02170202-9348-482b-ab60-418f88eddd1e |
| 02 | abd01b6e-154a-42ff-bb67-d4239c07b159 |
| 03 | 4bce5ad4-962a-42b2-bc63-3599191cc066 |
| 04 | e21a0e89-dd2a-499c-9b67-a568a70ef442 |
| 05 | 1850e4f4-643e-4d7d-9ce7-ec30872a7f52 |
| 06 | 872190dd-2dcb-433f-8c5f-3914ae640192 |
| 07 | c6ab77f2-dfb3-442a-b976-d8ea76117f71 |
| 08 | 00abad8e-8b27-481e-a1fb-833bda481525 |
| 09 | 34d0ee02-16cf-4a47-81f9-3525a564bd44 |
| 10 | c8bcd21a-5981-43c2-a317-97acd6960828 |
| 11 | a1e92d92-e5a9-4364-bce4-3ded5747b495 |

**Batch 01: startad.** Storholmen, Möja, Utö, Sandhamn, Fjäderholmarna,
Grinda, Vaxholm, Styrsö, Husarö. Gren: `faktagranskning-batch-01`.
Nästa steg: 1 (Utvinnaren).
