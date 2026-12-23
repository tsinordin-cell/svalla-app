# Flytt av Svallas kodarbete från Cowork till Claude Code

Upprättad 2026-12-21. Status: plan, inte genomförd.

## Beslutet

Delad modell, inte en totalflytt.

| Var | Vad |
|---|---|
| Claude Code | All kod, datafiler, tester, grenar, PR:er, databasändringar |
| Cowork | Planering, research, källarbete i webbläsare, dashboard/kort |

Varför delat: Cowork har webbläsare och dina dokument. Källkontrollen i
ARBETSREGLER.md (steg 4) kräver att någon öppnar sidorna i en riktig
webbläsare. Varför koden flyttas: Claude Code kör tester och spärrar, och gör
grenar och PR:er direkt mot GitHub.

Bärande regel: **ett verktyg i taget ändrar samma kod.** Flera skrivande
verktyg är den största risken med upplägget. Koden visar redan att ett
automatiskt commit-verktyg har skrivit över filer förut
(guard-cache-regler.mjs, "CLAUDE.md p1/p10/p11").

**Öppen fråga till Tom:** repot har även Cursor-agenter som skriver kod
(`cursor/`-grenar, PR #1032, #1035 och #1036, de två senare öppnade i dag).
Ska Cursor fortsätta parallellt med Claude Code, eller också stängas för kod?
Svaret avgör hur steg 5 formuleras.

## Läget, kontrollerat 2026-12-21

| Kontroll | Resultat | Typ |
|---|---|---|
| Repot `tsinordin-cell/svalla-app` klonat i Claude Code | OK, HEAD a50d9a9 (#1034) | MÄTT |
| `npm ci` + `npm test` | 1434 av 1434 tester gröna | MÄTT |
| Spärrkedjan i prebuild (7 steg) | Alla 7 gröna | MÄTT |
| Skydd på `main` | PR krävs, gäller även admin, ingen force-push | MÄTT (GitHub API) |
| Krävda kontroller före merge | "Vercel". Vercels bygge kör `prebuild`, som innehåller både spärrkedjan och testerna, så de krävs redan | MÄTT |
| CLAUDE.md i repot | Finns inte och har aldrig funnits (GitHub-historiken). Koden hänvisar till punkter mellan p1 och p35 | MÄTT |
| Öppna PR:er | 6 st: #868, #900, #1033 (claude), #1032, #1035, #1036 (cursor) | MÄTT |
| svalla.se från Claude Code | Svarar 200 i miljön `svalla-app` (skapad 2026-12-21) | MÄTT |
| Numrerade CLAUDE.md | Inte hittad. Cowork-sessionen svarar att den aldrig haft filen, och den finns inte i Toms Drive | Cowork: uppgift från sessionen. Drive: MÄTT 2026-12-23 |
| Coworks projektminne | Gick inte att läsa från Cowork-sessionen. Kan ändå ha innehåll | Uppgift från sessionen |
| Coworks klon | Borta. Den låg i en molnmiljö som byttes ut, inte på Toms Mac | Uppgift från sessionen |

## Steg för steg

Gör stegen i den här ordningen. Gå inte vidare förrän steget har ett bevis.

### Steg 0: Inventera pågående arbete (Tom + Claude Code, cirka 10 min)

Inget får försvinna i övergången.

- Om Cowork arbetar i en lokal klon på din Mac: kör `git status` och
  `git log origin/main..HEAD` i den. Allt som inte är pushat pushas till en
  egen gren nu, före steg 5. Annars ligger det kvar bara på din Mac.
- De öppna PR:erna (#868, #900, #1033 på claude-grenar, #1032, #1035, #1036
  på cursor-grenar): avgör per PR vem som slutför den. Claude Code kan ta över
  en PR via grennamnet.

Bevis: lokal klon ren och ingenting opushat, och ett beslut per öppen PR.

### Steg 1: Hitta den numrerade CLAUDE.md (Tom)

Frågan till Cowork är ställd och besvarad 2026-12-22: filen finns inte där.
Nästa ställe är Toms Mac. Hittas den inte där återskapas punkterna ur
kommentarerna i koden, och märks som återskapade, inte som original.

Cowork-sessionens egna regler och beslut förs över som text, inte skärmbild,
eftersom raderna är avklippta i bild.

Bevis: filen finns, eller ett beslut om att återskapa den.

### Steg 2: Lägg in reglerna i CLAUDE.md (Claude Code)

- Klistra in texten i Claude Code. Claude lägger in den i `CLAUDE.md` under
  "Numrerade regler", ordagrant och med samma numrering.
- Det som bara gäller Cowork (lokala sökvägar på din Mac, `.command`-filer,
  push-skript, auto-commit) markeras som **gäller inte i Claude Code**. Det
  raderas inte, eftersom numreringen måste stämma med koden.
- Övrigt projektminne läggs i `docs/` om det är bestående, annars stannar det
  i Cowork.

Bevis: varje "CLAUDE.md pN" i koden (p1, p6, p7, p10, p11, p13, p18, p19,
p21, p26, p27, p28, p33, p35) har en motsvarande punkt i filen.
Kontrollkommando: `git grep -n "CLAUDE\.md" src scripts`. Läs raderna, för
hänvisningarna skrivs på flera sätt ("p27", "punkt 18", "punkt 35 i CLAUDE.md").

### Steg 3: In på main via PR (Claude Code, Tom godkänner)

Gren `claude/flytt-till-claude-code` med `CLAUDE.md` och den här filen. Tom
läser och mergar.

Obs: PR:en innehåller bara .md-filer, så Vercel hoppar över bygget
(`ignoreCommand` i vercel.json). Kontrollera att Vercel-kontrollen ändå blir
grön, annars går PR:en inte att merga.

Bevis: PR-numret är mergat och `CLAUDE.md` finns på `origin/main`.

### Steg 4: Miljön i Claude Code (Tom godkänner varje kort)

| Vad | Varför | Hur |
|---|---|---|
| Tillåt `svalla.se` | Kontrollen i produktion väger tyngst enligt verifieringsordningen | KLART 2026-12-21, miljön `svalla-app` |
| Setup-skript `npm ci` | Varje ny session startar med beroendena installerade | KLART i `svalla-app`. Bevisat först när en ny session startar där |
| Supabase | Data läses via Supabase-anslutningen, inte via nyckel i miljön | Kontrollera att anslutningen pekar på rätt projekt |

Inga nycklar i miljövariabler, filer eller chatt. Behövs en nyckel används
formuläret för nätverkshemligheter. Se ARBETSREGLER regel 5.

### Steg 5: Stäng kodvägen i Cowork (Tom)

Lägg in i Cowork-projektets instruktioner:

> Från 2026-12-21 ändras, committas och pushas Svallas kod enbart från Claude
> Code. Ändra aldrig filer i svalla-app härifrån, kör inga push- eller
> deploy-skript och inga .command-filer. Behövs en kodändring: skriv en
> uppgift till Claude Code med vad som ska göras och varför, och med källor
> om det rör fakta.

Om Cowork har en lokal klon på din Mac: låt den ligga kvar och använd den inte
för ändringar. Gör en `git pull` om du vill läsa i den.

Bevis: instruktionen syns i Cowork-projektet.

### Steg 6: Provkörning (Claude Code)

En verklig och liten uppgift, från kort till merge:

1. Ny session. Claude ska utan påminnelse nämna regler ur `CLAUDE.md`.
2. Liten ändring på egen gren, `npm test` och spärrkedjan gröna.
3. PR öppnad med testutfallet i texten.
4. Efter merge: Vercel-deployen klar, sidan kontrollerad på svalla.se.
5. Kortet flyttas till Klart med PR-numret.

Bevis: PR-numret och URL:en.

## Återgång

Ingenting raderas i Cowork. Går flytten fel tar man bort instruktionen i steg 5,
och Cowork fungerar som förut. `CLAUDE.md` i repot skadar inte Cowork.

## Kvarstående risker

1. **Regelminnet kommer inte med helt.** Det är den största risken, och den
   går bara att kontrollera mot koden (steg 2). Regler som koden aldrig
   hänvisar till fångas inte av kontrollen. Läs igenom texten själv.
2. **Flera verktyg skriver kod** (Cowork, Cursor, Claude Code). Hanteras av
   steg 5 och den öppna frågan om Cursor, men bara så länge instruktionen följs.
   Skyddet på main hindrar direktpush, men inte två grenar som ändrar samma fil.
3. **Källkontroll i webbläsare.** Claude Code i molnet har en webbläsare, men
   nätverket släpper inte igenom källsajterna (sl.se, waxholmsbolaget.se med
   flera). Kontrollsteget i ARBETSREGLER (steg 4) görs därför i Cowork tills
   vidare.
4. **Molnmiljön töms.** En Claude Code-session i molnet har ingen bestående
   disk. Allt som inte är pushat till en gren försvinner. Därför ska allt
   arbete gå via gren och PR.
