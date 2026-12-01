/**
 * Generisk SEO-sida för (region, kategori) — t.ex. /goteborg/krogar.
 * Server-renderad så Google indexerar full innehåll.
 */
import { serializeForScript } from '@/lib/serializeForScript'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import Icon from '@/components/Icon'

// koder: alla archipelago_region-koder som hör till regionen. Tidigare matchades
// bara en exakt kod, så t.ex. 'bohuslan_nord' föll bort från /bohuslan/* (mätt
// 2026-09-23). Samma kodgruppering som Upptäck-flikarna (src/lib/upptackRegion.ts).
// hubb: regionsidan som brödsmulan pekar på, när den inte ligger på /<sokvag> (Göteborg 2026-12-01).
type RegionInfo = { label: string; description: string; koder: string[]; sokvag?: string; hubb?: string }
export const REGIONS = {
  goteborg: {
    label: 'Göteborgs skärgård',
    description: 'Göteborgs södra och norra skärgård: Brännö, Donsö, Vrångö, Styrsö, Hönö, Öckerö och Källö-Knippla.',
    koder: ['goteborg'],
    // /goteborg skickas vidare till regionsidan /goteborg-skargard (2026-12-01).
    hubb: 'goteborg-skargard',
  },
  bohuslan: {
    label: 'Bohuslän',
    description: 'Från Marstrand i söder till Strömstad i norr: Käringön, Smögen, Fjällbacka, Grebbestad och Kosteröarna.',
    koder: ['bohuslan', 'bohuslan_nord'],
  },
  aland: {
    label: 'Åland',
    description: 'Mariehamn, Eckerö, Kökar, Föglö, Brändö och de yttre öarna. Den åländska skärgården samlad.',
    koder: ['aland'],
  },
  oland: {
    label: 'Öland',
    description: 'Borgholm, Mörbylånga, Färjestaden, Byxelkrok, Sandvik och Löttorp, hela Öland norr till söder.',
    koder: ['oland'],
  },
  gotland: {
    label: 'Gotland',
    description: 'Visby med medeltida ringmur, Fårö med Bergmans landskap, Slite, Burgsvik och Karlsöarna.',
    koder: ['gotland'],
  },
  hogakusten: {
    label: 'Höga Kusten',
    // KÄLLA: sverigesnationalparker.se — Skuleskogens nationalpark bildad 1984 (läst 2026-09-14)
    description: 'Härnösand, Ulvön, Kramfors, Höga Kusten-leden och Skuleskogens nationalpark, Norrlands dramatiska klippkust.',
    koder: ['hogakusten'],
    // Nyckeln (och koden i databasen) är hogakusten, men sidorna ligger på
    // /hoga-kusten — /hogakusten omdirigeras med 308.
    sokvag: 'hoga-kusten',
  },
  halland: {
    label: 'Halland',
    description: 'Tylösand, Varberg fästning, Falkenberg, Båstad och Laholmsbukten, Hallands långa sandstrand och fästningsstad.',
    koder: ['halland'],
  },
} satisfies Record<string, RegionInfo>

// types: alla platstyper som hör till kategorin. "Gästhamnar och marinor" tog
// tidigare bara med typen harbor, så marinor (typ marina) saknades, och
// sjömackar med typen fuel_station saknades på sjömackssidorna.
// Texterna lovar inget sajten inte kan hålla: inga "bästa", inga "verifierade
// öppettider", inga "testade av båtfolk" (ingen sådan testning finns).
/**
 * Preposition före regionnamnet: öar tar "på" (på Gotland, på Öland, på Åland),
 * resten "i" (i Bohuslän, i Halland, i Göteborgs skärgård). Revision 2026-10-02:
 * rubrikerna sa tidigare "i Åland/Öland/Gotland".
 */
export function iPa(region: string): string {
  return ['Åland', 'Öland', 'Gotland'].includes(region) ? 'på' : 'i'
}

