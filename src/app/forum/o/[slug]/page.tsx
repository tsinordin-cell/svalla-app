import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getThreadsByIsland } from '@/lib/forum'
import { getIsland } from '@/app/o/island-data'
import type { Metadata } from 'next'
import { ogO } from '@/lib/og-standard'
import Hav from '../../Hav'
import { Penna } from '../../Ikoner'
import OForum from './OForum'

export const revalidate = 60

type Props = { params: Promise<{ slug: string }> }

// SOFT-404, DEL 2 (2026-08-12). notFound() i generateMetadata (PR #117)
// räckte inte: Vercel serverar ett byggtids-fallbackskal för ISR-rutter
// med loading.tsx (x-nextjs-prerender: 1) — 200-statusen är satt INNAN
// någon kod körs, och vår notFound() landar bara som en error-digest i
// streamen (NEXT_HTTP_ERROR_FALLBACK;404 i body, status ändå 200).
// Den här routens hela slug-mängd är känd vid bygget (data ligger i
// repot), så dynamicParams=false är semantiskt rätt: okänd slug 404:ar
// i routern, före skalet. Gäller INTE db-backade rutter (upptack, tur,
// u) — nya rader där måste kunna renderas utan ny deploy.
export const dynamicParams = false

export async function generateStaticParams() {
  const { ALL_ISLANDS } = await import('@/app/o/island-data')
  return ALL_ISLANDS.map(i => ({ slug: i.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const island = getIsland(slug)
  // SOFT-404-SKYDD: notFound() måste kastas HÄR, inte bara i sidkroppen.
  // loading.tsx gör att svaret streamas — 200-statusen flushas med skalet
  // innan sidkroppen hunnit köra, så ett notFound() där ger 404-INNEHÅLL
  // med STATUS 200 (soft 404, uppmätt live 2026-08-12 på samtliga rutter
  // med loading.tsx). generateMetadata körs före headers och är därför
  // enda stället som kan sätta riktig 404-status.
  if (!island) notFound()
  const canonicalUrl = `https://svalla.se/forum/o/${slug}`
  const description = `Frågor, svar och tips om ${island.name}. Fråga om hamnen, resan dit eller vad som finns att göra, eller svara den som undrar.`
  return {
    title: `Forum om ${island.name}`,
    description,
    // Andra gången auto-verktyget stryker denna (första: 07-24). Sätt
    // aldrig tillbaka utan att kontrollera hela filen — se CLAUDE.md punkt 1.
    alternates: { canonical: canonicalUrl },
    openGraph: {
      images: ogO(island.slug),
      title: `Forum om ${island.name} | Svalla`,
      description,
      url: canonicalUrl,
      type: 'website',
    },
  }
}

export default async function IslandForumPage({ params }: Props) {
  const { slug } = await params
  const island = getIsland(slug)
  if (!island) notFound()

  // publik=true: sidan läser bara publika trådar och använder ingen auth.
  // Default-klienten drar cookies() vilket gjorde routen dynamisk — då var
  // revalidate=60 verkningslös OCH dynamicParams=false kringgicks, så okända
  // öar svarade 200 trots #118 (uppmätt live). Samma mönster som /o/[slug]
  // (CLAUDE.md p26).
  // Databasfel kastas, så att den cachade sidan står kvar. Vid bygget finns ingen: då får ett enda
  // tillfälligt fel bland 800 öar inte fälla hela bygget, och sidan hämtas om inom en minut.
  const threads = await getThreadsByIsland(slug, 0, true).catch(fel => {
    if (process.env.NEXT_PHASE === 'phase-production-build') return []
    throw fel
  })

  return (
    <div className="fo-sida">
      <Hav
        till={{ href: '/forum', namn: 'Forum' }}
        knappar={<Link href={`/forum/ny-trad?island=${slug}`} className="fo-ny press-feedback"><Penna />Ställ en fråga</Link>}
      >
        <h1 className="fo-hav-titel">Forum om {island.name}</h1>
        <p className="fo-hav-om">Frågor, svar och tips från andra</p>
      </Hav>
      <div className="fo-sidan">
        <OForum o={{ slug, namn: island.name }} tradar={threads} />
      </div>
    </div>
  )
}
