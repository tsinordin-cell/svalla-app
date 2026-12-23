# Thorkels röstläge på /guide

Röstläget sitter i den vanliga Thorkel-chatten. Svaren kommer från samma motor som textchatten, `/api/guide`. Platskorten är samma klickbara kort som under ett skrivet svar.

ElevenLabs-nycklarna är desamma som för `/gast`.

## Så testar du utan nycklar

1. Logga in.
2. Öppna `/guide`.
3. Tryck på vågknappen bredvid skicka.
4. Tillåt mikrofonen om webbläsaren frågar.
5. Säg en fråga, till exempel vilka öar som är bilfria.
6. Thorkel svarar med röst och visar platskort när svaret länkar platser.
7. Tryck på vågknappen igen för att avsluta.

Utan `ELEVENLABS_API_KEY` och `ELEVENLABS_AGENT_ID` kör röstläget i förhandsvisning. Då lyssnar webbläsaren och läser upp svaret. Textchatten fungerar som vanligt.

När röstläget är igång byts skrivfältet mot en mörk samtalsrad. Där syns Lyssnar, Thorkel tänker eller Thorkel pratar, med lugna vågor. Tangentbordet fälls ihop. Knappen med tangentbord går tillbaka till text, och krysset avslutar röstläget. Korta pauser i talet byter inte texten fram och tillbaka.

Röstläget avslutas direkt om du lämnar `/guide`, byter flik eller app, eller låser telefonen. Mikrofonen släpps och samtalet med ElevenLabs stängs. När du kommer tillbaka syns det vanliga skrivfältet.

## Nycklar

Samma tre värden som i `docs/gast-rostbot.md`:

1. `ELEVENLABS_API_KEY`
2. `ELEVENLABS_AGENT_ID`
3. `ELEVENLABS_VOICE_ID` om rösten ska styras från koden

Lägg aldrig API-nyckeln i webbläsaren. Lägg den aldrig i en variabel som börjar på `NEXT_PUBLIC`.

När nycklarna finns hämtar servern en tidsbegränsad signed URL eller conversation token. Klienten får aldrig API-nyckeln.

Om röstsamtalet med agenten inte kan starta läser `/api/guide/rost/tal` upp Thorkels svar med samma nyckel. Saknas röst-id används agentens röst.

## Agenten

Om agentsamtalet ska bära Thorkels röstläge behöver agenten tillåta override av prompt, första mening och språk. Lägg också till klientverktyget `fraga_thorkel` med parametern `fraga`. Verktyget ska vara blocking.

Även utan det verktyget frågar sidan Thorkel när den hör vad du sa, så platskorten kan visas. Faller agentsamtalet tillbaka till förhandsvisning eller uppläsning kraschar sidan inte.
