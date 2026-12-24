-- Grisslehamn: samma gästhamn låg inne två gånger. Kört 2026-12-24 efter Toms ja. Ångra: se slutet av filen.
-- KÄLLA: https://www.norrtalje.se/info/visit-norrtalje/skargard/gasthamnar/ (läst 2026-12-24): listar EN hamn, "Grisslehamn gästhamn", med länk till https://www.grisslehamnsmarina.se/hamnen/
-- KÄLLA: https://www.grisslehamnsmarina.se/hamnen/ (läst 2026-12-24): "Vår gästhamn har 77 gästplatser", "En effektiv vågbrytare säkerställer lugnt vatten i hamnen",
--   "Förtöjning vid Y-bom eller boj", "Färskvatten och el finns på bryggorna", "Servicehuset är fräscht med wc, fri dusch och trådlöst internet", "möjlighet för att hyra tvättmaskin",
--   "landbaserad tömningsstation för septiktankar", "Hamndjupet hos oss är mellan 1-5 meter", "diesel och bensin"; "Tel: 0175 330 30"
-- KÄLLA: norrtalje.se, Grisslehamn Kulturmiljöutredning nr 5 (läst 2026-12-24): "Det småskaliga samhället ligger på Väddös nordöstra spets"
begin;
-- 1. Den post som behålls får de uppgifter som bara fanns på den andra.
update restaurants set
  description = 'Grisslehamns Marina är gästhamn och camping i Grisslehamn på Väddö i Norrtälje kommun, Roslagen. Gästhamnen ligger i västra hamnen bakom en vågbrytare och har 77 gästplatser med förtöjning vid Y-bom eller boj, på 1–5 meters djup. Färskvatten och el finns på bryggorna, och servicehuset har WC, dusch, tvätt och trådlöst internet. Här finns även tömningsstation för septiktankar, sjömack med diesel och bensin, stugor, restauranger och saluhall med närlivs. Intill baren ligger en vedeldad bastuflotte med badstege.',
  latitude = 60.10252, longitude = 18.80103, -- kommunens läge 60° 6.151' N 18° 48.0620' E
  updated_at = now()
where id = '74f9eed2-c442-4950-8ae9-dfa37fe5762f' and hidden_at is null;
-- 2. Dubbletten döljs, raderas inte. Ön rättas samtidigt.
update restaurants set island = 'Väddö', hidden_at = now(),
  hidden_reason = 'Dubblett av grisslehamns-marina-och-camping (samma gästhamn enligt kommunen och hamnen, 2026-12-24)', updated_at = now()
where id = 'abd66ba7-0d3d-44ee-ba93-9f3103ddeee2' and hidden_at is null;
commit;

-- ÅNGRA:
-- begin;
-- update restaurants set description = 'Gästhamnen ligger i den inre hamnen i Grisslehamn i Roslagen, i en anläggning med marina, camping, stugor och restauranger. Gästplatserna har el och förtöjning vid brygga eller boj, och här finns servicehus med WC, dusch och tvätt, sjömack med diesel och bensin samt saluhall med närlivs. Intill baren ligger en vedeldad bastuflotte med badstege.', latitude = 60.1014314, longitude = 18.80158, updated_at = now()
-- where id = '74f9eed2-c442-4950-8ae9-dfa37fe5762f';
-- update restaurants set island = 'Singö', hidden_at = null, hidden_reason = null, updated_at = now()
-- where id = 'abd66ba7-0d3d-44ee-ba93-9f3103ddeee2';
-- commit;
