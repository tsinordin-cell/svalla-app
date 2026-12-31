import { serializeForScript } from '@/lib/serializeForScript'
import type { Metadata } from 'next'
import CategoryLanding, { type LandingItem } from '@/components/CategoryLanding'
import { ogSida } from '@/lib/og-standard'

export const metadata: Metadata = {
  title: 'Skärgården på vintern: Julkryssning & Vinterguide',
  description: 'Vinterskärgårdens magi: julkryssningar, isvandring och skärgårdsmat framför öppen spis. Guide till skärgården december, januari och februari.',
  keywords: ['skärgården vinter','julkryssning skärgård','skärgård december','vinter stockholm skärgård','påskkryssning skärgård','isvandring skärgård','vinter fjäderholmarna'],
  alternates: { canonical: 'https://svalla.se/vinter' },
  openGraph: {
    images: ogSida('https://svalla.se/vinter'),
    title: 'Skärgården på vintern',
    description: 'Julkryssningar, isvandring och skärgårdsmat framför öppen spis.',
    url: 'https://svalla.se/vinter',
  },
}

const ITEMS: LandingItem[] = [
  // KÄLLA: stromma.com/sv-se/stockholm/julbord/julbordskryssningar-i-stockholms-skargard/ — "Från november 2026"; "Kryssningarna avgår från Nybrokajen/Strandvägen i centrala Stockholm." rokeriet-fjaderholmarna.se/julbord — "Julbordet hålls från 20 november till 20 december 2026" (båda lästa 2026-09-28, se guide-content.ts jul-skargarden)
  { icon: '🎄', title: 'Julbord och julkryssningar', description: 'Strömma kör julbordskryssningar från Nybrokajen och Strandvägen, och Rökeriet på Fjäderholmarna dukade julbord 20 november till 20 december 2026.', href: '/guider/jul-skargarden', meta: 'Nov till Dec' },
  { icon: '🔥', title: 'Bastu vid havet', description: 'Finnhamns havsbastu och Utös bastuhus håller öppet vintertid. Bada i isen och värm upp i bastu med havsutsikt.', href: '/bastu-och-bad', meta: 'Öppen vinter' },
  { icon: '❄️', title: 'Isvandring på fryst skärgård', description: 'Kalla vintrar fryser delar av innerskärgården, promenera på isen ut till öar som normalt bara nås med båt.', href: '/karta', meta: 'Jan till Feb' },
  // KÄLLA: https://www.waxholmshotell.se/matochdryck — "Öppettider från januari 2027", tider för måndag till söndag (läst 2026-12-31); https://kund.printhuset-sthlm.se/wa/w2.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", Strömkajen till Vaxholm, "Fjäderholmarna" märkt X: "Bryggorna trafikeras utan fast avgångstid." (läst 2026-12-31)
  // KÄLLA: https://www.fjaderholmarna.se/ — "Fjäderholmarna har nu säsongsöppet till och med 13 september." (läst 2026-12-31); https://www.fjaderholmarnaskrog.se/ — "WE'LL REOPEN FOR THE SUMMER OF 2027 ON MAY 1." (läst 2026-12-31)
  { icon: '🍽️', title: 'Vaxholm: båt och mat även på vintern', description: 'Båten från Strömkajen går hela vintern, och restaurang Verandan på Waxholms Hotell har öppet alla dagar i veckan från januari 2027, med utsikt över vattnet. Fjäderholmarna har säsongsöppet, och krogen där öppnar igen 1 maj 2027.', href: '/o/vaxholm', meta: 'Vinteröppet' },
  { icon: '🚢', title: 'Vinterlinjerna går', description: 'Waxholmsbolaget trafikerar innerskärgården hela vintern. Fler avgångar kring jul och nyår.', href: '/farjor', meta: 'Helårslinje' },
  { icon: '📸', title: 'Vinterfotografi i skärgården', description: 'Rimfrost på klippor, is och det blå vinterskymningsljuset, skärgården på vintern ger unika motiv.', href: '/karta', meta: 'Fotoresor' },
]

