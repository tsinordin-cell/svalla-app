import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ALL_ISLANDS, getIsland } from '../../island-data'
import IslandSubPageHeader from '@/components/IslandSubPageHeader'
import Vidareklick from '@/components/Vidareklick'
import Icon from '@/components/Icon'
import { emojiToIcon } from '@/lib/iconMap'
import IslandPlacesList from '@/components/IslandPlacesList'
import { getIslandPlaces, utanDubbletter } from '@/lib/islandPlaces'
import { ogO } from '@/lib/og-standard'
import { BOENDETYPER, BOENDE_ETIKETT, arBoendetyp, boendeINamnet } from '@/lib/platstyper'
import { klockslagsregler, arOrt } from '@/lib/mallRegler'
import { stryksKlockslag } from '@/lib/klockslagStrykning'
import { metaBeskrivning } from '@/lib/metaBeskrivning'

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
// ISR: boenden ur platsdatabasen hämtas vid bygget och uppdateras varje timme.
export const revalidate = 3600

export async function generateStaticParams() {
  return ALL_ISLANDS.map(island => ({ slug: island.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const island = getIsland(slug)
  // SOFT-404-SKYDD: loading.tsx streamar svaret — 200 flushas före sidkroppen,
  // så bara ett notFound() HÄR (före headers) ger riktig 404-status. Se
  // motsvarande kommentar i o/[slug]/page.tsx och CLAUDE.md.
  if (!island) notFound()
  return {
    title: `Boende på ${island.name}`,
    description: metaBeskrivning(`Boende på ${island.name} som vi har uppgifter om.`),
    keywords: [
      `${island.name.toLowerCase()} hotell`,
      `${island.name.toLowerCase()} boende`,
      `${island.name.toLowerCase()} stuga`,
      `övernattning ${island.name.toLowerCase()}`,
    ],
    openGraph: {
      images: ogO(island.slug),
      title: `Boende på ${island.name}`,
      description: metaBeskrivning(`Boende på ${island.name}.`),
      url: `https://svalla.se/o/${slug}/boende`,
    },
    alternates: { canonical: `https://svalla.se/o/${slug}/boende` },
  }
}

const linkStyle = {
  display: 'flex' as const,
  alignItems: 'center' as const,
  justifyContent: 'space-between' as const,
  padding: '12px 16px',
  borderRadius: 10,
  background: 'rgba(30,92,130,0.06)',
  border: '1px solid rgba(30,92,130,0.18)',
  color: '#1e5c82',
  fontSize: 14,
  fontWeight: 600,
  textDecoration: 'none' as const,
}

export default async function IslandAccommodationPage({ params }: Props) {
  const { slug } = await params
  const island = getIsland(slug)
  if (!island) notFound()

  // Pre-filtrerade sök-URL:er — affiliate-IDs läggs till vid partnerskap
  // Booking.com: lägg till &aid=AFFILIATE_ID
  // Airbnb: lägg till ?s_af=AFFILIATE_TOKEN
  // Krogar i ödatan vars namn säger att de har rum: på Brännö står "Brännö Värdshus & Pensionat Baggen" bland
  // restaurangerna och accommodation är tom (full-28 k032, mall-0149; mallarnas runda 5, 2026-11-10).
  const rumPaKrog = island.restaurants.filter(r => boendeINamnet(r.name) && !island.accommodation.some(a => a.name.toLowerCase() === r.name.toLowerCase()))
  const known = new Set([...island.accommodation, ...rumPaKrog].map(a => a.name.toLowerCase()))
  // Alla boendetyper, inte bara hotel: vandrarhem (hostel), stugor (cabin) och camping (Toms beslut 4), och en krog
  // vars eget namn säger att den har rum ("Brännö Värdshus & Pensionat Baggen"). Förut stod "Vi har inga boenden
  // registrerade" på Brännö (full-28 k032, full-19 k036, mall-0149; mallarnas runda 5, 2026-11-10). Regeln: src/lib/platstyper.ts.
  const dbStays = utanDubbletter(
    (await getIslandPlaces(island, [...BOENDETYPER, 'restaurant', 'cafe', 'bar'], {
      extraKm: 0.5,
      urval: p => arBoendetyp(p.type) || boendeINamnet(p.name),
    }))
      .filter(p => !known.has(p.name.toLowerCase())),
    [...island.accommodation, ...rumPaKrog].map(a => a.name),
    island.name,
    rumPaKrog.map(r => r.slug),
  )

  const bookingComUrl = `https://www.booking.com/searchresults.sv.html?ss=${encodeURIComponent(island.name)}`
  const airbnbUrl = `https://www.airbnb.com/s/${encodeURIComponent(island.name)}--Sverige/homes`

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <IslandSubPageHeader island={island} tab="boende" />
      <Vidareklick islandSlug={island.slug} standard="boende" />

      <div style={{ maxWidth: 900, margin: '24px auto 0', padding: '0 16px 60px' }}>

        {/* Intro — visas om ön har specifik boende-text */}
        {island.accommodationIntro && (
          <div style={{
            background: 'var(--white)', padding: '18px 22px', borderRadius: 14,
            border: '1px solid var(--surface-3)', marginBottom: 20,
            fontSize: 14, color: 'var(--txt2)', lineHeight: 1.7,
          }}>
            {island.accommodationIntro}
          </div>
        )}

        {/* Boendekort */}
        {island.accommodation.length === 0 && rumPaKrog.length === 0 && dbStays.length === 0 ? (
          <div style={{
            background: 'var(--white)', padding: 24, borderRadius: 14,
            border: '1px solid var(--surface-3)', fontSize: 14, color: 'var(--txt2)',
          }}>
            Vi har inga boenden registrerade på {island.name}. Sök på bokningssajterna nedan.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {island.accommodation.map(a => (
              <div key={a.name} style={{
                background: 'var(--white)', padding: '20px 22px', borderRadius: 14,
                border: '1px solid var(--surface-3)',
              }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
                  <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>{a.name}</h2>
                  <span style={{
                    fontSize: 11, padding: '3px 10px', borderRadius: 999,
                    background: 'rgba(30,92,130,0.08)', color: '#1e5c82', fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}>
                    {a.type}
                  </span>
                </div>
                <p style={{ fontSize: 14, color: 'var(--txt2)', lineHeight: 1.6, margin: '0 0 12px' }}>
                  {a.desc}
                </p>
                {(a.bookingUrl || a.websiteUrl) && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {a.bookingUrl && (
                      <a
                        href={a.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex', alignItems: 'center',
                          padding: '7px 16px', borderRadius: 999,
                          background: '#1e5c82', color: '#fff',
                          fontSize: 13, fontWeight: 700, textDecoration: 'none',
                        }}
                      >
                        Boka →
                      </a>
                    )}
                    {a.websiteUrl && (
                      <a
                        href={a.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex', alignItems: 'center',
                          padding: '7px 16px', borderRadius: 999,
                          background: 'transparent', color: '#1e5c82',
                          border: '1px solid rgba(30,92,130,0.4)',
                          fontSize: 13, fontWeight: 600, textDecoration: 'none',
                        }}
                      >
                        Hemsida →
                      </a>
                    )}
                  </div>
                )}
              </div>
            ))}
            {rumPaKrog.map(r => (
              <div key={r.name} style={{
                background: 'var(--white)', padding: '20px 22px', borderRadius: 14,
                border: '1px solid var(--surface-3)',
              }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
                  <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>{r.name}</h2>
                  <span style={{
                    fontSize: 11, padding: '3px 10px', borderRadius: 999,
                    background: 'rgba(30,92,130,0.08)', color: '#1e5c82', fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}>
                    {r.type}
                  </span>
                </div>
                <p style={{ fontSize: 14, color: 'var(--txt2)', lineHeight: 1.6, margin: 0 }}>
                  {r.desc}
                </p>
              </div>
            ))}
          </div>
        )}

        {dbStays.length > 0 && (
          <div style={{ marginTop: island.accommodation.length + rumPaKrog.length > 0 ? 28 : 0 }}>
            <IslandPlacesList
              places={dbStays}
              islandName={island.name}
              heading={island.accommodation.length + rumPaKrog.length > 0 ? `Fler boenden på och nära ${island.name}` : `Boende på och nära ${island.name}`}
              // Typen hotel står också för andra boenden i databasen (Möjas vandrarhem, en tältplats på Finnhamn),
              // så bara de entydiga typerna får en etikett.
              etiketter={{ hostel: BOENDE_ETIKETT.hostel, cabin: BOENDE_ETIKETT.cabin, camping: BOENDE_ETIKETT.camping }}
            />
          </div>
        )}

        {/* Sök och boka direkt — alltid synlig */}
        <div style={{
          marginTop: 24, background: 'var(--white)', padding: '20px 22px',
          borderRadius: 14, border: '1px solid var(--surface-3)',
        }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 6px', color: 'var(--txt)' }}>
            Sök och boka direkt
          </h2>
          <p style={{ fontSize: 13, color: 'var(--txt2)', margin: '0 0 14px', lineHeight: 1.55 }}>
            Sök fler boenden på Booking.com och Airbnb:
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <a href={bookingComUrl} target="_blank" rel="noopener noreferrer" style={linkStyle}>
              <span>Booking.com, {island.name}</span>
              <span style={{ opacity: 0.5 }}>↗</span>
            </a>
            <a href={airbnbUrl} target="_blank" rel="noopener noreferrer" style={linkStyle}>
              <span>Airbnb, {island.name}</span>
              <span style={{ opacity: 0.5 }}>↗</span>
            </a>
          </div>
        </div>

        {/* Ta sig dit — återanvänder getting_there från island-data */}
        {island.getting_there.length > 0 && (
          <div style={{
            marginTop: 16, background: 'var(--white)', padding: '20px 22px',
            borderRadius: 14, border: '1px solid var(--surface-3)',
          }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 14px', color: 'var(--txt)' }}>
              Ta sig dit
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Korten utan klockslag och "från" bara med en ort, som på ösidan (Toms beslut 10; mallarnas runda 7). */}
              {island.getting_there.map(klockslagsregler(stryksKlockslag(slug, 'boende')).fardUtanKlockslag).map(t => (
                <div key={t.method} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{
                    minWidth: 36, height: 36, borderRadius: 10,
                    background: 'rgba(30,92,130,0.08)', color: '#1e5c82',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 18, flexShrink: 0,
                  }}>
                    <Icon name={emojiToIcon(t.icon)} size={20} stroke={1.8} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 3 }}>
                      <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--txt)' }}>{t.method}</span>
                      {arOrt(t.from) && (
                        <span style={{ fontSize: 12, color: 'var(--txt3)' }}>från {t.from}</span>
                      )}
                      {t.time && (
                        <span style={{
                          fontSize: 11, fontWeight: 700, color: '#1e5c82',
                          background: 'rgba(30,92,130,0.09)', padding: '2px 8px', borderRadius: 10,
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                        }}>
                          <Icon name="clock" size={11} stroke={2} />{t.time}
                        </span>
                      )}
                    </div>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--txt2)', lineHeight: 1.6 }}>
                      {t.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Navigation till andra undersidor */}
        <div style={{
          marginTop: 16, padding: '18px 22px',
          background: 'var(--white)', borderRadius: 14, border: '1px solid var(--surface-3)',
        }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 10 }}>
            Mer om {island.name}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Link href={`/o/${slug}`} style={{ padding: '7px 14px', borderRadius: 999, background: 'var(--surface-2)', color: 'var(--sea)', textDecoration: 'none', fontSize: 13, fontWeight: 500 }}>
              Hela ö-guiden →
            </Link>
            <Link href={`/o/${slug}/restauranger`} style={{ padding: '7px 14px', borderRadius: 999, background: 'var(--surface-2)', color: 'var(--sea)', textDecoration: 'none', fontSize: 13, fontWeight: 500 }}>
              Restauranger →
            </Link>
            <Link href={`/o/${slug}/hamnar`} style={{ padding: '7px 14px', borderRadius: 999, background: 'var(--surface-2)', color: 'var(--sea)', textDecoration: 'none', fontSize: 13, fontWeight: 500 }}>
              Hamnar →
            </Link>
            <Link href="/boende" style={{ padding: '7px 14px', borderRadius: 999, background: 'var(--surface-2)', color: 'var(--sea)', textDecoration: 'none', fontSize: 13, fontWeight: 500 }}>
              Alla boendetyper →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
