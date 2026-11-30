# Faktagranskning fas 3, batch 03: södra skärgården

Register över sakuppgifterna i `getting_there` (komma dit) för 13 öar i `src/app/o/island-data.ts`. Ingen av öarna har något `transport_meta`/`frequency`-fält. Ingen sajttext är ändrad. Läst 2026-11-29.

Källregel: bara myndigheter och trafikoperatörer (Waxholmsbolagets och SL:s tabeller på kund.printhuset-sthlm.se, Waxholmsbolagets linjelista, Trafikverket, Länsstyrelsen, kommunerna, Naturvårdsverket, Sjöfartsverket, Skärgårdsstiftelsen och operatörernas egna sidor: Ornö Sjötrafik, Dalarö Sjötransporter, Kymendö Service, Nåttarös taxibåt). Hotell, krogar, havsbad och föreningssidor räknas inte (smadalarogard.se, skansholmen.com, mickrumsbrygga.se, galohavsbad.se, visitlandsort.se, ny.kymendo.com, kayakomat.com, stockholmarchipelagotrail.com och nattaro.se för gästhamnen).

## Antal per dom

| Ö | rader | stämmer | fel | obekräftat | utan sakuppgift |
|---|---|---|---|---|---|
| Dalarö (`dalaro.tsv`) | 20 | 10 | 0 | 6 | 4 |
| Ornö (`orno.tsv`) | 14 | 13 | 0 | 1 | 0 |
| Landsort (`landsort.tsv`) | 14 | 7 | 0 | 4 | 3 |
| Nåttarö (`nattaro.tsv`) | 18 | 13 | 0 | 3 | 2 |
| Gålö (`galo.tsv`) | 24 | 14 | 0 | 6 | 4 |
| Torö (`toro.tsv`) | 17 | 12 | 0 | 2 | 3 |
| Fjärdlång (`fjardlang.tsv`) | 17 | 9 | 0 | 6 | 2 |
| Kymmendö (`kymmendo.tsv`) | 25 | 13 | 0 | 9 | 3 |
| Smådalarö (`smadalaro.tsv`) | 19 | 7 | 0 | 9 | 3 |
| Mörkö (`morko.tsv`) | 19 | 13 | 0 | 4 | 2 |
| Muskö (`musko.tsv`) | 17 | 7 | 0 | 7 | 3 |
| Huvudskär (`huvudskar.tsv`) | 19 | 17 | 0 | 0 | 2 |
| Yttre Gården (`yttre-garden.tsv`) | 22 | 15 | 0 | 3 | 4 |
| **Summa** | **245** | **150** | **0** | **60** | **35** |

## Rader med dom "fel"

Inga. Ingen myndighets- eller operatörskälla som lästes 2026-11-29 säger emot en uppgift som gäller i dag. De uppgifter som blir fel när vintertabellerna börjar står i nästa avsnitt.

## Rader som berörs av vintertabellerna från 13 december 2026

Waxholmsbolagets vintertabeller gäller 13 december 2026 till 11 april 2027 (wNN.pdf); SL:s nya tabeller gäller från 13 december 2026 (vNNN.pdf). "Blir fel" betyder att texten saknar datum och säger emot vintertabellen; "inaktuell" att texten är daterad till hösten och därför fortfarande stämmer men inte beskriver trafiken efter 12 december; "kan inte prövas" att vintertabellen inte gick att läsa.

### f303-dalaro-016 – Dalarö, `getting_there[1].desc#5` (kan inte prövas)

- Fil: `src/app/o/island-data.ts:2423`
- Nuvarande text: «Buss 869 går vardagar från Slakthuset vid Globen»
- Dom i dag: obekräftat; åtgärd: PRÖVA
- Rätt uppgift: Slakthuset (Globen) är första hållplats. Förklaringen har "Måndag–fredag", "Lördag, söndag och helgdag" och "Ingen trafik", men vilken dagtyp turerna hör till kan inte läsas. h869 gäller till 12 december 2026; på adressen v869.pdf ligger fortfarande den gamla tabellen (14 december 2025 till 12 december 2026), så ingen 869-tabell från 13 december 2026 har lästs.
- Källa och citat: v869.pdf: "Giltig 14 december 2025–18 juni 2026 samt 17 augusti–12 december 2026" (ingen 869-tabell från 13 december 2026 på adressen)

### f303-orno-012 – Ornö, `getting_there[1].desc` (kan inte prövas)

