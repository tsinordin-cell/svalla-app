# Svalla — regler för Claude Code

Läses automatiskt av varje Claude Code-session i repot. Repot är PUBLIKT:
skriv aldrig in personuppgifter, nycklar, interna rapporter eller öppna
säkerhetsbrister här. Den fullständiga historiken bakom reglerna finns i
"CLAUDE-arbetsinstruktioner.md" på Svallas delade Drive (p47 saknas där och
finns bara i Toms original).

## Grundregler

@docs/ARBETSREGLER.md

## Git och leverans

- Egen gren och PR för allt. `main` är skyddad. Försök inte gå runt skyddet.
- Allt som syns för besökaren visas som förhandsvisning innan det går live
  (Tom och Max 2026-12-23).
- Ett git-repo får aldrig ligga i iCloud eller annan synkad mapp: synken kan
  skada repot (Tom och Max 2026-12-23).
- Kör aldrig `deploy.sh` och aldrig `verify-claims --uppdatera-baslinje`.
- Rör inte andras grenar, PR:er eller kort. Flera personer och verktyg arbetar
  i repot: hämta senaste `main` och läs öppna PR:er innan du börjar.
- `npm test` och spärrarna i `prebuild` ska vara gröna innan en PR öppnas.
- **Claude mergar sina egna PR:er åt Tom** (Toms beslut 2026-12-23), efter två
  granskningar. Först: är ändringen rätt, och är alla kontroller gröna? Sedan:
  behövs den, och blir Svalla bättre av den? Är svaret nej eller osäkert på
  någon punkt mergas den inte, utan Tom får veta varför. Gäller inte andras
  PR:er, och ersätter inte Toms ja där ett sådant krävs i reglerna.
- En fix är klar först när den finns på `origin/main` OCH beteendet är
  kontrollerat på svalla.se. En pushad gren är inte klar.
- Vercel deployar `main` själv. Supabase-ref och Vercel-id slås upp via
  anslutningarna.

## Data och hemligheter

- Inga nycklar i filer, kommandon eller chatt.
- Skrivning, radering och schemaändring i produktionsdatabasen kräver Toms ja
  i förväg. Stoppas ett anrop av en spärr: gå inte runt den, säg till.
- Radera eller skriv aldrig över bilder eller andra filer i Storage utan att
  först visa Tom listan och få hans ja för just de filerna. Det går inte att
  ångra. Kontrollera var varje fil används innan listan visas. Gäller även
  skript och adminverktyg som körs för hand, men inte appens egna funktioner,
  som när en användare tar bort sin bild eller nattjobbet för meddelandebilder
  (Tom 2026-12-28).
- Skicka inga testmejl utan att Tom har bett om det.

## Numrerade regler

Koden hänvisar till dem som "CLAUDE.md pN" eller "punkt N". Ändra aldrig
numren. Punkter som saknas här var statusanteckningar utan kvarstående regel.

- **p1** Rader som tagits bort av misstag förut (canonical i `tips/[slug]`,
  `tur/[id]`, `forum/o/[slug]`) får inte tas bort igen. Alla publika sidor har
  `alternates.canonical`.
- **Titelregeln** Skriv `title: 'Beskrivande titel'` utan "Svalla". Root-layoutens
  mall lägger på varumärket. `absolute` bara där "Svalla" är del av namnet.
  openGraph-titlar skrivs kompletta med "Svalla".
- **p6** Två dynamiska segment med olika namn på samma nivå
  (`guider/[region]` och `guider/[slug]`) sänker produktionen. Återskapa aldrig
  `guider/[region]`: regionerna renderas via `RegionGuides`. Felsök med Vercels
  runtime-fel, inte bara Search Console.
- **p7** Noindex-sidor får inte blockeras i robots.txt, för då kan Google aldrig
  läsa noindex. En React-key får inte se ut som en sökväg. Satori kräver ett enda
  textbarn eller explicit `display`.
- **p8, p33** Slugs är alltid ASCII.
- **p10** Ska alltid gälla: `ls src/app/guider | grep -c region` ger 0,
  `RegionGuides regionSlug` finns i `guider/[slug]/page.tsx`, `slug: 'krogar'`
  finns i `oar-categories.ts`, och `/api/subscribe` skriver med service-klienten.
- **p11** Räkna inte bara canonicals, jämför vilka filer som har dem.
- **p13** Next avkodar inte dynamiska segment. Koda länken med
  `encodeURIComponent` och avkoda `params` före databasfrågan.
- **p14** Vercels felstatistik visar bara kastade fel. Anropa API:er direkt vid
  genomgång. Användarnamn valideras alltid via `src/lib/username.ts`.
  Profilsidor indexeras inte.
