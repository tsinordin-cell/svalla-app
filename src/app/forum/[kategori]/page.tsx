import { serializeForScript } from '@/lib/serializeForScript'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCategoryById, getThreadsByCategory } from '@/lib/forum'
import type { Metadata } from 'next'
import Icon from '@/components/Icon'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import type { ThreadWithListing } from './LoppisGrid'
import KategoriInnehall from './KategoriInnehall'
import Hav from '../Hav'
import { Penna } from '../Ikoner'
import { ogSida } from '@/lib/og-standard'
import { arRedaktionellt } from '@/lib/redaktionellt'
import { metaBeskrivning } from '@/lib/metaBeskrivning'

// CACHEBAR (rester efter revisionen, 2026-10-07). Sidan var "ärligt dynamisk"
// sedan 2026-08-02 eftersom den läste searchParams (loppisfiltret) och
// cookies (auth-klienten). Nu läser servern varken det ena eller det andra:
// trådarna hämtas med den cookie-fria klienten (samma publika läspolicy), och
// loppisfiltret ligger i klienten (LoppisGrid.tsx, mönstret från
// ProfileTabs.tsx). Samma intervall som /forum. Uppmätt före: MISS och
// private/no-store på varje besök. Cache-guarden (scripts/guard-cache-regler.mjs)
// vaktar att inget dynamiskt smyger in igen (CLAUDE.md p27).
export const revalidate = 300

/**
 * Utan generateStaticParams hamnar en dynamisk route aldrig i CDN-cachen,
 * även med revalidate satt (CLAUDE.md p18, samma som /forum/[kategori]/[trad]
 * och /upptack/[id]). Kategorierna är kända i koden (STATIC_CATEGORIES); en
 * kategori som bara finns i databasen renderas vid första besöket och cachas
 * sedan (dynamicParams är på som standard).
 */
export function generateStaticParams() {
 return STATIC_CATEGORIES.map(c => ({ kategori: c.id }))
}

interface Props {
 params: Promise<{ kategori: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
 const { kategori } = await params
 const cat = await getCategoryById(kategori, true)
 // SOFT-404-SKYDD: notFound() måste kastas HÄR, inte bara i sidkroppen.
  // loading.tsx gör att svaret streamas — 200-statusen flushas med skalet
  // innan sidkroppen hunnit köra, så ett notFound() där ger 404-INNEHÅLL
  // med STATUS 200 (soft 404, uppmätt live 2026-08-12 på samtliga rutter
  // med loading.tsx). generateMetadata körs före headers och är därför
  // enda stället som kan sätta riktig 404-status.
 if (!cat) notFound()
 const canonicalUrl = `https://svalla.se/forum/${kategori}`
 return {
  title: { absolute: `${cat.name} | Svalla Forum` },
  description: metaBeskrivning(cat.description ?? undefined),
  alternates: { canonical: canonicalUrl },
  openGraph: {
   images: ogSida(canonicalUrl),
   title: `${cat.name} | Svalla Forum`,
   description: metaBeskrivning(cat.description ?? undefined),
   url: canonicalUrl,
   type: 'website',
  },
 }
}

export default async function ForumKategoriPage({ params }: Props) {
 const { kategori } = await params
 const [cat, threads] = await Promise.all([
 getCategoryById(kategori, true),
 getThreadsByCategory(kategori, 0, true),
 ])

 if (!cat) notFound()

 // Loppis: boost räknas här, vid sidans generering, så att
 // klientkomponenten aldrig behöver klockan (se LoppisGrid.tsx).
 const nu = Date.now()
 const annonser: ThreadWithListing[] = cat.id === 'loppis'
 ? threads.map(t => ({
 id: t.id, title: t.title, body: t.body, created_at: t.created_at,
 boostad: typeof t.listing_data?.boosted_until === 'string' && new Date(t.listing_data.boosted_until).getTime() > nu,
 listing_data: t.listing_data ?? null,
 svar: t.reply_count,
 startinlagg: arRedaktionellt(t.user_id),
 author: t.author ?? null,
 }))
 : []

 const jsonLd = {
 '@context': 'https://schema.org',
 '@type': 'DiscussionForum',
 name: `${cat.name} | Svalla Forum`,
 url: `https://svalla.se/forum/${cat.id}`,
 description: cat.description ?? undefined,
 inLanguage: 'sv',
 numberOfItems: threads.length,
 }

 const loppis = cat.id === 'loppis'
 return (
  <div className="fo-sida">
   <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(jsonLd) }} />
   <Hav
    till={{ href: '/forum', namn: 'Forum' }}
    knappar={loppis
     ? <Link href="/forum/loppis/ny-annons" className="fo-ny press-feedback"><Icon name="image" size={18} stroke={2} />Lägg upp annons</Link>
     : <Link href={`/forum/ny-trad?kategori=${cat.id}`} className="fo-ny press-feedback"><Penna />Ställ en fråga</Link>}
   >
    <div className="fo-hav-kat">
     <span className="fo-rad-ikon" aria-hidden><Icon name={cat.iconName} size={32} malad /></span>
     <div>
      <h1 className="fo-hav-titel">{cat.name}</h1>
      {cat.description && <p className="fo-hav-om">{cat.description}</p>}
     </div>
    </div>
   </Hav>
   <div className="fo-sidan">
    <KategoriInnehall kategori={cat} tradar={threads} annonser={annonser} />
   </div>
  </div>
 )
}
