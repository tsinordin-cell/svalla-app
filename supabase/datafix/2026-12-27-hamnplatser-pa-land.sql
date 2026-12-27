-- Hamnplatser som låg på land: flyttade till hamnen i kartan. Kört 2026-12-27 efter Toms ja. Ångra: se slutet av filen.
-- BAKGRUND: Tom 2026-12-27: "Se till så att hamnplatser ligger på rätt koordinater, så att de inte ligger för högt upp på land".
-- MÄTT 2026-12-27 mot OpenStreetMap (OpenFreeMap, karta 20261220, zoom 14): av 308 hamnar, bryggor och sjömackar låg 23 mer än 30 m in på land.
-- Tolv flyttas här. Övriga ligger rätt, har fel typ (Finnhamns naturreservat, Singö Camping, Rindö Hamn Bed & Breakfast) eller saknar källa
-- (Smögen drivmedel, Huvudskär, Gotska Sandön, Gräddö-Askens Bryggförening) och är inte ändrade.
-- Varje rad är ritad på karta och granskad. Raden ändras bara om den har kvar det gamla läget.
begin;
-- KÄLLA: OpenStreetMap n3899444941 (sjömack, amenity=fuel) vid gästhamnen (läst 2026-12-27).
update restaurants set latitude = 58.90123, longitude = 17.95363, updated_at = now() where id = '2588baa1-572b-4d9b-bcbf-cd89e1682b04' and abs(latitude - 58.9039) < 0.000001 and abs(longitude - 17.9472) < 0.000001; -- Sjömack i Nynäshamns gästhamn
-- KÄLLA: OpenStreetMap w327037368 "Hamnpiren i gästhamnen": pirens landfäste vid färjebryggan "Nynäshamn brygga" (läst 2026-12-27).
update restaurants set latitude = 58.90097, longitude = 17.95319, updated_at = now() where id = 'd9ec9ed4-07ef-49f6-90ee-ac832458f1d6' and abs(latitude - 58.9044) < 0.000001 and abs(longitude - 17.9467) < 0.000001; -- Nynäshamns gästhamn
-- KÄLLA: OpenStreetMap r14237929 "Vikens Hamn" (läst 2026-12-27).
update restaurants set latitude = 56.14204, longitude = 12.57832, updated_at = now() where id = 'a157dea8-8f3a-452f-b6b4-203d1487c868' and abs(latitude - 56.145) < 0.000001 and abs(longitude - 12.57) < 0.000001; -- Vikens hamn
-- KÄLLA: OpenStreetMap, gästhamn "Tjusviks hamn" (läst 2026-12-27).
update restaurants set latitude = 59.2033, longitude = 18.68709, updated_at = now() where id = '8edae38a-446d-4fed-b3c9-5908785a1d8c' and abs(latitude - 59.2023141) < 0.000001 and abs(longitude - 18.6871469) < 0.000001; -- Tjusviks hamn
-- KÄLLA: OpenStreetMap, gästhamn "Dyvik Marina" (läst 2026-12-27).
update restaurants set latitude = 59.52765, longitude = 18.51372, updated_at = now() where id = '52b0443e-bb01-47c3-8621-c4dd7ebfb956' and abs(latitude - 59.5277685) < 0.000001 and abs(longitude - 18.5116959) < 0.000001; -- Dyvik Marina
-- KÄLLA: OpenStreetMap, gästhamn "Gålö båtklubb" (läst 2026-12-27).
update restaurants set latitude = 59.09874, longitude = 18.29227, updated_at = now() where id = '376847a7-a4e9-483c-abd9-0ad6b6223d53' and abs(latitude - 59.0978591) < 0.000001 and abs(longitude - 18.2897172) < 0.000001; -- Gålö Båtklubb
-- KÄLLA: OpenStreetMap n10129832321 "Stavsnäs vinterhamn" (läst 2026-12-27).
update restaurants set latitude = 59.28657, longitude = 18.70432, updated_at = now() where id = '351d9bb5-2b78-4efa-b88d-65e84af3d622' and abs(latitude - 59.2873611) < 0.000001 and abs(longitude - 18.7027526) < 0.000001; -- Stavsnäs Vinterhamn
-- KÄLLA: OpenStreetMap n3060433432 (leisure=marina, "Åsättra brygga") (läst 2026-12-27).
update restaurants set latitude = 59.50475, longitude = 18.63808, updated_at = now() where id = 'ac8aea0c-bb6f-48e5-b537-1788ff877c38' and abs(latitude - 59.5041521) < 0.000001 and abs(longitude - 18.6316706) < 0.000001; -- Åsättra Marina
-- KÄLLA: BEDÖMNING: bryggorna där Skälåkersvägen slutar, närmaste bryggor i OpenStreetMap. Inget namngivet objekt (läst 2026-12-27).
update restaurants set latitude = 59.09281, longitude = 18.32429, updated_at = now() where id = '6172bd55-991c-4cdb-a436-cabacba8405a' and abs(latitude - 59.0920809) < 0.000001 and abs(longitude - 18.3208627) < 0.000001; -- Skälåkers Båtklubb
-- KÄLLA: OpenStreetMap, marina utan namn vid Sjöviksvägen: bryggroten inom marinans yta (läst 2026-12-27).
update restaurants set latitude = 59.42529, longitude = 18.34226, updated_at = now() where id = 'c354fe59-6b38-42fb-82a4-16e50a75abd8' and abs(latitude - 59.4262909) < 0.000001 and abs(longitude - 18.3413135) < 0.000001; -- Resarö Marina
-- KÄLLA: BEDÖMNING: kajen 70 m norr om företagets byggnad, vid kartans marina utan namn (läst 2026-12-27).
update restaurants set latitude = 59.40746, longitude = 18.32852, updated_at = now() where id = '83b425a1-aa0c-4f06-a6ab-66ac28656483' and abs(latitude - 59.406841) < 0.000001 and abs(longitude - 18.3286082) < 0.000001; -- Frodé Marina AB
-- KÄLLA: BEDÖMNING: bryggan nedanför hotellet (OpenStreetMap w147239517 "Stenungsbaden Yacht Club Hotell") (läst 2026-12-27).
update restaurants set latitude = 58.06368, longitude = 11.80849, updated_at = now() where id = 'd6d480e0-18d7-4f78-9174-ffdebf1835ff' and abs(latitude - 58.06431) < 0.000001 and abs(longitude - 11.80776) < 0.000001; -- Gästhamn Stenungsbaden Yacht Club
commit;

