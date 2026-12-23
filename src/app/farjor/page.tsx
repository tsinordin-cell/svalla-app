import { serializeForScript } from '@/lib/serializeForScript'
import type { Metadata } from 'next'
import SidHuvud from '@/components/SidHuvud'
import Link from 'next/link'
import PublicFooter from '@/components/PublicFooter'
import { SEED_FERRY_ROUTES, fetchDeparturesResult } from '@/lib/ferries'
import { farjeOmraden } from '@/lib/farjelista'
import { FarjeSok } from '@/components/FarjeVal'
import { ogSida } from '@/lib/og-standard'

// SEO 2026-09-23 (Search Console 3 mån): 32 500 visningar, plats 8,1, 0,5 % klick.
// Sökorden är mest "cinderella …" (egen sida finns: /cinderella-baaten) och
// sträckor som "vaxholm grinda tidtabell", "strömkajen till möja", "båt till
// finnhamn". Sidan pekar nu vidare till varje ös resesida och till
// Cinderella-sidan i stället för att konkurrera med dem.
export const metadata: Metadata = {
  // absolute: utan " – Svalla" så att Google inte klipper Waxholmsbolaget/Cinderella (≈60 tecken)
  title: { absolute: 'Färjetider Stockholms skärgård: Waxholmsbolaget & Cinderella' },
  // RÄTTAD 2026-11-28 (fas 3, f300b-0002, f300b-0003): kommande avgångar finns bara för Waxholmsbolaget, och listan
  // "Båt till öarna" har 58 öar, alltså 53 utöver de fem som nämns (MÄTT: STOCKHOLMSOAR på main 5e0a08d).
  description: 'Linjer och bryggor för Waxholmsbolaget och Cinderellabåtarna, kommande avgångar för Waxholmsbolaget och hur du tar båten till Sandhamn, Möja, Finnhamn, Grinda, Utö och ett femtiotal andra öar.',
  keywords: [
    'färjetider stockholms skärgård',
    'båt till sandhamn',
    'båt till möja',
    'båt till finnhamn',
    'båt till grinda',
    'waxholmsbolaget tidtabell',
    'skärgårdsbåt tidtabell',
    'skärgårdslinjer stockholm',
  ],
  openGraph: {
    images: ogSida('https://svalla.se/farjor'),
    title: 'Färjetider och båt till öarna i Stockholms skärgård',
    description: 'Waxholmsbolaget, Cinderellabåtarna och hur du tar dig till ett sextiotal öar.',
    url: 'https://svalla.se/farjor',
  },
  alternates: { canonical: 'https://svalla.se/farjor' },
}

const OMRADEN = farjeOmraden()
const ANTAL_OAR = OMRADEN.reduce((n, o) => n + o.oar.length, 0)

export const revalidate = 600

