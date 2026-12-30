import { serializeForScript } from '@/lib/serializeForScript'
import type { Metadata } from 'next'
import RegionNav from '@/components/RegionNav'
import { byggRegionNavEtiketter } from '@/lib/region-nav'
import CategoryLanding, { type LandingItem } from '@/components/CategoryLanding'
import { ogSida } from '@/lib/og-standard'
import { metaBeskrivning } from '@/lib/metaBeskrivning'

export const metadata: Metadata = {
 title: 'Stockholms skärgård: Guide till öar, hamnar och segling 2026',
 description: metaBeskrivning('Komplett guide till Stockholms skärgård 2026. Sandhamn, Utö, Vaxholm, Grinda, Möja: avstånd, färjetider, naturhamnar och seglingstips. 30 000 öar från innerskärgård till ytterskärgård.'),
 keywords: [
 'stockholms skärgård',
 'skärgårdsapp stockholm',
 'båttur stockholms skärgård',
 'segla stockholms skärgård',
 'naturhamnar stockholm',
 'restauranger skärgården',
 'logga båttur',
 'skärgårdsliv',
 'sandhamn guide',
 'utö guide',
 'vaxholm guide',
 'sandhamn',
 'utö',
 'grinda',
 'fjäderholmarna',
 'vaxholm',
 'norra skärgården',
 'södra skärgården',
 ],
 openGraph: {
 images: ogSida('https://svalla.se/stockholms-skargard'),
 title: 'Stockholms skärgård: Logga turer, hitta platser',
 description: 'Logga dina båtturer och utforska Stockholms skärgård med Svalla.',
 url: 'https://svalla.se/stockholms-skargard',
 },
 alternates: { canonical: 'https://svalla.se/stockholms-skargard' },
}