// metaTitle har inget "Svalla" — root-layoutens template lägger på "– Svalla"
// (titelregeln i CLAUDE.md). Sidorna lägger själva till varumärket i openGraph.
export const CATEGORIES: Record<string, { label: string; types: string[]; intro: string; metaTitle: (region: string) => string; metaDesc: (region: string) => string }> = {
  krogar: {
    label: 'Krogar och restauranger',
    types: ['restaurant'],
    intro: 'Krogar och restauranger längs kusten. Betygen kommer från Google.',
    metaTitle: r => `Krogar & restauranger ${iPa(r)} ${r}`,
    metaDesc: r => `Krogar och restauranger ${iPa(r)} ${r} samlade på en karta, med kontaktuppgifter och länkar till verksamheterna.`,
  },
  gasthamnar: {
    label: 'Gästhamnar och marinor',
    types: ['harbor', 'marina'],
    intro: 'Gästhamnar och marinor med position och kontaktuppgifter. Betygen kommer från Google.',
    metaTitle: r => `Gästhamnar & marinor ${iPa(r)} ${r}`,
    metaDesc: r => `Gästhamnar och marinor ${iPa(r)} ${r} med position, telefon och hemsida.`,
  },
  sjomackar: {
    label: 'Sjömackar och drivmedel',
    types: ['fuel', 'fuel_station'],
    intro: 'Var du kan tanka båten i området. Kontrollera öppettider och drivmedel hos macken innan du lägger till.',
    metaTitle: r => `Sjömackar ${iPa(r)} ${r}`,
    metaDesc: r => `Sjömackar och bränslestationer för båt ${iPa(r)} ${r}, med position och kontaktuppgifter.`,
  },
  bastu: {
    label: 'Bastu och kallbadhus',
    types: ['sauna'],
    intro: 'Bastur, badhus och kallbadhus i området. Vissa drivs av föreningar och är bara öppna för medlemmar. Det står i så fall på platsens sida.',
    metaTitle: r => `Bastu & kallbadhus ${iPa(r)} ${r}`,
    metaDesc: r => `Bastur och kallbadhus ${iPa(r)} ${r} med position och kontaktuppgifter.`,
  },
}

interface Place {
  id: string
  name: string
  slug: string | null
  latitude: number
  longitude: number
  island: string | null
  google_rating: number | null
  google_ratings_total: number | null
  formatted_address: string | null
  image_url: string | null
  endast_medlemmar: boolean | null
}

// cache(): generateMetadata (noindex för tom kategori) och sidan delar samma hämtning.
export const getPlacesForRegionCategory = cache(async (regionKey: string, categoryKey: string): Promise<Place[]> => {
  const region = REGIONS[regionKey as keyof typeof REGIONS]
  const cat = CATEGORIES[categoryKey]
  if (!region || !cat) return []
  // Cookie-fri klient (revision 2026-10-02). cookies() gjorde /goteborg och
  // alla /{region}/[kategori] dynamiska: MISS båda varven, private/no-store
  // (uppmätt 2026-10-02: /goteborg/krogar 0,47/0,60 s, /bohuslan/krogar
  // 0,65/0,61 s). restaurants har samma läspolicy för alla roller
  // (hidden_at IS NULL), så resultatet är detsamma för in- och utloggade.
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('restaurants')
    .select('id, name, slug, latitude, longitude, island, google_rating, google_ratings_total, formatted_address, image_url, endast_medlemmar')
    .in('archipelago_region', region.koder)
    .in('type', cat.types)
    .order('google_rating', { ascending: false, nullsFirst: false })
    .order('google_ratings_total', { ascending: false, nullsFirst: false })
    .limit(200)
    // Avbryt efter 10 s (revision 2026-10-02), som i lib/articles.ts. Utan
    // gräns fastnade bygget i 60 s per sida när databasen inte svarade.
    .abortSignal(AbortSignal.timeout(10_000))
  // Kasta vid frågefel i stället för att returnera [] (revision 2026-10-02).
  // Med ISR cachades ett tyst [] som tom sida med noindex i upp till en timme,
  // och ett bygge med databasen nere gick igenom med 28 tomma noindex-sidor
  // (granskningen 2026-10-02, låtsasdatabas som svarar 500). Ett kast gör att
  // Next behåller den gamla sidan vid förnyelse och att bygget avbryts.
  if (error) throw new Error(`restaurants: ${error.message}`)
  return (data ?? []) as Place[]
})