const ferryTripsJsonLd = SEED_FERRY_ROUTES.map(r => ({
  '@context': 'https://schema.org',
  '@type': 'BoatTrip',
  name: r.name,
  departureBoatTerminal: {
    '@type': 'BoatTerminal',
    name: r.from,
  },
  arrivalBoatTerminal: {
    '@type': 'BoatTerminal',
    name: r.to,
  },
  provider: {
    '@type': 'Organization',
    name: r.operator,
    url: r.operator === 'Cinderella'
      ? 'https://www.stromma.com/sv-se/stockholm/cinderellabatarna/'
      : 'https://www.waxholmsbolaget.se',
    // RÄTTAD 2026-11-28 (fas 3, f300b-0027): sameAs sa att Waxholmsbolaget är samma organisation som SL. Borttaget.
    // Runda 3 (f300b-0028): Cinderellas sameAs (cinderellabatarna.com) är också borttaget. Sidan gick inte att nå,
    // varken här eller i Toms webbläsare, och Strömmas egen sida står redan som url.
  },
  // availability InStock borttaget (f300b-0029): Cinderellabåtarna står som "ÅTER APRIL 2027" hos Strömma.
  offers: {
    '@type': 'Offer',
    url: r.infoUrl,
  },
  itinerary: r.stops.map(stop => ({
    '@type': 'BoatTerminal',
    name: stop,
  })),
}))

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Hur länge tar resan med Cinderella till Sandhamn?',
      // KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ — "Hela resan till Sandhamn tar ungefär 2 timmar och 30 minuter.", "2. Nacka Strand", "3. Gåshaga", "4. Vaxholm", "6. Södra Grinda", "7. Gällnö", "8. Eknö", "9. Telegrafholmen" (läst 2026-11-28)
      acceptedAnswer: { '@type': 'Answer', text: 'Cinderellabåtarna går från Strandvägen i Stockholm till Sandhamn på 2 timmar och 30 minuter enligt operatören Strömma. På vägen angör båten Nacka strand, Gåshaga, Vaxholm, Södra Grinda, Gällnö, Eknö och Telegrafholmen.' },
    },
    {
      '@type': 'Question',
      name: 'Kan man ta SL-kortet med Waxholmsbolaget?',
      acceptedAnswer: { '@type': 'Answer', text: 'Delvis. Alla SL-biljetter gäller på Waxholmsbolaget mellan Strömkajen och Vaxholm med omnejd (44 bryggor), året runt. Under lågsäsongen, 14 september till 29 april, gäller SL:s periodbiljetter på 30 dagar eller längre i hela Waxholmsbolagets trafik. Annars kompletterar du med en Waxholmsbolaget-biljett för den del av resan som går utanför SL-området. På linje 17, 18 och 19 mot södra skärgården via Baggensstäket gäller inte SL-biljetter, utom lågsäsongens periodbiljetter, som enligt Waxholmsbolaget gäller i hela trafiken.' }, // KÄLLA: se KÄLLA-raderna vid samma fråga längre ned (läst 2026-11-28)
    },
    {
      '@type': 'Question',
      name: 'Vad skiljer Cinderella från Waxholmsbolaget?',
      // RÄTTAD 2026-11-28 (fas 3, f300b-0037 till f300b-0040): SL-biljett gäller bara i en del av trafiken, och "längre dagsrutter" är obelagt.
      // KÄLLA: https://waxholmsbolaget.se/om-oss — "Allt sedan dess har vi trafikerat Stockholms skärgård varenda dag året runt." (läst 2026-11-28)
      // KÄLLA: https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor — "Alla SL-biljetter gäller mellan 44 bryggor i Waxholmsbolagets trafik" (läst 2026-11-28)
      // KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/ — "Säsongen löper från slutet av april till slutet av september.", "Ombord finns café och bar med något för alla" (läst 2026-11-28)
      acceptedAnswer: { '@type': 'Answer', text: 'Waxholmsbolaget är kollektivtrafiken på vattnet i Stockholms skärgård och går året runt. SL-biljetter gäller mellan 44 bryggor i dess trafik. Cinderellabåtarna drivs av Strömma, går från slutet av april till slutet av september och har café och bar ombord.' },
    },
    {
      '@type': 'Question',
      name: 'När börjar och slutar Cinderellabåtarnas säsong?',
      acceptedAnswer: { '@type': 'Answer', text: 'Cinderellabåtarna trafikerar skärgården från slutet av april till slutet av september enligt operatören Strömma.' },
    },
  ],
}

/**
 * Visar tid som "17:00" om avgången är idag, annars "i morgon 07:45" eller
 * "tors 07:45". Utan detta listades en avgång 07:45 dagen efter rakt under
 * en 17:00 idag, som om båten gick om tio timmar bakåt i tiden.
 *
 * Jämför på datumsträng i Europe/Stockholm i stället för att konvertera
 * Date-objekt: tiderna från ResRobot är redan lokala klockslag utan zon, och
 * en konvertering på en UTC-server hade flyttat dem.
 */
