// GENERERAD FIL — ändra inte här.
// Källa: /emails/*.md · Generator: scripts/build-email-templates.mjs (körs i prebuild)
//
// Filerna bakas in eftersom repo-rotens filer inte följer med i Vercels
// serverless-bundle. Vill du ändra texten i ett mail: redigera .md-filen.

import type { EmailTemplate } from './email'

export const MAIL_MALLAR: Record<EmailTemplate, string> = {
  welcome: `---
trigger: user_created
layout: fullt
subject_options:
  - "{{first_name}}: välkommen ombord ⚓"
  - "Fjorton flikar blev en. Välkommen till Svalla."
  - "Din skärgård börjar här"
preheader: Fem öar att börja med, och tre saker som gör dig till proffs direkt.
from: "Team Svalla <hej@mail.svalla.se>"
---

# {{first_name}}, välkommen ombord.

Du vet känslan: fjorton flikar, tre tidtabeller och en gnagande misstanke om att sista båten hem går tidigare än man tror. Det var därför vi byggde Svalla. Guider till öarna, levande färjetider, rutter och en plats att logga dina egna turer, på ett ställe. Inga annonser. Inget "du kanske också gillar". Bara skärgård.

:::panel
### Fem öar, fem humör
Trygg första helg? **Sandhamn** eller **Grinda**. Sugen på det äkta? **Möja** eller **Finnhamn**. Vill du söderut? **Utö**. Samma skärgård, fem helt olika känslor.
:::

:::ruta
### Sandhamn & Grinda: de enkla
Sandhamn är seglarnas huvudstad, Grinda ligger närmare och andas lugnare. Båda är perfekta för en första riktig skärgårdshelg: svårt att misslyckas, lätt att längta tillbaka.

[Sandhamn →](https://svalla.se/o/sandhamn) · [Grinda →](https://svalla.se/o/grinda)
:::

:::ruta
### Möja & Finnhamn: de äkta
Möja är ön dit man åker för att äta räkor på en klippa med utsikt mot ingenting alls. Finnhamn är STF:s vandrarhem mitt i ett naturreservat: enkelt, välskött och svårslaget en stilla kväll.

[Möja →](https://svalla.se/o/moja) · [Finnhamn →](https://svalla.se/o/finnhamn)
:::

## Tre saker som gör dig till proffs direkt

:::kort
### Kom igång på fem minuter
- **Spara öar**, tryck hjärtat på en ö så hamnar den i *Min skärgård*. Din framtida sommar, samlad
- **Logga turer med GPS**: appen ritar rutten på sjökortet och räknar distans, tid och fart. Som Strava, fast med bättre utsikt
- **Hitta krogar och hamnar**: med färjetider i realtid och väder bredvid kartan, så du slipper gissa
:::

:::knapp
[Bläddra bland öarna](https://svalla.se/oar)
:::

:::signatur
Glad sommar. Vi syns på vattnet.
— Team Svalla
*Vi skriver breven själva, med kaffet i handen. Ingen algoritm har valt öarna åt dig.*
:::
`,
  day7: `---
trigger: user_created + 7 days
layout: fullt
subject_options:
  - "{{first_name}}, alla åker till Sandhamn. Du är inte alla."
  - "Fem öar som flyger under radarn 🌊"
  - "Skärgårdens bäst bevarade hemligheter"
preheader: Öarna turistbåtarna missar, och varför det är hela poängen.
from: "Team Svalla <hej@mail.svalla.se>"
---

# {{first_name}}, alla åker till Sandhamn. Du är inte alla.

Samma resa, varje år: Sandhamn, Grinda, Vaxholm. Inget ont om klassikerna, men skärgården är större än så, och de finaste öarna är ofta de som kräver ett byte till och en halvtimme extra på däck. Det är inte ett hinder. Det är entréavgiften.

:::kort
<!-- KÄLLA: https://www.sverigesnationalparker.se/sv/upptack-nationalparkerna/namdoskargardens-nationalpark (Naturvårdsverket, Sveriges Nationalparker), läst 2026-09-29 — "Huvudentrén finns på ön Bullerö" -->
### Fem under radarn
- **Rödlöga**: ingen bilväg, ingen el, bara stigar och klippor. En av skärgårdens mest oförändrade öar
- **Husarö**: bilfri seglarö, ett av Skärgårdsstiftelsens skyddade områden. Lugnet sitter i väggarna
- **Nämdö**: bilfri, lugn och vild. Bäst sent i augusti, när alla andra åkt hem
- **Bullerö**, huvudentré till Nämdöskärgårdens nationalpark och Bruno Liljefors gamla konstnärsö
- **Landsort**: Stockholms sydligaste utpost, med en av Sveriges äldsta fyrar och öppet hav åt tre håll
:::

## Varför just de här?

:::ruta
### Restiden är själva filtret
Öarna längst ut kräver planering: färre avgångar, längre resa. Precis det håller dem lugna. Den som klivit i land på Rödlöga eller Landsort har *valt* att vara där. Det märks på stämningen, och det är den du åker för.
:::

:::ruta
### En helt egen nationalpark
<!-- KÄLLA: https://www.sverigesnationalparker.se/sv/upptack-nationalparkerna/namdoskargardens-nationalpark (Naturvårdsverket, Sveriges Nationalparker), läst 2026-09-29 — "Sveriges första marina nationalpark i Östersjön"; "Bildades 2025"; "Huvudentrén finns på ön Bullerö". RÄTTAT 2026-09-29: texten sa "Sveriges första marina nationalpark". Det är Kosterhavet, bildad 2009. Nämdöskärgården är den första marina nationalparken i ÖSTERSJÖN. -->
Bullerö blev 2025 huvudentré till Nämdöskärgårdens nationalpark, den första marina nationalparken i Östersjön. Konstnären Bruno Liljefors köpte ön 1908, och hans jaktstuga rymmer i dag parkens utställning. Konsthistoria och ytterskärgård på samma klippa.

[Bullerö-guiden →](https://svalla.se/o/bullero)
:::

Tryck hjärtat på dem som lockar, så ligger de samlade i *Min skärgård* den dag du bestämmer dig. Ditt framtida jag säger tack.

:::knapp
[Bläddra bland alla öarna, region för region](https://svalla.se/oar)
:::

:::signatur
Ses därute, förhoppningsvis inte på Sandhamn.
— Team Svalla
*Filtrera på bilfritt, barnvänligt eller segling, så blir listan kortare direkt.*
:::
`,
  season_open: `---
trigger: cron 1 april kl 09:00
layout: fullt
subject_options:
  - "{{first_name}}: värdshusen vet inte att du kommer än 🌸"
  - "En månad till säsongsstart: tre saker att fixa nu"
  - "Skärgårdssommaren bokar inte sig själv"
preheader: De som planerar i april får de bästa platserna. Resten får restplatserna.
from: "Team Svalla <hej@mail.svalla.se>"
---

# {{first_name}}, värdshusen vet inte att du kommer än.

En månad kvar till säsongen. Just nu är borden lediga, rummen bokningsbara och gästhamnarna tomma. Det varar inte. De som planerar i april får de bästa platserna, resten får det som blev över. Tre saker är värda en kvart av din vecka, redan nu.

:::panel
### Tumregeln
Boka boende och bord tidigt, kolla färjorna sent. Det första tar slut. Det andra ändras in i det sista.
:::

:::ruta
### 1. Boende: börja här
Värdshus och pensionat på Sandhamn, Grinda och Finnhamn fyller juli långt innan juli. Välj helg, boka, klart. Ledigheten känns dubbelt så nära när rummet är säkrat.

[Sandhamn →](https://svalla.se/o/sandhamn) · [Grinda →](https://svalla.se/o/grinda) · [Finnhamn →](https://svalla.se/o/finnhamn)
:::

:::ruta
### 2. Borden
Boka bord på Sandhamns Värdshus och de andra krogarna i god tid. Ett bokat bord i solnedgången slår varje medhavd matlåda.

[Se öarnas krogar →](https://svalla.se/oar)
:::

:::ruta
### 3. Färjorna: bokmärk nu, kolla sen
Sommartabellen släpps i april. Vår färjesida visar avgångarna live, så du aldrig behöver skärmdumpa en tidtabell igen.

[svalla.se/farjor →](https://svalla.se/farjor)
:::

:::knapp
[Börja planera säsongen](https://svalla.se/oar)
:::

:::signatur
Vi hörs när vädret vänder.
— Team Svalla
*Har du redan en ö i kikaren? Svara på mejlet så hjälper vi dig med resan dit.*
:::
`,
  season_close: `---
trigger: cron 1 oktober kl 09:00
layout: fullt
subject_options:
  - "{{first_name}}, {{visited_count}} öar. Vi har räknat 🍂"
  - "Din skärgårdssommar i siffror"
  - "Tack för i år: här är kvittot"
preheader: Din sommar i siffror, och varför vintern är skärgårdens hemliga säsong.
from: "Team Svalla <hej@mail.svalla.se>"
---

# {{first_name}}: {{visited_count}} öar. Vi har räknat.

Säsongen är slut, båtarna glesar ut och skärgården byter till vinterläge. Innan vi drar in landgången: här är din sommar, svart på vitt. Inga uppskattningar, inga påhitt, bara dina egna loggade turer.

:::panel
### Ditt år på vattnet
**{{visited_count}} öar** besökta · **{{trip_count}} turer** loggade · **{{distance_nm}} distansminuter** i kölvattnet · **{{saved_count}} öar** sparade till nästa år
:::

:::kort
### Hela historien finns kvar
Rutterna på sjökortet, statistiken, dina sparade öar, allt ligger i profilen och nollställs aldrig. I februari, när mörkret är som tätast, är det här du öppnar.

[Öppna Min skärgård →](https://svalla.se/min-skargard)
:::

## Vintern är skärgårdens hemliga säsong

:::ruta
### Vi stänger inte: vi växlar ner
- **Live väder och vind**: för dig som tar varje fönster som ges
- **Vinterhamnar**: vilka som har plats för båten på land
- **Planera nästa år**: spara öar nu, så ligger listan färdig när isarna släpper
:::

Vi hörs i april när säsongen vänder. Tills dess ligger allt kvar precis där du lämnade det.

:::knapp
[Börja spara inför nästa sommar](https://svalla.se/oar)
:::

:::signatur
Tack för i år. Det var ett nöje att ha dig ombord.
— Team Svalla
*Känner du någon som borde varit med i somras? Vidarebefordra gärna. Vi lovar att vara lika trevliga mot dem.*
:::
`,
  weather_tip: `---
trigger: cron torsdagar morgon (UTC), maj till september, om helgprognos ≥18°C och ≤40% regn och ≤9 m/s vind
layout: fullt
subject_options:
  - "☀️ {{temp}}° på {{best_day}}: det här är inte en övning"
  - "Skärgårdsväder i helgen: {{temp}}° och nästan ingen vind"
  - "{{first_name}}, här är prognosen du väntat på"
preheader: Sånt här väder kommer inte på beställning. Tre öar, tre humör.
from: "Team Svalla <hej@mail.svalla.se>"
---

# {{first_name}}, släpp vad du har för händer.

Prognosen för **{{best_day}}**: **{{temp}}°** och bara **{{wind}} m/s**. Det är inte väder. Det är en inbjudan. Soffan finns kvar på söndag kväll, det här vädret gör det inte. Tre öar, tre olika humör:

:::ruta
### Grinda: den enkla
<!-- KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/ — "30 apr - 26 sep 2027", "Grinda 1 tim 30 min" (läst 2026-12-21) -->
<!-- KÄLLA: https://sl.se/biljetter/sortiment-och-regler/biljetter-for-resor-med-waxholmsbolagets-skargardsbatar — "Det är inte lågsäsong. Det vill säga att du reser under perioden 30 april–13 september." (läst 2026-12-21) -->
<!-- KÄLLA: https://grinda.se/en/the-heart-of-the-archipelago-is-set-to-receivesome-love-in-return/ — "In May 2027, we expect to be able to unveil our gem" (läst 2026-12-21) -->
Naturreservat mitt i skärgården: vandringsleder, klippbad och ett av skärgårdens bästa värdshus, Grinda Wärdshus, som har renoverats sedan hösten 2026 och väntas öppna igen i maj 2027. Cirka 1 timme 30 minuter med Cinderellabåten från Strandvägen, som går 30 april till 26 september 2027, eller med Waxholmsbåten från Strömkajen (kolla restiden i sommartabellen). Mellan 30 april och 13 september gäller SL-biljetten bara inom SL-området mellan Strömkajen och Vaxholm med omnejd, så till Grinda behöver du en Waxholmsbolaget-biljett för resten av resan. Lägre tröskel finns inte.

[Grinda-guiden →](https://svalla.se/o/grinda)
:::

:::ruta
### Sandhamn: den klassiska
Seglarcentrum med bageri, klippor mot öppet hav och Sandhamns Värdshus. Vill du äta lunch ute: boka bordet innan du kliver på båten, inte efter.

[Sandhamn-guiden →](https://svalla.se/o/sandhamn)
:::

:::ruta
### Finnhamn: den lugna
<!-- KÄLLA: https://www.svenskaturistforeningen.se/boende/stf-finnhamns-vandrarhem/ — "Juni till augusti är allt öppet på Finnhamn" (läst 2026-12-21) -->
STF:s vandrarhem och krog i ett naturreservat, med bra kajaktillgång. Lugnt, välskött och sällan trångt, även när prognosen ser ut så här.

[Finnhamn-guiden →](https://svalla.se/o/finnhamn)
:::

:::knapp
[Planera helgturen](https://svalla.se/planera)
:::

:::signatur
Passa på, såna här helger går att räkna på ena handens fingrar.
— Team Svalla
*Osäker på sista båten hem? Fråga Thorkel innan du åker, inte från bryggan.*
:::
`,
  newsletter_welcome: `---
trigger: newsletter_subscribe
layout: fullt
subject_options:
  - "Välkommen: nu har du en insider i skärgården 🌊"
  - "Det som faktiskt händer därute"
  - "Din första öinsider är på väg"
preheader: Det som öppnat, det som ändrats och det ingen karta visar, när det händer.
from: "Team Svalla <hej@mail.svalla.se>"
---

# Nu har du en insider i skärgården.

Vi hör av oss när det händer något: vad som öppnat, vad som ändrats och var det är värt att åka. Inga annonser, ingen utfyllnad, inga "5 tips du INTE får missa". Bara sånt vi själva hade velat veta.

:::kort
### Det här kommer i brevet
- **Öppet just nu**: vad som faktiskt går att besöka den här månaden
- **Hamnar och krogar**: vad som öppnat, stängt eller bytt ägare
- **Väderfönster**: ser vi en riktigt bra helg skickar vi ett extra tips
- **Insidertips**: lägen och timing som inte syns på en karta
:::

## Bra ställen att börja

:::ruta
### Öppet just nu
Vilka öar som är i säsong, vad som har fullservice och vad som drar ner. Uppdateras löpande.

[svalla.se/oppet-nu →](https://svalla.se/oppet-nu)
:::

:::ruta
### Hitta din ö
<!-- KÄLLA: src/app/o/island-data.ts — ANTAL_OAR = 151 publicerade öguider (räknat 2026-12-21) -->
151 öguider. Filtrera på barnvänligt, bilfritt, segling, romantiskt, eller bläddra och låt dig överraskas.

[svalla.se/oar →](https://svalla.se/oar)
:::

:::ruta
### Säsongsguider
Vad som är bäst när. Inklusive de veckor då turisterna åkt hem och öarna är som finast.

[svalla.se/sasong →](https://svalla.se/sasong)
:::

Nästa nummer kommer om två veckor. Undrar du något om en specifik ö innan dess, svara på det här mejlet. Vi läser allt, och vi svarar som folk.

:::knapp
[Se vad som är öppet nu](https://svalla.se/oppet-nu)
:::

:::signatur
Ses därute.
— Team Svalla
*Vi skriver breven själva. Ingen algoritm har valt öarna åt dig.*
:::
`,
  day3_newsletter: `---
trigger: newsletter_subscribe + 3 days
layout: fullt
subject_options:
  - "Har du träffat Thorkel? ⚓"
  - "Ställ en omöjlig skärgårdsfråga. Vi väntar."
  - "Den snabbaste vägen till ett svar"
preheader: Vår guide svarar på skärgårdsfrågor, med riktiga turer och tider.
from: "Team Svalla <hej@mail.svalla.se>"
---

# Har du träffat Thorkel?

Tre dagar sedan du klev ombord, dags att du får träffa besättningens stolthet.

:::panel
### Din skärgårdsguide, dygnet runt
Thorkel är Svallas guide. Ställ en fråga, vart man ska med barn, hur man tar sig ut utan bil, vad som är öppet i september, och du får ett konkret svar.

Han slår upp riktiga turer och tider när frågan handlar om att ta sig någonstans. Finns det ingen förbindelse säger han det, i stället för att hitta på en.
:::

:::ruta
### Prova med en sån här fråga
- *"Vilken ö passar en nybörjare med små barn?"*
- *"Hur tar jag mig till Möja utan egen båt?"*
- *"Vad är öppet i skärgården i oktober?"*
:::

## Varför det är bättre än att googla

En sökmotor ger dig tio blå länkar och lycka till. Thorkel ger dig ett svar att agera på, och länken till guiden om du vill gräva vidare.

:::knapp
[Prata med Thorkel](https://svalla.se/guide)
:::

:::signatur
Ses därute.
— Team Svalla
*Han svarar hellre "det vet jag inte" än gissar. Det tog ett tag att lära honom.*
:::
`,
  day14_newsletter: `---
trigger: newsletter_subscribe + 14 days
layout: fullt
subject_options:
  - "Var det Grinda eller Gällnö som crewet gillade? 🤔"
  - "Tre öar att spara, och stället att spara dem på"
  - "Min skärgård: listan du delar med crewet"
preheader: Spara öarna du vill åka till och dela listan med crewet inför helgen.
from: "Team Svalla <hej@mail.svalla.se>"
---

# Var det Grinda eller Gällnö som var finast?

Det vanligaste problemet i skärgårdsplanering är inte att välja fel ö. Det är att man hade en idé i mars, ett tips från en kollega i maj, en skärmdump någonstans, och i juli är allt borta. Idéer man inte samlar ihop blir aldrig turer.

:::kort
### Min skärgård: din privata lista
Tryck hjärtat på en ö så hamnar den i *Min skärgård*. Dela listan med crewet inför helgen. Inga appar att installera, inga konton för dem att skapa.

[Öppna Min skärgård →](https://svalla.se/min-skargard)
:::

## Tre att lägga in nu

:::ruta
<!-- KÄLLA: src/app/o/island-data.ts (sandhamn) — varmdo.se: "Den långsträckta stranden i Trouville, med sin vita sand, ligger på Sandhamns södra sida." / "Trouville ligger omkring 20 minuters promenad från hamnen."; ksss.se: seglingsverksamhet runt Sandhamn (rättad 2026-09-29) -->
### Sandhamn
Seglarön i ytterskärgården. Den långa sandstranden Trouville ligger på södra sidan, ungefär tjugo minuters promenad från hamnen.

[Guiden →](https://svalla.se/o/sandhamn)
:::

:::ruta
<!-- KÄLLA: src/app/o/island-data.ts (grinda) — grinda.se/en/accommodation/sea-lodge: "sandy beaches, rock pools, saunas for rent directly by the water"; waxholmsbolaget.se: "Grinda har trafik året om". Tidigare stod "klippbad på norra sidan", som inte har källa — baden ligger vid Sea Lodge på södra sidan (rättad 2026-09-29) -->
### Grinda
Sandstränder och klippbad vid Grinda Sea Lodge på öns södra sida, och båt året om. Nära nog för en dagstur, tillräckligt för en helg.

[Guiden →](https://svalla.se/o/grinda)
:::

:::ruta
<!-- KÄLLA: src/app/o/island-data.ts (uto) — skargardsstiftelsen.se/omraden/uto: "I den historiska Gruvbyn finns spår av järnbrytning som påbörjades redan under medeltiden", "Cykla längs grusvägarna", "Ålö Storsand, som nås med båt eller via vandringsled, räknas som en av Stockholms skärgårds mest omtyckta sandstränder." Tidigare stod "broförbundna grannön" och "en av Sveriges finaste sandstränder" (rättad 2026-09-29) -->
<!-- KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/uto.html — "Här finns också Utö gruvor från järnmalmsbrytningen som funnits till och från under 700 år med början redan under 1100-talet."; "Den största delen av södra Utö har varit militärt skjutfält sedan 1940-talet."; "Tillträdesförbud på Utö skjutfält vissa tider. Info på försvarsmaktens hemsida eller på 010 - 823 30 00" (läst 2026-11-09) -->
<!-- KÄLLA: https://skargardsstiftelsen.se/omraden/uto/ — "I den historiska Gruvbyn finns spår av järnbrytning som påbörjades redan under medeltiden."; "Cykla längs grusvägarna"; "Ålö Storsand, som nås med båt eller via vandringsled, räknas som en av Stockholms skärgårds mest omtyckta sandstränder." (läst 2026-11-09) -->
<!-- KÄLLA: https://stockholmarchipelagotrail.com/section/uto-alo-connector-2/ — "A gravel road takes you through an active military firing range that connects the trail sections on Utö and Ålö." (läst 2026-11-09) -->
<!-- KÄLLA: https://www.forsvarsmakten.se/regler-och-tillstand/skjutfalt-och-forbud/ — "Skjutfält och förbud"; "Utö skjutfält"; "Det är alltid informationstavlorna på plats som gäller i första hand." (läst 2026-11-09) -->
<!-- KÄLLA: https://www.utogasthamn.se/att-gora/ — "Glöm bara inte att fråga oss i Hamnboden om skjutfältet är öppet om du planerar att åka dit." (läst 2026-11-09) -->
<!-- KÄLLA: https://www.utogasthamn.se/oppet-och-kontakt/ — "stänger Hamnboden för året" (läst 2026-11-09) -->
### Utö
Järngruvor sedan medeltiden och grusvägar att cykla på. Ålö Storsand, som du når med båt eller via vandringsled, räknas som en av Stockholms skärgårds mest omtyckta sandstränder. Leden från Utö går genom Utö skjutfält, där det vissa tider är tillträdesförbud. Information om förbuden finns på Försvarsmaktens webbplats under Skjutfält och förbud eller på telefon 010-823 30 00, och när Hamnboden i Utö gästhamn har öppet kan du också fråga där om skjutfältet är öppet. På plats gäller informationstavlorna i första hand.

[Guiden →](https://svalla.se/o/uto)
:::

Letar du efter något särskilt, barnvänligt, bilfritt, seglingsvänligt, sök bland [alla öar](https://svalla.se/oar) och spara ett par kandidater. Beslut blir lättare när alternativen ligger bredvid varandra.

:::knapp
[Utforska öarna](https://svalla.se/oar)
:::

:::signatur
Ses därute.
— Team Svalla
*Nästa nummer om två veckor. Svara gärna om du undrar något om en specifik ö.*
:::
`,
  day30_newsletter: `---
trigger: newsletter_subscribe + 30 days
layout: fullt
subject_options:
  - "Ärlig fråga: har du hunnit ut än? 🛥️"
  - "En dagstur, tre steg, noll ursäkter"
  - "Det svåra är att bestämma sig"
preheader: Tre steg till en dagstur. Resten löser sig därute.
from: "Team Svalla <hej@mail.svalla.se>"
---

# En månad ombord, har du hunnit ut än?

Helt okej om inte, kalendrar är fulla och båtar går när de går. Men en sak är värd att skicka vidare:

:::citat
### "Det var enklare än jag trodde."
Det är det vanligaste vi hör från folk som just gjort sin första dagstur. Båten går. Krogen har öppet. Det finns var man badar.

Den svåra biten är att bestämma sig.
:::

## En dagstur, tre steg

:::ruta
### 1. Välj en ö
<!-- KÄLLA: waxholmsbolaget.se/reseplanering/resmal/vaxholm — "Båtresan från Strömkajen tar bara en timme … övrig tid på året går det flera per dag"; resmal/grinda — "Grinda har trafik året om" (läst 2026-09-28). Tidigare föreslogs Fjäderholmarna, som är stängt oktober–mars; mejlet går året runt (rättad 2026-09-29) -->
Vill du testa lätt: [Vaxholm](https://svalla.se/o/vaxholm), en timme från Strömkajen och flera båtar om dagen året runt. Vill du längre ut: [Grinda](https://svalla.se/o/grinda), som har trafik året om.
:::

:::ruta
### 2. Kolla turen, och sista båten hem
Välj startpunkt och dag i [dagsplaneraren](https://svalla.se/utflykt) så ser du båttiderna för varje ö. Titta på hemresan innan du bestämmer dig för utresan.
:::

:::ruta
### 3. Fråga om du fastnar
Hur lång tid tar det, vad finns på ön, hur blir vädret? [Skriv till Thorkel →](https://svalla.se/guide)
:::

:::knapp
[Planera din första tur](https://svalla.se/planera)
:::

Det här var sista påminnelsen. Du ligger kvar i listan och hör av oss när det händer något i skärgården.

:::signatur
Ses därute.
— Team Svalla
*Vi hoppas på ett bra väderfönster åt dig.*
:::
`,
  manadsbrev: `---
trigger: första tisdagen i månaden, oktober till mars (bara om manad stämmer)
manad: 2026-11
layout: fullt
subject_options:
  - "Julbord ute på öarna, och båten som tar dig dit"
preheader: De första julborden i skärgården dukas upp 20 november. Så tar du dig dit när vintertrafiken närmar sig.
from: "Team Svalla <hej@mail.svalla.se>"
---

# November vid havet

Sommarlinjerna har slutat och vintertidtabellen närmar sig. Samtidigt börjar julborden ute på öarna.

## Julbord ute på öarna

<!-- KÄLLA: https://www.fjaderholmarnaskrog.se/ — "NU SERVERA JULBORD MELLAN 20/11 - 22/12" (läst 2026-11-07) -->
<!-- KÄLLA: https://www.rokeriet-fjaderholmarna.se/julbord — "Julbordet hålls från 20 november till 20 december 2026" (läst 2026-11-07) -->
<!-- KÄLLA: https://www.stromma.com/sv-se/stockholm/julbord/jul-pa-kastellet/ — "Mellan 25 november och 22 december 2026"; "I biljetten ingår: båtresa tur & retur"; "Du kan välja att resa från Strandvägen i Stockholm, Nacka Strand, Gåshaga eller Vaxholm." (läst 2026-11-07) -->
<!-- KÄLLA: https://www.sandhamn.com/sv/kalender — "JULBORD"; "26 NOVEMBER - 24 DECEMBER 2026" (läst 2026-11-07) -->
<!-- KÄLLA: https://www.utovardshus.se/julbord/ — "27 november – 19 december"; "Till varje sittning finns en ordinarie båt som passar tur och retur." (läst 2026-09-29; sidan gick inte att läsa om 2026-11-07) -->
<!-- KÄLLA: https://www.isbolaget.com/hogtid-frukost — "JULBORDSDATUM 2026"; "LÖRDAG 28 NOVEMBER FRÅN KL. 18.00" (läst 2026-11-07) -->
De första julborden i skärgården dukas upp 20 november på Fjäderholmarna, både på Fjäderholmarnas Krog och på Rökeriet. Sedan följer Vaxholms kastell 25 november, Sandhamn Seglarhotell 26 november, Utö Värdshus 27 november och Isbolaget på Donsö dagen efter.

Två saker skiljer dem från ett julbord i stan. På kastellet ingår båten i biljetten, från Strandvägen, Nacka Strand, Gåshaga eller Vaxholm. Och till Utö Värdshus finns det enligt värdshuset en ordinarie båt som passar varje sittning, både dit och hem.

Vi har samlat alla julbord vi har kunnat kontrollera, med datum, priser för 2026 och hur du tar dig dit.

[Julbord i skärgården 2026](https://svalla.se/guider/julbord-skargarden)

## Det här ändras nu

<!-- KÄLLA: https://waxholmsbolaget.linjetidtabeller.se/ — "Stockholm - Vaxholm - Norrsund - Rödlöga Gäller:2026-08-17till2026-11-01"; "Stockholm - Vaxholm - Blidösundet Gäller:2026-08-17till2026-11-01" (läst 2026-09-28; tabellerna listas inte längre 2026-11-07) -->
<!-- KÄLLA: https://kund.printhuset-sthlm.se/wa/h30.pdf — "30A SIMPNÄS – ARHOLMA"; "GÄLLER 2 APRIL 2026 – 18 JUNI 2026 OCH 17 AUGUSTI 2026 – 12 DECEMBER 2026" (läst 2026-11-07) -->
<!-- KÄLLA: https://waxholmsbolaget.se/reseplanering/resmal/norrora-och-soderora — "Under vintern och början av våren behöver du åka från Köpmanholm på Yxlan för att ta dig till Norröra eller Söderöra." (läst 2026-11-07) -->
<!-- KÄLLA: https://waxholmsbolaget.se/nyheter-och-trafikinfo — "Till och med lördagen den 12 december gäller hösttidtabeller i vår trafik." (läst 2026-11-07) -->
<!-- KÄLLA: https://waxholmsbolaget.se/nyheter-och-trafikinfo/lagsasongen-igang — "Till och den 29 april 2027 kan du som har en SL-biljett som gäller för 30 dagar eller längre resa i hela Waxholmsbolagets trafik." (läst 2026-11-07) -->
- Tidtabellerna för båtarna från Stockholm till Rödlöga och Blidösundet gällde till och med 1 november. Till Arholma åker du nu med passbåten från Simpnäs, och till Norröra och Söderöra från Köpmanholm på Yxlan.
- Hösttidtabellerna gäller till och med lördag 12 december. Sedan kommer vintertidtabellen.
- Har du en SL-biljett för 30 dagar eller längre gäller den i hela Waxholmsbolagets trafik fram till 29 april 2027.

Hur båtarna går när isen lägger sig, med istabeller, svävare och isvägar, står i vår guide om vintertrafiken.

[Vintertrafiken i skärgården](https://svalla.se/guider/vintertrafik-skargarden)

## Tre julmarknader vid vattnet

<!-- KÄLLA: https://marstrandsmarknad.com/ — "JULMARKNAD · 28–29 NOVEMBER 2026"; "Inomhus i Strandverkets varma, historiska miljö"; "ÖPPET LÖRDAG 11.00–16.00 · SÖNDAG 11.00–15.00" (läst 2026-11-07) -->
<!-- KÄLLA: https://www.sandhamn.com/sv/kalender/julmarknad — "Lördagen den 28 november välkomnar vi dig till julmarknad på Sandhamn."; "Julmarknad och aktiviteter kl. 11.00–15.00" (läst 2026-11-07) -->
<!-- KÄLLA: https://www.destinationvaxholm.se/events/vaxholms-julmarknad-2026 — "Den andra helgen i advent, 5 – 6 december, är det åter dags för Vaxholms traditionsenliga julmarknad." (läst 2026-11-07) -->
- **Marstrand**, helgen 28 och 29 november, inomhus i Strandverket.
- **Sandhamn**, lördag 28 november klockan 11 till 15.
- **Vaxholm**, andra advent, 5 och 6 december.

:::knapp
[Planera en dag i november](https://svalla.se/utflykt)
:::

:::signatur
Ses därute.
*Nästa brev kommer i december. Svara gärna på det här mejlet om du undrar något om en ö, så svarar vi.*
:::
`,
  day60: `---
trigger: konto + 60 dagar, ingen tur loggad och ingen ö sparad
layout: fullt
subject_options:
  - "Två månader sedan du skapade kontot"
preheader: Välj var du startar och vilken dag, så visar vi öarna du hinner till.
from: "Team Svalla <hej@mail.svalla.se>"
---

# Hej {{first_name}}

Det har gått två månader sedan du skapade ditt konto på Svalla. Har du inte hunnit använda det än är det här det snabbaste sättet att komma igång.

:::ruta
### Din dag i skärgården
Välj var du startar och vilken dag du vill åka. Du ser vilka öar du når därifrån och båttiderna just den dagen.

[Planera en dag →](https://svalla.se/utflykt)
:::

:::ruta
### Spara öar du vill till
Tryck på hjärtat på en ösida så hamnar ön i Min skärgård. Då har du listan när det blir dags.

[Alla öar →](https://svalla.se/oar)
:::

:::knapp
[Planera en dag](https://svalla.se/utflykt)
:::

:::signatur
Ses därute.
*Vi hör av oss en gång till om en månad, sedan inte mer om det här.*
:::
`,
  day90: `---
trigger: konto + 90 dagar, ingen tur loggad och ingen ö sparad
layout: fullt
subject_options:
  - "Båtarna går året runt"
preheader: Fyra av öarna i Stockholms skärgård som har båt hela året.
from: "Team Svalla <hej@mail.svalla.se>"
---

# Hej {{first_name}}

Det här är sista mejlet vi skickar om att komma igång. Skärgården är inte bara sommar. Till de här öarna går båten hela året:

<!-- KÄLLA: https://waxholmsbolaget.linjetidtabeller.se/ — "Gäller: 2026-12-13 till 2027-04-11 (25 passagerartidtabeller under "Beställ tryckta tidtabeller")" (läst 2026-12-21) -->
<!-- KÄLLA: https://www.waxholmsbolaget.se/reseplanering/resmal/vaxholm — "Båtresan från Strömkajen tar bara en timme och under sommaren går det turer många gånger om dagen, och övrig tid på året går det flera per dag." (läst 2026-09-28) -->
<!-- KÄLLA: https://www.waxholmsbolaget.se/reseplanering/resmal/grinda — "Grinda har trafik året om" (läst 2026-09-28) -->
<!-- KÄLLA: https://www.waxholmsbolaget.se/reseplanering/resmal/moja — "Båtar går året runt från Boda brygga på Värmdö till flera bryggor på Möja." (läst 2026-09-28) -->
<!-- KÄLLA: https://www.waxholmsbolaget.se/reseplanering/resmal/sandhamn — "Ut till Sandhamn går det turer året runt."; "Du kan åka till Sandhamn med båt från Stavsnäs och då tar resan drygt en timme." (läst 2026-09-28) -->
- **[Vaxholm](https://svalla.se/o/vaxholm):** en timme från Strömkajen, flera turer om dagen.
- **[Grinda](https://svalla.se/o/grinda):** trafik året om.
- **[Möja](https://svalla.se/o/moja):** båt året runt från Boda brygga på Värmdö.
- **[Sandhamn](https://svalla.se/o/sandhamn):** båt året runt från Stavsnäs, drygt en timme.

:::knapp
[Se båttiderna för en dag](https://svalla.se/utflykt)
:::

:::signatur
Ses därute.
*Du får inga fler mejl om att komma igång. Nyhetsbrevet kan du fortfarande prenumerera på.*
:::
`,
  saved_island: `---
trigger: användaren sparade en ö i går (en gång per ö)
layout: fullt
subject_options:
  - "Du sparade {{island_name}}"
preheader: Så tar du dig dit, och vad som står på ösidan.
from: "Team Svalla <hej@mail.svalla.se>"
---

# {{island_name}}

Du sparade {{island_name}} i Min skärgård. {{island_tagline}}

{{fakta_rad}}

:::ruta
### Så tar du dig dit
{{restid_rad}}

[Planera en dag till {{island_name}} →]({{planera_url}})
:::

{{guide_rad}}

:::knapp
[Till ösidan]({{island_url}})
:::

:::signatur
Ses därute.
*Du får det här mejlet en gång per ö du sparar.*
:::
`,
  weekly_island: `---
trigger: tisdagar april till september, en ö per vecka
layout: fullt
subject_options:
  - "Veckans ö: {{island_name}}"
preheader: {{island_tagline}}
from: "Team Svalla <hej@mail.svalla.se>"
---

# Veckans ö: {{island_name}}

{{island_tagline}}

{{fakta_rad}}

:::ruta
### Så tar du dig dit
{{restid_rad}}

[Planera en dag till {{island_name}} →]({{planera_url}})
:::

{{guide_rad}}

:::knapp
[Läs om {{island_name}}]({{island_url}})
:::

:::signatur
Ses därute.
*Allt i mejlet kommer från ösidan, där källan står för varje uppgift.*
:::
`,
  julkalender: `---
trigger: 1–24 december kl 10 svensk tid, bara till konton som själva valt påminnelsen på /julkalender
layout: fullt
subject_options:
  - "Lucka {{dag}} är öppen: {{titel}}"
preheader: "{{teaser}}"
from: "Team Svalla <hej@mail.svalla.se>"
---

# Lucka {{dag}} är öppen

{{teaser}}

:::knapp
[Öppna lucka {{dag}}]({{lucka_url}})
:::

:::signatur
God jul från Svalla.
*Du får det här mejlet för att du bad om en påminnelse på svalla.se/julkalender. Där stänger du av den, eller via länken nedan.*
:::
`,
  prenumeration_bekrafta: `---
trigger: anmälan till nyhetsbrevet via formulär (dubbel bekräftelse, 2026-11-22)
layout: fullt
subject_options:
  - "Bekräfta att du vill ha Svallas nyhetsbrev"
preheader: Ett klick, sedan är du med. Har du inte anmält dig kan du bortse från mejlet.
from: "Team Svalla <hej@mail.svalla.se>"
---

# Bekräfta din anmälan

Någon, förhoppningsvis du, har anmält den här adressen till Svallas nyhetsbrev. Tryck på knappen så är du med.

:::knapp
[Ja, jag vill ha nyhetsbrevet]({{bekrafta_url}})
:::

:::signatur
Har du inte anmält dig gör du ingenting. Då får du inga fler mejl från oss.
:::
`,
  uppgift_delegerad: `---
trigger: någon på /team ger en uppgift till en annan i teamet (2026-11-28, Toms ja)
layout: fullt
subject_options:
  - "{{avsandare}} gav dig en uppgift: {{titel}}"
preheader: "{{titel}}"
from: "Team Svalla <hej@mail.svalla.se>"
---

# Du har fått en uppgift

**{{avsandare}}** gav dig en uppgift på Svalla Team.

**{{titel}}**

:::knapp
[Öppna uppgiften]({{lank}})
:::

:::signatur
Det här mejlet går bara till teamet på svalla.se/team. Du får det när någon annan ger dig en uppgift, inte när du tar en själv.
:::
`,
  forum_svar: `---
trigger: någon svarar i en diskussion som mottagaren startat eller följer (2026-12-25). Avstängt tills forum_svar står i EMAIL_AUTOMATIK
layout: fullt
subject_options:
  - "{{amne}}"
preheader: "{{utdrag}}"
from: "Svallas forum <hej@mail.svalla.se>"
---

:::svar
{{initial}}
{{namn}}
{{vad}}
{{rubrik}}
{{utdrag}}
:::

:::knapp
[Läs svaret]({{lank}})
:::
`,
}
