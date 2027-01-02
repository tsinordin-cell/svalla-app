import { serializeForScript } from '@/lib/serializeForScript'
import type { Metadata } from 'next'
import SidHuvud from '@/components/SidHuvud'
import { notFound } from 'next/navigation'
import { GUIDES } from '../guides-data'
import RegionGuides, { REGION_META } from './RegionGuides'
import { URL_SLUG_TO_REGION, REGION_URL_SLUG, GUIDER_UTAN_INNEHALL } from '../guides-data'
import GuideVy from '@/components/guide/GuideVy'
import { hamtaUnderlag } from '@/lib/guide/underlag'
import StickyNewsletterBar from '@/components/StickyNewsletterBar'
import { ogSida } from '@/lib/og-standard'
import { metaBeskrivning } from '@/lib/metaBeskrivning'

type Props = {
  params: Promise<{ slug: string }>
}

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
  // Regionsidorna (/guider/stockholm m.fl.) delar denna route — de låg
  // tidigare i guider/[region]/ vilket kolliderade med [slug] och sänkte
  // produktionen i 25 dygn (CLAUDE.md p6). De renderas via RegionGuides.
  return [
    ...Object.values(REGION_URL_SLUG).map(slug => ({ slug })),
    ...GUIDES.map(g => ({ slug: g.slug })),
  ]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params

  // Regionsida? (/guider/stockholm, /guider/gotland …)
  const region = URL_SLUG_TO_REGION[slug]
  if (region) {
    const meta = REGION_META[region]
    return {
      title: meta.title,
      description: metaBeskrivning(meta.description),
      keywords: meta.keywords,
      alternates: { canonical: `https://svalla.se/guider/${slug}` },
      openGraph: {
        images: ogSida(`https://svalla.se/guider/${slug}`),
        title: `${meta.title} | Svalla`,
        description: metaBeskrivning(meta.description),
        url: `https://svalla.se/guider/${slug}`,
        type: 'website',
      },
    }
  }

  const guide = GUIDES.find(g => g.slug === slug)
  // SOFT-404-SKYDD: loading.tsx streamar svaret — 200 flushas före sidkroppen,
  // så bara ett notFound() HÄR (före headers) ger riktig 404-status. 'return {}'
  // var orsaken till att /guider/<okänd> svarade 200 (uppmätt 2026-08-12),
  // inklusive de fyra regionsidorna i sitemapen som tappade sin rendering
  // när guider/[region] togs bort (CLAUDE.md p6/p10).
  if (!guide) notFound()
  return {
    title: guide.title,
    description: metaBeskrivning(guide.excerpt),
    alternates: { canonical: `https://svalla.se/guider/${slug}` },
    // Platshållare utan innehåll indexeras inte (se GUIDER_UTAN_INNEHALL).
    ...(GUIDER_UTAN_INNEHALL.has(slug) ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: `${guide.title} | Svalla`,
      description: metaBeskrivning(guide.excerpt),
      url: `https://svalla.se/guider/${slug}`,
      type: 'article',
      images: [{
        url: `https://svalla.se/guider/${slug}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: guide.title,
      }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${guide.title} | Svalla`,
      description: metaBeskrivning(guide.excerpt),
      images: [`https://svalla.se/guider/${slug}/opengraph-image`],
    },
  }
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params

  // Regionsida — rendera regionsvyn istället för en enskild guide.
  // Regressionskontrollen i CLAUDE.md p10 letar efter 'RegionGuides regionSlug'.
  if (URL_SLUG_TO_REGION[slug]) {
    return <RegionGuides regionSlug={slug} />
  }

  const guide = GUIDES.find(g => g.slug === slug)
  if (!guide) notFound()

  // Källkommentarerna i guide-content.ts strippas i hamtaUnderlag, så att de inte
  // följer med i sidan eller i RSC-payloaden.
  const underlag = hamtaUnderlag(slug)
  if (!underlag) notFound()

  // Schema.org Article — för E-E-A-T + AI Overviews-citation
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `https://svalla.se/guider/${slug}#article`,
    headline: guide.title,
    description: guide.excerpt,
    about: guide.category,
    inLanguage: 'sv-SE',
    timeRequired: guide.readTime,
    url: `https://svalla.se/guider/${slug}`,
    datePublished: '2025-06-01',
    dateModified: '2026-07-14',
    image: {
      '@type': 'ImageObject',
      url: `https://svalla.se/guider/${slug}/opengraph-image`,
      width: 1200,
      height: 630,
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': `https://svalla.se/guider/${slug}` },
    author: { '@type': 'Organization', '@id': 'https://svalla.se/#organization', name: 'Svalla' },
    publisher: { '@id': 'https://svalla.se/#organization' },
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Svalla', item: 'https://svalla.se' },
      { '@type': 'ListItem', position: 2, name: 'Guider', item: 'https://svalla.se/guider' },
      { '@type': 'ListItem', position: 3, name: guide.title, item: `https://svalla.se/guider/${slug}` },
    ],
  }

  return (
    <>
      {/* Nyhetsbrevet dyker upp efter 60 % av sidan */}
      <StickyNewsletterBar />

      {/* JSON-LD: Article + BreadcrumbList. Frågorna får sin egen i FAQSection. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(breadcrumbSchema) }} />

      <SidHuvud />
      <GuideVy u={underlag} />
    </>
  )
}