- Fil: `src/app/o/island-data.ts:2751`
- Nuvarande text: «Linje 19 angör Ornös östra sida (Ornöboda, Söderviken och Ornö kyrka)»
- Dom i dag: stämmer; åtgärd: BEHÅLL
- Rätt uppgift: Från 13 december 2026 heter linje 19 "Dalarö - Ornö (östra sidan) - Mefjärd"; w19.pdf gick inte att läsa, så vilka bryggor på östra Ornö som angörs i vinter har inte lästs.
- Källa och citat: waxholmsbolaget.linjetidtabeller.se: "19 | Dalarö - Ornö (östra sidan) - Mefjärd | 2026-12-13 till 2027-04-11" (w19.pdf gick inte att läsa)

### f303-orno-013 – Ornö, `getting_there[1].desc` (blir fel (odaterad))

- Fil: `src/app/o/island-data.ts:2751`
- Nuvarande text: «och linje 20 den västra (Björkösund och Lättinge)»
- Dom i dag: stämmer; åtgärd: PRECISERA
- Rätt uppgift: Från 13 december 2026 till 11 april 2027 (w20) angör linje 20 Hässelmara och Björkösund men inte Lättinge.
- Förslag till ny text: «Linje 19 angör Ornös östra sida (Ornöboda, Söderviken och Ornö kyrka) och linje 20 den västra (Björkösund och Lättinge; i vintertabellen 13 december 2026 till 11 april 2027 bara Björkösund).»
- Källa och citat: w20.pdf: "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027"; 20A bryggor "… Hässelmara (Ornö)", "Björkösund (Ornö)" (Lättinge saknas)

### f303-landsort-003 – Landsort, `getting_there[0].time` (blir fel)

- Fil: `src/app/o/island-data.ts:2915`
- Nuvarande text: «ca 1 h 15 min från Nynäshamns station»
- Dom i dag: stämmer; åtgärd: PRECISERA
- Rätt uppgift: Till 12 december 2026: buss 06.26 → Ankarudden 07.05, båt 07.10 → Landsort 07.40 = 1 h 14 min. Från 13 december 2026 (w29) tar båten 40 min: 07.10 → 07.50 = 1 h 24 min.
- Förslag till ny text: «ca 1 h 15 min från Nynäshamns station (ca 1 h 25 min med vintertabellen 13 december 2026 till 11 april 2027)»
- Källa och citat: w29.pdf: "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027"; Ankarudden "07.10" → Landsort "07.50" (alla turer 40 min)

### f303-landsort-005 – Landsort, `getting_there[0].desc` (blir fel)

- Fil: `src/app/o/island-data.ts:2915`
- Nuvarande text: «sedan Waxholmsbolagets båt 30 minuter till Landsort»
- Dom i dag: stämmer; åtgärd: PRECISERA
- Rätt uppgift: Till 12 december 2026: alla turer 30 min (två bryggor med tider, Krokskär X). Från 13 december 2026 till 11 april 2027 (w29): alla turer 40 min.
- Förslag till ny text: «sedan Waxholmsbolagets båt till Landsort, 30 minuter till 12 december 2026 och 40 minuter i vintertabellen 13 december 2026 till 11 april 2027»
- Källa och citat: w29.pdf: "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027"; Ankarudden "07.10" → Landsort "07.50" (alla turer 40 min)

### f303-landsort-007 – Landsort, `getting_there[0].desc#1` (inaktuell)

- Fil: `src/app/o/island-data.ts:2915`
- Nuvarande text: «båt 07.10, framme 07.40 (gäller 2 april till 18 juni och 17 augusti till 12 december 2026)»
- Dom i dag: stämmer; åtgärd: PRECISERA
- Rätt uppgift: Turerna 2901 och 2921: Ankarudden 07.10, Landsort 07.40. I w29 (13 december 2026 till 11 april 2027) är 07.10 framme 07.50.
- Förslag till ny text: «båt 07.10, framme 07.40 (gäller 2 april till 18 juni och 17 augusti till 12 december 2026; i vintertabellen 13 december 2026 till 11 april 2027 framme 07.50)»
- Källa och citat: w29.pdf: "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027"; Ankarudden "07.10" → Landsort "07.50" (alla turer 40 min)

### f303-nattaro-003 – Nåttarö, `getting_there[0].time` (blir fel (under isperiod))

- Fil: `src/app/o/island-data.ts:3562`
- Nuvarande text: «30 min»
- Dom i dag: stämmer; åtgärd: PRECISERA
- Rätt uppgift: Till 12 december 2026: Nynäshamn → Nåttarö 30 min på alla turer. I w22 (13 december 2026 till 11 april 2027) 30 min under isfri period (H) och 35 min under isperiod (I).
- Förslag till ny text: «30 min (35 min under isperiod i vintertabellen)»
- Källa och citat: w22.pdf: "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027"; rubriker "ONSDAG, FREDAG, LÖRDAG, SÖNDAG"; "H: Går under isfri period." "I: Går under isperiod."; tur 2201 "10.10, 10.40b", tur 2241 "10.10, 10.45b"; "b Beställ resan … minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."

