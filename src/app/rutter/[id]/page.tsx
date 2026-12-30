import { serializeForScript } from '@/lib/serializeForScript'
import { kastaVidDatabasfel } from '@/lib/databasfel'
import { hamtaAllaSidor } from '@/lib/hamtaAllaSidor'
import { forbyggUrval } from '@/lib/forbygge'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import type { Tour } from '@/lib/supabase'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import TurKarta from './TurKarta'
import Icon from '@/components/Icon'
import BookmarkButton from '@/components/BookmarkButton'
import type { Metadata } from 'next'
import { emojiToIcon } from '@/lib/iconMap'
import { metaBeskrivning } from '@/lib/metaBeskrivning'
import { turTitel } from '@/lib/turTitel'
import { platserLangsTuren, turMal, turMeta, turStopp, visaTur } from '@/lib/turVisning'
import { segelLinje, turLinjer } from '@/lib/turLinje'
import { turensBatar } from '@/lib/turBat'

// CACHEBAR (rester efter revisionen, 2026-10-07): sidan läser bara publik
// data (tours och restaurants har publik läspolicy) och behöver inte veta vem
// som tittar — bokmärkesknappen är en klientkomponent som själv frågar om
// användaren. Därför den cookie-fria klienten och ISR i stället för
// force-dynamic. Uppmätt före: x-vercel-cache MISS och private/no-store på
// varje besök (0,8 s TTFB). Cache-guarden vaktar att inget dynamiskt smyger
// in igen (CLAUDE.md p27).
export const revalidate = 3600

/**
 * Utan generateStaticParams hamnar en dynamisk route aldrig i CDN-cachen,
 * även med revalidate satt (CLAUDE.md p18, samma som /upptack/[id]). Alla
 * turer (13 st 2026-10-07) förgenereras vid bygget; en tur som läggs till
 * senare renderas vid första besöket och cachas sedan (dynamicParams är på
 * som standard).
 */
