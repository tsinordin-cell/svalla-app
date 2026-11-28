import { serializeForScript } from '@/lib/serializeForScript'
import type { Metadata } from 'next'
import CategoryLanding, { type LandingItem } from '@/components/CategoryLanding'
import RegionOar from '@/components/RegionOar'
import { ogSida } from '@/lib/og-standard'
import { metaBeskrivning } from '@/lib/metaBeskrivning'

export const metadata: Metadata = {
 title: 'Västerhavet: Segla Kattegatt & Skagerrak',
 description: metaBeskrivning('Utforska Västerhavet med Svalla. Logga båtturer i Kattegatt och Skagerrak med tidvatteninfo, vind och djupdata. Hitta gästhamnar, naturhamnar och kustrestauranger längs svenska västkusten.'),
 keywords: [
 'västerhavet segla',
 'kattegatt segling',
 'skagerrak båt',
 'svenska västkusten',
 'segla västerhavet',
 'kustsegling sverige',
 'göteborg segla',
 'halmstad båt',
 'varberg segling',
 'lysekil guide',
 'fiskebäckskil',
 'orust',
 'tjörn',
 'halland kust',
 'västra götaland segling',
 'kosterfjorden',
 'västerhavet guide',
 'tidvatten segling',
 ],
 openGraph: {
 images: ogSida('https://svalla.se/vasterhav'),
 title: 'Västerhavet: Segla Kattegatt & Skagerrak',
 description: 'Logga dina båtturer längs svenska västkusten med Svalla.',
 url: 'https://svalla.se/vasterhav',
 },
 alternates: { canonical: 'https://svalla.se/vasterhav' },
}

const ITEMS: LandingItem[] = [
  {
    icon: '⛵',
    title: 'Segelrutter längs Bohuslän',
    description: 'Distanser och regler för segling längs Bohuslän, samlade på en sida.',
    href: '/segelrutter',
  },
  {
    icon: '⚓',
    title: 'Naturhamnar och allemansrätten',
    description: 'Vad som gäller när du ankrar i en vik eller lånar en brygga, och var du inte får gå i land under häckningstiden.',
    href: '/hamnar-och-bryggor#naturhamnar',
  },
  {
    icon: '⚓',
    title: 'Orust',
    // KÄLLA: Orust kommun, Kommunfakta — västkustens största ö — https://www.orust.se/kommun-och-politik/kommunfakta (läst 2026-09-16)
    description: 'Västkustens största ö.',
    href: '/o/orust',
  },
  {
    icon: '⛵',
    title: 'Tjörn',
    // KÄLLA: https://www.akvarellmuseet.org/om/historia — "16 juni invigdes Nordiska Akvarellmuseet" ; https://www.tjorn.se/kultur-fritid-och-turism/turism-och-sevardheter/oar-runt-tjorn — "idag kommer 40 procent av alla svenska sillkonserver från Klädesholmen" ; https://www.bohuslansmuseum.se/kunskapsbanken_bohuslans_historia/pilane-gravfalt/ — "Det har ungefär 80 synliga gravar från järnåldern" ; https://www.tjorn.se/kultur-fritid-och-turism/natur-och-friluftsliv/natur-och-gronomraden/utsiktsplatser — "Den 15 juni 1960 invigdes Tjörnbroleden – en fast förbindelse mellan Stenungsund på fastlandet och Almön på Tjörn" (läst 2026-09-27)
    description: 'Akvarellmuseum, sillhistoria och järnåldersgravar, broförbunden ö i Bohuslän.',
    href: '/o/tjorn',
  },
  {
    icon: '📍',
    title: 'Logga dina turer',
    description: 'Skapa ett gratis konto och logga dina turer med GPS, bilder och anteckningar.',
    href: '/kom-igang',
  },
]