function departureLabel(iso: string): string {
  const [datum, klocka = ''] = iso.split('T')
  const hhmm = klocka.slice(0, 5)
  const nu = new Date()
  const idag = nu.toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
  if (datum === idag) return hhmm
  const imorgon = new Date(nu.getTime() + 86400000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
  if (datum === imorgon) return `i morgon ${hhmm}`
  const dag = new Date(`${datum}T12:00:00`).toLocaleDateString('sv-SE', { weekday: 'short' })
  return `${dag} ${hhmm}`
}

export default async function FarjorPage() {
  // Hämta avgångar parallellt för alla rutter. Tom lista betyder att ResRobot
  // inte har någon båtresa på sträckan — då visas inga tider. Seed-generatorn
  // är borttagen; vi hittar inte på tidtabeller.
  // revision 2026-10-02: `fel` skiljer "kunde inte hämtas" från "inga
  // avgångar". Förut såg ett API-fel ut exakt som en tom tidtabell.
  const routesWithDeps = await Promise.all(
    SEED_FERRY_ROUTES.map(async r => {
      const { departures, fel } = await fetchDeparturesResult(r, 3)
      return { route: r, deps: departures, fel }
    }),
  )
  const anyLive = routesWithDeps.some(r => r.deps.length > 0)
  const allaFel = routesWithDeps.every(r => r.fel !== null)

  const speakableJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Färjetider Stockholms skärgård: Cinderella & Waxholmsbolaget',
    url: 'https://svalla.se/farjor',
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', '#farjor-intro'],
    },
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(speakableJsonLd) }} />
      {ferryTripsJsonLd.map((schema, i) => (
        <script key={`ferry-trip-${i}`} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(schema) }} />
      ))}
      <style>{CSS}</style>
      <SidHuvud />
      <main className="fa">
        <h1>Färjetider</h1>
        <p id="farjor-intro">Vart ska du? Välj en ö så ser du hur du tar dig dit och hem igen, med båt, bil eller buss.</p>
        <FarjeSok omraden={OMRADEN} />

        <section>
          <h2>Vanliga linjer i Stockholms skärgård</h2>
          {/* revision 2026-10-02: ett hämtfel får inte se ut som "inga båtar". RÄTTAD 2026-11-28 (f300b-0008): tiderna följer tidtabellen, inte realtid.
              KÄLLA: https://www.trafiklab.se/api/our-apis/resrobot-v21/route-planner/ — "The static data used for this API is updated when changes are made, at most once per day." (läst 2026-11-28) */}
          <p className="fa-not">
            {anyLive ? 'Nästa avgång enligt tidtabellen, från Trafiklab. Dubbelkolla hos operatören innan du åker.'
              : allaFel ? 'Avgångarna kunde inte hämtas. Tryck på en linje för operatörens tidtabell.'
              : 'Vi hittar inga avgångar. Tryck på en linje för operatörens tidtabell.'}
          </p>
          <ul className="fv-lista">
            {routesWithDeps.map(({ route: r, deps, fel }) => (
              <li key={r.id}>
                <a href={r.infoUrl} target="_blank" rel="noopener noreferrer">
                  <span><b>{r.name}</b><span>{r.stops.length > 2 ? `Via ${r.stops.slice(1, -1).join(', ')}. ` : ''}{r.operator}, {r.season.charAt(0).toLowerCase() + r.season.slice(1)}</span></span>
                  {deps[0] ? <span className="fa-tid">{departureLabel(deps[0].time).includes(' ') && <span>{departureLabel(deps[0].time).replace(/ [^ ]*$/, '')}</span>}<b>{deps[0].time.slice(11, 16)}</b>{deps[0].arrival && <span>framme {deps[0].arrival}</span>}</span>
                    : <span className="fa-tabell">{anyLive && !fel ? 'Ingen avgång hittad' : 'Tidtabell'}</span>}
                </a>
              </li>
            ))}
          </ul>
          <p className="fa-mer"><Link href="/vintertidtabeller">Vintertidtabeller 2026/27: vad som gäller efter 12 december</Link></p>
        </section>

        <section>
          <h2>Båt och väg till öarna</h2>
          <p className="fa-not">{ANTAL_OAR} öar och kustorter, per område.</p>
          {OMRADEN.map(o => (
            <details key={o.namn}>
              <summary><span>{o.namn}</span><small>{o.oar.length}</small></summary>
              <ul className="fv-lista fa-oar">
                {o.oar.map(i => <li key={i.slug}><Link href={i.lank}><span><b>{i.namn}</b>{i.kort && <span>{i.kort}</span>}</span></Link></li>)}
              </ul>
            </details>
          ))}
        </section>

        <section>
          <h2>Bra att veta</h2>
      {/* CINDERELLA — faktasektion.
          2026-08-05: den här sektionen innehöll en påhittad tidtabell
          ("Strömkajen 10:00, Djurgårdsbryggan ~10:20, Vaxholm ~11:10,
          Sandhamn ~13:00") plus flera sakfel. Kontrollerat mot Strömmas egen
          sida stromma.com/sv-se/stockholm/cinderellabatarna/ samma dag:

            påstod                          verkligt
            ─────────────────────────────── ────────────────────────────
            avgår Strömkajen                avgår Strandvägen
            slutet av maj–mitten av sept    slutet av april–slutet av sept
            stopp vid Möja                  Möja trafikeras inte
            (Gällnö saknades)               Gällnö trafikeras
            ca 3 timmar till Sandhamn       2 tim 30 min
            t/r 400–500 kr, barn <7 gratis  okontrollerat — borttaget

          Allt nedan är hämtat från operatörens egen sida. Inga klockslag
          publiceras: Strömmas tidtabell varierar per datum och vi kan inte
          hålla en kopia sann. Länken går dit i stället. */}
          <details>
          <summary><h3>Cinderellabåtarna 2027, vart går de och när?</h3></summary>
          <div className="fa-text">
          <p style={{ fontSize: 14, color: 'var(--txt2)', margin: '0 0 24px', lineHeight: 1.6 }}>
            Cinderellabåtarna avgår från <strong>Strandvägen</strong> i centrala Stockholm: inte
            från Strömkajen, som är Waxholmsbolagets kaj. På väg till Sandhamn angör båten Nacka strand, Gåshaga,
            Vaxholm, Södra Grinda, Gällnö, Eknö och Telegrafholmen. Säsongen 2027 är 30 april till 26 september.
            {/* RÄTTAD 2026-11-28 (fas 3, f300b-0043, f300b-0044).
                KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ — "Från Stockholm till Sandhamn - bryggor & restider", "2. Nacka Strand", "3. Gåshaga", "6. Södra Grinda", "8. Eknö", "9. Telegrafholmen" (läst 2026-11-28)
                KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/ — "30 apr - 26 sep 2027" (läst 2026-11-28) */}
          </p>
          <p style={{ fontSize: 14, margin: '-12px 0 24px' }}>
            <Link href="/cinderella-baaten" style={{ color: 'var(--sea)', fontWeight: 700, textDecoration: 'none' }}>
              Allt om Cinderellabåtarna: hållplatser, restider och biljetter →
            </Link>
          </p>

          {/* RÄTTAD 2026-11-28 (fas 3, f300b-0046 till f300b-0048): priserna är Strömmas prisexempel för 2027, enkel resa från Strandvägen.
              KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ — "Priser 2027", "Prisexempel - enkel resa från Strandvägen:", "Hela resan till Sandhamn tar ungefär 2 timmar och 30 minuter." (läst 2026-11-28)
              KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/ — "Båt till Grinda - snabbt & lätt med Cinderellabåtarna", "Med Cinderella tar resan till Gällnö ca 1 tim och 45 min." (läst 2026-11-28) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
            {[
              { mal: 'Sandhamn', tid: '2 tim 30 min', pris: 'från 265 kr (2027)' },
              { mal: 'Gällnö',   tid: '1 tim 45 min', pris: 'från 245 kr (2027)' },
              { mal: 'Grinda',   tid: '1 tim 30 min', pris: 'från 245 kr (2027)' },
            ].map(r => (
              <div key={r.mal} style={{
                background: 'var(--acc-10)',
                border: '1px solid var(--hairline-strong)',
                borderRadius: 14, padding: '14px 16px',
              }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt)', marginBottom: 4 }}>{r.mal}</div>
                <div style={{ fontSize: 14, color: 'var(--txt2)' }}>{r.tid}</div>
                <div style={{ fontSize: 14, color: 'var(--txt3)', marginTop: 2 }}>{r.pris}</div>
              </div>
            ))}
          </div>

          <div style={{
            background: 'var(--sea-10)',
            border: '1px solid var(--hairline-strong)',
            borderRadius: 14, padding: '16px 18px', marginBottom: 28,
          }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt)', marginBottom: 6 }}>
              Varför vi inte listar avgångstiderna här
            </div>
            <p style={{ fontSize: 14, color: 'var(--txt2)', lineHeight: 1.55, margin: 0 }}>
              {/* RÄTTAD 2026-11-28 (fas 3, f300b-0050): att Cinderella inte rapporterar till Trafiklab är obelagt (Trafiklab skriver
                  "All operators which operate in Sweden are covered by the ResRobot APIs."). Det vi vet är att Svalla inte har sett
                  någon Cinderellaresa i datan (revision 2026-10-02, se kommentaren vid sidans inledning). */}
              Vi visar bara avgångar som vi kan hämta från Trafiklab, och där har vi inte sett några turer med Cinderellabåtarna.
              En kopia här skulle bli fel utan att vi märkte det. Aktuella avgångar finns hos
              operatören:{' '}
              <a
                href="https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/"
                target="_blank" rel="noopener noreferrer"
                style={{ color: 'var(--sea)', fontWeight: 600 }}
              >
                Strömmas tidtabell för Cinderellabåtarna
              </a>.
            </p>
          </div>

          </div>
          </details>

          {/* Waxholmsbolaget — linjenummer uppmätta mot ResRobot 2026-08-05 */}
          <details>
            <summary><h3>Waxholmsbolaget: pendlarbåtarna</h3></summary>
            <div className="fa-text">
            <p style={{ fontSize: 14, color: 'var(--txt2)', lineHeight: 1.6, margin: '0 0 12px' }}>
              {/* RÄTTAD 2026-11-28 (fas 3, f300b-0052 till f300b-0054).
                  KÄLLA: https://waxholmsbolaget.se/om-oss — "Under sommaren trafikerar vi 299 bryggor, allt från den norra till den södra skärgården, samt den inre mellanskärgården.", "Allt sedan dess har vi trafikerat Stockholms skärgård varenda dag året runt." (läst 2026-11-28)
                  KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/ — "Säsongen löper från slutet av april till slutet av september." (läst 2026-11-28) */}
              Waxholmsbolaget är kollektivtrafiken på vattnet i Stockholms skärgård och trafikerar 299 bryggor sommartid.
              Till skillnad från Cinderellabåtarna, som går från slutet av april till slutet av september, går
              Waxholmsbolaget året runt. Linjerna nedan är kontrollerade mot operatörernas egna tidtabeller.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 10 }}>
              {[
                // RÄTTAD 2026-11-28 (fas 3, f300b-0055): "ca 50 min" stämde inte med tabellen. Restiden är uppmätt i vintertabellen 16
                // (13 december 2026 till 11 april 2027), 15 turer Stavsnäs till Sandhamn: 54 till 70 min. Året runt: h16, s16 och w16.
                // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf — "16A STAVSNÄS – SANDHAMN – HAGEDE", "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027" (läst 2026-11-28)
                // RUNDA 2 (2026-11-28): bryggan heter "Stavsnäs" i Waxholmsbolagets tabeller 16 och 17; "vinterhamn" står inte där.
                // KÄLLA: https://kund.printhuset-sthlm.se/wa/h16.pdf — "16A STAVSNÄS – SANDHAMN – HAGEDE", "GÄLLER 2 APRIL 2026 – 18 JUNI 2026 OCH 17 AUGUSTI 2026 – 12 DECEMBER 2026" (läst 2026-11-28)
                // KÄLLA: https://kund.printhuset-sthlm.se/wa/s16.pdf — "16A STAVSNÄS – SANDHAMN – HAGEDE", "GÄLLER 19 JUNI 2026 – 16 AUGUSTI 2026" (läst 2026-11-28)
                { name: 'Färja 16', desc: 'Stavsnäs → Sandhamn året runt, 54 till 70 min i vintertabellen från 13 dec 2026' },
                // KÄLLA: https://kund.printhuset-sthlm.se/wa/w17.pdf — "17A STAVSNÄS – NÄMDÖ – MÖRTÖ", "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027" (läst 2026-11-28)
                { name: 'Färja 17-1', desc: 'Stavsnäs → Nämdö' },
                // Rättad 2026-11-09 (P0 21): linje 40 är Nord/Sydlinjen, som bara går sommartid. Vår och höst går båten till Fjärdlång från Dalarö (tabell 19).
                // KÄLLA: https://kund.printhuset-sthlm.se/wa/s40.pdf — "GÄLLER 22 JUNI 2026 – 16 AUGUSTI 2026", "40B NORDSYDLINJEN: NYNÄSHAMN – SANDHAMN – ARHOLMA / NORRTÄLJE", "Fjärdlång"; uppmätt i tabellen: Nynäshamn–Fjärdlång 110 min, utan byte (läst 2026-11-09)
                { name: 'Färja 40', desc: 'Sommartid (2026: 22 juni till 16 augusti): Nord/Sydlinjen Nynäshamn → Fjärdlång, 1 tim 50 min utan byten' },
                // RÄTTAD 2026-11-28 (fas 3, f300b-0060): vägfärjan Vaxholm till Rindö är Trafikverkets Vaxholmsleden, inte Waxholmsbolaget.
                // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/vaxholmsleden/ — "Vaxholmsleden går mellan Vaxholm och Rindö i Stockholms skärgård. Färjeledens längd är 970 meter och överfartstiden är sex minuter. Resan med vägfärjan är avgiftsfri." (läst 2026-11-28)
                { name: 'Vaxholmsleden', desc: 'Vaxholm → Rindö, Trafikverkets vägfärja (inte Waxholmsbolaget), sex minuter, avgiftsfri' },
                // RÄTTAD 2026-11-28 (P0, fas 3, f300b-0062): varje tur från Räfsnäs till Lidö är beställningstur (märkt b) i höst-,
                // vinter- och sommartabellen 2026 utom en sommartur. Restiden uppmätt i w31: 10 till 15 min.
                // Rättelse P0 28 (2026-11-28, k32): anmärkning b ordagrant med fristen; citatet var anmärkning B:s ("minst 2 timmar").
                // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "31A RÄFSNÄS – TJOCKÖ – FEJAN", "Beställ resan i SL-appen, på", "Waxholmsbolagets webb eller via kundtjänst", "08-600 10 00 minst 1 timme innan avgång", "från aktuell brygga, dock senast kl. 17.00." (läst 2026-11-28)
                // KÄLLA: https://kund.printhuset-sthlm.se/wa/h31.pdf — "GÄLLER 2 APRIL 2026 – 18 JUNI 2026 OCH 17 AUGUSTI 2026 – 12 DECEMBER 2026", "31A RÄFSNÄS – TJOCKÖ – FEJAN", "Beställ resan i SL-appen, på", "Waxholmsbolagets webb eller via kundtjänst", "08-600 10 00 minst 1 timme innan avgång", "från aktuell brygga, dock senast kl. 17.00." (läst 2026-11-28)
                // Andra rättelsen P0 28 (2026-11-28, k08): i tabell 31 för 13 december 2026 till 11 april 2027 har Lidö tider bara på turer märkta H (MÄTT i 31A och 31B), så under isperioden angör ingen tur Lidö.
                // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "31A RÄFSNÄS – TJOCKÖ – FEJAN", "31B FEJAN – TJOCKÖ – RÄFSNÄS", "Lidö", "H Går under isfri period.", "I Går under isperiod." (läst 2026-11-28)
                // P0 29 (2026-11-28, Kontrollanten k12): hemresan saknades. I 31B (Lidö mot Räfsnäs) har h31 tur 3110 B och 3150, 3170 C; w31 3110 HB, 3152 HQB och 3150, 3170 HC.
                // Övriga turer mot Räfsnäs har b vid Lidö (h31 3112, w31 3112) eller ingen anmärkning (h31 3152, 3182; w31 3172) (MÄTT med pdftotext -bbox).
                // KÄLLA: https://kund.printhuset-sthlm.se/wa/h31.pdf — "31B FEJAN – TJOCKÖ – RÄFSNÄS", "Lidö", "Beställ resan i SL-appen, på", "08-600 10 00 minst 2 timmar innan", "avgång från aktuell brygga, dock senast kl.", "08-600 10 00 senast kl. 19.00 dag före", "resdag." (läst 2026-11-28)
                // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", "31B FEJAN – TJOCKÖ – RÄFSNÄS", "Lidö", "B   Beställ resan i SL-appen, på", "08-600 10 00 minst 2 timmar innan", "avgång från aktuell brygga, dock senast kl.", "C   Beställ resan i SL-appen, på", "08-600 10 00 senast kl. 19.00 dag före", "resdag.", "H   Går under isfri period." (läst 2026-11-28)
                { name: 'Färja 31-1', desc: 'Räfsnäs brygga → Lidö, 10 till 15 min. Från Räfsnäs angör båten Lidö bara om resan är beställd. Tabell 31, anmärkning b: Beställ resan i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00 minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00. Från Lidö mot Räfsnäs har en del turer anmärkning B: Beställ resan i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00 minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00. Andra har anmärkning C: Beställ resan i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00 senast kl. 19.00 dag före resdag. De övriga turerna mot Räfsnäs har anmärkning b vid Lidö eller ingen anmärkning. I tabell 31 för 13 december 2026 till 11 april 2027 har Lidö tider bara på turer med anmärkning H, "Går under isfri period", så under isperioden angör ingen tur Lidö.' },
              ].map(l => (
                <div key={l.name} style={{
                  background: 'var(--sea-10)',
                  border: '1px solid var(--border)',
                  borderRadius: 14,
                  padding: '12px 14px',
                }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--txt)', marginBottom: 4 }}>{l.name}</div>
                  <div style={{ fontSize: 14, color: 'var(--txt3)' }}>{l.desc}</div>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 14, color: 'var(--txt3)', margin: '12px 0 0', fontStyle: 'italic' }}>
              Fullständig tidtabell med alla linjer och bryggor finns på{' '}
              <a href="https://waxholmsbolaget.se/reseplanering/tidtabeller" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sea)' }}>waxholmsbolaget.se</a>.
            </p>
            </div>
          </details>

          {/* FAQ */}
          <details>
            <summary><h3>Vanliga frågor om Cinderella och skärgårdsbåtar</h3></summary>
            <div className="fa-text">
            {[
              {
                q: 'Hur länge tar resan med Cinderella till Sandhamn?',
                // RÄTTAD 2026-11-28 (fas 3, f300b-0066): stoppen var ofullständiga. Runda 2 (f300b-0067): "fullt möjlig" var starkare än källan.
                // KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ — "Hela resan till Sandhamn tar ungefär 2 timmar och 30 minuter.", "2. Nacka Strand", "3. Gåshaga", "6. Södra Grinda", "8. Eknö", "9. Telegrafholmen" (läst 2026-11-28)
                // KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/ — "Oavsett om du planerar en dagsutflykt eller vill stanna några dagar är Cinderellabåtarna din naturliga startpunkt." (läst 2026-11-28)
                a: 'Cinderellabåtarna går från Strandvägen i Stockholm: inte Strömkajen, som är Waxholmsbolagets kaj. Resan till Sandhamn tar 2 timmar och 30 minuter enligt operatören Strömma, med stopp vid Nacka strand, Gåshaga, Vaxholm, Södra Grinda, Gällnö, Eknö och Telegrafholmen. Strömma beskriver båtarna som en startpunkt för en dagsutflykt. Avgångstiderna finns i Strömmas tidtabell, så vi hänvisar dit i stället för att gissa.',
              },
              {
                q: 'Kan man ta SL-kortet med Waxholmsbolaget?',
                // RUNDA 2 (2026-11-28): lågsäsongen och linje 17 till 19 enligt Waxholmsbolagets egna sidor.
                // KÄLLA: https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor — "Du kan resa med SL-biljett i skärgårdstrafiken mellan Strömkajen i innerstan och Vaxholm med omnejd. Det här gäller året runt ombord på Waxholmsbolagets fartyg i området och för alla sorters SL-biljetter.", "Det är totalt 44 bryggor som ingår i området." (läst 2026-11-28)
                // KÄLLA: https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor — "För resor som delvis sker inom SL-området behöver du komplettera med en Waxholmsbolaget-biljett för den delsträcka som är utanför området.", "Under lågsäsongen, 14 september–29 april, gäller vissa SL-biljetter i hela Waxholmsbolagets trafik." (läst 2026-11-28)
                // KÄLLA: https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor — "På båtar som går mot södra skärgården (till exempel Utö och Nämdö) via Baggensstäket (eller i omvänd riktning från södra skärgården till innerstaden) gäller inte SL-biljetter. Detta avser linje 17, 18 och 19." (läst 2026-11-28)
                // KÄLLA: https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten — "Lågsäsong: Vissa SL-biljetter gäller i hela trafiken 14 september–29 april", "Under lågsäsong kan du resa med Waxholmsbolaget med SL:s periodbiljetter som gäller för 30 dagar eller längre." (läst 2026-11-28)
                a: 'Delvis. Alla SL-biljetter gäller på Waxholmsbolaget mellan Strömkajen och Vaxholm med omnejd (44 bryggor), året runt. Under lågsäsongen, 14 september till 29 april, gäller SL:s periodbiljetter på 30 dagar eller längre i hela Waxholmsbolagets trafik. Annars kompletterar du med en Waxholmsbolaget-biljett för den del av resan som går utanför SL-området. På linje 17, 18 och 19 mot södra skärgården via Baggensstäket gäller inte SL-biljetter, utom lågsäsongens periodbiljetter, som enligt Waxholmsbolaget gäller i hela trafiken.',
              },
              {
                q: 'Vad skiljer Cinderella från Waxholmsbolaget?',
                // RÄTTAD 2026-11-28 (fas 3, f300b-0068 till f300b-0072): värdeord och obelagda jämförelser borttagna; KÄLLA-raderna vid JSON-LD-frågan ovan.
                a: 'Waxholmsbolaget är kollektivtrafiken på vattnet i Stockholms skärgård och går året runt, och SL-biljetter gäller i SL-området mellan Strömkajen och Vaxholm med omnejd. Cinderellabåtarna drivs av Strömma, går från slutet av april till slutet av september och har café och bar ombord. Strömma beskriver båtarna som en startpunkt både för en dagsutflykt och för den som vill stanna några dagar.',
              },
              {
                q: 'När börjar och slutar Cinderellabåtarnas säsong?',
                // RÄTTAD 2026-11-28 (fas 3, f300b-0074). KÄLLA: https://www.stromma.com/sv-se/stockholm/cinderellabatarna/ — "30 apr - 26 sep 2027", "Säsongen löper från slutet av april till slutet av september." (läst 2026-11-28)
                a: 'Cinderellabåtarna trafikerar skärgården från slutet av april till slutet av september enligt operatören Strömma. Säsongen 2027 är 30 april till 26 september.',
              },
            ].map((faq, i) => (
              <div key={i} style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt)', marginBottom: 5 }}>{faq.q}</div>
                <div style={{ fontSize: 14, color: 'var(--txt2)', lineHeight: 1.6 }}>{faq.a}</div>
              </div>
            ))}
            </div>
          </details>
        </section>
      </main>
      <PublicFooter />
    </div>
  )
}