export async function generateStaticParams() {
  try {
    const supabase = createPublicSupabaseClient()
    const { data } = await supabase.from('tours').select('id').limit(500)
    // Förhandsvisningar förbygger bara ett fåtal, se lib/forbygge.ts.
    return forbyggUrval((data ?? []).map((t: { id: string }) => ({ id: t.id })))
  } catch {
    // Hellre on-demand-rendering än ett trasigt bygge (lokal maskin utan env).
    return []
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase.from('tours').select('slug, title, start_location, destination, best_for').eq('id', id).single()
  kastaVidDatabasfel(error, 'rutter/[id] metadata')
  if (!data) return { title: { absolute: 'Rutt | Svalla' } }
  const titel = turTitel(data.title)
  const desc = turMeta(data)
  const keywords = [
    `segelrutt ${data.start_location?.toLowerCase() ?? ''}`,
    `segla ${data.destination?.toLowerCase() ?? ''}`,
    'skärgårdsrutt sverige',
    'båttur skärgård',
    ...(Array.isArray(data.best_for) ? data.best_for : []),
  ].filter(Boolean) as string[]
  return {
    title: titel,
    description: metaBeskrivning(desc),
    keywords,
    alternates: { canonical: `https://svalla.se/rutter/${id}` },
    openGraph: {
      title: `${titel} | Svalla`,
      description: metaBeskrivning(desc),
      url: `https://svalla.se/rutter/${id}`,
      type: 'website',
      locale: 'sv_SE',
      // Egen bild med rutten (2026-11-19): omslagen är stockbilder, inte platsen.
      images: [{ url: `https://svalla.se/api/og/rutt/${id}`, width: 1200, height: 630, alt: titel }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${titel} | Svalla`,
      description: metaBeskrivning(desc),
      images: [`https://svalla.se/api/og/rutt/${id}`],
    },
  }
}

export default async function TourPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = createPublicSupabaseClient()

  const { data, error } = await supabase.from('tours').select(
    'id, slug, title, start_location, destination, transport_types, duration_label, best_for, season, waypoints'
  ).eq('id', id).single()
  // Databasfel kastas, så att den cachade sidan står kvar vid ett avbrott (src/lib/databasfel.ts).
  kastaVidDatabasfel(error, 'rutter/[id]')
  if (!data) notFound()
  // Fritexten i tabellen är okällad och visas inte, se src/lib/turVisning.ts.
  const t = visaTur(data as unknown as Tour)
  const mal = turMal(t.slug)
  const stopp = turStopp(t.waypoints)
  // Turens vägar: den vanliga och vägarna runt för låga broar. Kartan väljer
  // mellan dem efter besökarens båt (TurKarta.tsx). Platserna längs turen
  // följer segelbåtens väg, den som alla turens båtar kan gå.
  const linjer = turLinjer(t.slug)
  const linje = segelLinje(linjer)

  // Platser längs turen: högst 2 km från den ritade linjen, utspridda längs
  // vägen (platserLangsTuren). Bara platserna i rutan runt turen hämtas, sida
  // för sida: tabellen har fler än 1 000 platser, och förut hämtades de 1 000
  // första utan ordning, så resten kom aldrig med.
  const vag: [number, number][] = linje ?? stopp.map(s => [s.lat, s.lng])
  let nearbyRests: { id: string; name: string; tags?: string[]; booking_url?: string | null }[] = []
  if (vag.length > 0) {
    const lat = vag.map(p => p[0]), lng = vag.map(p => p[1])
    const { data: iRutan, error: platsfel } = await hamtaAllaSidor((fran, till) => supabase
      .from('restaurants')
      .select('id, name, latitude, longitude, tags, booking_url')
      .is('hidden_at', null)
      .gte('latitude', Math.min(...lat) - 0.03).lte('latitude', Math.max(...lat) + 0.03)
      .gte('longitude', Math.min(...lng) - 0.06).lte('longitude', Math.max(...lng) + 0.06)
      .order('id')
      .range(fran, till))
    kastaVidDatabasfel(platsfel, 'rutter/[id] platser')
    nearbyRests = platserLangsTuren(iRutan ?? [], linje, stopp)
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: t.title,
    description: t.usp,
    url: `https://svalla.se/rutter/${id}`,
    touristType: Array.isArray(t.best_for) ? t.best_for : ['Segling', 'Skärgård'],
    provider: {
      '@type': 'Organization',
      name: 'Svalla',
      url: 'https://svalla.se',
    },
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 100 }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeForScript(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeForScript({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Hem', item: 'https://svalla.se' },
            { '@type': 'ListItem', position: 2, name: 'Segelrutter', item: 'https://svalla.se/rutter' },
            { '@type': 'ListItem', position: 3, name: t.title, item: `https://svalla.se/rutter/${id}` },
          ],
        }) }}
      />
      {/* Hero */}
      <div style={{
        background: 'var(--grad-sea-hero)',
        padding: '60px 20px 32px',
        position: 'relative',
      }}>
        <Link href="/rutter" style={{
          position: 'absolute', top: 14, left: 14,
          width: 38, height: 38, borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(255,255,255,0.15)',
          backdropFilter: 'blur(8px)',
        }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.5} style={{ width: 18, height: 18 }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </Link>

        {/* Bookmark button */}
        <div style={{
          position: 'absolute', top: 14, right: 14,
          background: 'rgba(255,255,255,0.15)',
          backdropFilter: 'blur(8px)',
          borderRadius: '50%',
        }}>
          <BookmarkButton routeId={t.id} />
        </div>

        <div style={{ maxWidth: 600, margin: '0 auto' }}>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 8 }}>
            {t.start_location} → {t.destination}
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: '#fff', margin: '0 0 8px', lineHeight: 1.2 }}>
            {t.title}
          </h1>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)', margin: 0 }}>{t.usp}</p>
        </div>
      </div>

      <div style={{ maxWidth: 600, margin: '0 auto', padding: '0 14px' }}>
        {/* Kartan: stoppen, och sjövägen bara när ruttmotorn har räknat fram
            den och landkontrollen godkänt den (src/lib/turLinje.ts). Går
            vägen under en låg bro väljer besökaren båt och får sin väg. */}
        {stopp.length >= 2 && (
          <div style={{ margin: '16px 0' }}>
            <TurKarta stopp={stopp} linjer={linjer} batar={turensBatar(t.transport_types)} />
          </div>
        )}

        {/* Quick stats */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8,
          margin: '16px 0',
        }}>
          {[
            { icon: 'clock', label: 'Tid', value: t.duration_label },
            { icon: 'sailboat', label: 'Transport', value: t.transport_types.join(', ') },
            { icon: 'calendar', label: 'Säsong', value: t.season },
          ].map(({ icon, label, value }) => (
            <div key={label} style={{
              background: 'var(--white)', borderRadius: 14,
              border: '1.5px solid rgba(10,123,140,0.10)',
              padding: '11px 12px', textAlign: 'center',
              boxShadow: '0 1px 4px rgba(0,45,60,0.05)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 3, color: 'var(--sea)' }}>
                <Icon name={emojiToIcon(icon)} size={18} stroke={1.8} />
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt)', lineHeight: 1.2 }}>{value}</div>
              <div style={{ fontSize: 10, color: 'var(--txt3)', fontWeight: 500, marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Passar för */}
        {t.best_for.length > 0 && (
          <Section title={<><Icon name="users" size={13} stroke={2} />Passar för</>}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {t.best_for.map((b) => (
                <span key={b} style={{
                  padding: '7px 14px', borderRadius: 20,
                  background: 'rgba(30,92,130,0.08)', color: 'var(--sea)',
                  fontSize: 13, fontWeight: 600,
                }}>
                  {b}
                </span>
              ))}
            </div>
          </Section>
        )}

        {/* Målet: ösidans källbelagda innehåll i stället för egna påståenden här. */}
        {mal && (
          <Link href={`/o/${mal.slug}`} style={{
            display: 'flex', alignItems: 'center', gap: 12, margin: '16px 0', padding: '14px 16px',
            borderRadius: 14, background: 'var(--white)', border: '1px solid rgba(10,123,140,0.12)',
            boxShadow: '0 1px 6px rgba(0,45,60,0.07)', textDecoration: 'none',
          }}>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>Allt om {mal.namn}</span>
              <span style={{ display: 'block', fontSize: 13, color: 'var(--txt2)', marginTop: 2 }}>Ta dig dit, mat, bad och hamnar, med källor</span>
            </span>
            <span style={{ color: 'var(--sea)', display: 'flex' }} aria-hidden><Icon name="chevronRight" size={20} stroke={2} /></span>
          </Link>
        )}

        {/* Platser längs rutten (Phase 4: connected data) */}
        {nearbyRests.length > 0 && (
          <Section title="Platser längs rutten">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {nearbyRests.map((r: { id: string; name: string; tags?: string[]; booking_url?: string | null }) => (
                <Link key={r.id} href={`/upptack/${r.id}`} style={{ textDecoration: 'none' }}>
                  <div style={{
                    background: 'var(--white)', borderRadius: 14, padding: '12px 14px',
                    boxShadow: '0 1px 6px rgba(0,45,60,0.07)',
                    border: '1px solid rgba(10,123,140,0.09)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--txt)', flex: 1 }}>
                        {r.name}
                      </div>
                      {r.booking_url && (
                        <span style={{
                          fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 8,
                          background: 'rgba(10,123,140,0.10)', color: 'var(--sea)',
                          textTransform: 'uppercase', letterSpacing: '0.4px', flexShrink: 0,
                        }}>Bokning</span>
                      )}
                    </div>
                    {r.tags && r.tags.length > 0 && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {r.tags.slice(0, 3).map((tag: string) => (
                          <span key={tag} style={{
                            padding: '2px 8px', borderRadius: 12,
                            background: 'rgba(10,123,140,0.07)',
                            fontSize: 10, fontWeight: 600, color: 'var(--sea)',
                          }}>{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </Section>
        )}

        {/* CTA: Logga tur */}
        <Link href="/logga" prefetch={false} style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          width: '100%', padding: '15px 0', borderRadius: 16, marginTop: 8,
          background: 'var(--grad-acc)',
          color: '#fff', fontWeight: 600, fontSize: 15,
          textDecoration: 'none',
          boxShadow: '0 4px 20px rgba(201,110,42,0.4)',
        }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.5} style={{ width: 20, height: 20 }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Logga den här turen
        </Link>

        {/* CTA: AI Guide */}
        <Link href={`/guide?tur=${encodeURIComponent(t.title)}`} style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          width: '100%', padding: '13px 0', borderRadius: 16, marginTop: 10,
          background: 'var(--sea-knapp)',
          color: '#fff', fontWeight: 700, fontSize: 13,
          textDecoration: 'none',
        }}>
          Fråga Thorkel om den här turen
        </Link>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div style={{ margin: '16px 0' }}>
      <h2 style={{
        fontSize: 12, fontWeight: 600, color: 'var(--txt3)',
        textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 10,
      }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{title}</span>
      </h2>
      {children}
    </div>
  )
}