export default async function RegionCategoryPage({
  regionKey,
  categoryKey,
}: { regionKey: string; categoryKey: string }) {
  const region: RegionInfo = REGIONS[regionKey as keyof typeof REGIONS]
  const cat = CATEGORIES[categoryKey]
  if (!region || !cat) notFound()
  const regionSokvag = region.sokvag ?? regionKey

  const places = await getPlacesForRegionCategory(regionKey, categoryKey)

  // JSON-LD ItemList för Google rich results
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${cat.label} ${iPa(region.label)} ${region.label}`,
    numberOfItems: places.length,
    itemListElement: places.slice(0, 50).map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `https://svalla.se/upptack/${p.slug || p.id}`,
      name: p.name,
    })),
  }

  // revision 2026-10-09: div i stället för main, root-layouten har redan <main>.
  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 16px 96px' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeForScript(itemListJsonLd) }}
      />

      {/* Breadcrumb */}
      <nav aria-label="Brödsmulor" style={{ fontSize: 14, color: 'var(--txt-muted, #666)', marginBottom: 16 }}>
        <Link href="/" style={{ color: 'inherit' }}>Hem</Link>
        <span style={{ margin: '0 8px' }}>/</span>
        <Link href={`/${region.hubb ?? regionSokvag}`} style={{ color: 'inherit' }}>{region.label}</Link>
        <span style={{ margin: '0 8px' }}>/</span>
        <span style={{ color: 'var(--txt, #111)' }}>{cat.label}</span>
      </nav>

      {/* Header */}
      <header style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 'clamp(28px, 5vw, 44px)', fontWeight: 700, fontFamily: "'Playfair Display', Georgia, serif", margin: 0 }}>
          {cat.label} {iPa(region.label)} {region.label}
        </h1>
        <p style={{ fontSize: 18, lineHeight: 1.6, color: 'var(--txt-muted, #555)', marginTop: 12, maxWidth: 720 }}>
          {cat.intro} {region.description}
        </p>
        <p style={{ fontSize: 14, color: 'var(--txt-muted, #777)', marginTop: 8 }}>
          {places.length} {places.length === 1 ? 'plats' : 'platser'} hittade.
        </p>
      </header>

      {/* Lista */}
      {places.length === 0 ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--txt-muted, #888)' }}>
          Vi har inga platser registrerade i denna kategori ännu.
        </div>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
          {places.map(p => (
            <li key={p.id} style={{ background: 'var(--white, #fff)', border: '1px solid var(--border, rgba(0,0,0,0.08))', borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <Link href={`/upptack/${p.slug || p.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                {p.image_url && (
                  <div style={{ position: 'relative', width: '100%', aspectRatio: '3/2', background: '#eee' }}>
                    <Image
                      src={p.image_url}
                      alt={p.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 320px"
                      style={{ objectFit: 'cover' }}
                    />
                  </div>
                )}
                <div style={{ padding: 16, flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, lineHeight: 1.3 }}>{p.name}</h2>
                  {p.island && <div style={{ fontSize: 13, color: 'var(--txt-muted, #777)' }}>{p.island}</div>}
                  {p.endast_medlemmar && <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--txt-muted, #555)' }}>Endast medlemmar</div>}
                  {p.google_rating != null && (
                    <div style={{ fontSize: 14, color: 'var(--txt-muted, #555)', marginTop: 4 }}>
                      <Icon name="star" size={13} stroke={1.5} style={{ display: 'inline-block', fill: 'currentColor', verticalAlign: '-1px' }} /> {p.google_rating.toFixed(1).replace('.', ',')} på Google {p.google_ratings_total != null && <span style={{ opacity: 0.7 }}>({p.google_ratings_total} recensioner)</span>}
                    </div>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* Cross-link till andra kategorier i samma region */}
      <section style={{ marginTop: 48, padding: 24, background: 'var(--bg-soft, rgba(0,0,0,0.03))', borderRadius: 12 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Mer {iPa(region.label)} {region.label}</h2>
        <ul style={{ display: 'flex', flexWrap: 'wrap', gap: 12, listStyle: 'none', padding: 0, marginTop: 12 }}>
          {Object.entries(CATEGORIES).filter(([k]) => k !== categoryKey).map(([k, c]) => (
            <li key={k}>
              <Link href={`/${regionSokvag}/${k}`} style={{ display: 'inline-block', padding: '8px 16px', background: 'var(--white, #fff)', borderRadius: 999, border: '1px solid var(--border, rgba(0,0,0,0.1))', color: 'var(--txt, #111)', textDecoration: 'none', fontSize: 14 }}>
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
