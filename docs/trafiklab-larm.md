# Trafiklab-larmet

Steg 4 i planen "Plan: tidtabellerna håller sig uppdaterade" (Toms "Ja, båda", 2026-11-29).

- Läser Samtrafikens GTFS Regional, statisk data, med GitHub-hemligheten `TRAFIKLAB_KEY` (nyckeln för "GTFS Regional Static data" i Trafiklab-projektet).
- Körs i `.github/workflows/tidtabellsvakt.yml` (jobbet `trafiklab`) varje måndag. Ett anrop per flöde: `sl` och `vt` blir högst 10 av 65 anrop per 30 dagar.
- Jämför flödets riktiga trafikdagar (calendar och calendar_dates) med perioderna i sajtens KÄLLA-rader, per linje: Waxholmsbolagets tabell N (`wa:N`, tryckeriets PDF:er), SL:s pendelbåtar (`sl:N`) och Västtrafiks linjesidor (`vt:<linje-id>`).
- Tre slags fynd, bara inom flödets horisont: turer som ingen citerad period täcker, citerade perioder utan turer i flödet, och Waxholmsbolagets linjer som sajten inte citerar alls.
- Ändrar inget på sajten. Skriver ett kort per flöde på /team (Tom som skapare och ansvarig), uppdaterar det varje vecka och stänger det när flödet och sajten stämmer. Flödet är inte operatörens tabell: rättelsen görs mot operatörens egen tabell.
- Manuell körning (Actions, workflow_dispatch) är torr som standard: rapport i loggen, inga kort.
- `TRAFIKLAB_REALTIME_KEY` används inte ännu.

## Logg

- 2026-11-29 15:26–15:49Z: TRAFIKLAB_KEY nekades av GTFS Sweden 3 (403). Projektet har Regional Static, inte Sweden 3 Static.
- 2026-11-29 15:56Z, ett anrop mot `sl`: HTTP 200. Waxholmsbolaget har 26 båtlinjer i flödet (short_name = tabellnummer). Flödet räcker till 2027-04-11.
- 2026-11-29 16:04Z, torr provkörning mot `sl` och `vt` (två anrop): båda HTTP 200. SL: linje 80 (pendelbåt) har vintertrafik som sajten inte citerar, Waxholmsbolagets 14X och 18 citeras inte, 7 och 12 citeras utan period. Två falska fynd (15 och 27) kom av att en KÄLLA-rad med flera adresser gav alla citat till den första; rättat efteråt och kontrollerat mot koden. Västtrafik: linje 899 har turer 16 maj–13 juni 2027 efter sajtens period. Västtrafiks båtlinjer 281–287, 326, 327, 361, 362, Marstrandsfärjan och Trafikverkets färjor citeras inte per linje på sajten, så de jämförs inte än.