const CSS = `
.fa{max-width:760px;margin:0 auto;padding:28px 20px 56px;color:var(--txt)}
.fa h1{font-family:var(--font-display);font-size:32px;line-height:1.15;margin:0 0 6px}
.fa h2{font-family:var(--font-display);font-size:24px;line-height:1.2;margin:0 0 4px}
.fa section{margin-top:40px}
#farjor-intro{font-size:18px;line-height:1.45;color:var(--txt2);margin:0 0 18px}
.fa-not{font-size:14px;line-height:1.5;color:var(--txt2);margin:0 0 14px}
.fa-mer{font-size:16px;margin:14px 0 0}
.fa-mer a,.fv-tom a{color:var(--sea);font-weight:600;text-underline-offset:3px}
.fv-rad{display:flex;align-items:center;gap:10px;background:var(--surface-1);border:1px solid var(--hairline-strong);border-radius:999px;padding:6px 6px 6px 18px;box-shadow:var(--shadow-soft);color:var(--sea)}
.fv-rad:focus-within{border-color:var(--sea)}
.fv-rad input{flex:1;min-width:0;height:44px;border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important;color:var(--txt);font:inherit;font-size:18px;padding:0}
.fv-rad button{height:44px;padding:0 22px;border:0;border-radius:999px;background:var(--sea-knapp);color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer}
.fv-antal{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0}
.fv-tom{font-size:16px;margin:16px 4px 0;color:var(--txt2)}
.fv-vanliga{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.fv-vanliga a{display:flex;align-items:center;height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--hairline-strong);background:var(--surface-1);color:var(--txt);font-size:16px;font-weight:600;text-decoration:none}
.fv-lista{list-style:none;margin:0;padding:0;background:var(--surface-1);border:1px solid var(--hairline-strong);border-radius:20px;overflow:hidden}
.fv-traffar{margin-top:12px;box-shadow:var(--shadow-soft)}
.fv-lista li+li{border-top:1px solid var(--hairline-strong)}
.fv-lista a{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:44px;padding:12px 16px;color:var(--sea);text-decoration:none}
.fv-lista a>span:first-child{display:flex;flex-direction:column;gap:2px;min-width:0}
.fv-lista b{font-size:16px;font-weight:600;color:var(--txt)}
.fv-lista a>span>span{font-size:14px;line-height:1.45;color:var(--txt2)}
.fa-tid{display:flex;flex-direction:column;align-items:flex-end;white-space:nowrap}
.fa-tid b{font-size:18px;font-weight:700;font-variant-numeric:tabular-nums}
.fa-tabell{font-size:14px;font-weight:600;color:var(--sea);text-align:right;flex-shrink:0;max-width:96px}
.fa details{border-top:1px solid var(--hairline-strong)}
.fa details:last-of-type{border-bottom:1px solid var(--hairline-strong)}
.fa summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;cursor:pointer;list-style:none;font-size:16px;font-weight:600}
.fa summary::-webkit-details-marker{display:none}
.fa summary::after{content:'';flex-shrink:0;width:8px;height:8px;margin-right:6px;border-right:2px solid var(--sea);border-bottom:2px solid var(--sea);transform:rotate(45deg);transition:transform .2s}
.fa details[open]>summary::after{transform:rotate(-135deg)}
.fa summary h3{font-size:16px;font-weight:600;line-height:1.4;margin:0;font-family:inherit}
.fa summary small{margin-left:auto;font-size:14px;font-weight:400;color:var(--txt3)}
.fa-oar{margin-bottom:16px}
.fa-text{padding:4px 0 20px}
.fa :is(a,button,summary):focus-visible{outline:3px solid var(--sea);outline-offset:2px}
@media (hover:hover){.fv-lista a:hover,.fv-vanliga a:hover{background:var(--sea-10)}}
@media (min-width:768px){.fa{padding-top:44px}.fa h1{font-size:44px}.fa-oar{display:grid;grid-template-columns:1fr 1fr}.fa-oar li+li{border-top:0}.fa-oar li{border-bottom:1px solid var(--hairline-strong)}}
`
