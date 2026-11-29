-- 2026-11-29: Klädesholmen gästhamns hemsidelänk pekar på startsidan i stället för /gasthamn/.
-- Önskemål via Tyck till 2026-11-19 (site_feedback b8b37ba5), kort e884ef4a. Körs först efter Toms ja.
-- KÄLLA: https://kladesholmenvh.se/ — titel "Klädesholmen Gästhamn – Tjörn, Bohuslän | Klädesholmen Västra Hamn",
--   "35 kajplatser", "30 drop-in · 5 förbokningsbara" (läst 2026-11-29). /gasthamn/ visar samma innehåll
--   och anger https://kladesholmenvh.se/ som sin kanoniska adress.
begin;
update restaurants set website = 'https://kladesholmenvh.se/', updated_at = now()
  where id = '4f101fc1-af0b-4594-b719-9948fdbfe3bf' and website = 'https://kladesholmenvh.se/gasthamn/';
commit;
