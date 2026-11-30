-- 2026-11-30 04:25Z. Körd efter Toms ja 04:17Z (punkt 4–7 i samordnarens lista). Kort 30ee45c3.
-- Tempo: namn enligt https://www.tempo.se/butiker/tempo-lysekil-fiskebackskil/ ("TEMPO LYSEKIL FISKEBÄCKSKIL")
update restaurants set name = 'Tempo Lysekil Fiskebäckskil' where id = 'e89ebb18-fffa-4cb8-a1c8-626ac789d20b' and name = 'Tempo Skaftöhallen';
-- HalUdden: https://haludden.se "Vi har bytt regi och hänvisar nu till https://dyronsvardshus.se/ vid bokning av sjöbodar." (läst 2026-11-30)
update restaurants set website = 'https://dyronsvardshus.se/', description = 'Sjöbodshotell med självhushåll på bilfria Dyrön, där varje sjöbod rymmer upp till fyra personer. Verksamheten har bytt regi och bokning av sjöbodarna sker nu via Dyröns Värdshus.' where id = '609f6d29-2209-4c58-96d1-253f4fb84dd8' and website = 'https://haludden.se';
-- Åstol brygga: Västtrafik linje 361, tidtabeller 2025-12-14 till 2027-06-13 utan uppehåll (f201-G6-007)
update restaurants set seasonality = 'year_round' where id = '9cf76d8b-5268-44ba-8ef1-0dd0dfa30ba2' and seasonality = 'seasonal_unknown';
-- Hallands Väderö: Länsstyrelsen Skåne "vara i sälskyddsområdet (gäller hela året)", "vara i fågelskyddsområdena mellan 1 april och 15 juli." (läst 2026-11-30)
update restaurants set description = 'Cirka 3 km lång ö utanför Torekov, naturreservat bildat 1998 och förvaltat av Länsstyrelsen Skåne. Turbåtar går sommartid från Torekov, eldning och tältning är förbjudet och tillträdesförbud gäller i sälskyddsområdet hela året och i fågelskyddsområdena 1 april till 15 juli.' where id = 'c52bc501-a20f-4f3e-97ab-4297d68af56c';

-- HalUdden telefon: Dyröns Värdshus nummer från dyronsvardshus.se (läst 2026-11-30), Toms ja 04:24Z.
update restaurants set phone = '0304 500 50', contact_phone = '0304 500 50'
where id = '609f6d29-2209-4c58-96d1-253f4fb84dd8';
