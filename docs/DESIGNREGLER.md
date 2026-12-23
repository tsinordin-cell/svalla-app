# Designregler för Svalla

Målet: besökaren ska snabbt få svar på **"Kan jag ta mig dit, vad är öppet och
hur kommer jag hem?"**, på en mobil, utomhus, med en hand.

Reglerna gäller publika sidor. Gammalt rättas när vi ändå arbetar i filen.
Punkterna märkta (spärr) kontrolleras av `scripts/guard-design.mjs` i bygget.

## 1. Text (spärr)

| px | Används till |
|---|---|
| 10 | Bara äldre fotokrediter som ännu ligger vid bilden. Inget nytt. |
| 12 | Källa, etikett. Aldrig något besökaren måste läsa. |
| 14 | Stödtext, metadata |
| 16 | Brödtext och knappar. Formulärfält har alltid minst 16. |
| 18 | Ingress, korttitel |
| 20 | Liten rubrik |
| 24 | Avsnittsrubrik |
| 32 | Sidrubrik på mobil |
| 44 | Stor sidrubrik |

- **Fotokrediter ligger inte på bilden** (Toms besked 2026-12-23). De samlas i en
  utfällbar rad, "Bilder och fotografer", längst ner på sidan, med kortets namn,
  fotograf, licens och länkar (`BilderOchFotografer.tsx`). De får aldrig tas bort
  där licensen kräver namn.
- Inget annat under 12. Tider, priser och öppettider är minst 16.
- Rubriker i Playfair (`--font-display`). Vikter: 400, 600 och 700.

## 2. Hörn (spärr)

8 för små ytor, 14 för knappar och fält, 20 för kort och paneler, 999 för
piller. Cirklar: `50%`.

## 3. Färg (spärr)

- Bara variablerna i `globals.css`. De fungerar i ljust och mörkt läge.
- Orange text: `--acc-text`. `--acc` ger 3,3:1 mot sandbakgrunden och kravet är
  4,5:1. Använd inte heller `--ink-soft` till text (2,3:1).
- Knapp med vit text: `--sea-knapp` eller `--acc-knapp`. En huvudknapp per vy.
- Rött bara för fel och inställt.

## 4. Lägen: inget halvfärdigt

Varje vy som hämtar något har alla fyra:

1. **Laddar:** platshållare i rätt storlek, så att inget hoppar.
2. **Tomt:** säg varför och ge ett nästa steg.
3. **Fel:** säg vad vi inte vet och länka till någon som vet. Fel får aldrig se
   ut som "inga avgångar".
4. **Klart:** kvittera det som sparats.

## 5. Mobil

- Byggs för 390 px bredd först. Inget får kräva sidledes skroll av sidan.
- Tryckytor är minst 44 × 44 px med minst 8 px emellan.
- Svaret på sidans huvudfråga syns utan skroll.
- Kakrutan får inte täcka sidrubriken eller huvudknappen.

### Ösidor

Alla öar, även nya, använder samma upplägg (Toms besked 2026-12-23): toppfoto,
svarsrutan (dit, hem, säsong), vägvalen, Svallas urval, Bra att veta, Allt om ön
och sist "Bilder och fotografer". En ny ö läggs i `island-data.ts` och får
upplägget automatiskt. Bygg ingen egen sida för en enskild ö.

- Skriv säsong och restid med det korta svaret först och tillägget efter
  parentes, semikolon eller punkt: "Maj till september (krogen: helår)".
- Saknas båttider säger rutan det. Hitta aldrig på en tid.

## 6. Språk

- Kort, konkret och på svenska. Säg vad som händer när man trycker.
- Inga värdeord utan källa, inga emojis som ikoner, inga tankstreck.
  Bindestreck är tillåtna där svenskan kräver dem, som i "e-post" (Tom och Max
  2026-12-23).
- Visa källa och datum vid tider och fakta. Det är det som skiljer oss.

## 7. Hastighet

Största innehållet ska synas inom 2,5 sekunder på mobil, och layouten får inte
hoppa (CLS under 0,1).

## 8. Innan merge

- Bilder före och efter: mobil och dator, ljust och mörkt.
- Fråga: hjälper det besökaren att komma dit, veta vad som är öppet eller komma
  hem? Om inte, varför bygger vi det?