export default function VasterhavetPage() {
 const faqJsonLd = {
 '@context': 'https://schema.org',
 '@type': 'FAQPage',
 mainEntity: [
 {
 '@type': 'Question',
 name: 'Hur skiljer sig Västerhavet från Östersjön att segla?',
 acceptedAnswer: { '@type': 'Answer', text: 'Tidvattnet är litet även här, några centimeter till några decimeter enligt SMHI, men vind och lufttryck kan ändra vattenståndet märkbart. Havet är öppnare och sjön kan bli grövre än i den skyddade skärgården. Det kräver mer erfarenhet att segla på Västerhavet, men belöningen är en mycket mer dramatisk och varierad segelupplevelse.' },
 },
 {
 '@type': 'Question',
 name: 'Kan man segla till Norge från Västerhavet?',
 acceptedAnswer: { '@type': 'Answer', text: 'Ja, absolut! Strömstad är den naturliga gränshamnen. Från här är det bara några timmars segling till den norska skärgården vid Hvaler, ett populärt resmål bland svenska seglare. Se till att du har aktuell karta och pass ombord.' },
 },
 {
 '@type': 'Question',
 name: 'Vad är de bästa hamnarna längs Västerhavet?',
 acceptedAnswer: { '@type': 'Answer', text: 'I norr: Strömstad, Grebbestad, Smögen och Lysekil. I mitten: Marstrand, Fiskebäckskil och Orust. I söder: Varberg, Falkenberg och Halmstad. Använd Svallas karta för att upptäcka mindre gästhamnar och naturhamnar.' },
 },
 {
 '@type': 'Question',
 name: 'Behöver man specialutrustning för Västerhavet?',
 acceptedAnswer: { '@type': 'Answer', text: 'AIS-transponder rekommenderas starkt i Kattegatt där handelsfartygstrafiken är tät. VHF-radio är inte krav för fritidsbåt under 13 meter men starkt rekommenderad. Uppdaterade sjökort/GPS, tidvattentabell vid Kosteröarna och SMHI-prognos hör till basics.' },
 },
 ],
 }
 const breadcrumbJsonLd = {
 '@context': 'https://schema.org',
 '@type': 'BreadcrumbList',
 itemListElement: [
 { '@type': 'ListItem', position: 1, name: 'Hem', item: 'https://svalla.se' },
 { '@type': 'ListItem', position: 2, name: 'Västerhavet', item: 'https://svalla.se/vasterhav' },
 ],
 }
 return (
 <>
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(faqJsonLd) }} />
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(breadcrumbJsonLd) }} />
 <CategoryLanding
 heroGradient={['#1a5276', '#2471a3']}
 eyebrow="Västerhavet"
 title="Kattegatt & Skagerrak"
 tagline="Öppet hav, salt vind och dramatiska klippkuster | Svalla hjälper dig logga och dela varje etapp längs svenska västkusten."
 heroIcon={
 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
 <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
 <circle cx="12" cy="12" r="10" />
 </svg>
 }
 intro={
 <>
 <p>
 Västerhavet, Kattegatt och Skagerrak, är Nordens öppna seglarvatten. <strong>Öppet hav och friska vindar</strong> gör det mer krävande än den skyddade skärgården, men också mer belönande. Från Hallands sandstränder och moderna marinaer i söder till Bohusläns dramatiska granitskär och de djupa fjordarna vid norska gränsen erbjuder Västerhavet oslagbar varierad segling.
 </p>
 <p>
 Med Svalla loggar du alla etapper längs kusten, dokumenterar väder och vind, och hittar de bästa hamnarna, ankringsplatserna och sjömatkrogarna på vägen. Oavsett om du seglat i år eller du är erfaren skeppare vet du att planering är nyckeln: tidvatten, strömmar och väderförhållanden kan förändra allt mellan två dagar.
 </p>
 <p>
 Denna guide tar dig genom Västerhavet från söder till norr, med allt du behöver veta om var du seglat, var du bör ankra, och vilka restauranger som är värda att stanna till vid.
 </p>
 </>
 }
 itemsTitle="Västerhavet med Svalla"
 itemsDescription="Allt du behöver för segling i Kattegatt och Skagerrak."
 items={ITEMS}
 deeperContent={
 <>
 {/* Öarna i regionen — ur island-data. Ersätter kortet "Karta över …" som lovade "alla verifierade platser" (utforskaren: 0 platser i regionen, mätt 2026-09-20). */}
 <RegionOar rubrik="Öar längs Västerhavet" etiketter={['Göteborgs södra skärgård', 'Göteborgs norra skärgård', 'Göteborgs skärgård', 'Bohuslän', 'Halland', 'Hallands skärgård']} />

 <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--txt)', margin: '0 0 12px' }}>
 Halland: sandstränder och hamnar i åmynningar
 </h2>
 {/* KÄLLOR (lästa 2026-11-28): gasthamnsguiden.se region Halland (Tylösand, Apelviken, Skrea); guidebook-sweden.com Varbergs fästning; Varbergs kommun, taxa för Varbergs hamn (gästande fritidsfartyg); falkenberg.se Falkenbergs gästhamn och Glommens gästhamn; gasthamnsguiden.se Halmstad gästhamn; NV Cruising Guide via boatview.io (ström i Nissan); naturkartan.se Kullaviks hamn. Texten skrevs om 2026-11-28: förra versionen hade påståenden utan källa (skyddade ankarplatser, lugnare vatten, "Morup fiskehamn"). */}
 <p>
 Hallandskusten är känd för sina sandstränder, som <strong>Tylösand</strong>, <strong>Apelviken</strong> och <strong>Skrea strand</strong>. Hamnarna ligger ofta i städerna och i åarnas mynningar.
 </p>
 <p>
 I <strong>Varberg</strong> tar innerhamnen emot gästande båtar, intill <strong>Varbergs fästning</strong> från tidigt 1600-tal. I <strong>Falkenberg</strong> ligger gästhamnen i Ätran, en sjömil innanför hamninloppet, och drivs av Falkenbergs Båtsällskap. I kommunen ligger också det gamla fiskeläget <strong>Glommen</strong> med gästhamn, och fyren på Morups tånge syns långt ut. I <strong>Halmstad</strong> ligger gästhamnen i Nissan mitt emot slottet. Där kan strömmen i ån vara stark, så räkna med den när du lägger till.
 </p>
 <p>
 I norra Halland, kring <strong>Kullavik</strong> i Kungsbacka, finns en skärgård med skyddade naturhamnar och badvikar. Svallas karta visar gästhamnar, bryggor och bad längs hela kusten.
 </p>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 Bohuslän och Kattegatt: granitskär och varvskultur
 </h3>
 <p>
 Bohuslän är hjärtat av svensk segling. Här möter du <strong>Orust</strong> (Sveriges fjärde största ö) och <strong>Tjörn</strong> (sjätte största), båda legendariska bland seglare och hem för en stark varvskultur och båtbyggartradition. Besök <strong>Ellös</strong> på Orust där bland annat Hallberg-Rassy bygger sina segelbåtar.
 </p>
 <p>
 <strong>Lysekil</strong> är ett måste för alla västkustseglare. Här hittar du Bohuslän fiskmarknad, en energisk plats där fiskebåtarna landar sin fångst. Besök även <strong>Havets Hus</strong>, ett akvarium och utbildningscenter dedikerat till Västerhavet och dess ekosystem. <strong>Fiskebäckskil</strong> , några kilometer söder om Lysekil, är arkitektens drömby, en liten fiskehamn där varje byggnad tycks placerad med omtanke. Här finns några av västkustens bästa restauranger, och ankringsplatserna i <strong>Gullmarsfjorden</strong> är lugna och skyddade.
 </p>
 <p>
 För mer djup om denna region, se vår dedikerade sida om <strong>Bohuslän</strong> , där vi går in på historia, segling och lokala hemligheterna.
 </p>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 Skagerrak och norska gränsen: djupet och äventyret
 </h3>
 <p>
 {/* KÄLLA: sverigesnationalparker.se, Kosterhavets nationalpark — Kosterrännan ca 247 m, Sveriges djupaste havsområde (läst 2026-08-15) */}
 Västerhavet kulminerar i norr vid Skagerrak. <strong>Kosterhavets nationalpark</strong> (Sveriges första marina nationalpark, 2009) ligger här och skyddar ett unikt marint ekosystem, bland annat Kosterrännan som är cirka 247 m djup och Sveriges djupaste havsdal. <strong>Strömstad</strong> är naturlig utgångspunkt för segling mot Norge.
 </p>
 <p>
 Segling i Skagerrak kräver respekt för väder och sjö. <strong>Tidvattenamplituden</strong> är liten jämfört med oceaner: normalt cirka 10 cm i Skagerrak och 5 cm i Kattegatt enligt SMHI, men kan tillfälligt nå 30 till 40 cm i Skagerrak och 20 cm i Kattegatt. Vid Kosteröarna brukar skillnaden mellan hög- och lågvatten ligga på 20 till 30 cm. Vinden, lufttryck och havsströmmar kan dock ha större effekt på vattenståndet än själva tidvattnet. Hvalerskärgården på norska sidan är ett populärt resmål för dem som vill kombinera Sverige och Norge.
 </p>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 Tidvatten, strömmar och väder på Västerhavet
 </h3>
 <p>
 <strong>Tidvatten</strong> är liten på svenska västkusten jämfört med oceaner. Enligt SMHI är amplituden normalt cirka 5 cm i Kattegatt och cirka 10 cm i Skagerrak, men kan tillfälligt nå 20 cm respektive 30 till 40 cm. Vid Kosteröarna brukar man ligga runt 20 till 30 cm. Större förändringar i vattenstånd beror oftast på vind och lufttryck snarare än tidvatten, en kraftig nordvästlig vind kan pressa upp vattenståndet betydligt.
 </p>
 <p>
 <strong>Strömmar</strong> kan förekomma vid trånga sund. Hakefjorden mellan Tjörn och fastlandet, och passagen vid Marstrand, är platser där tidigare seglare brukar nämna märkbar ström. Planera passagerna och kolla aktuella strömprognoser i tveksamma fall.
 </p>
 <p>
 <strong>Sydvästvinden dominerar</strong> under seglarsäsongen (maj till september). Det är gynnsamt för nordgående segling längs Bohuslän men kan ge hårt väder i utsatta lägen. SMHI:s app och varningar är ett bra komplement till lokala prognoser. Kolla dem innan varje passage.
 </p>

 <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--txt)', margin: '20px 0 8px' }}>
 Vanliga frågor om Västerhavet
 </h3>
 <p>
 <strong>Hur skiljer sig Västerhavet från Östersjön att segla?</strong><br />
 Tidvattnet är litet även här, några centimeter till några decimeter enligt SMHI, men vind och lufttryck kan ändra vattenståndet märkbart. Havet är öppnare och sjön kan bli grövre än i den skyddade skärgården. Det kräver mer erfarenhet att segla på Västerhavet, men belöningen är en mycket mer dramatisk och varierad segelupplevelse. Många seglare säger att en vecka på Västerhavet är värd två veckor på Östersjön.
 </p>
 <p>
 <strong>Kan man segla till Norge från Västerhavet?</strong><br />
 Ja, absolut! <strong>Strömstad</strong> är den naturliga gränshamnen. Från här är det bara några timmars segling till den norska skärgården vid <strong>Hvaler</strong> , ett populärt resmål bland svenska seglare. Kosterfjorden ligger också på den svenska sidan men är mycket nära Norge, många seglare kombinerar en tur här med en passage till det norska området. Se till att du har en aktuell karta, pass ombord och att du följer gränsseglingsreglerna.
 </p>
 <p>
 <strong>Vad är de bästa hamnarna längs Västerhavet?</strong><br />
 <strong>I norr:</strong> Strömstad, Grebbestad, Smögen och Lysekil, dessa är klassiska stopps med utmärkt service. <strong>I mitten:</strong> Marstrand (en ikon för segling, men boka långt i förväg under juli), Fiskebäckskil och Orust. <strong>I söder:</strong> Varberg, Falkenberg och Halmstad erbjuder modernt komfort men mindre av det klassiska västkustäventyret. Använd Svallas karta för att upptäcka mindre gästhamnar och naturhamnar, dessa är ofta fattigare på faciliteter men mycket mer autentiska och lugna.
 </p>
 <p>
 <strong>Behöver man specialutrustning för Västerhavet?</strong><br />
 <strong>AIS-transponder</strong> rekommenderas starkt i Kattegatt där handelsfarteget är tätt. <strong>VHF-radio</strong> är inte juridiskt krav för fritidsbåt under 13 meter, men starkt rekommenderad: för att kunna kommunicera med hamnar, lyssna på sjöräddning och anropa nödfrekvens (kanal 16). Sjökort/GPS med uppdaterade kort är väsentligt. Tidvattentabell är nyttig vid Kosteröarna och in mot trängre fjordar. Slutligen, kontrollera SMHI:s prognos och varningar inför varje passage.
 </p>
 </>
 }
 cta={{ label: 'Skapa gratis konto', href: '/logga-in' }}
 related={[
 { label: 'Segelrutter', href: '/segelrutter' },
 { label: 'Hamnar & bryggor', href: '/hamnar-och-bryggor' },
 { label: 'Aktiviteter', href: '/aktiviteter' },
 { label: 'Bohuslän', href: '/bohuslan' },
 ]}
 />
 </>
 )
}
