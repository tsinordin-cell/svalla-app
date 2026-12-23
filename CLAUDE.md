# Svalla — regler för Claude Code

Den här filen läses automatiskt av varje Claude Code-session i repot.
Den gäller för allt som rör kod, data och push.
Planering, research och dashboarden kan ligga kvar i Cowork.

## Grundregler

@docs/ARBETSREGLER.md

Allt i ARBETSREGLER.md gäller fullt ut: Klart-regeln, de åtta reglerna,
verifieringsordningen, källreglerna och reglerna för platstexter.

## Git och leverans

- Allt arbete sker på en egen gren och går in via PR. `main` är skyddad på
  GitHub (PR krävs, gäller även admin). Försök inte gå runt skyddet.
- Kör aldrig `deploy.sh`. Den gör `git add -A` och pushar direkt till main.
- Innan en PR öppnas ska båda dessa vara gröna, med utfall i PR-texten:
  - `npm test`
  - spärrkedjan i `prebuild` (verify-claims, guard-cache-regler, schemakontroll,
    källor, uppskattningar, öbilder). Kör stegen var för sig om `npm run build`
    inte går att köra i miljön.
- Vercel deployar main automatiskt när PR:en mergas. Ingen egen deploy.
- Kortet på svalla.se/team flyttas till Klart först när PR:en är mergad.

## Hemligheter

- Inga nycklar i filer, kommandon eller chatt. `.env.local` skapas inte här.
- Data i Supabase läses och skrivs via Supabase-anslutningen, inte via skript
  med service-nyckel. Skrivning i produktionsdata kräver Toms ja i förväg.

## Numrerade regler (p1–p35) — SAKNAS

Koden hänvisar till numrerade punkter i en CLAUDE.md som aldrig har legat i
repot: p1, p6, p7, p10, p11, p13, p18, p19, p21, p26, p27, p28, p33 och p35.
Originalet är inte hittat (2026-12-23: inte i Cowork-sessionen, inte i Drive).
Hitta inte på innehållet. Tills originalet finns gäller kommentaren i koden
där hänvisningen står.

<!-- ORIGINALET LÄGGS IN HÄR, ORDAGRANT, MED NUMRERINGEN KVAR -->
