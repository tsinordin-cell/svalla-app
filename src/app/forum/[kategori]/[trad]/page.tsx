import { serializeForScript } from '@/lib/serializeForScript'
import { notFound } from 'next/navigation'
import { forbyggUrval } from '@/lib/forbygge'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/supabase-admin'
import { ForumViewerProvider } from './ForumViewer'
import ForumPostList from './ForumPostList'
import TradHav from './TradHav'
import TradFraga from './TradFraga'
import TradInbjudan from './TradInbjudan'
import LasVidare from './LasVidare'
import NyPublicerad from './NyPublicerad'
import { arRedaktionellt } from '@/lib/redaktionellt'
import ViewerGate from '@/components/ViewerGate'
import { getThreadById, getPostsByThread, getCategoryById, formatForumDate } from '@/lib/forum'
import ForumReplyForm from './ForumReplyForm'
import ForumPostActions from './ForumPostActions'
import ForumSubscribeButton from './ForumSubscribeButton'
import ForumShareButton from './ForumShareButton'
import LoppisSaveButton from '@/components/LoppisSaveButton'
import ForumQuoteButton from './ForumQuoteButton'
import ForumRealtimeListener from './ForumRealtimeListener'
import SeddMarkor from './SeddMarkor'
import { flodePa } from '@/lib/mailfloden'
import { hamtaIndex, lasVidare } from '@/lib/forumIndex'
import { oarForTrad } from '@/lib/forumO'
import { listtext } from '@/lib/forum-utils'
import Icon from '@/components/Icon'
import LoppisListingCard from '@/components/LoppisListingCard'
import LoppisSimilarAds from '@/components/LoppisSimilarAds'
import { arTomd, tradrubrik } from '@/lib/forumBorttagen'
import type { Metadata } from 'next'

/**
 * revalidate = 30 deklarerades för länge sedan men var verkningslös tills
 * 2026-08-02: auth.getUser() (cookies) och searchParams (?sort=) tvingade
 * dynamisk rendering. Nu är båda flyttade till klienten och ISR gäller på
 * riktigt. 30 s är medvetet kort — nya svar ska synas snabbt.
 * Kontroll: cache-control ska vara public och andra anropet HIT — mät live,
 * lita inte på byggsymbolen (CLAUDE.md p27).
 */
export const revalidate = 30

/**
 * Utan generateStaticParams hamnar en dynamisk route ALDRIG i CDN-cachen,
 * även med revalidate satt — verifierat empiriskt en gång till här:
 * första deployen utan den svarade private/no-store trots att all auth och
 * searchParams var borta. Samma lärdom som /upptack/[id] (CLAUDE.md p18,
 * "det avgörande steget"). Förgenererar de senast aktiva trådarna; resten
 * renderas on-demand vid första besöket och cachas därefter
 * (dynamicParams är på som standard).
 */
export async function generateStaticParams() {
  try {
    const supabase = createPublicSupabaseClient()
    const { data } = await supabase
      .from('forum_threads')
      .select('id, category_id')
      .eq('in_spam_queue', false)
      .order('last_reply_at', { ascending: false })
      .limit(300)
    // Förhandsvisningar förbygger bara ett fåtal, se lib/forbygge.ts.
    return forbyggUrval((data ?? []).map((t: { id: string; category_id: string }) => ({
      kategori: t.category_id,
      trad: t.id,
    })))
  } catch {
    // Hellre on-demand-rendering än ett trasigt bygge (lokal maskin utan env).
    return []
  }
}

