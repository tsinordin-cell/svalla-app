-- Tar bort gps_heat: värmekartan räknade med privata turer och ingen sida använde den.
-- Körs i produktion efter Toms ja 2026-12-26, när koden utan /api/discovery?type=heat är live.
drop function if exists public.gps_heat(double precision, double precision, double precision, double precision, integer);
