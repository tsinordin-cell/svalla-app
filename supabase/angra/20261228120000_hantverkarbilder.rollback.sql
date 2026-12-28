-- Tar bort tabellen för hantverkarnas bilder. Korten visar då yrkesikonen igen, koden klarar att
-- tabellen saknas. Filerna i Storage (images/hantverkare/) ligger kvar och rörs inte.
-- Raderna med datum för företagens ja försvinner: spara dem först om det finns några.
drop table if exists public.hantverkarbilder;