### f303-nattaro-005 – Nåttarö, `getting_there[0].desc#1` (inaktuell)

- Fil: `src/app/o/island-data.ts:3562`
- Nuvarande text: «Vår- och hösttidtabellen (2 april till 18 juni och 17 augusti till 12 december 2026) har turer onsdag till söndag»
- Dom i dag: stämmer; åtgärd: PRECISERA
- Rätt uppgift: h22 har rubrikerna ONSDAG till SÖNDAG. Från 13 december 2026 (w22) går linjen onsdag, fredag, lördag och söndag, och vid Nåttarö gäller beställning: i 22A är Nåttarö märkt b (minst 1 timme innan avgång, senast kl. 17.00) på alla turer, och i 22B är turerna märkta B (minst 2 timmar innan) eller Nåttarö märkt b.
- Förslag till ny text: «Vår- och hösttidtabellen (2 april till 18 juni och 17 augusti till 12 december 2026) har turer onsdag till söndag, flera bara under delar av perioden. I vintertabellen 13 december 2026 till 11 april 2027 går båten onsdag, fredag, lördag och söndag, och Nåttarö angörs efter beställning minst en timme före avgång.»
- Källa och citat: w22.pdf: "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027"; rubriker "ONSDAG, FREDAG, LÖRDAG, SÖNDAG"; "H: Går under isfri period." "I: Går under isperiod."; tur 2201 "10.10, 10.40b", tur 2241 "10.10, 10.45b"; "b Beställ resan … minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."

### f303-fjardlang-004 – Fjärdlång, `getting_there[0].desc` (kan inte prövas)

- Fil: `src/app/o/island-data.ts:7789`
- Nuvarande text: «Waxholmsbolagets linje 19.»
- Dom i dag: stämmer; åtgärd: BEHÅLL
- Rätt uppgift: Från 13 december 2026 heter linje 19 "Dalarö - Ornö (östra sidan) - Mefjärd"; Fjärdlång finns inte i namnet, och w19.pdf gick inte att läsa.
- Källa och citat: waxholmsbolaget.linjetidtabeller.se: "19 | Dalarö - Ornö (östra sidan) - Mefjärd | 2026-12-13 till 2027-04-11" (w19.pdf gick inte att läsa)

### f303-fjardlang-011 – Fjärdlång, `getting_there[1].desc` (inaktuell)

- Fil: `src/app/o/island-data.ts:7791`
- Nuvarande text: «Vår och höst 2026 går en fredagstur med linje 19 från Strömkajen 16.25, framme 20.10.»
- Dom i dag: obekräftat; åtgärd: PRÖVA
- Rätt uppgift: Turerna 1925 och 1935 börjar 16.25 vid Strömkajen och har 20.10 i läsningen, men att 20.10 är Fjärdlång och att turen går fredagar kan inte paras. Restid/klockslag: WebFetch-texten tappar tomma kolumner, så tider kan inte paras säkert med hållplats eller brygga (läst 2026-11-29). Från 13 december 2026 heter linje 19 "Dalarö - Ornö (östra sidan) - Mefjärd", alltså ingen tur från Stockholm i vintertabellen.
- Källa och citat: waxholmsbolaget.linjetidtabeller.se: "19 | Dalarö - Ornö (östra sidan) - Mefjärd | 2026-12-13 till 2027-04-11" (w19.pdf gick inte att läsa)

### f303-kymmendo-004 – Kymmendö, `getting_there[0].desc` (kan inte prövas)

- Fil: `src/app/o/island-data.ts:8039`
- Nuvarande text: «Linje 19 (Stockholm, Dalarö, Ornö, Utö) stannar vid Kymmendö.»
- Dom i dag: stämmer; åtgärd: BEHÅLL
- Rätt uppgift: Kymmendö är bryggan efter Dalarö avg. i 19A. Från 13 december 2026 heter linjen "Dalarö - Ornö (östra sidan) - Mefjärd"; w19.pdf gick inte att läsa, så om Kymmendö angörs i vinter har inte lästs.
- Källa och citat: waxholmsbolaget.linjetidtabeller.se: "19 | Dalarö - Ornö (östra sidan) - Mefjärd | 2026-12-13 till 2027-04-11" (w19.pdf gick inte att läsa)

### f303-kymmendo-010 – Kymmendö, `getting_there[1].desc` (inaktuell)