-- ÅNGRA:
-- begin;
-- update restaurants set latitude = 58.9039, longitude = 17.9472, updated_at = now() where id = '2588baa1-572b-4d9b-bcbf-cd89e1682b04'; -- Sjömack i Nynäshamns gästhamn
-- update restaurants set latitude = 58.9044, longitude = 17.9467, updated_at = now() where id = 'd9ec9ed4-07ef-49f6-90ee-ac832458f1d6'; -- Nynäshamns gästhamn
-- update restaurants set latitude = 56.145, longitude = 12.57, updated_at = now() where id = 'a157dea8-8f3a-452f-b6b4-203d1487c868'; -- Vikens hamn
-- update restaurants set latitude = 59.2023141, longitude = 18.6871469, updated_at = now() where id = '8edae38a-446d-4fed-b3c9-5908785a1d8c'; -- Tjusviks hamn
-- update restaurants set latitude = 59.5277685, longitude = 18.5116959, updated_at = now() where id = '52b0443e-bb01-47c3-8621-c4dd7ebfb956'; -- Dyvik Marina
-- update restaurants set latitude = 59.0978591, longitude = 18.2897172, updated_at = now() where id = '376847a7-a4e9-483c-abd9-0ad6b6223d53'; -- Gålö Båtklubb
-- update restaurants set latitude = 59.2873611, longitude = 18.7027526, updated_at = now() where id = '351d9bb5-2b78-4efa-b88d-65e84af3d622'; -- Stavsnäs Vinterhamn
-- update restaurants set latitude = 59.5041521, longitude = 18.6316706, updated_at = now() where id = 'ac8aea0c-bb6f-48e5-b537-1788ff877c38'; -- Åsättra Marina
-- update restaurants set latitude = 59.0920809, longitude = 18.3208627, updated_at = now() where id = '6172bd55-991c-4cdb-a436-cabacba8405a'; -- Skälåkers Båtklubb
-- update restaurants set latitude = 59.4262909, longitude = 18.3413135, updated_at = now() where id = 'c354fe59-6b38-42fb-82a4-16e50a75abd8'; -- Resarö Marina
-- update restaurants set latitude = 59.406841, longitude = 18.3286082, updated_at = now() where id = '83b425a1-aa0c-4f06-a6ab-66ac28656483'; -- Frodé Marina AB
-- update restaurants set latitude = 58.06431, longitude = 11.80776, updated_at = now() where id = 'd6d480e0-18d7-4f78-9174-ffdebf1835ff'; -- Gästhamn Stenungsbaden Yacht Club
-- commit;
