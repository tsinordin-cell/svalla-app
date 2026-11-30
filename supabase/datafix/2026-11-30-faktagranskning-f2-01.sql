-- 2026-11-30: Faktagranskning fas 2, omgång 01 (90 nya platser, Bjäre och Bohuslän). Kort 30ee45c3.
-- Varje värde belagt mot platsens egen sida eller kommunen/Länsstyrelsen/operatören; register i
-- /mnt/project-files/faktagranskning/f2-01/grupp-*.tsv. Gamla värdet står i varje where-villkor. Körs först efter Toms ja.
begin;
-- 2020 Baguetteria Båstad, phone. KÄLLA: https://www.2020baguetteria.se/copy-of-mölle-1 (läst 2026-11-30, f201-G1-006)
update restaurants set phone = '0725-99 20 20', updated_at = now() where id = '3c981005-5252-49c3-b748-81a685af1bab' and phone is not distinct from null;
-- 2020 Baguetteria Båstad, seasonality. KÄLLA: https://www.2020baguetteria.se/ (läst 2026-11-30, f201-G1-010)
update restaurants set seasonality = 'summer_only', updated_at = now() where id = '3c981005-5252-49c3-b748-81a685af1bab' and seasonality is not distinct from 'seasonal_unknown';
-- Almöns Bad & Camping, booking_url. KÄLLA: https://almonscamping.se/prislista-bokning/ (läst 2026-11-30, f201-G5-085)
update restaurants set booking_url = 'https://almonscamping.se/prislista-bokning/', updated_at = now() where id = 'a977157f-85ee-4307-8d68-345db36cc1de' and booking_url is not distinct from null;
-- Badholmens Vandrarhem, booking_url. KÄLLA: https://gasthamnsbolaget.se/boende-i-bohuslan/badholmens-vandrarhem/ (läst 2026-11-30, f201-G6-038)
update restaurants set booking_url = 'https://online.bookvisit.com/accommodation?channelId=c9e4398b-e358-482c-aa15-d04e6c626096', updated_at = now() where id = '464660bd-1df4-4968-94f6-66d78ee9c5d2' and booking_url is not distinct from null;
-- Badholmens Vandrarhem, phone. KÄLLA: https://gasthamnsbolaget.se/boende-i-bohuslan/badholmens-vandrarhem/ (läst 2026-11-30, f201-G6-037)
update restaurants set phone = '0707 40 73 63', updated_at = now() where id = '464660bd-1df4-4968-94f6-66d78ee9c5d2' and phone is not distinct from null;
-- Badholmens Vandrarhem, website. KÄLLA: https://gasthamnsbolaget.se/boende-i-bohuslan/badholmens-vandrarhem/ (läst 2026-11-30, f201-G6-036)
update restaurants set website = 'https://gasthamnsbolaget.se/boende-i-bohuslan/badholmens-vandrarhem/', updated_at = now() where id = '464660bd-1df4-4968-94f6-66d78ee9c5d2' and website is not distinct from null;
-- Badkrukan Beachclub, seasonality. KÄLLA: https://bastadhamnrestauranger.nu/ (läst 2026-11-30, f201-G1-019)
update restaurants set seasonality = 'summer_only', updated_at = now() where id = '805171c9-882d-4591-8680-5deb1dd89207' and seasonality is not distinct from 'seasonal_unknown';
-- Bistro Solsidan, Båstad, seasonality. KÄLLA: https://www.solsidanbastad.com/ (läst 2026-11-30, f201-G1-041)
update restaurants set seasonality = 'summer_only', updated_at = now() where id = '69d82acd-d814-4744-8501-bc0955a734a5' and seasonality is not distinct from 'seasonal_unknown';
-- Bjärekusten med Hovs hallar, website. KÄLLA: https://www.lansstyrelsen.se/skane/besoksmal/naturreservat/bastad/bjarekusten-med-hovs-hallar.html (läst 2026-11-30, f201-G3-072)
update restaurants set website = 'https://www.lansstyrelsen.se/skane/besoksmal/naturreservat/bastad/bjarekusten-med-hovs-hallar.html', updated_at = now() where id = 'bdfa1fc0-68ee-4a08-9329-b252c9ffe1c0' and website is not distinct from null;
-- Bovallstrands gästhamn, description. KÄLLA: https://www.sotenas.se/uppleva--gora/idrott-motion-och-friluftsliv/friluftsliv-och-motion/batar-och-hamnar/gasthamnar/bovallstrands-gasthamn (läst 2026-11-30, f201-G6-063)
update restaurants set description = 'Liten kommunal gästhamn med cirka 70 platser i yttre delen av Bottnefjorden, nära restauranger och service i Bovallstrand. Hamnservice: dusch, WC, tvättmaskin/torktumlare, färskvatten, el, wifi och sopor. Platser bokas via Dockspot.se.', updated_at = now() where id = '59c67788-ae9f-4055-a4a3-c9c2160999be' and description is not distinct from 'Liten kommunal gästhamn med cirka 70 platser i inloppet till Bottnafjorden, nära restauranger och service i Bovallstrand.';
-- Bovallstrands gästhamn, opening_hours. KÄLLA: https://www.sotenas.se/uppleva--gora/idrott-motion-och-friluftsliv/friluftsliv-och-motion/batar-och-hamnar/gasthamnar/bovallstrands-gasthamn (läst 2026-11-30, f201-G6-065)
update restaurants set opening_hours = 'Öppet alla dagar v25–33. Personal på plats under högsäsong v25–33.', updated_at = now() where id = '59c67788-ae9f-4055-a4a3-c9c2160999be' and opening_hours is not distinct from null;
-- Brygghuset Fiskebäckskil, booking_url. KÄLLA: https://brygghusetkrog.se (läst 2026-11-30, f201-G7-082)
update restaurants set booking_url = 'https://www.brygghusetkrog.se/boka-bord/', updated_at = now() where id = '0c8cdc5b-9de4-47f8-9d3b-18c15a0c11e4' and booking_url is not distinct from null;
-- Båstad Hamn, booking_url. KÄLLA: https://bastadhamn.se/gasthamn/ (läst 2026-11-30, f201-G1-026)
update restaurants set booking_url = 'https://www.dockspot.com/sv/docks/103-bastad', updated_at = now() where id = '77171ab9-92f5-4d2b-855f-ace0cbb01e8d' and booking_url is not distinct from null;
-- Båstad Hamn, phone. KÄLLA: https://bastadhamn.se/gasthamn/ (läst 2026-11-30, f201-G1-025)
update restaurants set phone = '0730-93 35 22', updated_at = now() where id = '77171ab9-92f5-4d2b-855f-ace0cbb01e8d' and phone is not distinct from null;
-- Caravan Club Norrviken, booking_url. KÄLLA: https://caravanclub.se/camping/norrviken/ (läst 2026-11-30, f201-G4-018)
update restaurants set booking_url = 'https://ccnorrviken.dlbookit.se', updated_at = now() where id = '88559a70-84e8-446b-9aa2-8e7c019d11e8' and booking_url is not distinct from null;
-- Caravan Club Norrviken, phone. KÄLLA: https://caravanclub.se/camping/norrviken/ (läst 2026-11-30, f201-G4-017)
update restaurants set phone = '0431-36 91 70', updated_at = now() where id = '88559a70-84e8-446b-9aa2-8e7c019d11e8' and phone is not distinct from null;
-- Daftö Resort, booking_url. KÄLLA: https://www.dafto.se (läst 2026-11-30, f201-G6-089)
update restaurants set booking_url = 'https://www.dafto.se/boka', updated_at = now() where id = '6719ad14-33f5-4469-ab7b-ee0a1b6e2ad2' and booking_url is not distinct from null;
-- Daftö Resort, description. KÄLLA: https://www.dafto.se/en/about-dafto (läst 2026-11-30, f201-G6-090)
update restaurants set description = 'Äventyrsanläggning med pirattema ca 5 km söder om Strömstad med boende (camping, stuga, tematiserade stugor och Pirathotell), restauranger och en gästhamn med 14 platser med el för båtar upp till 11 meter. Anläggningen har öppet året runt.', updated_at = now() where id = '6719ad14-33f5-4469-ab7b-ee0a1b6e2ad2' and description is not distinct from 'Äventyrsanläggning med piratema ca 5 km söder om Strömstad med boende, restauranger och en gästhamn med 14 platser för båtar upp till 11 meter.';
-- Dyrön norra brygga, seasonality. KÄLLA: https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014636100000/ (läst 2026-11-30, f201-G7-007)
update restaurants set seasonality = 'year_round', updated_at = now() where id = 'c4d90a16-e43e-4a6f-9b13-55f286a27039' and seasonality is not distinct from 'seasonal_unknown';
-- Edshultshalls gästhamn, opening_hours. KÄLLA: https://www.orust.se/uppleva-och-gora/gasthamnar/edshultshalls-gasthamn (läst 2026-11-30, f201-G7-062)
update restaurants set opening_hours = 'Öppen 1 maj–31 augusti', updated_at = now() where id = 'd76dae45-2597-4f5d-b774-40203d0115b9' and opening_hours is not distinct from null;
-- First Camp Edsvik Grebbestad, seasonality. KÄLLA: https://firstcamp.se/destination/edsvik-grebbestad/ (läst 2026-11-30, f201-G8-052)
update restaurants set seasonality = 'year_round', updated_at = now() where id = 'd93ef6a2-61cb-45f4-868d-2fe6eafd106f' and seasonality is not distinct from 'seasonal_unknown';
-- First Camp Torekov - Båstad, phone. KÄLLA: https://firstcamp.se/destination/torekov-bastad/ (läst 2026-11-30, f201-G4-055)
update restaurants set phone = '+46 431-36 45 25', updated_at = now() where id = '0ccf2f46-a174-41c7-8a63-16d853a12a50' and phone is not distinct from null;
-- Fiskebäckskils brygga, seasonality. KÄLLA: https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014484700000/ (läst 2026-11-30, f201-G7-090)
update restaurants set seasonality = 'year_round', updated_at = now() where id = '286c17e8-e330-4a95-8e48-f332b81e3a66' and seasonality is not distinct from 'seasonal_unknown';
-- Fiskekajen, seasonality. KÄLLA: https://bastadhamnrestauranger.nu/ (läst 2026-11-30, f201-G1-056)
update restaurants set seasonality = 'summer_only', updated_at = now() where id = '2ac988d3-01d1-4ed5-8483-44311a646bff' and seasonality is not distinct from 'seasonal_unknown';
-- Fjällbacka Camping, booking_url. KÄLLA: https://fjallbackacamping.se (läst 2026-11-30, f201-G8-034)
update restaurants set booking_url = 'https://fjallbackacamping.se/boka/', updated_at = now() where id = '11340ab9-d8d5-40a7-a9dd-437f89ee0dec' and booking_url is not distinct from null;
-- Fyrbostäderna Hallands Väderö, phone. KÄLLA: https://hallandsvadero.se/fyrplatsen/ (läst 2026-11-30, f201-G3-005)
update restaurants set phone = '076-138 35 91', updated_at = now() where id = 'f6f20872-67b0-46f2-8229-ea9bd136c88e' and phone is not distinct from null;
-- G. Swensons Krog, booking_url. KÄLLA: https://www.swensons.se/ (läst 2026-11-30, f201-G4-068)
update restaurants set booking_url = 'https://app.waiteraid.com/reservation/?hash=b006761505708226c0901b91f0098748&version=new', updated_at = now() where id = 'ff41e0a9-a35f-40b2-b0c2-4aa0c43460c9' and booking_url is not distinct from null;
-- G. Swensons Krog, opening_hours. KÄLLA: https://www.swensons.se/ (läst 2026-11-30, f201-G4-072)
update restaurants set opening_hours = 'Säsong mitten av mars–slutet av november. Helger: fredag 17–23 (after work 17–19, middag från 19), lördag 12–23, söndag 12–15. 5–18 juni alla kvällar från 18. Midsommarafton stängt. Midsommardag–23 augusti alla dagar lunch och middag. Helger från 28 augusti. (Öppettider 2026)', updated_at = now() where id = 'ff41e0a9-a35f-40b2-b0c2-4aa0c43460c9' and opening_hours is not distinct from null;
-- G. Swensons Krog, phone. KÄLLA: https://www.swensons.se/ (läst 2026-11-30, f201-G4-067)
update restaurants set phone = '0431-364590', updated_at = now() where id = 'ff41e0a9-a35f-40b2-b0c2-4aa0c43460c9' and phone is not distinct from null;
-- GrebbestadFjorden, booking_url. KÄLLA: http://www.grebbestadfjorden.com/ (läst 2026-11-30, f201-G8-064)
update restaurants set booking_url = 'https://v3.onlinebooking.dk/v3grebbest', updated_at = now() where id = 'a7d98340-314c-4eaa-8e4f-e8f4b24c559c' and booking_url is not distinct from null;
-- GrebbestadFjorden, seasonality. KÄLLA: http://www.grebbestadfjorden.com/ (läst 2026-11-30, f201-G8-063)
update restaurants set seasonality = 'year_round', updated_at = now() where id = 'a7d98340-314c-4eaa-8e4f-e8f4b24c559c' and seasonality is not distinct from 'seasonal_unknown';
-- Grundsunds Marina, opening_hours. KÄLLA: https://grundsundsmarina.se/tjanster/ (läst 2026-11-30, f201-G9-013)
update restaurants set opening_hours = 'Sjömack: öppen året om, dygnet runt', updated_at = now() where id = 'e2e06e9e-fe16-4b5f-b517-8c30e11a43ff' and opening_hours is not distinct from null;
-- Grundsunds gästhamn, phone. KÄLLA: https://hamn.lysekil.se/sv/Kontakt (läst 2026-11-30, f201-G8-104)
update restaurants set phone = '0523-61 30 64', updated_at = now() where id = 'd3001e80-2ed2-484e-a40a-e2327835b678' and phone is not distinct from null;
-- Gullmarsstrand Hotell & Konferens, booking_url. KÄLLA: https://gullmarsstrand.se (läst 2026-11-30, f201-G8-010)
update restaurants set booking_url = 'https://boka.gullmarsstrand.se/accommodation/list?channelId=10184595-f3d2-4ce1-a71f-b1ecc451d259', updated_at = now() where id = '7ee8e50d-ad63-4b4e-b278-fb92452f8da5' and booking_url is not distinct from null;
-- Gullmarsstrand Hotell & Konferens, seasonality. KÄLLA: https://gullmarsstrand.se (läst 2026-11-30, f201-G8-009)
update restaurants set seasonality = 'year_round', updated_at = now() where id = '7ee8e50d-ad63-4b4e-b278-fb92452f8da5' and seasonality is not distinct from 'seasonal_unknown';
-- Hallands Väderö naturreservat, website. KÄLLA: https://www.lansstyrelsen.se/skane/besoksmal/naturreservat/bastad/hallands-vadero.html (läst 2026-11-30, f201-G3-033)
update restaurants set website = 'https://www.lansstyrelsen.se/skane/besoksmal/naturreservat/bastad/hallands-vadero.html', updated_at = now() where id = 'c52bc501-a20f-4f3e-97ab-4297d68af56c' and website is not distinct from null;
-- Hamnkrogen Torekov, booking_url. KÄLLA: https://hamnkrogentorekov.se/kontakt/ (läst 2026-11-30, f201-G4-080)
update restaurants set booking_url = 'https://hamnkrogentorekov.se/kontakt/', updated_at = now() where id = '88fda463-1c80-43da-9da8-866a020433cb' and booking_url is not distinct from null;
-- Hamnkrogen Torekov, phone. KÄLLA: https://hamnkrogentorekov.se/kontakt/ (läst 2026-11-30, f201-G4-079)
update restaurants set phone = '0431 36 44 00', updated_at = now() where id = '88fda463-1c80-43da-9da8-866a020433cb' and phone is not distinct from null;
-- Hotel Riviera Strand, opening_hours. KÄLLA: https://hotelrivierastrand.se/kontakt/oppettider/ (läst 2026-11-30, f201-G1-063)
update restaurants set opening_hours = 'Öppet alla dagar (undantag kan förekomma)', updated_at = now() where id = '3869d681-0cbc-43d0-8cf0-5d41a5946e61' and opening_hours is not distinct from null;
-- Hotel Riviera Strand, phone. KÄLLA: https://hotelrivierastrand.se/ (läst 2026-11-30, f201-G1-062)
update restaurants set phone = '+46 431 785 00', updated_at = now() where id = '3869d681-0cbc-43d0-8cf0-5d41a5946e61' and phone is not distinct from null;
-- Hotel Riviera Strand, seasonality. KÄLLA: https://hotelrivierastrand.se/kontakt/oppettider/ (läst 2026-11-30, f201-G1-067)
update restaurants set seasonality = 'year_round', updated_at = now() where id = '3869d681-0cbc-43d0-8cf0-5d41a5946e61' and seasonality is not distinct from 'seasonal_unknown';
-- Hotel Skansen, opening_hours. KÄLLA: https://hotelskansen.se/kontakta-oss/oppettider/ (läst 2026-11-30, f201-G1-074)
update restaurants set opening_hours = 'Bemannat dygnet runt, nästan alla dagar på året', updated_at = now() where id = '53b12c72-13aa-4380-9583-d625e9f1945b' and opening_hours is not distinct from null;
-- Hotel Skansen, phone. KÄLLA: https://hotelskansen.se/kontakta-oss/oppettider/ (läst 2026-11-30, f201-G1-073)
update restaurants set phone = '+46 431 55 82 11', updated_at = now() where id = '53b12c72-13aa-4380-9583-d625e9f1945b' and phone is not distinct from null;
-- Hotel Skansen, seasonality. KÄLLA: https://hotelskansen.se/ (läst 2026-11-30, f201-G1-080)
update restaurants set seasonality = 'year_round', updated_at = now() where id = '53b12c72-13aa-4380-9583-d625e9f1945b' and seasonality is not distinct from 'seasonal_unknown';
-- Hotel Strana, booking_url. KÄLLA: https://www.hotelstrana.com (läst 2026-11-30, f201-G9-075)
update restaurants set booking_url = 'https://online.bookvisit.com/v2/widget/WidgetNewWindowStart?channelId=13b7ce7b-554a-4ab1-a5c8-301526587eab&culture=sv-SE', updated_at = now() where id = '30053284-44fb-4e52-ac6e-3ac5630a4f4e' and booking_url is not distinct from null;
-- Hotell & Restaurang Hovs Hallar, booking_url. KÄLLA: https://hovshallar.com/ (läst 2026-11-30, f201-G3-086)
update restaurants set booking_url = 'https://online.bookvisit.com/accommodation/list?channelId=7715c00c-3b04-4096-a7f2-ae0dfb690593', updated_at = now() where id = 'a5dd069a-c108-4ac2-8d1c-0e769d264500' and booking_url is not distinct from null;
-- Hotell & Restaurang Hovs Hallar, phone. KÄLLA: https://hovshallar.com/ (läst 2026-11-30, f201-G3-085)
update restaurants set phone = '0431-44 83 70', updated_at = now() where id = 'a5dd069a-c108-4ac2-8d1c-0e769d264500' and phone is not distinct from null;
-- Hållö fyr, description. KÄLLA: https://hallofyr.se (läst 2026-11-30, f201-G9-106)
update restaurants set description = 'Bohusläns äldsta fyr, tänd 1842. Fyren och fyrhuset är öppna dagligen från midsommar till mitten av augusti med guider på plats, under vår och höst kan privat guidning bokas.', updated_at = now() where id = '09994979-f3dd-4027-9eba-87a4941a3721' and description is not distinct from 'Bohusläns äldsta fyr, tänd 1842. Fyren och fyrhuset är öppna dagligen från midsommar till mitten av augusti med guider på plats, övrig tid kan guidning bokas.';
-- ICA Nära Grundsund, opening_hours. KÄLLA: https://www.ica.se/butiker/nara/lysekil/ica-nara-grundsund-1004526/ (läst 2026-11-30, f201-G9-026)
update restaurants set opening_hours = 'Mån-fre 9-19, lör 9-16, sön 10-16', updated_at = now() where id = '20cbf4cd-1eae-4295-83cf-02f5cfa80456' and opening_hours is not distinct from null;
-- ICA Nära Grundsund, website. KÄLLA: https://www.ica.se/butiker/nara/lysekil/ica-nara-grundsund-1004526/ (läst 2026-11-30, f201-G9-019)
update restaurants set website = 'https://www.ica.se/butiker/nara/lysekil/ica-nara-grundsund-1004526/', updated_at = now() where id = '20cbf4cd-1eae-4295-83cf-02f5cfa80456' and website is not distinct from null;
-- ICA Nära Torekov, opening_hours. KÄLLA: https://www.ica.se/butiker/nara/bastad/ica-nara-torekov-1003817 (läst 2026-11-30, f201-G4-094)
update restaurants set opening_hours = 'Alla dagar 9–20. Julafton 9–14, nyårsafton 9–17, nyårsdagen 12–20.', updated_at = now() where id = '5900f7a3-dfdc-46bf-8206-1601c4e4a57a' and opening_hours is not distinct from null;
-- ICA Nära Torekov, phone. KÄLLA: https://www.ica.se/butiker/nara/bastad/ica-nara-torekov-1003817 (läst 2026-11-30, f201-G4-091)
update restaurants set phone = '0431 363131', updated_at = now() where id = '5900f7a3-dfdc-46bf-8206-1601c4e4a57a' and phone is not distinct from null;
-- Linas Brygga, booking_url. KÄLLA: https://linasbrygga.se (läst 2026-11-30, f201-G7-049)
update restaurants set booking_url = 'https://linasbrygga.se/boende/#boka', updated_at = now() where id = '892493a3-6f67-4709-937d-5ff2430ddb4d' and booking_url is not distinct from null;
-- Linas Brygga, opening_hours. KÄLLA: https://linasbrygga.se/mack/ (läst 2026-11-30, f201-G7-048)
update restaurants set opening_hours = 'Sjömacken: öppen året runt, dygnet runt (betalning med Visa/Mastercard).', updated_at = now() where id = '892493a3-6f67-4709-937d-5ff2430ddb4d' and opening_hours is not distinct from null;
-- Malens havsbad, description. KÄLLA: https://www.bastad.se/uppleva-och-gora/idrott-motion-och-friluftsliv/friluftsliv-och-motion/badplatser.html (läst 2026-11-30, f201-G1-089)
update restaurants set description = 'Drygt 1 km lång sandstrand från centrala Båstad till Hemmeslövs strand och Stensåns mynning, med mycket långgrunt vatten. Malens havsbad är ett EU-bad med två badbryggor, en vid Tångvägen och en vid Havsbadsvägen.', updated_at = now() where id = 'f255b19e-a9fc-4740-bfe5-96334b00a5fd' and description is not distinct from 'Drygt 1 km lång sandstrand från centrala Båstad till Eskilstorps strand och Stensåns mynning, med mycket långgrunt vatten. Malens havsbad är ett EU-bad med flera badbryggor.';
-- Mamas Italian, booking_url. KÄLLA: https://www.mamas.nu/ (läst 2026-11-30, f201-G1-095)
update restaurants set booking_url = 'https://app.bokabord.se/reservation/?hash=588402708df79f7e0141dd402bf41e4f', updated_at = now() where id = 'c3774d19-47e8-4689-aa90-834d154370ca' and booking_url is not distinct from null;
-- Museet i Hälleviksstrand, opening_hours. KÄLLA: https://morlanda.org (läst 2026-11-30, f201-G9-084)
update restaurants set opening_hours = 'Vissa lördagar kl 12-15 under sommarsäsongen och i december', updated_at = now() where id = '769825e7-456e-4b72-a006-ac6f281d8908' and opening_hours is not distinct from null;
-- Papas, booking_url. KÄLLA: https://papas.nu/ (läst 2026-11-30, f201-G2-011)
update restaurants set booking_url = 'https://app.bokabord.se/reservation/?hash=62383400fe7a64df3244ecdc56a588ef', updated_at = now() where id = '32fb3243-65e1-4c4b-91cc-a6c2d4fd4f7b' and booking_url is not distinct from null;
-- Papas, phone. KÄLLA: https://papas.nu/ (läst 2026-11-30, f201-G2-009)
update restaurants set phone = '0431-789 89', updated_at = now() where id = '32fb3243-65e1-4c4b-91cc-a6c2d4fd4f7b' and phone is not distinct from null;
-- Pelles rökeri, booking_url. KÄLLA: https://www.pellesrokeri.com/ (läst 2026-11-30, f201-G9-039)
update restaurants set booking_url = 'https://cloud.caspeco.se/public/webBooking?system=se_pelgru&unitId=16', updated_at = now() where id = 'd891158d-04ca-4d62-a46c-d5ef35cac2e0' and booking_url is not distinct from null;
-- Pepe's Bodega, booking_url. KÄLLA: https://www.pepesbodega.se/ (läst 2026-11-30, f201-G2-020)
update restaurants set booking_url = 'https://app.waiteraid.com/reservation/?hash=e034d4bb7039cc8fd3ee1fbdc41a6d99&version=new&mealid=4879', updated_at = now() where id = '61bc96d4-70e0-4151-9f8f-2ac86babed70' and booking_url is not distinct from null;
-- RAVINEN Café & Bistro, name. KÄLLA: https://www.ravinenkultur.se/cafe-bistro/ (läst 2026-11-30, f201-G4-001)
update restaurants set name = 'Ravinen Café & Bistro', updated_at = now() where id = '5686abff-aa97-4bc5-bc0d-3a34998c43f5' and name is not distinct from 'RAVINEN Café & Bistro';
-- RAVINEN Café & Bistro, opening_hours. KÄLLA: https://www.ravinenkultur.se/oppettider-entrepriser/ (läst 2026-11-30, f201-G4-009)
update restaurants set opening_hours = 'Onsdag–söndag 11–17. Måndag och tisdag stängt. Stängt 11 januari–5 februari (utställningsbyte), julafton, juldagen, annandagen, nyårsafton och nyårsdagen.', updated_at = now() where id = '5686abff-aa97-4bc5-bc0d-3a34998c43f5' and opening_hours is not distinct from null;
-- Rapps Konditori, phone. KÄLLA: https://www.rappskonditori.se/kontakt/ (läst 2026-11-30, f201-G5-006)
update restaurants set phone = '0431-36 43 30', updated_at = now() where id = '2cdb80b6-e6f7-4ee5-905d-b8e8206381ee' and phone is not distinct from null;
-- Restaurang Packhuset, booking_url. KÄLLA: https://www.dafto.se/ata/restaurang-packhuset (läst 2026-11-30, f201-G6-103)
update restaurants set booking_url = 'https://3.bordsbokaren.se/?i=3144&k=500H4jKd', updated_at = now() where id = 'a0671af1-1d2a-4b2a-b6bc-52ba5ebb3466' and booking_url is not distinct from null;
-- Restaurang Packhuset, description. KÄLLA: https://www.dafto.se/ata/restaurang-packhuset (läst 2026-11-30, f201-G6-106)
update restaurants set description = 'Restaurang på Daftö Resort som serverar frukost, lunch och middag under sommartid och storhelger, med bland annat hamburgare, pizza och rätter med fisk och skaldjur. Man kan sitta i den tematiserade miljön inne eller på uteserveringen med utsikt över poolområdet, och under storhelger och när det är underhållning på scenen rekommenderas bordsbokning.', updated_at = now() where id = 'a0671af1-1d2a-4b2a-b6bc-52ba5ebb3466' and description is not distinct from 'Restaurang på Daftö Resort som har öppet under vår, sommar och höst, med bland annat hamburgare, pizza och rätter med fisk och skaldjur.';
-- Restaurang Packhuset, opening_hours. KÄLLA: https://www.dafto.se/ata/restaurang-packhuset (läst 2026-11-30, f201-G6-104)
update restaurants set opening_hours = 'Frukost varje dag från påsk till november. Frukost, lunch och middag under sommartid och storhelger.', updated_at = now() where id = 'a0671af1-1d2a-4b2a-b6bc-52ba5ebb3466' and opening_hours is not distinct from null;
-- Saltvik Camping, booking_url. KÄLLA: http://www.saltvikscamping.se/ (läst 2026-11-30, f201-G8-075)
update restaurants set booking_url = 'https://bokning4.paxess.se/saltvik2', updated_at = now() where id = 'b7575893-6f0d-49d9-ba18-80edb6d97b8a' and booking_url is not distinct from null;
-- Saltvik Camping, seasonality. KÄLLA: http://www.saltvikscamping.se/ (läst 2026-11-30, f201-G8-074)
update restaurants set seasonality = 'year_round', updated_at = now() where id = 'b7575893-6f0d-49d9-ba18-80edb6d97b8a' and seasonality is not distinct from 'seasonal_unknown';
-- Sand, booking_url. KÄLLA: https://hotelskansen.se/en/food-drinks/ (läst 2026-11-30, f201-G2-031)
update restaurants set booking_url = 'https://hotelskansen.se/en/book-table/', updated_at = now() where id = '2b856a08-2eca-42e9-8231-0d91c1e814ca' and booking_url is not distinct from null;
-- Sand, opening_hours. KÄLLA: https://hotelskansen.se/en/hours/ (läst 2026-11-30, f201-G2-030)
update restaurants set opening_hours = 'Frukost mån–fre 07:00–10:00, lör–sön 07:00–10:30; lunch mån–fre 11:30–14:00, lör–sön 12:00–15:00; middag (à la carte) mån–sön 17:30–22:00', updated_at = now() where id = '2b856a08-2eca-42e9-8231-0d91c1e814ca' and opening_hours is not distinct from null;
-- Sand, phone. KÄLLA: https://hotelskansen.se/en/food-drinks/ (läst 2026-11-30, f201-G2-029)
update restaurants set phone = '+46 431 55 81 09', updated_at = now() where id = '2b856a08-2eca-42e9-8231-0d91c1e814ca' and phone is not distinct from null;
-- Skogvaktargården, phone. KÄLLA: https://hallandsvadero.se/skogvaktargarden/ (läst 2026-11-30, f201-G3-061)
update restaurants set phone = '072-219 37 10', updated_at = now() where id = '765b86da-8186-45f9-a799-c895511de4cc' and phone is not distinct from null;
-- Sommardepån Fik & Butik, opening_hours. KÄLLA: https://grundsundsmarina.se/tjanster/ (läst 2026-11-30, f201-G9-051)
update restaurants set opening_hours = 'Juni-september', updated_at = now() where id = 'f8adebbe-6a1f-4993-a333-4529bf18ff48' and opening_hours is not distinct from null;
-- Sommardepån Fik & Butik, website. KÄLLA: https://grundsundsmarina.se/tjanster/ (läst 2026-11-30, f201-G9-046)
update restaurants set website = 'https://grundsundsmarina.se/tjanster/', updated_at = now() where id = 'f8adebbe-6a1f-4993-a333-4529bf18ff48' and website is not distinct from null;
-- TanumStrand SPA & Resort, booking_url. KÄLLA: https://www.tanumstrand.se/ (läst 2026-11-30, f201-G8-099)
update restaurants set booking_url = 'https://book.tanumstrand.se/accommodation?channelId=0683e62c-caa8-4c54-950d-061cd7111893', updated_at = now() where id = 'bb70cc31-d2b0-42c7-b84b-3b72c3c66b54' and booking_url is not distinct from null;
-- TanumStrand gästhamn, booking_url. KÄLLA: https://tanumstrand.se/gasthamn/ (läst 2026-11-30, f201-G8-087)
update restaurants set booking_url = 'https://www.dockspot.com/sv/docks/136-tanumstrand', updated_at = now() where id = '474a00c0-a1a2-4ca3-891f-1b5b801f4caf' and booking_url is not distinct from null;
-- Tempo Båstad Gamlegården, opening_hours. KÄLLA: https://www.tempo.se/butiker/tempo-bastad-gamlegarden/ (läst 2026-11-30, f201-G2-058)
update restaurants set opening_hours = 'Alla dagar 08–20 (bemannat); obemannat alla dagar 20–08', updated_at = now() where id = 'e6bc3d2f-084b-4940-a60a-dceafcd814c5' and opening_hours is not distinct from null;
-- Tempo Båstad Gamlegården, phone. KÄLLA: https://www.tempo.se/butiker/tempo-bastad-gamlegarden/ (läst 2026-11-30, f201-G2-057)
update restaurants set phone = '0431-73880', updated_at = now() where id = 'e6bc3d2f-084b-4940-a60a-dceafcd814c5' and phone is not distinct from null;
-- Tempo Skaftöhallen, opening_hours. KÄLLA: https://www.tempo.se/butiker/tempo-lysekil-fiskebackskil/ (läst 2026-11-30, f201-G8-020)
update restaurants set opening_hours = 'Mån–fre 09–19, lör 09–16, sön 10–16', updated_at = now() where id = 'e89ebb18-fffa-4cb8-a1c8-626ac789d20b' and opening_hours is not distinct from null;
-- Tempo Skaftöhallen, website. KÄLLA: https://www.tempo.se/butiker/tempo-lysekil-fiskebackskil/ (läst 2026-11-30, f201-G8-014)
update restaurants set website = 'https://www.tempo.se/butiker/tempo-lysekil-fiskebackskil/', updated_at = now() where id = 'e89ebb18-fffa-4cb8-a1c8-626ac789d20b' and website is not distinct from null;
-- The Boathouse, booking_url. KÄLLA: https://www.boathousebastad.com/ (läst 2026-11-30, f201-G2-070)
update restaurants set booking_url = 'https://app.waiteraid.com/reservation/?hash=a8307134a7e10036d7f6fbd7ab42fa30&version=new', updated_at = now() where id = '2156db8b-7c32-44d7-b9cf-cef5cb9016fe' and booking_url is not distinct from null;
-- The Boathouse, phone. KÄLLA: https://www.boathousebastad.com/ (läst 2026-11-30, f201-G2-068)
update restaurants set phone = '+46 73 412 19 00', updated_at = now() where id = '2156db8b-7c32-44d7-b9cf-cef5cb9016fe' and phone is not distinct from null;
-- Torekov Hotell, booking_url. KÄLLA: https://torekovhotell.se/kontakt/ (läst 2026-11-30, f201-G5-024)
update restaurants set booking_url = 'https://online.bookvisit.com/accommodation/list?channelId=4526cfd6-15c5-4f11-b241-7d520ab4cfe2', updated_at = now() where id = '5ec1ef30-fac6-4e64-b906-e3bcd7bcbbc6' and booking_url is not distinct from null;
-- Torekov Hotell, phone. KÄLLA: https://torekovhotell.se/kontakt/ (läst 2026-11-30, f201-G5-023)
update restaurants set phone = '+46 431-47 16 00', updated_at = now() where id = '5ec1ef30-fac6-4e64-b906-e3bcd7bcbbc6' and phone is not distinct from null;
-- Torekovs hamn, phone. KÄLLA: https://torekovshamn.se/ (läst 2026-11-30, f201-G5-035)
update restaurants set phone = '0431-36 35 34', updated_at = now() where id = '4f9dd5cb-6850-46aa-bef9-df50231b28d4' and phone is not distinct from null;
-- Tömning, Båstad Hamn, phone. KÄLLA: https://bastadhamn.se/gasthamn/ (läst 2026-11-30, f201-G2-078)
update restaurants set phone = '0730-93 35 22', updated_at = now() where id = 'd54a241a-9ba5-45d3-9926-8b7dc9b6ce24' and phone is not distinct from null;
-- Tömning, Torekovs hamn, phone. KÄLLA: https://torekovshamn.se/gastseglare/faciliteter (läst 2026-11-30, f201-G5-014)
update restaurants set phone = '0431-36 35 34', updated_at = now() where id = '013ef73e-ee00-4dbf-9f19-20deb9b7afc1' and phone is not distinct from null;
-- Verandan, booking_url. KÄLLA: https://verandanbastad.se/ (läst 2026-11-30, f201-G2-089)
update restaurants set booking_url = 'https://verandanbastad.se/boka-bord-bastad/', updated_at = now() where id = '7e25aab4-852f-44eb-9108-c5bfeb7af7cc' and booking_url is not distinct from null;
-- Verandan, description. KÄLLA: https://verandanbastad.se/ (läst 2026-11-30, f201-G2-087)
update restaurants set description = 'Restaurang på Strandpromenaden i Båstad med vedugnspizza, pasta och italiensk husman. Dagtid finns även glass och enklare fika. Säsongsöppen; enligt restaurangen öppnar den igen i maj 2027.', updated_at = now() where id = '7e25aab4-852f-44eb-9108-c5bfeb7af7cc' and description is not distinct from 'Restaurang på Strandpromenaden i Båstad med vedugnspizza, pasta och italiensk husman. Dagtid finns även glass och enklare fika.';
-- Verandan, phone. KÄLLA: https://verandanbastad.se/ (läst 2026-11-30, f201-G2-088)
update restaurants set phone = '+46 (0)738-13 32 32', updated_at = now() where id = '7e25aab4-852f-44eb-9108-c5bfeb7af7cc' and phone is not distinct from null;
-- Väderötrafiken, booking_url. KÄLLA: https://vaderotrafiken.se/sv (läst 2026-11-30, f201-G5-058)
update restaurants set booking_url = 'https://vaderotrafiken.se/sv/search', updated_at = now() where id = '2289a7df-1a3f-4ab9-bc1f-821e86a732cf' and booking_url is not distinct from null;
-- Väderötrafiken, phone. KÄLLA: https://vaderotrafiken.se/sv (läst 2026-11-30, f201-G5-057)
update restaurants set phone = '0431-36 30 45', updated_at = now() where id = '2289a7df-1a3f-4ab9-bc1f-821e86a732cf' and phone is not distinct from null;
-- Åstols hamn, description. KÄLLA: http://astolshamn.se/ (läst 2026-11-30, f201-G6-017)
update restaurants set description = 'Gästhamn med plats för uppemot 75 båtar, med långsidesförtöjning längs kaj på södra sidan och stävförtöjning med boj (längs träbrygga) eller mooringlina (längs betongkaj) på norra sidan. Hamnen är väl skyddad från västan.', updated_at = now() where id = 'e0d3f1f0-99ee-4f52-ae21-49d28b58c0a0' and description is not distinct from 'Gästhamn med plats för 75 till 80 gästande båtar med stäv- eller långsidesförtöjning, beskriven som en av västkustens bäst skyddade hamnar.';
update restaurants set verified_at = now() where id = '20cbf4cd-1eae-4295-83cf-02f5cfa80456' and verified_at is null; -- ICA Nära Grundsund: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '2b856a08-2eca-42e9-8231-0d91c1e814ca' and verified_at is null; -- Sand: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '3869d681-0cbc-43d0-8cf0-5d41a5946e61' and verified_at is null; -- Hotel Riviera Strand: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '53b12c72-13aa-4380-9583-d625e9f1945b' and verified_at is null; -- Hotel Skansen: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '5686abff-aa97-4bc5-bc0d-3a34998c43f5' and verified_at is null; -- RAVINEN Café & Bistro: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '5900f7a3-dfdc-46bf-8206-1601c4e4a57a' and verified_at is null; -- ICA Nära Torekov: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '59c67788-ae9f-4055-a4a3-c9c2160999be' and verified_at is null; -- Bovallstrands gästhamn: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '769825e7-456e-4b72-a006-ac6f281d8908' and verified_at is null; -- Museet i Hälleviksstrand: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '892493a3-6f67-4709-937d-5ff2430ddb4d' and verified_at is null; -- Linas Brygga: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'a0671af1-1d2a-4b2a-b6bc-52ba5ebb3466' and verified_at is null; -- Restaurang Packhuset: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'd76dae45-2597-4f5d-b774-40203d0115b9' and verified_at is null; -- Edshultshalls gästhamn: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'e2e06e9e-fe16-4b5f-b517-8c30e11a43ff' and verified_at is null; -- Grundsunds Marina: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'e6bc3d2f-084b-4940-a60a-dceafcd814c5' and verified_at is null; -- Tempo Båstad Gamlegården: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'e89ebb18-fffa-4cb8-a1c8-626ac789d20b' and verified_at is null; -- Tempo Skaftöhallen: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'f8adebbe-6a1f-4993-a333-4529bf18ff48' and verified_at is null; -- Sommardepån Fik & Butik: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'ff41e0a9-a35f-40b2-b0c2-4aa0c43460c9' and verified_at is null; -- G. Swensons Krog: öppettiderna ovan är kontrollerade, så de visas
commit;
