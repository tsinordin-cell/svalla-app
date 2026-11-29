# Trafiklab-larmet

Steg 4 i planen "Plan: tidtabellerna håller sig uppdaterade" (Toms "Ja, båda", 2026-11-29).

- Läser Samtrafikens GTFS Sweden 3, statisk data, med GitHub-hemligheten `TRAFIKLAB_KEY`.
- Körs i `.github/workflows/tidtabellsvakt.yml` (jobbet `trafiklab`), varje måndag, ett anrop per körning. Bronze-nivån tillåter 50 anrop i månaden.
- Ändrar inget på sajten. Skriver bara kort på /team när flödet och sajten inte stämmer.
- `TRAFIKLAB_REALTIME_KEY` används inte ännu.

Första steget kartlägger vilka bolag och båtlinjer flödet har (`--utforska`), så att jämförelsen byggs på mätt data.

Första provkörningen 2026-11-29 15:26Z: TRAFIKLAB_KEY finns men flödet svarar 403 "Key does not have access to file".
Andra provkörningen 15:27Z: båda hemligheterna finns (32 tecken, inga mellanslag). Kontrollen utan gzip-huvud gav 406, alltså ofullständig.
Tredje provkörningen 15:28Z: TRAFIKLAB_REALTIME_KEY fungerar mot realtid (200). TRAFIKLAB_KEY nekades (403). Tom bytte TRAFIKLAB_KEY 15:49Z.
Tom 15:55Z: projektet har nycklarna GTFS Regional Static data (65 anrop/30 dagar) och GTFS Sweden 3 Realtime. Ingen Sweden 3 Static. Larmet läser därför GTFS Regional.