export default function VinterPage() {
  const breadcrumb = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Hem', item: 'https://svalla.se' },
      { '@type': 'ListItem', position: 2, name: 'Skärgården på vintern', item: 'https://svalla.se/vinter' },
    ],
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(breadcrumb) }} />
      <CategoryLanding
        heroGradient={['#0a1e3a', '#1a3a6a']}
        eyebrow="Säsongsguide"
        title="Skärgården på vintern"
        tagline="December, januari och februari: en tystare, magrare och på sitt sätt vackrare version av skärgården. Julkryssningar, bastu och isvandring."
        heroIcon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="2" x2="12" y2="22"/><path d="m17 7-5-5-5 5"/><path d="m17 17-5 5-5-5"/><path d="m2 12 5-5 5 5-5 5z"/><path d="m22 12-5-5-5 5 5 5z"/></svg>}
        intro={
          <>
            <p>Vinterskärgården är ett annat land. <strong>Tyst, vit och orörd</strong>, de öar som sommartid är överfyllda av turister tillhör nu bara de få som vet att komma hit. Båten till Vaxholm går hela vintern, medan Fjäderholmarna har säsongsöppet och vaknar igen i maj. På riktigt kalla vintrar kan du promenera på isen ut till öar utan fast färjeförbindelse.</p>
            <p>Julkryssningar med Waxholmsbolaget är en stockholmstradition, adventskryssningar med julbord och havsluft. <strong>Boka tidigt</strong>, de fylls snabbt.</p>
          </>
        }
        items={ITEMS}
        itemsTitle="Vinterns upplevelser"
        deeperContent={
          <>
            <h2 style={{ fontSize: 20, fontWeight: 700, margin: '28px 0 12px' }}>Vad är öppet på vintern?</h2>
            {/* KÄLLA: https://www.waxholmshotell.se/matochdryck — "Öppettider från januari 2027", tider för måndag till söndag (läst 2026-12-31); https://kund.printhuset-sthlm.se/wa/w2.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027", Strömkajen till Vaxholm, "Fjäderholmarna" märkt X: "Bryggorna trafikeras utan fast avgångstid." (läst 2026-12-31) */}
            {/* KÄLLA: https://www.fjaderholmarna.se/ — "Fjäderholmarna har nu säsongsöppet till och med 13 september." (läst 2026-12-31); https://www.fjaderholmarnaskrog.se/ — "WE'LL REOPEN FOR THE SUMMER OF 2027 ON MAY 1." (läst 2026-12-31); julborden: https://www.rokeriet-fjaderholmarna.se/ — "Julbordet serveras från 20 november till 20 december 2026." (läst 2026-12-30) */}
            <p><strong>Vaxholm</strong> når du med båt från Strömkajen hela vintern, och restaurang Verandan på Waxholms Hotell har öppet alla dagar i veckan från januari 2027. <strong>Fjäderholmarna</strong> har säsongsöppet. Säsongen 2026 gick till och med 13 september, julborden serverades 20 november till 20 december, och Fjäderholmarnas Krog öppnar igen 1 maj 2027. Waxholmsbolaget kör innerskärgårdslinjer hela vintern, och vissa turer lägger till vid Fjäderholmarna utan fast avgångstid.</p>
            <p>Bastun på <strong>Finnhamn</strong> och <strong>Utö</strong> håller säsongsöppet. Kontrollera aktuella tider. Kombinationen isbad + bastu är en upplevelse utöver det vanliga.</p>
            <h2 style={{ fontSize: 20, fontWeight: 700, margin: '28px 0 12px' }}>Vanliga frågor om vintern i skärgården</h2>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '16px 0 6px' }}>Hur kall är skärgården på vintern?</h3>
            <p>Medeltemperaturen i januari är runt −3°C i Stockholms skärgård. Klä dig i lager, havsvindar gör det kallare än termometern visar.</p>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '16px 0 6px' }}>Är det säkert att gå på is i skärgården?</h3>
            <p>Kontrollera alltid isförhållanden lokalt. Innerskärgården fryser ibland, men isen varierar kraftigt. Gå aldrig ut på is utan att ha kontrollerat tjockleken, minst 10 cm för gång.</p>
          </>
        }
        cta={{ label: 'Planera vintertur', href: '/planera' }}
        related={[
          { label: 'Sommar i skärgården', href: '/sommar' },
          { label: 'Höst i skärgården', href: '/host' },
          { label: 'Bastu & bad', href: '/bastu-och-bad' },
          { label: 'Färjor & tider', href: '/farjor' },
        ]}
      />
    </>
  )
}
