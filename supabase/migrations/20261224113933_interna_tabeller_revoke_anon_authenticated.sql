-- 2026-12-24. Interna tabeller ska bara nås av serverns adminklient.
--
-- De sju tabellerna nedan skrivs och läses bara via getAdminClient()
-- (service_role), se CLAUDE.md p46. RLS är på och ingen av dem har någon
-- policy, så anon och authenticated nådde inga rader. Rollerna hade ändå
-- kvar full tabellrätt från när tabellerna skapades. Den tas bort här, så
-- att rättigheterna säger samma sak som koden.
--
-- Körd i produktion 2026-12-24 11:39 UTC efter Toms ja. Mätt före och efter:
--   före:  anonymt läsanrop mot REST gav tom lista och HTTP 200 för alla sju
--   efter: samma anrop ger 42501 och HTTP 401 för alla sju
--   efter: en ruttberäkning på sajten skriver fortfarande sin rad i
--          route_metrics, och radantalen i de sju tabellerna är oförändrade
--
-- Ingen funktion, vy eller trigger i databasen använder tabellerna (mätt i
-- pg_proc, pg_views och pg_trigger samma dag). service_role och postgres
-- behåller sina rättigheter. REVOKE är idempotent.
--
-- Ångra: grant all on table <tabellerna nedan> to anon, authenticated;

revoke all on table
  public.affiliate_clicks,
  public.app_kv,
  public.email_unsubscribes,
  public.push_log,
  public.route_metrics,
  public.route_reports,
  public.utskick_kontakter
from anon, authenticated;