const ITEMS: LandingItem[] = [
 {
 icon: '⛵',
 title: 'Sandhamn',
 // KÄLLA: Båtturistguidens distanstabell (batturistguide.se/images/pdf/distanstabeller.pdf, läst 2026-08-16): Stockholm–Sandhamn 31 nm. Egen ruttmotor mäter 32,0 nm (2026-12-29, förut 33,7) — 31 är tabellvärdet längs utprickad led.
 description: 'KSSS:s hemmahamn och ytterskärgårdens kronjuvel. Ca 31 sjömil (58 km) från Stockholm, 5 till 8 timmars segling. Sandhamns Värdshus, flera gästhamnar och ett livligt sommarliv. Cinderella trafikerar linjen dagligen under säsong.',
 href: '/o/sandhamn',
 meta: 'Yttre skärgården · 31 sjömil · Cinderella',
 },
 {
 icon: '🏝️',
 title: 'Utö',
 // Rättad 2026-11-09 (P0 20 del 3): båten till Utö går från Årsta brygga, inte från Nynäshamn. Restiden är tabellens spann.
 // KÄLLA: https://www.lansstyrelsen.se/stockholm/besoksmal/naturreservat/uto.html — "Kollektivtrafik: Pendeltåg till Västerhaninge. Buss till Årsta brygga. Waxholmsbåt året om till Gruvbryggan." (läst 2026-11-09)
 // KÄLLA: https://waxholmsbolaget.se/reseplanering/resmal/uto — "Men från Årsta brygga i Haninge går det att resa till Utö sju till åtta gånger om dagen sommartid, lite mer sällan övrig tid på året." (läst 2026-11-09)
 // KÄLLA: https://kund.printhuset-sthlm.se/wa/h21.pdf — "GÄLLER 2 APRIL 2026 – 18 JUNI 2026 OCH 17 AUGUSTI 2026 – 12 DECEMBER 2026", "21A ÅRSTA – UTÖ"; uppmätt i tabellen: Årsta brygga–Gruvbryggan (Utö) 35–75 min (läst 2026-11-09)
 // KÄLLA: https://kund.printhuset-sthlm.se/wa/w21.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "21A ÅRSTA – UTÖ", "Årsta brygga"; uppmätt i tabell 21A: Årsta brygga–Gruvbryggan 50–75 min på 15 turer, 55 min på 9 av dem; tur 2107 (måndag–torsdag 18.00) angör inte Gruvbryggan, bara Näsudden och Spränga (läst 2026-12-08)
 description: 'Södra skärgårdens unika ö, en före detta järngruva med pittoresk by. Utö Värdshus, cykelleder och naturreservat. Nås året om med Waxholmsbolaget från Årsta brygga i Haninge, 35 till 75 min (vintertabellen 13 december 2026 till 11 april 2027: 50 till 75 min). Fantastisk höstdestination när trängseln försvunnit.',
 href: '/o/uto',
 meta: 'Södra skärgården · Via Årsta brygga · 35 till 75 min, vintertabellen 50 till 75 min',
 },
 {
 icon: '🏰',
 title: 'Vaxholm',
  // KÄLLA: src/lib/data/precomputed-routes.json (validated=true) stromkajen_to_vaxholm 20,3 km = 11,0 sjömil (omräknad 2026-12-29 med avstånd till land, var 20,0 km; 2026-12-27 till Vaxholms gästhamn, var 20,1 km; samma dag runt gästhamnens bryggor i stället för över dem, var 19,8 km); går i öppet vatten (Lilla Värtan) och berörs inte av vattenmask-buggen i Skurusundet. Tidigare stod 20 sjömil — km lästa som sjömil.
 description: 'Skärgårdens infartsport: ungefär en timme från Strömkajen med Waxholmsbolaget, 50 min med buss 670, eller ca 11 sjömil med segelbåt. Vaxholms kastell (nuvarande byggnad 1833 till 1863; platsen befästes redan i början av 1500-talet och Gustav Vasas kraftigare fästning kom 1548), charmig trästad, gästhamn och restauranger. Perfekt för en dagsutflykt eller stopphav på väg ut.',
 href: '/o/vaxholm',
 meta: 'Innerskärgården · ca 1 tim med båt',
 },
 {
 icon: '🌿',
 title: 'Grinda',
 description: 'STF-ö i inre mellanskärgården: enkel att nå, vacker att vara på. Waxholmsbolaget tar dig hit direkt från Stockholm. Välskyddat ankringsvatten, café och restaurang. Perfekt för nybörjare eller en avslappnad weekend.',
 href: '/o/grinda',
 meta: 'Mellanskärgården · Nybörjarvänlig',
 },
 {
 icon: '🍦',
 title: 'Möja',
 // KÄLLA: Båtturistguidens distanstabell (batturistguide.se, läst 2026-08-16): Stockholm–Möja 29 nm
 description: 'Mellanskärgårdens klassiska seglarö, känd för sin jordgubbstradition och den lugna atmosfären. Bra naturhamnar vid Berg och Ramsmora. Cirka 30 sjömil från Stockholm. Möja passar perfekt som etapp på en längre segeltur norrut.',
 href: '/o/moja',
 // KÄLLA: Båtturistguidens distanstabell (batturistguide.se, läst 2026-08-16): Stockholm–Möja 29 nm
    // UPPMÄTT: precomputed-routes stromkajen_to_möja 56,2 km = 30,3 NM till Möjaström brygga, validated (omräknad 2026-12-29 med avstånd till land, var 55,0 km; 2026-12-27 var 58,7 km till öns mitt, därför "Drygt" → "Cirka"). KÄLLA jordgubbar: visitmoja.se (fiske + jordgubbsodling dominerade; ingen 'Bergs Glass' finns belagd)
    meta: 'Mellanskärgården · 30 sjömil',
 },
 {
 icon: '🌊',
 title: 'Fjäderholmarna',
 // KÄLLA: fjaderholmslinjen.se — "Resan tar ca 25 minuter. Fjäderholmslinjens båtar avgår från Skeppsbron i Gamla stan och stannar vid Kajen utanför Restaurang J i Nacka Strand" (läst 2026-11-18)
 description: 'Närmaste skärgårdsupplevelsen, cirka 25 minuter med Fjäderholmslinjen från Skeppsbron i Gamla stan. Öppen hela säsongen från vår till sen höst. Restauranger, konsthantverksbutiker och härliga klippbad. Utmärkt dagsutflykt även för dem utan båt.',
 href: '/o/fjaderholmarna',
 meta: 'Innerskärgården · 25 min · Öppen apr till okt',
 },
]

