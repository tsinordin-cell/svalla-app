# Driftbevakning för svalla.se

Skrivet 2026-11-02 efter att databasen varit nere i tre dygn utan att någon märkte det.

## Vad som hände
- Supabase-organisationen gick över till Pro i september, efter att gratisnivåns kvot för utgående trafik (egress, 5 GB i månaden) tagit slut och förfrågningar stoppats en dag.
- Kortdragningen för oktoberfakturan misslyckades. Supabase skickade under två veckor mejl om misslyckad betalning, förfallen faktura och "pending shutdown". En del gick till info@svalla.se och nådde aldrig inkorgen; resten hamnade i Gmails flik Uppdateringar och lästes inte.
- 2026-10-30 nedgraderades organisationen till gratisnivån och projektet pausades. Sajtens sidor fortsatte svara 200 ur cache (/rutter "STALE"), /api/stats visade nollor, och inloggning, loggning, flöde och forum gav fel.
- Medan projektet var pausat fanns värdnamnet inte i DNS, så **varje Vercel-bygge föll** (regionsidorna prerenderas mot databasen) och ingen rättelse kunde nå produktion.
- 2026-11-03 betalades resten av fakturan och projektet återställdes (04:19 UTC). Databasen var nere i nästan fyra dygn, från 30 okt 08:36 UTC.

## Tre lager bevakning
1. **`/api/health`** (denna rutt): frågar databasen vid varje anrop, ingen cache. 200 `{"ok":true,"db":"ok"}` eller 503 `{"ok":false,"db":"fel"}`, svar inom 4 sekunder. Gå inte via cachade sidor eller /api/stats för att avgöra om databasen lever.
2. **Extern bevakning** (Tom sätter upp, gratis): t.ex. UptimeRobot, var 5:e minut, larm per mejl.
   - HTTP-bevakning: `https://svalla.se/` (fångar att Vercel eller domänen ligger nere).
   - HTTP-bevakning: `https://svalla.se/api/health` (fångar databasen). Tills rutten är ute: nyckelordsbevakning på `https://svalla.se/api/stats` som larmar när texten `"users":0,` finns (svaret cachas upp till en timme, så larmet kommer senare).
3. **Daglig kontroll med Claude** (schemalagd uppgift "Svalla driftkontroll (daglig)", 16:34 svensk tid): Supabase-projektets status, `/api/health`, mejl om betalning eller kvot från Supabase och Vercel de senaste två dygnen, och varningar från kartkorten. Push-notis bara när något är fel. Den körs på Claude-kontots krediter: tar de slut körs den inte, så den externa bevakningen är grunden.

## Fakturor och kvoter
- Fakturor och varningar från Supabase och Vercel ska nå en inkorg som läses. Ett Gmail-filter (från `supabase` eller `vercel`, ord som invoice, payment, overdue, quota, restricted, paused) med "Markera alltid som viktigt" och "Kategorisera som Primär" räcker.
- Gratisnivån pausar och begränsar projekt; sajten har redan gått över dess egress-kvot en gång. Se över användningen (Supabase → Usage) efter varje större ändring av hur sidor hämtar data.

## Backup
- Supabase gratisnivå har inga automatiska backuper. Pro har dagliga backuper som sparas i 7 dagar (supabase.com/pricing, läst 2026-11-03).
- Veckobackupen i GitHub ("Backup av innehåll", måndagar 04:00 UTC, `scripts/backup-innehall.mjs`) exporterar bara innehållet: platser, turer och rutter. Användare och turer som användare loggat ingår inte (personuppgifter).
- Den hade inte sparat något före 2026-11-03: hemligheterna `SUPABASE_URL` och `SUPABASE_SERVICE_ROLE_KEY` saknades i GitHub, och körningen blev ändå grön. Nu blir den röd när de saknas. Den försökte också läsa tabellen `events`, som inte finns; den är borttagen ur listan. Kontrollera efter varje körning att det finns en fil under körningens Artifacts.
- `SUPABASE_SERVICE_ROLE_KEY` är en hemlig nyckel (`sb_secret_…`, helst en egen som heter `github-backup` så att den kan spärras utan att röra sajten). Repot är publikt, så filen kan laddas ner av alla som är inloggade på GitHub. Den innehåller det som syns på sajten plus de dolda platserna och anteckningarna om varför de är dolda.

## Kartbilderna (turkort, platskort, ruttens miniatyr och delningskortet)
Servern ritar dem själv ur OpenFreeMaps kartdata (`src/app/api/kartbild/rita.tsx`). Kartdatat till korten sparas i 30 dagar och en färdig bild i ett år, så ett avbrott hos OpenFreeMap märks bara på nya kartor. Delningskortet hämtar kartdatat på nytt varje gång det ritas (Next sparar inget inuti `unstable_cache`) och sparas sedan i ett dygn. Fel loggas som `kartbild: …` eller `[kartkort] kartbild: …`, aldrig med plats. Tak: 60 nya kartor i minuten per besökare och 600 totalt. Då syns en lugn yta med rutten på kortet, och delningskortet blir Bild-kortet; inget av det sparas. OpenMapTiles och OpenStreetMap ska alltid stå på bilden.

## Efter ett avbrott
1. Kontrollera `https://svalla.se/api/health` (200), att /api/stats visar användare över noll, inloggning och en tursida.
2. Senaste commit på en gren med bara dokumentation byggs inte av Vercel (`ignoreCommand` i vercel.json). En gren som pushats så under avbrottet behöver en ny commit som rör kod, eller "Update branch" mot main, för att få ett riktigt bygge innan merge.
