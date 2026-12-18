-- 2026-12-18. EXECUTE på public.is_admin_user() ska inte ligga hos anon.
--
-- Funktionen är SECURITY DEFINER (ägaren läser users.is_admin) och svarar
-- bara för auth.uid(). 20261117020749 drog tillbaka EXECUTE från public och
-- anon och gav det till authenticated och service_role. Ingen migration
-- efter det skapar om funktionen. 20261120210000 ger den uttryckligen
-- tillbaka till anon, så att sex adminpolicyer ska gå att utvärdera för
-- utloggade. Den raden är skälet till att live-ACL 2026-12-17 fortfarande
-- har anon=X (PUBLIC är redan borta).
--
-- Den här filen upprepar återkallelsen. Funktionskropp och policyer rörs
-- inte. REVOKE och GRANT är idempotenta: saknad rätt ger inget fel, och
-- en rätt som redan finns ligger kvar.
--
-- authenticated och service_role behåller EXECUTE. Appen anropar funktionen
-- bara via adminRad(), och bara efter att en inloggad session finns.
--
-- Policyerna från 20261120210000 (och äldre adminpolicyer på reports och
-- subscriptions) anropar fortfarande funktionen och har ingen TO-roll, så
-- de gäller PUBLIC. Ett anon-anrop mot de tabellerna kan då ge 42501 i
-- stället för tomt svar. Appen läser de tabellerna med tjänsten eller en
-- inloggad admin, inte som anon. Undantaget är prenumerationsraden på
-- /u/[username], och bara när Pro är på: den publika klienten är anon,
-- felet sväljs och sidan räknar besökaren som inte Pro (samma utfall som
-- när funktionen svarar false).

begin;

revoke execute on function public.is_admin_user() from public, anon;
grant execute on function public.is_admin_user() to authenticated, service_role;

commit;