- **p15** Ett `<img>` måste få ett riktigt fel utan bildkropp, annars går inte
  `onError`. Googles fotoreferenser är inte eviga.
- **p16** Utskick har alltid `List-Unsubscribe` och `List-Unsubscribe-Post`.
- **p18, p26** `cookies()` gör sidan dynamisk och slår ut `revalidate`. Publika
  sidor använder `createPublicSupabaseClient()`. Dynamiska rutter behöver
  `generateStaticParams`. Oberoende frågor körs med `Promise.all`.
- **p19** `private` och `s-maxage` går inte ihop. CDN-cache kräver `public`.
- **p21** Migrationsfilerna beskriver inte databasen. Slå upp i
  `supabase/SCHEMA_SNAPSHOT.md` och kontrollera mot databasen, för snapshoten
  kan vara gammal.
- **p22** Dynamiska sidor med trafik har `loading.tsx` i husstilen (`.sk`).
- **p24** Allt nere till höger placeras med `bottom: calc(var(--fb-top) + luft)`.
- **p27** En serversida får inte fråga vem som tittar eller läsa `searchParams`
  för att avgöra vad som syns. Personalisering sker i klienten, se
  `ViewerGate.tsx`. Mät `cache-control` live: byggsymbolen kan visa fel.
- **p28** Okänd slug ger äkta 404 bara med `dynamicParams = false`. Lås bara när
  alla slugs är kända vid bygget. "Matchar inte" betyder att nästa rutt prövas.
  Databasdrivna rutter är medvetet olåsta.
- **p29** Leta efter `cookies()` och `no-store` i lib-funktioner som cachade
  sidor anropar. Kommentarer om cache kan vara fel.
- **p31** Använd `getViewer()`, aldrig `auth.getUser().then()` utan `.catch`.
- **p32** Egna ikoner, inte emojis. Kontrollera i renderad HTML.
- **p34** `force-dynamic` vinner över `revalidate`. En `catch` som returnerar ett
  neutralt värde gör ett fel till en felaktig siffra.
- **p35** Bygg inte om hela rastret för ett enskilt sund. Använd
  `scripts/oppna-passager-i-raster.mjs`. En begränsning som går att lyfta visas
  med hur man lyfter den.
- **p36** Funktionerna kör i `arn1`. Läs andra ledet i `x-vercel-id`.
- **p37** `maxDjupM` är största tillåtna djupgående, aldrig vattendjupet. Segelfri
  höjd läses i Sjöfartsverkets sjökort, hos Sjöfartsverket eller ur
  sjökortstaggen, aldrig `maxheight`. Två källor med samma formulering är en
  källa. Kör aldrig whitespace-regex över en källfil.
- **p38** En misstanke som ingen har läst källan till är inte kontrollerad.
- **p39** Sök på siffran i hela filen, fel ligger ofta på flera ställen.
- **p40** Det finns ingen generell fartgräns till sjöss i Sverige.
- **p41** RLS kontrolleras med riktiga anrop. `sb_secret_`-nycklar skickas bara i
  `apikey`, aldrig i `Authorization`. Ersätt aldrig en lista som användaren har
  lagt till poster i.
- **p42** `users` har kolumnbehörighet: `select('*')` nekas. En ny läsbar kolumn
  kräver `grant select` i samma migration. Databasfel kastas, de cachas aldrig
  som en tom sida. Middleware använder `getViewerId`. Färjor frågas med
  `products=256` och låsta hållplats-id. PostHog startar efter samtycke.
- **p45** Förladdade API-svar kräver `max-age` över 0. Kontrast mäts i båda
  temana. `--sea-knapp` på knappar med vit text.
- **p46** Tabeller som skrivs från formulär eller notiser skrivs bara via en
  route med `getAdminClient()`. Ingen insert-policy för anon/authenticated.
- **p47** Notiser skapas bara för händelser som finns (`notisRegler.ts`). Push
  till andra byggs av servern. Omnämnanden går via `omnamnanden.ts`.
  Bakgrundsarbete använder `after()`. `posthog-js` importeras aldrig statiskt.

## Synk mellan Claude och Thorkel

Innan arbete startas i `tsinordin-cell/svalla-app`: läs alltid de senaste kommentarerna i GitHub Issue #1066 (`https://github.com/tsinordin-cell/svalla-app/issues/1066`, "Pågående arbete: Claude och Thorkel") samt öppna PR:er för att undvika krockar med Thorkel.

Kommentera kort i #1066 vilket område, vilka filer och vilken branch eller PR som tas, och uppdatera kommentaren eller lägg till en rad när PR:en öppnas eller mergas.

Ändra inte filer som den andra agenten redan har markerat som pågående i #1066.
