# Runbook — Supabase Backup & Restore

**Senast verifierad:** _ej verifierad än — fyll i datum efter första testkörning_
**Ansvarig:** Tom (tsinordin@gmail.com)

---

## Bakgrund

Svalla-databasen är hostad i Supabase. Supabase tar **automatiska dagliga backups** av Postgres-databasen för Pro/Team-projekt (retention 7 dagar för Pro). Backups finns inte tillgängliga för Free-tier — om Svalla är på Free, **uppgradera nu**.

En backup som inte är testad är inte en backup. Detta dokument är proceduren för att verifiera att restore fungerar.

## Förkrävt

- Supabase Pro-prenumeration (eller högre)
- Två Supabase-projekt: produktion + staging (för restore-test)
- Service role-nyckel för båda projekt (i 1Password / lösenordsmanagern)
- Tillgång till Supabase Dashboard

## Verifiera att backups skapas (en gång per kvartal)

1. Logga in på [supabase.com/dashboard](https://supabase.com/dashboard)
2. Välj Svalla-prod-projektet
3. Gå till **Database → Backups**
4. Verifiera: minst en backup per dag senaste 7 dagarna
5. Notera: senaste backup-tid + storlek

Om inga backups syns: kontakta Supabase-support direkt — `support@supabase.com`.

## Test-restore-procedur (gör en gång per kvartal)

**Tid:** ~30-45 min
**Konsekvens:** Ingen påverkan på produktion. Stagings DB skrivs över.

### Steg

1. **Skapa staging-projekt om saknas:**
   - Supabase Dashboard → New Project
   - Namn: `svalla-staging`
   - Region: samma som prod (Stockholm/Frankfurt)
   - Anteckna URL + anon key + service-role key

2. **Initiera restore:**
   - Gå till **Svalla-prod → Database → Backups**
   - Välj senaste backup
   - Klicka **Restore** → välj target = staging-projektet
   - Bekräfta

3. **Vänta på completion:** typiskt 5-15 min för Svalla-storlek

4. **Verifiera data efter restore:**
   ```sql
   -- Kör i staging SQL editor:
   select count(*) from users;
   select count(*) from trips;
   select count(*) from forum_threads;
   select count(*) from forum_posts;
   select count(*) from messages;
   select max(created_at) from trips;  -- ska vara ~ samma datum som backup
   ```

5. **Verifiera funktionalitet:**
   - Peka tillfälligt en lokal `.env.local` mot staging:
     ```
     NEXT_PUBLIC_SUPABASE_URL=<staging-url>
     NEXT_PUBLIC_SUPABASE_ANON_KEY=<staging-anon-key>
     SUPABASE_SERVICE_ROLE_KEY=<staging-service-key>
     ```
   - `npm run dev`
   - Logga in med ett test-konto → kolla feed renderar
   - Posta en testtråd i forum → kolla att den funkar

6. **Dokumentera:**
   - Tidstämpel för restore-completion
   - Eventuella fel/avvikelser
   - Uppdatera "Senast verifierad" högst upp i denna fil

7. **Ta ner staging vid behov:** Behåll staging om du tänker återanvända för pre-deploy-tester. Annars: pausa eller ta bort projektet i Supabase Dashboard.

## Krypterad kopia i Drive (veckovis)

Arbetsflödet `.github/workflows/backup-drive.yml` tar varje måndag 03:30 UTC en krypterad kopia:

- `db/svalla-ÅÅÅÅ-MM-DD.sql.gz`: pg_dump av schemana public, auth och storage.
- `storage/<bucket>/`: filerna i Storage. Bara nya och ändrade filer kopieras.

Filnamnen och innehållet är krypterade med rclone crypt. Lösenfrasen finns som GitHub-hemligheten `BACKUP_PASSPHRASE` och hos Tom. Utan den går kopian inte att läsa. Inget okrypterat laddas upp.

Kopian läggs i den delade enheten Svalla, mappen `svalla-backup`. Saknas `GDRIVE_SA_JSON` eller `GDRIVE_SHARED_DRIVE_ID` stoppar körningen med fel och ingen kopia tas. Kopian får aldrig läggas som GitHub-artifact, för repot är publikt (ändrat 2026-12-26). Körningen skriver en kort sammanfattning till step summary: storlek på databasfilen, antal tabeller i dumpen, antal Storage-objekt och deras sammanlagda storlek.

Prova en kopia som ligger som GitHub-artifact: starta arbetsflödet för hand med `jobb=restore`, `run_id` och `artifact`. Jobbet återställer databasen till en tillfällig Postgres, jämför med produktionen i en transaktion som bara får läsa, dekrypterar alla filer i Storage och jämför dem med databasens egen lista. Loggen är öppen för alla, så den visar aldrig filnamn eller innehåll. Skillnader mot i dag är väntade när kopian är äldre.

Återställa från Drive:

1. Installera rclone och ställ in en drive-remote mot den delade enheten och en crypt-remote med samma lösenfras (`rclone config`).
2. `rclone copy krypt:db/svalla-ÅÅÅÅ-MM-DD.sql.gz .` och `gunzip` filen.
3. Skapa ett nytt Supabase-projekt och kör `psql "<nya projektets anslutning>" -f svalla-ÅÅÅÅ-MM-DD.sql`.
4. Filerna: `rclone copy krypt:storage/<bucket> <s3-remote mot nya projektet>:<bucket>`.

Supabase egna dagliga kopior innehåller databasen men inte filerna i Storage. Drive-kopian är därför den enda kopian av bilderna.

Inget raderas automatiskt i Drive. Kopior av raderade konton ligger alltså kvar tills någon tar bort gamla kopior.

## Om produktion kraschar (incident-flöde)

**OBS:** Restore över produktion är destruktiv — all data efter senaste backup går förlorad.

1. **Stoppa all skrivtrafik:** Pausa Vercel-deployment eller sätt site i maintenance-mode
2. **Snapshot nuvarande state:** `pg_dump` om möjligt — sparar partiell data för forensik
3. **Kontakta Supabase support:** `support@supabase.com` med project-id + incident-id
4. **Restore från senaste backup:**
   - Database → Backups → Restore in place
   - Bekräfta målet är prod-projektet
5. **Verifiera:** kör samma queries som i test-restore-steget
6. **Återstarta trafik:** unpausa Vercel
7. **Postmortem inom 48h:** dokumentera i `docs/incidents/YYYY-MM-DD-incident.md`

## Beräknad återställningstid (RTO)

| Scenario | RTO | RPO (data-förlust) |
|---|---|---|
| Tabell raderad av misstag | 30-60 min | upp till 24h |
| Hela DB borta | 60-90 min | upp till 24h |
| Region-outage (Supabase) | beror på Supabase | beror på Supabase |

## Förbättringar att göra

- [ ] Sätt upp **Point-in-Time Recovery (PITR)** om budget tillåter — minskar RPO till sekunder
- [ ] Schemalägg automatisk daglig sanity-check (cron) som verifierar `select count(*)` mot förväntat range
- [ ] Lägg `Sentry`-alert om DB-uptime drops

## Kontakter

- **Supabase support:** support@supabase.com (svar inom 24h på Pro-tier)
- **Stripe support:** support.stripe.com (om payments-data behöver återskapas via webhook-replay)
- **Vercel support:** vercel.com/support