interface Props {
  params: Promise<{ kategori: string; trad: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { trad, kategori } = await params
  const thread = await getThreadById(trad, true)
  // SOFT-404-SKYDD: notFound() måste kastas HÄR, inte bara i sidkroppen.
  // loading.tsx gör att svaret streamas — 200-statusen flushas med skalet
  // innan sidkroppen hunnit köra, så ett notFound() där ger 404-INNEHÅLL
  // med STATUS 200 (soft 404, uppmätt live 2026-08-12 på samtliga rutter
  // med loading.tsx). generateMetadata körs före headers och är därför
  // enda stället som kan sätta riktig 404-status.
  if (!thread) notFound()

  // Loppis-annons → optimerade SEO-tags för Google-indexering.
  // Title: "Modell från ÅR — Pris kr i Plats" (long-tail keywords).
  // Description: pris + skick + plats + första bodyn.
  // Canonical + OG hero-bild + Product JSON-LD (renderas separat).
  const ld = thread.listing_data
  const canonicalUrl = `https://svalla.se/forum/${kategori}/${trad}`
  // Tömd tråd: svaren går att läsa för den som har länken, men sidan ska inte ligga i Google.
  if (arTomd(thread)) {
    return {
      title: tradrubrik(thread),
      alternates: { canonical: canonicalUrl },
      robots: { index: false, follow: true },
    }
  }
  if (kategori === 'loppis' && ld) {
    const priceStr = typeof ld.price === 'number' && Number.isFinite(ld.price)
      ? `${new Intl.NumberFormat('sv-SE').format(ld.price)} kr`
      : 'Pris på förfrågan'

    // Long-tail title: trådens egen titel innehåller redan modell+år oftast,
    // vi kompletterar med "— Pris i Plats | Svalla Loppis"
    const titleParts = [thread.title]
    if (ld.location && !thread.title.toLowerCase().includes(ld.location.toLowerCase())) {
      titleParts.push(`${priceStr} i ${ld.location}`)
    } else {
      titleParts.push(priceStr)
    }
    const title = `${titleParts.join(': ')} | Svalla Loppis`

    // SEO-description med relevanta sök-termer
    const descParts: string[] = [`Säljes på Svalla Loppis: ${priceStr}`]
    if (ld.location) descParts.push(ld.location)
    if (ld.condition) descParts.push(`skick ${ld.condition.toLowerCase()}`)
    if (ld.category) descParts.push(ld.category)
    descParts.push(thread.body.replace(/\*\*/g, '').replace(/\n+/g, ' ').slice(0, 100))
    const description = descParts.join(' · ').slice(0, 200)

    // Sökord-keywords (Google ignorerar dem mest, men strukturerar OG)
    const keywords: string[] = ['svalla loppis', 'köp sälj båt']
    if (ld.location) keywords.push(`båt till salu ${ld.location.toLowerCase()}`)
    const modelSpec = ld.specs?.find(s => s.label.toLowerCase() === 'modell')?.value
    const yearSpec = ld.specs?.find(s => s.label.toLowerCase().includes('årsmodell'))?.value
    if (modelSpec) keywords.push(`${modelSpec} till salu`)
    if (modelSpec && yearSpec) keywords.push(`${modelSpec} ${yearSpec}`)
    if (ld.category) keywords.push(`${ld.category.toLowerCase()} svalla`)

    return {
      title: { absolute: title },
      description,
      keywords,
      alternates: { canonical: canonicalUrl },
      openGraph: {
        title, description,
        siteName: 'Svalla',
        type: 'article',
        url: canonicalUrl,
        // Samma mall som alla delade länkar (2026-11-19): annonsens bild, titel och pris.
        images: [{ url: `/api/og/forum/${trad}`, width: 1200, height: 630, alt: thread.title }],
      },
      twitter: {
        card: 'summary_large_image',
        title, description,
        images: [`/api/og/forum/${trad}`],
      },
    }
  }

  const description = listtext(thread.body).slice(0, 160)
  const ogImage = `/api/og/forum/${trad}`
  return {
    title: { absolute: `${thread.title} | Svalla Forum` },
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${thread.title} | Svalla Forum`,
      description,
      url: canonicalUrl,
      images: [{ url: ogImage, width: 1200, height: 630, alt: thread.title }],
      type: 'article',
    },
    twitter: { card: 'summary_large_image', title: `${thread.title} | Svalla Forum`, description, images: [ogImage] },
  }
}

export default async function ForumTradPage({ params }: Props) {
  const { kategori, trad } = await params
  // Ingen auth och inga searchParams på servern (2026-08-02): båda tvingar
  // dynamisk rendering och satte revalidate = 30 ur spel — varje forumtråd
  // renderades om för varje besökare (619–683 ms MISS, uppmätt). Vem som
  // tittar hämtas i klienten av ForumViewerProvider (EN batchfråga för hela
  // trådens likes/bevakning/sparning), och ?sort= sköts av ForumPostList
  // som ordnar om lokalt. Se ForumViewer.tsx och ForumPostList.tsx.
  const supabase = createPublicSupabaseClient()

  const thread = await getThreadById(trad, true)
  const cat = await getCategoryById(kategori, true)
  if (!thread || !cat) notFound()

  // Servern renderar alltid äldst-först — samma HTML för alla.
  const [posts, saveCountRow, index] = await Promise.all([
    getPostsByThread(trad, null, { sort: 'aldst', bestPostId: thread.best_post_id ?? null }, true),
    // Ägarstatistiken (antal som sparat annonsen) är en opersonlig aggregat.
    // Den hämtas med admin-klienten eftersom loppis_saves-rader inte är
    // anon-läsbara, och gate:as i klienten (LoppisListingCard visar den bara
    // för ägaren). Ingen cookie-läsning — sidan förblir cachebar.
    kategori === 'loppis'
      ? getAdminClient().from('loppis_saves').select('user_id', { count: 'exact', head: true }).eq('thread_id', trad)
      : Promise.resolve({ count: null }),
    // Fel här får inte ta bort själva diskussionen: då visas den utan Läs vidare
    kategori === 'loppis' ? Promise.resolve([]) : hamtaIndex(supabase).catch(() => []),
  ])
  const oar = oarForTrad(thread)
  const nara = lasVidare(index, thread)
  const vart = arRedaktionellt(thread.user_id)
  const saveCount = (saveCountRow as { count: number | null }).count ?? 0
  const tomd = arTomd(thread)
  const stangd = thread.is_locked || tomd
  const viewCount = thread.view_count ?? 0

  // Loppis-extras: säljarens trovärdighet (medlem-sedan + trip-count) + liknande annonser
  type SellerMeta = { memberSince: string | null; tripCount: number }
  type SimilarAd = { id: string; title: string; image: string | null; price: number | null; location: string | null; status: string }
  let sellerMeta: SellerMeta | null = null
  let similarAds: SimilarAd[] = []
  if (kategori === 'loppis' && thread.listing_data) {
    const ld = thread.listing_data
    const [{ data: sellerRow }, { count: tripCount }, { data: similar }] = await Promise.all([
      supabase.from('users').select('created_at').eq('id', thread.user_id).maybeSingle(),
      supabase.from('trips').select('id', { count: 'exact', head: true }).eq('user_id', thread.user_id).is('deleted_at', null),
      supabase
        .from('forum_threads')
        .select('id, title, listing_data, last_reply_at')
        .eq('category_id', 'loppis')
        .eq('in_spam_queue', false)
        .neq('id', trad)
        .order('last_reply_at', { ascending: false })
        .limit(40),
    ])
    sellerMeta = {
      memberSince: (sellerRow?.created_at as string | undefined) ?? null,
      tripCount: tripCount ?? 0,
    }
    // Filtrera till samma kategori om den finns, annars ta senaste 4 — sortera på pris-närhet om vi har pris
    const sameCat = ((similar ?? []) as Array<{ id: string; title: string; listing_data: typeof ld; last_reply_at: string }>)
      .filter(t => !!t.listing_data)
      .filter(t => !ld.category || t.listing_data?.category === ld.category)
      .filter(t => (t.listing_data?.status ?? 'aktiv') !== 'sald')
    if (typeof ld.price === 'number') {
      sameCat.sort((a, b) => {
        const pa = typeof a.listing_data?.price === 'number' ? Math.abs(a.listing_data.price - ld.price!) : Infinity
        const pb = typeof b.listing_data?.price === 'number' ? Math.abs(b.listing_data.price - ld.price!) : Infinity
        return pa - pb
      })
    }
    similarAds = sameCat.slice(0, 4).map(t => ({
      id: t.id,
      title: t.title,
      image: t.listing_data?.images?.[0] ?? null,
      price: typeof t.listing_data?.price === 'number' ? t.listing_data.price : null,
      location: t.listing_data?.location ?? null,
      status: t.listing_data?.status ?? 'aktiv',
    }))
  }

  const adress = `https://svalla.se/forum/${kategori}/${trad}`
  const skribent = (user_id: string, namn: string | null | undefined) => arRedaktionellt(user_id)
    ? { '@type': 'Organization', name: 'Svalla', url: 'https://svalla.se' }
    : namn ? { '@type': 'Person', name: namn, url: `https://svalla.se/u/${encodeURIComponent(namn)}` } : undefined
  // Google vill ha DiscussionForumPosting bara på det användare har skrivit, inte på sajtens egna texter
  // (Search Central, Discussion forum, läst 2026-12-25). Våra egna frågor och svar är därför en artikel av Svalla.
  const jsonLd: Record<string, unknown> = vart
    ? {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: thread.title,
        description: listtext(thread.body).slice(0, 300),
        datePublished: thread.created_at,
        dateModified: posts.reduce((senast, p) => p.created_at > senast ? p.created_at : senast, thread.created_at),
        url: adress,
        inLanguage: 'sv',
        author: skribent(thread.user_id, null),
        publisher: skribent(thread.user_id, null),
      }
    : {
        '@context': 'https://schema.org',
        '@type': 'DiscussionForumPosting',
        headline: thread.title,
        text: thread.body.slice(0, 500),
        datePublished: thread.created_at,
        url: adress,
        inLanguage: 'sv',
        author: skribent(thread.user_id, thread.author?.username),
        interactionStatistic: {
          '@type': 'InteractionCounter',
          interactionType: 'https://schema.org/ReplyAction',
          userInteractionCount: posts.length,
        },
        comment: posts.slice(0, 20).map(p => ({
          '@type': 'Comment',
          text: p.body.slice(0, 500),
          datePublished: p.created_at,
          url: `${adress}#post-${p.id}`,
          author: skribent(p.user_id, p.author?.username),
        })),
        isPartOf: {
          '@type': 'DiscussionForum',
          name: `${cat.name} | Svalla Forum`,
          url: `https://svalla.se/forum/${kategori}`,
        },
      }

  // Loppis-annonser får dessutom Product-schema → indexeras som varor
  // av Google Shopping/Search, dyker upp i rich-result-cards med pris.
  let productJsonLd: Record<string, unknown> | null = null
  if (kategori === 'loppis' && thread.listing_data) {
    const ld = thread.listing_data
    const availabilityMap = {
      aktiv:      'https://schema.org/InStock',
      reserverad: 'https://schema.org/LimitedAvailability',
      sald:       'https://schema.org/SoldOut',
    } as const
    const status = (ld.status ?? 'aktiv') as keyof typeof availabilityMap
    productJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: thread.title,
      description: thread.body.replace(/\*\*/g, '').slice(0, 300),
      sku: thread.id,
      url: `https://svalla.se/forum/${kategori}/${trad}`,
      image: Array.isArray(ld.images) && ld.images.length > 0 ? ld.images : undefined,
      category: ld.category ?? 'Båt',
      brand: ld.specs?.find(s => s.label.toLowerCase() === 'modell')?.value ?? undefined,
      offers: typeof ld.price === 'number' ? {
        '@type': 'Offer',
        price: ld.price,
        priceCurrency: ld.currency ?? 'SEK',
        availability: availabilityMap[status],
        itemCondition: ld.condition === 'Nyskick'
          ? 'https://schema.org/NewCondition'
          : 'https://schema.org/UsedCondition',
        seller: thread.author?.username ? {
          '@type': 'Person',
          name: thread.author.username,
          url: `https://svalla.se/u/${thread.author.username}`,
        } : undefined,
        availableAtOrFrom: ld.location ? {
          '@type': 'Place',
          name: ld.location,
        } : undefined,
        url: `https://svalla.se/forum/${kategori}/${trad}`,
      } : undefined,
    }
  }

  // Vi har svarat med källor. Det vi saknar är den som själv har varit där.
  const svarsingress = vart && posts.length > 0 ? 'Har du varit där eller gjort det själv? Berätta hur det var, det hjälper nästa person.' : undefined

  return (
    <ForumViewerProvider
      threadId={trad}
      threadOwnerId={thread.user_id}
      postIds={posts.map(p => p.id)}
      isLoppis={kategori === 'loppis'}
    >
    {flodePa('forum_svar') && <SeddMarkor threadId={trad} />}
    <div className="fo-sida">
      {!tomd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(jsonLd) }} />
      )}
      {productJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(productJsonLd) }} />
      )}

      <TradHav
        kategori={cat}
        titel={tradrubrik(thread)}
        lost={!!thread.is_solved}
        vem={tomd ? null : {
          namn: thread.author?.username ?? null,
          bild: thread.author?.avatar ?? null,
          startinlagg: arRedaktionellt(thread.user_id),
        }}
        datum={formatForumDate(thread.created_at)}
        oar={tomd ? [] : oar}
        knappar={!tomd && (
          <>
            {kategori === 'loppis' && <LoppisSaveButton threadId={trad} />}
            <ForumShareButton
              url={`https://svalla.se/forum/${kategori}/${trad}`}
              title={kategori === 'loppis' && thread.listing_data
                ? `Säljes: ${thread.title}`
                : thread.title}
              text={kategori === 'loppis' && thread.listing_data?.price
                ? `${new Intl.NumberFormat('sv-SE').format(thread.listing_data.price)} kr · ${thread.listing_data.location ?? 'Sverige'}`
                : `${cat.name} på Svalla`}
            />
            <ForumSubscribeButton threadId={trad} />
          </>
        )}
      />

      <div className="fo-trad">
        <NyPublicerad url={adress} titel={thread.title} />

        {/* ── OP-kort: Loppis-annons eller vanlig forum-tråd ── */}
        {kategori === 'loppis' && thread.listing_data ? (
          <>
            <div className="fo-hela-bredden">
            <LoppisListingCard
              threadId={thread.id}
              title={thread.title}
              body={thread.body}
              createdAt={thread.created_at}
              listing={thread.listing_data}
              author={thread.author ? {
                id: thread.user_id,
                username: thread.author.username,
                avatar: thread.author.avatar,
              } : null}
              ownerStats={{
                viewCount,
                saveCount,
                replyCount: posts.length,
              }}
              sellerTrust={sellerMeta ?? undefined}
            />
            </div>
            {similarAds.length > 0 && <LoppisSimilarAds ads={similarAds} />}
            {/* Ägar-actions för annonsen (redigera/radera) */}
            <div className="fo-atgarder">
              <ForumQuoteButton username={thread.author?.username ?? 'Okänd'} body={thread.body} />
              <ForumPostActions
                postId={thread.id}
                threadId={thread.id}
                authorId={thread.user_id}
                authorName={thread.author?.username}
                utanAnmal
                initialBody={thread.body}
                initialTitle={thread.title}
                isThread
                categoryId={kategori}
              />
            </div>
          </>
        ) : tomd ? (
          <p className="fo-ruta">
            {kategori === 'loppis' ? 'Annonsen' : 'Tråden'} är borttagen.{posts.length > 0 && ' Svaren finns kvar.'}
          </p>
        ) : (
          <TradFraga body={thread.body}>
            {!stangd && <a href="#svara" className="fo-knapp">Svara</a>}
            {!stangd && <ForumQuoteButton username={thread.author?.username ?? 'Okänd'} body={thread.body} />}
            <ForumPostActions
              postId={thread.id}
              threadId={thread.id}
              authorId={thread.user_id}
              authorName={thread.author?.username}
              initialBody={thread.body}
              initialTitle={thread.title}
              isThread
              categoryId={kategori}
            />
          </TradFraga>
        )}

        {/* ── Svar — klientlista med lokal sortering, se ForumPostList.tsx ── */}
        <ForumPostList
          posts={posts.map(p => ({
            id: p.id,
            user_id: p.user_id,
            body: p.body,
            created_at: p.created_at,
            like_count: p.like_count ?? 0,
            author: p.author ?? null,
          }))}
          threadId={trad}
          bestPostId={thread.best_post_id ?? null}
          stangd={stangd}
        />

        {posts.length === 0 && !stangd && kategori !== 'loppis' && (
          <div className="fo-tomt">
            <h2>Ingen har svarat än</h2>
            <p>Vet du svaret, eller har du varit med om något liknande? Några rader räcker långt.</p>
          </div>
        )}

        {/* ── Svarsformulär / låst / inte inloggad ── */}
        {stangd ? (
          <p className="fo-ruta">
            <Icon name="lock" size={17} stroke={1.9} />
            Den här tråden är låst för nya svar.
          </p>
        ) : (
          /* Vem som tittar avgörs i klienten (ViewerGate) så att HTML:en är
             densamma för alla. Inloggningen respektive svarsformuläret dyker
             upp när svaret kommit. Formuläret är rent klient-UI ändå. */
          <div id="svara">
            <ViewerGate
              utloggad={kategori === 'loppis' ? <TradInbjudan kategori={kategori} trad={thread.id} /> : <ForumReplyForm threadId={thread.id} categoryId={kategori} utloggad ingress={svarsingress} />}
              inloggad={<ForumReplyForm threadId={thread.id} categoryId={kategori} ingress={svarsingress} />}
            />
          </div>
        )}

        {!tomd && kategori !== 'loppis' && <LasVidare tradar={nara} oar={oar} kategori={cat} />}
      </div>

      {/* Realtime: lyssnar på nya posts och visar pill om någon annan postar */}
      <ForumRealtimeListener threadId={thread.id} initialCount={posts.length} />
    </div>
    </ForumViewerProvider>
  )
}