- Fil: `src/app/o/island-data.ts:8041`
- Nuvarande text: «(gäller 2 april till 18 juni och 17 augusti till 12 december 2026)»
- Dom i dag: stämmer; åtgärd: PRECISERA
- Rätt uppgift: Från 13 december 2026 heter linje 19 "Dalarö - Ornö (östra sidan) - Mefjärd", alltså ingen tur från Stockholm i vintertabellen.
- Förslag till ny text: «Direktbåt på fredagar: Strömkajen 16.25, framme vid Kymmendö 19.15 (gäller 2 april till 18 juni och 17 augusti till 12 december 2026; vintertabellen 13 december 2026 till 11 april 2027 har ingen tur från Stockholm).»
- Källa och citat: waxholmsbolaget.linjetidtabeller.se: "19 | Dalarö - Ornö (östra sidan) - Mefjärd | 2026-12-13 till 2027-04-11" (w19.pdf gick inte att läsa)

### f303-kymmendo-016 – Kymmendö, `getting_there[2].desc` (kan inte prövas)

- Fil: `src/app/o/island-data.ts:8045`
- Nuvarande text: «därefter Waxholmsbåt linje 19 till Kymmendö»
- Dom i dag: stämmer; åtgärd: BEHÅLL
- Rätt uppgift: Gäller till 12 december 2026; vintertabellen för linje 19 (w19.pdf) gick inte att läsa.
- Källa och citat: waxholmsbolaget.linjetidtabeller.se: "19 | Dalarö - Ornö (östra sidan) - Mefjärd | 2026-12-13 till 2027-04-11" (w19.pdf gick inte att läsa)

### f303-morko-013 – Mörkö, `getting_there[2].desc` (inaktuell)

- Fil: `src/app/o/island-data.ts:8369`
- Nuvarande text: «SL-buss 727 Tumba station till Skanssundet (36 till 43 min enligt tidtabellen som gäller 7 april till 18 juni och 17 augusti till 12 december 2026)»
- Dom i dag: stämmer; åtgärd: PRECISERA
- Rätt uppgift: Alla 21 turer har fem tider (Tumba station, Vårsta centrum, Grödinge kyrka, Eldtomta, Skanssundet), så paren är säkra: 36 till 43 min. I v727 (13 december 2026 till 20 juni 2027) är restiden 33 till 41 min.
- Förslag till ny text: «SL-buss 727 Tumba station till Skanssundet (36 till 43 min enligt tidtabellen som gäller 7 april till 18 juni och 17 augusti till 12 december 2026, 33 till 41 min från 13 december 2026)»
- Källa och citat: v727.pdf: "Giltig 13 december 2026–20 juni 2027 samt 16 augusti–11 december 2027"; t.ex. "05.26 … 05.59", "14.49 … 15.30" (21 turer, 33 till 41 min)

### f303-musko-017 – Muskö, `getting_there[1].desc#7` (inaktuell)

- Fil: `src/app/o/island-data.ts:8443`
- Nuvarande text: «Höstens tabell gäller 17 augusti till 12 december 2026.»
- Dom i dag: stämmer; åtgärd: PRECISERA
- Rätt uppgift: Från 13 december 2026 gäller v849 (13 december 2026 till 20 juni 2027 samt 16 augusti till 11 december 2027), med samma hållplatser.
- Förslag till ny text: «Höstens tabell gäller 17 augusti till 12 december 2026; från 13 december 2026 gäller en ny tabell med samma hållplatser.»
- Källa och citat: v849.pdf: "Giltig 13 december 2026–20 juni 2027 samt 16 augusti–11 december 2027"

## Metod och begränsningar

- PDF:erna lästes med WebFetch, som tappar tomma kolumner. Restider och klockslag räknas därför som stämmer bara där varje tur har en tid vid varje rad i sammandraget: SL 727 (fem rader, alla turer fulla), SL 852 (tre rader), Waxholmsbolaget 20 (Ornö Bilfärjas turer med två tider), 22 (läst tur för tur) och 29 (två bryggor med tider). Övriga restider (839, 845, 849, 869, linje 19) är obekräftade.
- Antal turer per dagtyp kunde inte räknas i någon SL-tabell, eftersom dagtypsrubrikerna inte paras med kolumnerna i läsningen.
- Gick inte att läsa 2026-11-29: Waxholmsbolagets w19.pdf (vintertabell linje 19, client_error) och Trafikverkets nyhetssida om Muskötunneln (client_error). Inga speglar eller cacher prövades.
- På adressen v869.pdf ligger fortfarande tabellen 14 december 2025 till 12 december 2026; ingen tabell för buss 869 från 13 december 2026 har hittats.
- Oförändrat från 13 december enligt läsningen: buss 852 (samma turer), buss 845 (samma tider), linje 20 Ornö Bilfärja (samma sex vardagsturer, 25 min), buss 839 (redan beskriven på sajten med Handens station från 13 december).
