-- 2026-11-30: Faktagranskning fas 2, omgång 02 (70 platser i Bohuslän + Dyröns två hamnar). Kort 30ee45c3.
-- Varje värde belagt mot platsens egen sida eller kommunen/Länsstyrelsen/operatören; register i
-- /mnt/project-files/faktagranskning/f2-02/grupp-*.tsv. Gamla värdet står i varje where-villkor. Körs först efter Toms ja.
begin;
-- Bergs Konditori, Koön, opening_hours. KÄLLA: https://www.bergskonditori.com (läst 2026-11-30, f202-G1-021)
update restaurants set opening_hours = 'Torsdag-söndag kl. 7:00-14:00', updated_at = now() where id = 'faf00b15-71e7-46c2-a6da-b3bd9e0e17d0' and opening_hours is not distinct from null;
-- Bopallen gästhamn, booking_url. KÄLLA: https://nordkosterhamn.com/gästhamnar/gästhamnar-1171607 (läst 2026-11-30, f202-G1-040)
update restaurants set booking_url = 'https://www.kosterhamn.se', updated_at = now() where id = 'd4cc2421-db6f-49b3-bcaf-a11b34d815f4' and booking_url is not distinct from null;
-- Gästhamn Stenungsbaden Yacht Club, opening_hours. KÄLLA: https://stenungsbaden.se/gasthamn (läst 2026-11-30, f202-G1-079)
update restaurants set opening_hours = 'Öppen 1 juni - 31 augusti.', updated_at = now() where id = 'd6d480e0-18d7-4f78-9174-ffdebf1835ff' and opening_hours is not distinct from null;
-- GBM Marin sjömack Havstenssund, website. KÄLLA: https://www.gbm.se/ (läst 2026-11-30, f202-G1-084)
update restaurants set website = 'https://www.gbm.se/', updated_at = now() where id = 'cf5d463d-aefd-449f-a9c9-93e4405f758c' and website is not distinct from 'https://www.gbm.se/marinstation/';
-- GBM Marin sjömack Havstenssund, phone. KÄLLA: https://www.gbm.se/ (läst 2026-11-30, f202-G1-085)
update restaurants set contact_phone = '0525-199 60', phone = '0525-199 60', updated_at = now() where id = 'cf5d463d-aefd-449f-a9c9-93e4405f758c' and contact_phone is not distinct from null;
-- GBM Marins gästhamn Havstenssund, website. KÄLLA: https://www.gbm.se/marinstation/ (läst 2026-11-30, f202-G2-005)
update restaurants set website = 'https://www.gbm.se/gasthamnen/', updated_at = now() where id = 'a719aa58-e2ca-4ced-a142-303731cdf703' and website is not distinct from 'https://www.gbm.se/marinstation/';
-- GBM Marins gästhamn Havstenssund, contact_phone. KÄLLA: https://www.gbm.se/ (läst 2026-11-30, f202-G2-006)
update restaurants set contact_phone = '0525-199 60', phone = '0525-199 60', updated_at = now() where id = 'a719aa58-e2ca-4ced-a142-303731cdf703' and contact_phone is not distinct from '+46 525-183 80';
-- Glassbaren Henån, opening_hours. KÄLLA: https://henansvandrarhem.se/glassbaren-3/ (läst 2026-11-30, f202-G2-027)
update restaurants set opening_hours = 'Maj–augusti (sommarsäsong)', updated_at = now() where id = '234358cb-2091-485c-8f8e-aa44260ff3c2' and opening_hours is not distinct from null;
-- Glassbaren Henån, seasonality. KÄLLA: https://henansvandrarhem.se/glassbaren-3/ (läst 2026-11-30, f202-G2-028)
update restaurants set seasonality = 'summer_only', updated_at = now() where id = '234358cb-2091-485c-8f8e-aa44260ff3c2' and seasonality is not distinct from 'seasonal_unknown';
-- Grand Hotel Marstrand, contact_phone. KÄLLA: https://grandmarstrand.se/kontakt/ (läst 2026-11-30, f202-G2-044)
update restaurants set contact_phone = '0303-603 22', phone = '0303-603 22', updated_at = now() where id = '1cb7acee-189f-41db-b57c-12921dfac98a' and contact_phone is not distinct from null;
-- Grand Hotel Marstrand, booking_url. KÄLLA: https://grandmarstrand.se (läst 2026-11-30, f202-G2-045)
update restaurants set booking_url = 'https://boka.grandmarstrand.se/accommodation/list?channelId=d3547e57-2c5f-44cb-8fd5-40cf8f2ecc23', updated_at = now() where id = '1cb7acee-189f-41db-b57c-12921dfac98a' and booking_url is not distinct from null;
-- Gullmarsbadens Camping, description. KÄLLA: https://gullmarsbadenscamping.se/ (läst 2026-11-30, f202-G2-060)
update restaurants set description = 'Liten camping vid havet med gångavstånd till Lysekil, där det har campats sedan 1940-talet. Hundar är välkomna.', updated_at = now() where id = '6e43a58d-bfcd-4efa-9fb8-729df72fc21b' and description is not distinct from 'Liten camping vid havet med gångavstånd till Lysekil, i drift sedan 1950-talet. Hundar är välkomna.';
-- Gullmarsbadens Camping, opening_hours. KÄLLA: https://gullmarsbadenscamping.se/ (läst 2026-11-30, f202-G2-062)
update restaurants set opening_hours = 'Anläggningen och servicehuset öppna 15 juni–31 oktober', updated_at = now() where id = '6e43a58d-bfcd-4efa-9fb8-729df72fc21b' and opening_hours is not distinct from null;
-- Gullmarsbadens Camping, booking_url. KÄLLA: https://gullmarsbadenscamping.se/ (läst 2026-11-30, f202-G2-064)
update restaurants set booking_url = 'https://www.campcation.com/sv/campsite/gullmarsbadens-camping/', updated_at = now() where id = '6e43a58d-bfcd-4efa-9fb8-729df72fc21b' and booking_url is not distinct from null;
-- Hamnbageriet Kungshamn, opening_hours. KÄLLA: https://www.hamnbageriet.se (läst 2026-11-30, f202-G2-087)
update restaurants set opening_hours = 'Måndag–fredag 8–17, lördag 8–15, söndag stängt', updated_at = now() where id = 'e7abe55c-1ea4-446c-82c2-485ec70641fc' and opening_hours is not distinct from null;
-- Hamnbageriet Kungshamn, seasonality. KÄLLA: https://www.hamnbageriet.se (läst 2026-11-30, f202-G2-088)
update restaurants set seasonality = 'year_round', updated_at = now() where id = 'e7abe55c-1ea4-446c-82c2-485ec70641fc' and seasonality is not distinct from 'seasonal_unknown';
-- Hamngrillen Skärhamn, opening_hours. KÄLLA: https://www.hamngrillen.net (läst 2026-11-30, f202-G2-104)
update restaurants set opening_hours = 'Sommartid: alla dagar 11.00–21.00. Vintertid: söndag–torsdag 11.00–20.00, fredag–lördag 11.00–21.00', updated_at = now() where id = 'fa192150-a186-4ead-8c05-ca27a9a1c73d' and opening_hours is not distinct from null;
-- Hamngrillen Skärhamn, seasonality. KÄLLA: https://www.hamngrillen.net (läst 2026-11-30, f202-G2-105)
update restaurants set seasonality = 'year_round', updated_at = now() where id = 'fa192150-a186-4ead-8c05-ca27a9a1c73d' and seasonality is not distinct from 'seasonal_unknown';
-- Häröns naturreservat, website. KÄLLA: https://www.lansstyrelsen.se/vastra-gotaland/besoksmal/naturreservat/haron.html (läst 2026-11-30, f202-G3-011)
update restaurants set website = 'https://www.lansstyrelsen.se/vastra-gotaland/besoksmal/naturreservat/haron.html', updated_at = now() where id = '9434cbf8-3de0-4a40-a7ea-c9199f816801' and website is not distinct from null;
-- Hasselösunds gästhamn, website. KÄLLA: https://www.sotenas.se/uppleva--gora/idrott-motion-och-friluftsliv/friluftsliv-och-motion/batar-och-hamnar/gasthamnar/hasselosunds-gasthamn (läst 2026-11-30, f202-G3-016)
update restaurants set website = 'https://www.sotenas.se/uppleva--gora/idrott-motion-och-friluftsliv/friluftsliv-och-motion/batar-och-hamnar/gasthamnar/hasselosunds-gasthamn', updated_at = now() where id = 'a5b5910f-5a57-480b-87f5-477bb2536165' and website is not distinct from 'https://www.sotenas.se/gasthamn';
-- Hasselösunds gästhamn, contact_phone. KÄLLA: https://www.sotenas.se/uppleva--gora/idrott-motion-och-friluftsliv/friluftsliv-och-motion/batar-och-hamnar/gasthamnar/hasselosunds-gasthamn (läst 2026-11-30, f202-G3-024)
update restaurants set contact_phone = '076-697 61 26', phone = '076-697 61 26', updated_at = now() where id = 'a5b5910f-5a57-480b-87f5-477bb2536165' and contact_phone is not distinct from null;
-- Hasselösunds gästhamn, booking_url. KÄLLA: https://www.sotenas.se/uppleva--gora/idrott-motion-och-friluftsliv/friluftsliv-och-motion/batar-och-hamnar/gasthamnar/hasselosunds-gasthamn (läst 2026-11-30, f202-G3-025)
update restaurants set booking_url = 'https://www.dockspot.com/sv/docks/437-smogen-hasselosund', updated_at = now() where id = 'a5b5910f-5a57-480b-87f5-477bb2536165' and booking_url is not distinct from null;
-- Hasselösunds gästhamn, opening_hours. KÄLLA: https://www.sotenas.se/uppleva--gora/idrott-motion-och-friluftsliv/friluftsliv-och-motion/batar-och-hamnar/gasthamnar/hasselosunds-gasthamn (läst 2026-11-30, f202-G3-026)
update restaurants set opening_hours = 'Öppet alla dagar under perioden v25-33.', updated_at = now() where id = 'a5b5910f-5a57-480b-87f5-477bb2536165' and opening_hours is not distinct from null;
-- Hav & Logi, booking_url. KÄLLA: https://www.havologi.se/ (läst 2026-11-30, f202-G3-038)
update restaurants set booking_url = 'https://online.bookvisit.com/v2/widget/WidgetNewWindowStart?channelId=5bdab278-d91b-4b69-9e59-18713f8532d5&culture=sv-SE', updated_at = now() where id = '15d4778a-5add-4270-8394-601d7a1518f1' and booking_url is not distinct from null;
-- Havets Hus, description. KÄLLA: https://www.havetshus.se/akvariet/om-akvariet/ (läst 2026-11-30, f202-G3-047)
update restaurants set description = 'Akvarium i Lysekil med cirka 100 arter från Västerhavet och en tunnel där man går under vattnet. Restaurangen ligger vid kajen ovanför akvariet med terrass mot Gullmarsfjorden.', updated_at = now() where id = '19e18897-b876-4e43-8748-ae80192586ea' and description is not distinct from 'Akvarium i Lysekil med hundratals arter från Västerhavet och en tunnel där man går under vattnet. Restaurangen ligger vid kajen ovanför akvariet med terrass mot Gullmarsfjorden.';
-- Havets Hus, opening_hours. KÄLLA: https://www.havetshus.se/besok-oss/oppettider/ (läst 2026-11-30, f202-G3-053)
update restaurants set opening_hours = 'Öppet dagligen 2/1–30/12. 2/1–14/6 kl 10-16, 15/6–16/8 kl 10-18, 17/8–30/12 kl 10-16. Stängt midsommarafton, julafton, juldagen, nyårsafton och nyårsdagen.', updated_at = now() where id = '19e18897-b876-4e43-8748-ae80192586ea' and opening_hours is not distinct from null;
-- Havets Hus, booking_url. KÄLLA: https://havetshus.se (läst 2026-11-30, f202-G3-055)
update restaurants set booking_url = 'https://www.havetshus.se/besok-oss/bokning/', updated_at = now() where id = '19e18897-b876-4e43-8748-ae80192586ea' and booking_url is not distinct from null;
-- Henåns gästhamn, opening_hours. KÄLLA: https://www.orust.se/uppleva-och-gora/gasthamnar/henans-gasthamn (läst 2026-11-30, f202-G3-074)
update restaurants set opening_hours = 'Öppen 1 maj–31 augusti', updated_at = now() where id = '2ae43bd8-b3e6-4eea-9563-4cbd90fae550' and opening_hours is not distinct from null;
-- Henåns Vandrarhem & Seglingscenter, name. KÄLLA: https://henansvandrarhem.se (läst 2026-11-30, f202-G3-076)
update restaurants set name = 'Henåns Vandrarhem & Lägenheter', updated_at = now() where id = '15ce0617-2d1f-467f-9396-67826f9195ee' and name is not distinct from 'Henåns Vandrarhem & Seglingscenter';
-- Henåns Vandrarhem & Seglingscenter, description. KÄLLA: https://henansvandrarhem.se/priser-bokning/ (läst 2026-11-30, f202-G3-084)
update restaurants set description = 'Vandrarhem i Henåns hamn med fem dubbelrum, ett enkelrum och en lägenhet för upp till fem personer. Här hyrs också ut SUP, segelbåtar och motorbåtar.', updated_at = now() where id = '15ce0617-2d1f-467f-9396-67826f9195ee' and description is not distinct from 'Vandrarhem i Henåns hamn med fem dubbelrum, ett enkelrum och en lägenhet för fyra. Här hyrs också ut SUP, segelbåtar och motorbåtar.';
-- Henåns Vandrarhem & Seglingscenter, booking_url. KÄLLA: https://henansvandrarhem.se/priser-bokning/ (läst 2026-11-30, f202-G3-088)
update restaurants set booking_url = 'https://henansvandrarhem.se/priser-bokning/', updated_at = now() where id = '15ce0617-2d1f-467f-9396-67826f9195ee' and booking_url is not distinct from null;
-- Hotel Lysekil, description. KÄLLA: https://hotellysekil.se/vara-rum/ (läst 2026-11-30, f202-G3-098)
update restaurants set description = 'Hotell vid Lysekils södra hamn med anor från 1952, många rum har utsikt över Gullmarsfjorden. I huset finns restaurangen My Italian Friend.', updated_at = now() where id = '5e980601-df61-4591-aa07-2d3d39b26164' and description is not distinct from 'Hotell vid Lysekils södra hamn med anor från 1952, många rum har utsikt över hamnen. I huset finns restaurangen My Italian Friend.';
-- Hotel Lysekil, booking_url. KÄLLA: https://www.hotellysekil.se (läst 2026-11-30, f202-G3-100)
update restaurants set booking_url = 'https://hotellysekil.happybooking.io/', updated_at = now() where id = '5e980601-df61-4591-aa07-2d3d39b26164' and booking_url is not distinct from null;
-- Hotell Kaprifol, booking_url. KÄLLA: https://kaprifol.com (läst 2026-11-30, f202-G3-114)
update restaurants set booking_url = 'https://kaprifol.com/boka', updated_at = now() where id = 'd7469910-8413-4b4f-8716-af3a4f4c2241' and booking_url is not distinct from null;
-- Hotell Käringön, booking_url. KÄLLA: https://karingon.se (läst 2026-11-30, f202-G3-127)
update restaurants set booking_url = 'https://www.karingon.se/bokarum-hotellkäringön', updated_at = now() where id = '07d585cf-1619-4e44-a3da-735681a3eceb' and booking_url is not distinct from null;
-- Hotell Kungshamn Suites, contact_phone. KÄLLA: https://hotellkungshamn.se (läst 2026-11-30, f202-G4-005)
update restaurants set contact_phone = '0523-535 00', phone = '0523-535 00', updated_at = now() where id = '0a3eda66-fbf4-45ad-ad31-3595419336b3' and contact_phone is not distinct from '0523 65 25 00';
-- Hotell Kungshamn Suites, booking_url. KÄLLA: https://hotellkungshamn.se (läst 2026-11-30, f202-G4-013)
update restaurants set booking_url = 'https://boka.hotellkungshamn.se/accommodation', updated_at = now() where id = '0a3eda66-fbf4-45ad-ad31-3595419336b3' and booking_url is not distinct from null;
-- Hotell Nordevik, booking_url. KÄLLA: https://hotellnordevik.com (läst 2026-11-30, f202-G4-023)
update restaurants set booking_url = 'https://hotellnordevik.com/boka-rum/', updated_at = now() where id = '754768ee-0220-4827-bcf6-ca8f529975be' and booking_url is not distinct from null;
-- Hunnebostrands gästhamn, opening_hours. KÄLLA: https://www.sotenas.se/uppleva--gora/idrott-motion-och-friluftsliv/friluftsliv-och-motion/batar-och-hamnar/gasthamnar/hunnebostrands-gasthamn (läst 2026-11-30, f202-G4-035)
update restaurants set opening_hours = 'Hamnkontoret är öppet alla dagar under vecka 25–33.', updated_at = now() where id = '6cfbc22f-d5c6-4e0c-9da2-99568a33b5f1' and opening_hours is not distinct from null;
-- Hunnebostrands gästhamn, booking_url. KÄLLA: https://www.sotenas.se/uppleva--gora/idrott-motion-och-friluftsliv/friluftsliv-och-motion/batar-och-hamnar/gasthamnar/hunnebostrands-gasthamn (läst 2026-11-30, f202-G4-036)
update restaurants set booking_url = 'https://www.dockspot.com/sv/docks/116-hunnebostrand-gasthamn', updated_at = now() where id = '6cfbc22f-d5c6-4e0c-9da2-99568a33b5f1' and booking_url is not distinct from null;
-- Hunnebostrands Vandrarhem, description. KÄLLA: https://www.hunnebostrandsvandrarhem.se (läst 2026-11-30, f202-G4-044)
update restaurants set description = 'Vandrarhem i Hunnebostrand med dubbelrum, tvåbäddsrum och familjerum, toaletter och duschar i korridoren. Frukost går att köpa till under högsäsong.', updated_at = now() where id = 'c8cc8719-9e61-421c-9e4b-741c70ebf771' and description is not distinct from 'Vandrarhem i Hunnebostrand med dubbelrum, tvåbäddsrum och familjerum, toaletter och duschar i korridoren. Frukostbuffé serveras.';
-- Hunnebostrands Vandrarhem, booking_url. KÄLLA: https://www.hunnebostrandsvandrarhem.com (läst 2026-11-30, f202-G4-047)
update restaurants set booking_url = 'https://www.hunnebostrandsvandrarhem.com/boka.html', updated_at = now() where id = 'c8cc8719-9e61-421c-9e4b-741c70ebf771' and booking_url is not distinct from null;
-- ICA Nära Affärn Sydkoster, opening_hours. KÄLLA: https://www.ica.se/butiker/nara/stromstad/ica-nara-affarn-sydkoster-1796/start/ (läst 2026-11-30, f202-G4-056)
update restaurants set opening_hours = 'Måndag–fredag 10–18 (lunchstängt tisdag och torsdag 13:45–15:30), lördag 10–16, söndag stängt.', updated_at = now() where id = 'ae6e3f6a-bea8-48bb-a5f5-66447804762f' and opening_hours is not distinct from null;
-- ICA Supermarket Nordeviks, opening_hours. KÄLLA: https://www.ica.se/butiker/supermarket/tjorn/ica-supermarket-nordeviks-1638/start/ (läst 2026-11-30, f202-G4-065)
update restaurants set opening_hours = 'Alla dagar 7–22.', updated_at = now() where id = '70d76163-1de0-4749-a0a0-6cf37f9c005a' and opening_hours is not distinct from null;
-- ICA Supermarket Skutan, opening_hours. KÄLLA: https://www.ica.se/butiker/supermarket/tanum/ica-supermarket-skutan-1674/start/ (läst 2026-11-30, f202-G4-075)
update restaurants set opening_hours = 'Måndag–lördag 8–20, söndag 10–20.', updated_at = now() where id = 'e7ea499c-2d9a-4b02-afd2-3c4b02d40732' and opening_hours is not distinct from null;
-- Kaffedoppet Strömstad, website. KÄLLA: https://www.kaffedoppet.se/ (läst 2026-11-30, f202-G4-088)
update restaurants set website = 'https://www.kaffedoppet.se', updated_at = now() where id = '3913beb3-a0cd-4de8-81a9-e850f4675f54' and website is not distinct from null;
-- Kaffedoppet Strömstad, contact_phone. KÄLLA: https://www.kaffedoppet.se/kontakt/ (läst 2026-11-30, f202-G4-089)
update restaurants set contact_phone = '0526-101 15', phone = '0526-101 15', updated_at = now() where id = '3913beb3-a0cd-4de8-81a9-e850f4675f54' and contact_phone is not distinct from null;
-- Käringön Logi & Bastu, opening_hours. KÄLLA: https://logibastu.se/ (läst 2026-11-30, f202-G5-010)
update restaurants set opening_hours = 'Öppet hela året', updated_at = now() where id = '33231ddc-8d31-4364-be22-7bbfcba9f0ca' and opening_hours is not distinct from null;
-- Käringön Logi & Bastu, seasonality. KÄLLA: https://logibastu.se/ (läst 2026-11-30, f202-G5-011)
update restaurants set seasonality = 'year_round', updated_at = now() where id = '33231ddc-8d31-4364-be22-7bbfcba9f0ca' and seasonality is not distinct from 'seasonal_unknown';
-- Käringön Logi & Bastu, booking_url. KÄLLA: https://logibastu.se/ (läst 2026-11-30, f202-G5-012)
update restaurants set booking_url = 'https://logibastu.se/#bokning', updated_at = now() where id = '33231ddc-8d31-4364-be22-7bbfcba9f0ca' and booking_url is not distinct from null;
-- Käringöns gästhamn, website. KÄLLA: https://www.orust.se/amnesomrade/upplevaochgora/gasthamnar/karingonsgasthamn.4.2f8c9bd513dca025875e6c.html (läst 2026-11-30, f202-G5-017)
update restaurants set website = 'https://www.orust.se/amnesomrade/upplevaochgora/gasthamnar/karingonsgasthamn.4.2f8c9bd513dca025875e6c.html', updated_at = now() where id = '3d8409e0-ab1d-4de8-b280-b1898ba23d8d' and website is not distinct from null;
-- Käringöns gästhamn, contact_phone. KÄLLA: https://www.orust.se/amnesomrade/upplevaochgora/gasthamnar/karingonsgasthamn.4.2f8c9bd513dca025875e6c.html (läst 2026-11-30, f202-G5-018)
update restaurants set contact_phone = '0706-23 19 25', phone = '0706-23 19 25', updated_at = now() where id = '3d8409e0-ab1d-4de8-b280-b1898ba23d8d' and contact_phone is not distinct from null;
-- Käringöns gästhamn, opening_hours. KÄLLA: https://www.orust.se/amnesomrade/upplevaochgora/gasthamnar/karingonsgasthamn.4.2f8c9bd513dca025875e6c.html (läst 2026-11-30, f202-G5-027)
update restaurants set opening_hours = '1 april–30 september', updated_at = now() where id = '3d8409e0-ab1d-4de8-b280-b1898ba23d8d' and opening_hours is not distinct from null;
-- Klädesholmens museum Sillebua, opening_hours. KÄLLA: https://kladesholmen.com/att-gora/museum/ (läst 2026-11-30, f202-G5-045)
update restaurants set opening_hours = 'Långfredag, påskafton och påskdagen 12–14; lördagar april–juni 12–14; alla dagar juli–augusti 14–17; lördagar september–november 12–14', updated_at = now() where id = '5478324e-fbc2-4ae1-bb90-88aa2fa5a817' and opening_hours is not distinct from null;
-- Kosterhavets Ekobod, seasonality. KÄLLA: https://www.kosterhavetsekobod.se/bokabord (läst 2026-11-30, f202-G5-056)
update restaurants set seasonality = 'summer_only', updated_at = now() where id = '17c5124c-d4ea-4bc3-86a9-04b7819704fd' and seasonality is not distinct from 'seasonal_unknown';
-- Kosterhavets Ekobod, booking_url. KÄLLA: https://www.kosterhavetsekobod.se/ (läst 2026-11-30, f202-G5-057)
update restaurants set booking_url = 'https://www.kosterhavetsekobod.se/bokabord', updated_at = now() where id = '17c5124c-d4ea-4bc3-86a9-04b7819704fd' and booking_url is not distinct from null;
-- Kosters Trädgårdar, description. KÄLLA: https://www.kosterstradgardar.se/startsida/tradgard (läst 2026-11-30, f202-G5-065)
update restaurants set description = 'Permakulturträdgård i Långegärde på Sydkoster, planerad på ett område på cirka 8 hektar som från början var ett gammalt fiskehemman. Sedan 2024 satsar trädgården enbart på kurser och enstaka event.', updated_at = now() where id = 'a931f1bc-767f-4b76-ab16-17345626748b' and description is not distinct from 'Permakulturträdgård i Långegärde på Sydkoster med restaurang och bageri.';
-- Lagergrens Restaurang & Nattklubb, opening_hours. KÄLLA: https://lagergrens.com (läst 2026-11-30, f202-G5-083)
update restaurants set opening_hours = 'Under säsong: lunch 12–17 alla dagar; bar och nattklubb 22–03 fredag och lördag', updated_at = now() where id = '1a9524f2-2e5c-44e8-a31c-64888669782f' and opening_hours is not distinct from null;
-- Lagergrens Restaurang & Nattklubb, booking_url. KÄLLA: https://lagergrens.com (läst 2026-11-30, f202-G5-084)
update restaurants set booking_url = 'https://book.easytablebooking.com/book/?id=70110&lang=auto', updated_at = now() where id = '1a9524f2-2e5c-44e8-a31c-64888669782f' and booking_url is not distinct from null;
-- Lexö på Resö, contact_phone. KÄLLA: https://lexo.se/ (läst 2026-11-30, f202-G5-099)
update restaurants set contact_phone = '+46 72 738 37 00', phone = '+46 72 738 37 00', updated_at = now() where id = '3fdbf4a6-603d-4dcb-baae-721108ca6cf9' and contact_phone is not distinct from null;
-- Lexö på Resö, seasonality. KÄLLA: https://lexo.se/ (läst 2026-11-30, f202-G5-104)
update restaurants set seasonality = 'summer_only', updated_at = now() where id = '3fdbf4a6-603d-4dcb-baae-721108ca6cf9' and seasonality is not distinct from 'seasonal_unknown';
-- Lilla Brattöns gästhamn, phone. KÄLLA: https://lillabratton.se/gasthamnen/ (läst 2026-11-30, f202-G6-005)
update restaurants set contact_phone = '0722-366259', phone = '0722-366259', updated_at = now() where id = '508a449e-83aa-4935-919f-b88b7cb4f765' and contact_phone is not distinct from null;
-- Lyckans Slip, phone. KÄLLA: https://www.lyckansslip.se/kontakt/ (läst 2026-11-30, f202-G6-036)
update restaurants set contact_phone = '0523-220 04', phone = '0523-220 04', updated_at = now() where id = 'f035a384-d46d-4ed2-8673-5606e884b272' and contact_phone is not distinct from null;
-- Lyckans Slip, opening_hours. KÄLLA: https://www.lyckansslip.se/kontakt/ (läst 2026-11-30, f202-G6-043)
update restaurants set opening_hours = 'Högsäsong: alla dagar 08.00–20.00', updated_at = now() where id = 'f035a384-d46d-4ed2-8673-5606e884b272' and opening_hours is not distinct from null;
-- Lyckans Slip, seasonality. KÄLLA: https://www.lyckansslip.se/ (läst 2026-11-30, f202-G6-044)
update restaurants set seasonality = 'year_round', updated_at = now() where id = 'f035a384-d46d-4ed2-8673-5606e884b272' and seasonality is not distinct from 'summer_only';
-- Lyckans Slip, booking_url. KÄLLA: https://www.lyckansslip.se/gasthamn/ (läst 2026-11-30, f202-G6-045)
update restaurants set booking_url = 'http://hamn.lyckansslip.se', updated_at = now() where id = 'f035a384-d46d-4ed2-8673-5606e884b272' and booking_url is not distinct from null;
-- Malö Camping, booking_url. KÄLLA: https://malo.se/ (läst 2026-11-30, f202-G6-074)
update restaurants set booking_url = 'https://online.bookvisit.com/accommodation?channelId=b4590e36-a946-49e2-be7f-ddefd2a3acf5', updated_at = now() where id = '617e3be9-96f0-4307-8aa7-c68653aca3e9' and booking_url is not distinct from null;
-- Mamas Marstrand, booking_url. KÄLLA: https://www.mamas.se (läst 2026-11-30, f202-G6-094)
update restaurants set booking_url = 'https://www.mamas.se/bokabord', updated_at = now() where id = '14496834-3b27-4064-9235-cff821c437a1' and booking_url is not distinct from null;
-- Marstrands färjeläge, Koön, website. KÄLLA: https://www.marstrandsfarja.se/om-farjetrafiken (läst 2026-11-30, f202-G7-004)
update restaurants set website = 'https://www.marstrandsfarja.se', updated_at = now() where id = 'b13c6919-3776-452c-9fca-e3e6ef3e0152' and website is not distinct from null;
-- Marstrandsön, färjeläge, website. KÄLLA: https://www.marstrandsfarja.se/om-farjetrafiken (läst 2026-11-30, f202-G7-012)
update restaurants set website = 'https://www.marstrandsfarja.se', updated_at = now() where id = '2053c4a8-33a1-44a4-9508-55f4e6864f11' and website is not distinct from null;
-- Naturum Kosterhavet, website. KÄLLA: https://www.lansstyrelsen.se/vastra-gotaland/besoksmal/naturum-i-vastra-gotalands-lan/naturum-kosterhavet.html (läst 2026-11-30, f202-G7-030)
update restaurants set website = 'https://www.lansstyrelsen.se/vastra-gotaland/besoksmal/naturum-i-vastra-gotalands-lan/naturum-kosterhavet.html', updated_at = now() where id = '3d69fb8b-0bba-4eda-bcfa-b0afdb27f111' and website is not distinct from 'https://www.sverigesnationalparker.se/';
-- Naturum Kosterhavet, contact_phone. KÄLLA: https://www.lansstyrelsen.se/vastra-gotaland/besoksmal/naturum-i-vastra-gotalands-lan/naturum-kosterhavet.html (läst 2026-11-30, f202-G7-031)
update restaurants set contact_phone = '010-224 54 00', phone = '010-224 54 00', updated_at = now() where id = '3d69fb8b-0bba-4eda-bcfa-b0afdb27f111' and contact_phone is not distinct from null;
-- Nautic Hotell, booking_url. KÄLLA: https://nautichotell.com (läst 2026-11-30, f202-G7-046)
update restaurants set booking_url = 'https://hotels.cloudbeds.com/en/reservas/4km5AN', updated_at = now() where id = '7f117171-76ef-4c88-8a38-d0b7d2604723' and booking_url is not distinct from null;
-- Nordiska Akvarellmuseet, phone. KÄLLA: https://www.akvarellmuseet.org/besok/oppettider-och-entre (läst 2026-11-30, f202-G7-052)
update restaurants set contact_phone = '0304-60 00 80', phone = '0304-60 00 80', updated_at = now() where id = 'd9cb3b6a-bafd-46a9-8819-809968023f76' and contact_phone is not distinct from null;
-- Norra Varvet Bistro & Kök, website. KÄLLA: https://norravarvet.com/ (läst 2026-11-30, f202-G7-061)
update restaurants set website = 'https://norravarvet.com', updated_at = now() where id = 'f4ebbf68-ff73-4249-b2e7-36921dd039c6' and website is not distinct from null;
-- Norra Varvet Bistro & Kök, phone. KÄLLA: https://norravarvet.com/ (läst 2026-11-30, f202-G7-062)
update restaurants set contact_phone = '+46 526 134 74', phone = '+46 526 134 74', updated_at = now() where id = 'f4ebbf68-ff73-4249-b2e7-36921dd039c6' and contact_phone is not distinct from null;
-- Dyröns gästhamn, Nordhamnen, description. KÄLLA: https://www.dyron.se/hamnar/nordhamnen/ ; https://www.dyron.se/hamnar/sydhamnen/ (läst 2026-11-30 av tråden själv; dyron.se = Dyröns Samhällsförening, kontakt för hamnarna)
update restaurants set description = 'Nordhamnen har plats för omkring 40 båtar, 10 vid boj i yttre bassängen och 30 långsides mot kajen i inre bassängen, och är både gästhamn och småbåtshamn för bofasta. Härifrån går färjan till Rönnäng, Åstol och Tjörnekalv. Septiktank kan tömmas på piren bredvid färjans tilläggningsplats, och diesel tankar du vid Linas Brygga i Sydhamnen.', updated_at = now() where id = '8cc4a024-2b4f-4ce9-ae0d-b663e089cd22' and description is not distinct from 'Nordhamnen har 20 platser och härifrån går färjan till Åstol, Tjörnekalv och Rönnäng. Källan anger sjömack med diesel och sugtömning av latrin.';
-- Dyröns gästhamn, Sydhamnen, description. KÄLLA: https://www.dyron.se/hamnar/sydhamnen/ ; https://www.tjorn.se/kultur-fritid-och-turism/natur-och-friluftsliv/vandra/dyrons-vandringsleder (läst 2026-11-30 av tråden själv; dyron.se = Dyröns Samhällsförening, kontakt för hamnarna)
update restaurants set description = 'Sydhamnen är både gästhamn och småbåtshamn för bofasta, med plats för 50 gästbåtar: 20 vid bommar väster om inloppet och 30 långsides vid norra kajen. Här finns hamnkontor, och vid Linas Brygga kan du tanka diesel och byta gasolflaskor.', updated_at = now() where id = '33216e82-01ee-4d4d-90f4-5aeaf54b3194' and description is not distinct from 'Sydhamnen är både gästhamn och småbåtshamn för bofasta, med 55 platser. Källan anger sjömack med diesel och sugtömning av latrin.';
-- Omgång 01: de 25 kontrollerade telefonnumren skrevs till phone, men platssidan visar bara contact_phone. Samma nummer flyttas dit.
update restaurants set contact_phone = '0725-99 20 20', updated_at = now() where id = '3c981005-5252-49c3-b748-81a685af1bab' and contact_phone is null and phone = '0725-99 20 20';
update restaurants set contact_phone = '0707 40 73 63', updated_at = now() where id = '464660bd-1df4-4968-94f6-66d78ee9c5d2' and contact_phone is null and phone = '0707 40 73 63';
update restaurants set contact_phone = '0730-93 35 22', updated_at = now() where id = '77171ab9-92f5-4d2b-855f-ace0cbb01e8d' and contact_phone is null and phone = '0730-93 35 22';
update restaurants set contact_phone = '0431-36 91 70', updated_at = now() where id = '88559a70-84e8-446b-9aa2-8e7c019d11e8' and contact_phone is null and phone = '0431-36 91 70';
update restaurants set contact_phone = '+46 431-36 45 25', updated_at = now() where id = '0ccf2f46-a174-41c7-8a63-16d853a12a50' and contact_phone is null and phone = '+46 431-36 45 25';
update restaurants set contact_phone = '076-138 35 91', updated_at = now() where id = 'f6f20872-67b0-46f2-8229-ea9bd136c88e' and contact_phone is null and phone = '076-138 35 91';
update restaurants set contact_phone = '0431-364590', updated_at = now() where id = 'ff41e0a9-a35f-40b2-b0c2-4aa0c43460c9' and contact_phone is null and phone = '0431-364590';
update restaurants set contact_phone = '0523-61 30 64', updated_at = now() where id = 'd3001e80-2ed2-484e-a40a-e2327835b678' and contact_phone is null and phone = '0523-61 30 64';
update restaurants set contact_phone = '0431 36 44 00', updated_at = now() where id = '88fda463-1c80-43da-9da8-866a020433cb' and contact_phone is null and phone = '0431 36 44 00';
update restaurants set contact_phone = '+46 431 785 00', updated_at = now() where id = '3869d681-0cbc-43d0-8cf0-5d41a5946e61' and contact_phone is null and phone = '+46 431 785 00';
update restaurants set contact_phone = '+46 431 55 82 11', updated_at = now() where id = '53b12c72-13aa-4380-9583-d625e9f1945b' and contact_phone is null and phone = '+46 431 55 82 11';
update restaurants set contact_phone = '0431-44 83 70', updated_at = now() where id = 'a5dd069a-c108-4ac2-8d1c-0e769d264500' and contact_phone is null and phone = '0431-44 83 70';
update restaurants set contact_phone = '0431 363131', updated_at = now() where id = '5900f7a3-dfdc-46bf-8206-1601c4e4a57a' and contact_phone is null and phone = '0431 363131';
update restaurants set contact_phone = '0431-789 89', updated_at = now() where id = '32fb3243-65e1-4c4b-91cc-a6c2d4fd4f7b' and contact_phone is null and phone = '0431-789 89';
update restaurants set contact_phone = '0431-36 43 30', updated_at = now() where id = '2cdb80b6-e6f7-4ee5-905d-b8e8206381ee' and contact_phone is null and phone = '0431-36 43 30';
update restaurants set contact_phone = '+46 431 55 81 09', updated_at = now() where id = '2b856a08-2eca-42e9-8231-0d91c1e814ca' and contact_phone is null and phone = '+46 431 55 81 09';
update restaurants set contact_phone = '072-219 37 10', updated_at = now() where id = '765b86da-8186-45f9-a799-c895511de4cc' and contact_phone is null and phone = '072-219 37 10';
update restaurants set contact_phone = '0431-73880', updated_at = now() where id = 'e6bc3d2f-084b-4940-a60a-dceafcd814c5' and contact_phone is null and phone = '0431-73880';
update restaurants set contact_phone = '+46 73 412 19 00', updated_at = now() where id = '2156db8b-7c32-44d7-b9cf-cef5cb9016fe' and contact_phone is null and phone = '+46 73 412 19 00';
update restaurants set contact_phone = '+46 431-47 16 00', updated_at = now() where id = '5ec1ef30-fac6-4e64-b906-e3bcd7bcbbc6' and contact_phone is null and phone = '+46 431-47 16 00';
update restaurants set contact_phone = '0431-36 35 34', updated_at = now() where id = '4f9dd5cb-6850-46aa-bef9-df50231b28d4' and contact_phone is null and phone = '0431-36 35 34';
update restaurants set contact_phone = '0730-93 35 22', updated_at = now() where id = 'd54a241a-9ba5-45d3-9926-8b7dc9b6ce24' and contact_phone is null and phone = '0730-93 35 22';
update restaurants set contact_phone = '0431-36 35 34', updated_at = now() where id = '013ef73e-ee00-4dbf-9f19-20deb9b7afc1' and contact_phone is null and phone = '0431-36 35 34';
update restaurants set contact_phone = '+46 (0)738-13 32 32', updated_at = now() where id = '7e25aab4-852f-44eb-9108-c5bfeb7af7cc' and contact_phone is null and phone = '+46 (0)738-13 32 32';
update restaurants set contact_phone = '0431-36 30 45', updated_at = now() where id = '2289a7df-1a3f-4ab9-bc1f-821e86a732cf' and contact_phone is null and phone = '0431-36 30 45';
update restaurants set verified_at = now() where id = 'faf00b15-71e7-46c2-a6da-b3bd9e0e17d0' and verified_at is null; -- Bergs Konditori, Koön: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '234358cb-2091-485c-8f8e-aa44260ff3c2' and verified_at is null; -- Glassbaren Henån: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '6e43a58d-bfcd-4efa-9fb8-729df72fc21b' and verified_at is null; -- Gullmarsbadens Camping: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'd6d480e0-18d7-4f78-9174-ffdebf1835ff' and verified_at is null; -- Gästhamn Stenungsbaden Yacht Club: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'e7abe55c-1ea4-446c-82c2-485ec70641fc' and verified_at is null; -- Hamnbageriet Kungshamn: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'fa192150-a186-4ead-8c05-ca27a9a1c73d' and verified_at is null; -- Hamngrillen Skärhamn: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'a5b5910f-5a57-480b-87f5-477bb2536165' and verified_at is null; -- Hasselösunds gästhamn: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '19e18897-b876-4e43-8748-ae80192586ea' and verified_at is null; -- Havets Hus: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '2ae43bd8-b3e6-4eea-9563-4cbd90fae550' and verified_at is null; -- Henåns gästhamn: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '6cfbc22f-d5c6-4e0c-9da2-99568a33b5f1' and verified_at is null; -- Hunnebostrands gästhamn: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'ae6e3f6a-bea8-48bb-a5f5-66447804762f' and verified_at is null; -- ICA Nära Affärn Sydkoster: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '70d76163-1de0-4749-a0a0-6cf37f9c005a' and verified_at is null; -- ICA Supermarket Nordeviks: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'e7ea499c-2d9a-4b02-afd2-3c4b02d40732' and verified_at is null; -- ICA Supermarket Skutan: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '5478324e-fbc2-4ae1-bb90-88aa2fa5a817' and verified_at is null; -- Klädesholmens museum Sillebua: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '33231ddc-8d31-4364-be22-7bbfcba9f0ca' and verified_at is null; -- Käringön Logi & Bastu: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '3d8409e0-ab1d-4de8-b280-b1898ba23d8d' and verified_at is null; -- Käringöns gästhamn: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = '1a9524f2-2e5c-44e8-a31c-64888669782f' and verified_at is null; -- Lagergrens Restaurang & Nattklubb: öppettiderna ovan är kontrollerade, så de visas
update restaurants set verified_at = now() where id = 'f035a384-d46d-4ed2-8673-5606e884b272' and verified_at is null; -- Lyckans Slip: öppettiderna ovan är kontrollerade, så de visas
-- Toms beslut 2026-11-30 04:52Z ("Ja på samtliga"):
-- Carlstens fästning, description. KÄLLA: https://carlsten.se/oppettider-och-priser/ (läst 2026-11-30, f202-G1-049)
update restaurants set description = 'Fästning från 1658 på Marstrandsön som beskrivs som Marstrands största sevärdhet. Fästningen har öppet för besökare april–september; festvåning, konferens och Soldathotellet tar emot bokningar året runt.', updated_at = now() where id = '3962e1c0-8bf7-4de1-99b2-eb8ccffe16fa' and description is not distinct from 'Fästning från 1658 på Marstrandsön som beskrivs som Marstrands största sevärdhet. Fästningen har öppet året runt.';
-- Kosters Trädgårdar, type. KÄLLA: platsens egen sida, kurser och event sedan 2024, ingen restaurang (läst 2026-11-30, f202-G5-059)
update restaurants set type = 'attraction', updated_at = now() where id = 'a931f1bc-767f-4b76-ab16-17345626748b' and type = 'restaurant';
commit;