export default function StockholmsSkargardPage() {
 const faqJsonLd = {
 '@context': 'https://schema.org',
 '@type': 'FAQPage',
 mainEntity: [
 {
 '@type': 'Question',
 name: 'Behöver man båtlicens för att segla i Stockholms skärgård?',
 acceptedAnswer: { '@type': 'Answer', text: 'Nej. I Sverige krävs inget obligatoriskt körkort eller licens för fritidsbåtar under 12 meters längd och 4 meters bredd. Det finns dock inga ursäkter för att inte vidareutbilda dig | Svalla rekommenderar starkt någon form av segelutbildning eller att åka med en erfaren seglare innan du ger dig ut på egen hand.' },
 },
 {
 '@type': 'Question',
 name: 'Hur långt är det att segla från Stockholm till Sandhamn?',
 acceptedAnswer: { '@type': 'Answer', text: 'Det är ungefär 31 sjömil från Stockholms inlopp till Sandhamn, motsvarar knappt 60 kilometer. Med god vind och rätt segeltrim tar det mellan 5 och 8 timmar. Många seglare delar resan på två dagar och gör ett mellanstop i Vaxholm eller vid en ö i mellanskärgården.' },
 },
 {
 '@type': 'Question',
 name: 'Vilka är de bästa naturhamnarna i Stockholms skärgård?',
 acceptedAnswer: { '@type': 'Answer', text: 'Klasärterna på Ornö, Kyrkogårdsfjärden på Nämdö och de vackra vikarna runt Huvudskär räknas till de absolut vackraste ankringsplatserna. För nybörjare är Nämdö överhuvudtaget en säker miljö: lugnt vatten, fin natur och enkelt att ankra.' },
 },
 {
 '@type': 'Question',
 name: 'När öppnar krogarna i skärgården?',
 acceptedAnswer: { '@type': 'Answer', text: 'Majoriteten av restaurangerna i skärgården öppnar runt midsommar och stänger i slutet av augusti. Fjäderholmarna är ett undantag och håller öppet längre, ofta från våren och långt in på hösten.' },
 },
 ],
 }
 const breadcrumbJsonLd = {
 '@context': 'https://schema.org',
 '@type': 'BreadcrumbList',
 itemListElement: [
 { '@type': 'ListItem', position: 1, name: 'Hem', item: 'https://svalla.se' },
 { '@type': 'ListItem', position: 2, name: 'Stockholms skärgård', item: 'https://svalla.se/stockholms-skargard' },
 ],
 }
 return (
 <>
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(faqJsonLd) }} />
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(breadcrumbJsonLd) }} />
 <CategoryLanding
  regionNav={<RegionNav data={byggRegionNavEtiketter("Stockholms skärgård", ["Innerskärgården","Norra skärgården","Norra ytterskärgården","Mellersta skärgården","Mellersta ytterskärgården","Södra skärgården","Södra ytterskärgården"], 'stockholm')} />}
 heroGradient={['#1e5c82', '#2d7aad']}
 eyebrow="Stockholms skärgård"
 title="Guide till Stockholms skärgård"
 tagline="Sandhamn, Utö, Vaxholm, Möja och hundratals öar: avstånd, färjetider, naturhamnar och seglingstips för alla erfarenhetsnivåer."
 heroIcon={
 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
 <path d="M3 17l4-8 4 4 3-6 4 10" />
 <path d="M3 21h18" />
 </svg>
 }
 intro={
 <>
 <p>
 Stockholms skärgård är världsunik: <strong>30 000 öar och skär</strong>, hundratals krogar, naturhamnar och bryggor som öppnar varje sommar. Från Fjäderholmarna, cirka 25 minuter med båt från Gamla stan, till Landsort i södern finns ett helt universum av möjligheter för den som älskar att segla, ankra och uppleva Sveriges vackraste kustlandskap.
 </p>
 <p>
 Att hålla koll på allt var omöjligt förr. Var ligger den bästa restaurangen? Vilka naturhamnar är egna för en skärgårdsmiddag? Hur gick det för dina vänner på deras senaste segeltur? Svalla samlar allt på ett ställe, en app skapad av seglare för seglare.
 </p>
 <p>
 Logga dina turer med GPS och spara varje minne. Hitta restauranger och bryggor på kartan, läs ö-sidorna med källor och dela dina bästa tips med andra som seglar här. Med Svalla blir varje säsong längre, varje tur mer minnesvärd.
 </p>
 <p>
 Oavsett om du är nybörjare som vill utforska Innerskärgården eller erfaren seglare på väg till Utö eller Sandhamn | Svalla är din guide genom Sveriges skönaste vatten.
 </p>
 </>
 }
 itemsTitle="Populära destinationer i Stockholms skärgård"
 // UPPMÄTT: precomputed-routes stromkajen_to_sandhamn 59,2 km = 32,0 NM (omräknad 2026-12-29: linjen håller avstånd till land, var 58,3 km = 31,5 NM). Texten står kvar på 31 sjömil, tabellvärdet längs utprickad led (KÄLLA vid Sandhamnskortet ovan), och 58 km ligger mellan tabellens 57,4 km och vår linje.
 itemsDescription="Sex klassiska öar, från Fjäderholmarna 25 minuter från Skeppsbron i Gamla stan till Sandhamn 31 sjömil ut i ytterskärgården."
 items={ITEMS}
 deeperContent={
 <>
 <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--txt)', margin: '0 0 12px' }}>
 Stockholms skärgård: från innerskärgård till ytterskärgård
 </h2>
 <p>
 Stockholms skärgård är uppdelad i tre distinktiva områden, var och en med sin egen karaktär, framkomliga vägar och typ av äventyr. Oavsett din erfarenhetsnivå finns det perfekta destinationer och ankringsplatser väntar på dig.
 </p>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 Innerskärgården: perfekt för nybörjare
 </h3>
 {/* KÄLLA: fjaderholmslinjen.se — "Resan tar ca 25 minuter. Fjäderholmslinjens båtar avgår från Skeppsbron i Gamla stan och stannar vid Kajen utanför Restaurang J i Nacka Strand" (läst 2026-11-18) */}
 <p>
 Innerskärgården är skärgårdens mest lättillgängliga del. Hit tar det cirka 25 minuter från Skeppsbron i Gamla stan till <strong>Fjäderholmarna</strong>, där du hittar flera restauranger och ett populärt naturhamnsbad. För första gången ute i skärgården? Fjäderholmarna är startpunkten.
 </p>
 <p>
 <strong>Vaxholm</strong> ligger ca 40 minuter ut med bil, 50 med buss 670 och ungefär en timme med Waxholmsbolagets båt, och erbjuder historia, kultur och gästhamn. Vaxholms fästning, ursprungligen byggd på 1500-talet av Gustav Vasa och ombyggd till sitt nuvarande utseende på 1800-talet, är väl värd ett besök. Restauranger och affärer gör det enkelt att tillbringa en hel dag här. <strong>Nämdö</strong> är nästa naturliga steg, fortfarande väl skyddat vatten men med mer avskildhet än Fjäderholmarna.
 </p>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 Mellanskärgården: det bästa av två världar
 </h3>
 <p>
 Mellanskärgården är där skärgårdslivet blomstrar. Här hittar du möjligheter till längre segelrutter utan att behöva riskvärdera väder på samma sätt som ytterskärgården. En klassisk veckas segling från Stockholm kan ta dig till <strong>Möja</strong>, <strong>Runmarö</strong>, <strong>Ornö</strong> och <strong>Nämdö</strong>, varje ö med sina egna charm och naturhamnsekvivalent.
 </p>
 <p>
 Möja lockar med vildmark och enkla naturhamnar perfekta för meditation på sjön. Runmarö erbjuder bättre utsikt över öppen hav samtidigt som det fortfarande är väl skyddat. Ornö är känd för sina klassiska vikar: särskilt <strong>Klasärterna</strong> räknas bland de vackraste naturhamnarna i hela skärgården. Nämdö fulländar resan med <strong>Kyrkogårdsfjärden</strong>, en fjärd så fin att många seglare gör den till sitt favorithakningsställe.
 </p>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 Ytterskärgården: för den erfarne seglaren
 </h3>
 <p>
 Ytterskärgården kräver respekt och planering, men belönar med oförglömliga upplevelser. <strong>Sandhamn</strong> är skärgårdens mest ikoniska destination, hem för Kungliga Svenska Segelsällskapet (KSSS) och det legendariska Sandhamns Värdshus. Hit tar det ungefär 31 sjömil från Stockholm (ca 58 km), vilket med god vind tar 5 till 8 timmar att segla. Det är värt varje minut.
 </p>
 <p>
 <strong>Utö</strong> i söder är unik: en före detta gruva som idag är en pittoresk by med Utö Värdshus, där du kan njuta av middag med havet som doplats. <strong>Landsort</strong> ligger ännu längre söderut och är Sveriges sydligaste punkt till sjöss, en rå och vacker destination för erfarna seglare. <strong>Huvudskär</strong> erbjuder ungefär samma vildmark och känsla av äventyr längre västerut, med små vikar och ankringsplatser som bara finns på kartan för den som vet var de ska titta.
 </p>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 Bästa säsongen för Stockholms skärgård
 </h3>
 <p>
 Säsongen i Stockholm börjar när vattnet blir isfritt, vanligtvis i april, men sommaren är när skärgården kommer till liv.
 </p>
 <p>
 <strong>Maj och juni</strong> är trevligt: luften är varm, men vattnet är fortfarande fritt från sommartourister. Restaurangerna börjar öppna, och du kan logga turer utan att konkurrera om ankringsplatser. <strong>Juli</strong> är högsäsongen. Alla är ute, vattnet är varmt, men det är viktigt att boka hamnar i god tid. Redan i slutet av juni kan populära platser som Sandhamn och Utö vara fulla.
 </p>
 <p>
 <strong>Augusti och september</strong> är hemligt tips för många seglare. Vattnet är som varmast, skolorna har börjat, och skärgården blir plötsligt lugn igen. Restauranger håller öppet fram till slutet av augusti, ofta med längre öppettider än tidigare på sommaren. Det är den perfekta tiden för en längre skärgårdstur där du kan ankra var du vill utan att stöta på tiotusentals andra båtar.
 </p>

 <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--txt)', margin: '28px 0 12px' }}>
 Vanliga frågor om Stockholms skärgård
 </h2>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 Behöver man båtlicens för att segla i Stockholms skärgård?
 </h3>
 <p>
 Nej. I Sverige krävs inget obligatoriskt körkort eller licens för fritidsbåtar under 12 meters längd och 4 meters bredd. Det finns dock inga ursäkter för att inte vidareutbilda dig | Svalla rekommenderar starkt någon form av segelutbildning eller att åka med en erfaren seglare innan du ger dig ut på egen hand. En grund i sjörätt, väderintolkning och navigation kan spara ditt liv.
 </p>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 Hur långt är det att segla från Stockholm till Sandhamn?
 </h3>
 <p>
 {/* UPPMÄTT: precomputed-routes stromkajen_to_sandhamn 59,2 km = 32,0 NM (omräknad 2026-12-29: linjen håller avstånd till land, var 58,3 km = 31,5 NM). Texten står kvar på 31 sjömil, tabellvärdet längs utprickad led (KÄLLA vid Sandhamnskortet ovan), och 58 km ligger mellan tabellens 57,4 km och vår linje. */}
 Det är ungefär 31 sjömil från Stockholms inlopp till Sandhamn, motsvarar knappt 60 kilometer. Med god vind och rätt segeltrim tar det mellan 5 och 8 timmar. Många seglare delar resan på två dagar och gör ett mellanstop i Vaxholm eller vid en ö i mellanskärgården.
 </p>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 Vilka är de bästa naturhamnarna i Stockholms skärgård?
 </h3>
 <p>
 <strong>Klasärterna på Ornö</strong>, <strong>Kyrkogårdsfjärden på Nämdö</strong> och de vackra vikarna runt <strong>Huvudskär</strong> räknas till de absolut vackraste ankringsplatserna. För nybörjare är Nämdö överhuvudtaget en säker miljö: lugnt vatten, fin natur och enkelt att ankra.
 </p>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 När öppnar krogarna i skärgården?
 </h3>
 <p>
 Majoriteten av restaurangerna i skärgården öppnar runt midsommar och stänger i slutet av augusti, samma årstid då sommarstugor fylls och segellingarna blomstrar. <strong>Fjäderholmarna</strong> är ett undantag och håller öppet längre än de flesta andra, ofta från våren och långt in på hösten. För de senaste öppettiderna och några restaurangers specialöppningar under hösten, kollar du bäst på Svalla eller att ringa i förväg.
 </p>

 <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--txt)', margin: '28px 0 12px' }}>
 Ta dig dit: kollektivtrafik
 </h2>
 <p>
{/* KÄLLA: fjaderholmslinjen.se — "Resan tar ca 25 minuter. Fjäderholmslinjens båtar avgår från Skeppsbron i Gamla stan och stannar vid Kajen utanför Restaurang J i Nacka Strand"; stromma.com/sv-se/stockholm/utflykter/dagsutflykter/fjaderholmarna/ — "Avgår från: Strandvägen & Nacka Strand", "Turens längd: 30 min" (läst 2026-11-18) */}
 <strong>Till Fjäderholmarna</strong> går Fjäderholmslinjen från Skeppsbron i Gamla stan, cirka 25 minuter, och Strömmas båt från Strandvägen, 30 minuter.
 </p>
 <p>
 <strong>Till Utö</strong> tar du Waxholmsbolagets båt från Årsta brygga, 35 till 75 min beroende på tur och med beställningsplikt på Gruvbryggan: Nynäshamnslinjen slutar på grannön Ålö, inte på Utö by. Nynäshamn nås med <strong>pendeltåg linje 43</strong> från Stockholm City, ca 1 timme.
 </p>
 </>
 }
 cta={{ label: 'Skapa gratis konto', href: '/logga-in' }}
 related={[
 { label: 'Cinderellabåten', href: '/cinderella-baaten' },
 { label: 'Dagsturer', href: '/dagsturer' },
 { label: 'Barnvänliga öar', href: '/barnvanliga-oar' },
 { label: 'Naturhamnar', href: '/naturhamnar' },
 { label: 'Segelrutter', href: '/segelrutter' },
 ]}
 />
 </>
 )
}
