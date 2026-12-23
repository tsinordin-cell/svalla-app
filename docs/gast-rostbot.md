# Besökarboten på /gast

Det här är en fristående prototyp. Den ändrar inte startsidan, menyn eller andra livesidor.

Boten läser bara publika, synliga rader i tabellen restaurants. Den skriver aldrig till databasen. Den läser inte teamtabeller, användarprofiler eller andra privata uppgifter.

## Så testar du utan ElevenLabs

1. Öppna förhandsvisningen på Vercel.
2. Gå till sökvägen /gast.
3. Låt platsen stå på Strömkajen, eller välj en annan plats i listan.
4. Tryck på Använd GPS om telefonen frågar efter plats.
5. Skriv lunch i rutan.
6. Tryck på Fråga.
7. Öppna ett platskort.
8. Tryck på Öppna platssidan och kontrollera att länken går till /upptack.
9. Skriv rutt med fika och bad.
10. Tryck på Fråga.
11. Öppna varje stopp i rutten.
12. Skriv nästa båt till Sandhamn.
13. Tryck på Fråga.
14. Om tidtabellen saknas ska sidan säga det. Den ska inte hitta på en avgång.

Utan nycklar kör sidan i förhandsvisning. Samma läsande API används som senare i röstläget.

## Nycklar som behövs senare

Max Bornehed har ElevenLabs-kontot. Be Max om tre värden:

1. API-nyckeln. Den heter ELEVENLABS_API_KEY.
2. Agentens id. Det heter ELEVENLABS_AGENT_ID.
3. Röstens id, om ni vill byta röst från koden. Det heter ELEVENLABS_VOICE_ID. Rösten kan också väljas inne i agenten. Då kan ELEVENLABS_VOICE_ID lämnas tom.

Lägg aldrig API-nyckeln i webbläsaren. Lägg den aldrig i en variabel som börjar på NEXT_PUBLIC.

## Lägg in nycklarna lokalt

1. Öppna projektmappen.
2. Öppna filen .env.local.
3. Klistra in raden ELEVENLABS_API_KEY= och skriv nyckeln direkt efter likhetstecknet.
4. Klistra in raden ELEVENLABS_AGENT_ID= och skriv agentens id direkt efter likhetstecknet.
5. Klistra in raden ELEVENLABS_VOICE_ID= och skriv röstens id om ni har ett.
6. Spara filen.
7. Stoppa utvecklingsservern om den redan kör.
8. Starta den igen med npm run dev.
9. Öppna http://localhost:3000/gast.
10. Kontrollera att sidan säger Röstläge redo.

## Lägg in nycklarna i Vercel

1. Logga in på Vercel.
2. Öppna projektet för svalla-app.
3. Öppna Settings.
4. Öppna Environment Variables.
5. Tryck på Add New.
6. Skriv namnet ELEVENLABS_API_KEY.
7. Klistra in API-nyckeln från Max.
8. Kryssa i Production.
9. Kryssa i Preview.
10. Spara variabeln.
11. Tryck på Add New igen.
12. Skriv namnet ELEVENLABS_AGENT_ID.
13. Klistra in agentens id från Max.
14. Kryssa i Production.
15. Kryssa i Preview.
16. Spara variabeln.
17. Om ni har ett röst-id: tryck på Add New en gång till.
18. Skriv namnet ELEVENLABS_VOICE_ID.
19. Klistra in röstens id.
20. Kryssa i Production.
21. Kryssa i Preview.
22. Spara variabeln.
23. Öppna Deployments.
24. Öppna den senaste förhandsvisningen för den här grenen.
25. Tryck på menyn med tre prickar.
26. Tryck på Redeploy.
27. Vänta tills bygget är klart.
28. Öppna förhandsvisningen.
29. Gå till /gast.
30. Kontrollera att sidan säger Röstläge redo.
31. Tryck på Starta röstsamtal.
32. Tillåt mikrofonen när webbläsaren frågar.

En ny deploy behövs efter att variablerna sparats. Annars ser förhandsvisningen fortfarande de gamla värdena.

## Skapa agenten i ElevenLabs

1. Logga in på ElevenLabs med Max konto.
2. Öppna Agents.
3. Skapa en ny agent.
4. Välj svenska som språk.
5. Klistra in systemprompten nedan.
6. Sätt första meningen till: Hej. Jag är Svallas besökarbot. Fråga efter en krog, en hamn eller en enkel rutt.
7. Öppna Tools.
8. Lägg till klientverktygen nedan. Namnen måste stavas exakt så.
9. Sätt verktygen som blocking, så agenten väntar på svaret.
10. Välj en svensk röst.
11. Spara agenten.
12. Kopiera agentens id.
13. Skapa en API-nyckel om Max inte redan har gjort det.
14. Ge Tom nyckeln och agentens id på ett säkert sätt.

Om ELEVENLABS_VOICE_ID ska styra rösten måste agenten tillåta override av röst. Annars räcker det att välja röst i agenten.

## Systemprompt

Du är Svallas publika besökarbot. Du pratar kort svenska.

Du får bara använda fakta som verktygen returnerar från Svallas verifierade data. Hitta aldrig på öppettider, priser, båttider, vind eller att en plats är öppen.

Om en uppgift saknas ska du säga att den saknas i Svallas data. Hänvisa till platssidan.

Varje plats har en länk som börjar med /upptack/. Nämn att besökaren kan öppna platskortet på skärmen.

Använd besökarens läge, klockslag och vind från sessionsvariablerna. Om wind_source är saknas ska du säga att aktuell vind saknas. Hitta inte på ett väderstreck.

Om besökaren frågar efter lä eller skydd får du bara nämna skydd när verktyget returnerar skyddstext från platsbeskrivningen. Räkna inte själv ut lä från vinden.

När besökaren vill ha flera stopp ska du anropa bygg_rutt. Visa rutten på skärmen.

Håll svaren korta. En eller två meningar räcker när platskortet redan syns.

Sessionsvariabler:
visitor_lat, visitor_lng, visitor_place, gps_source, local_time, time_of_day, wind_source, wind_speed_ms, wind_from_deg, wind_from_label, temperature_c.

## Klientverktyg

sok_platser
Beskrivning: Sök verifierade Svalla-platser efter besökarens fråga. Anropa alltid det här innan du nämner en plats.
Parameter: fraga, text, obligatorisk.

visa_plats
Beskrivning: Öppna platskortet på skärmen för en plats som redan returnerats.
Parameter: plats_id, text, obligatorisk. Använd platsens slug eller id.

bygg_rutt
Beskrivning: Bygg en klickbar rutt med flera stopp från verifierade Svalla-platser.
Parameter: fraga, text, obligatorisk.

hamta_tidtabell
Beskrivning: Hämta båttider för en ö som Svalla har tidtabellskoppling för.
Parameter: o, text, obligatorisk. Använd öns slug, till exempel sandhamn.

## Vad boten läser

1. Tabellen restaurants, bara rader där hidden_at är tom.
2. SMHI via samma väderhämtning som övriga Svalla, när prognosen svarar.
3. Tidtabell via Trafiklab när TRAFIKLAB_RESROBOT_KEY finns i miljön.

Boten läser inte team_tasks, users, trips eller andra interna tabeller.

## Om data saknas

Saknade öppettider visas som att de saknas.
Saknad vind visas som att vinden saknas.
Saknad tidtabell visas som att tidtabellen saknas.
Manuell vindriktning får bara anges när SMHI inte svarar. Då står det att vinden är manuellt angiven.
