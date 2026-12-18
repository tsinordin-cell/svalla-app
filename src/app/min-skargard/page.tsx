import type { Metadata } from 'next'
import Link from 'next/link'
import PasseradO from '@/components/PasseradO'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { OAR, ANTAL_OAR, GAMLA_SLUGS, getIsland } from '@/app/o/island-data'
import { ISLAND_COORDS } from '@/lib/islandCoords'
import { OAR_CATEGORIES } from '@/app/oar/oar-categories'
import Icon from '@/components/Icon'

export const metadata: Metadata = {
  title: 'Min skärgård',
  description: 'Dina sparade öar, dina besökta öar och nästa äventyr, allt på ett ställe.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

// 2026-10-21: räknar öar, inte fastlandsorter; gamla slugs (bjorko) räknas som sin nya ö.
const TOTAL_ISLANDS = ANTAL_OAR
const OAR_SLUGS = new Set(OAR.map(i => i.slug))

// ── Verktyg & spel-sektion: card-stilar ───────────────
function toolCardStyle(accentColor: string): React.CSSProperties {
  return {
    display: 'flex', flexDirection: 'column', gap: 6,
    padding: '14px 16px',
    background: 'var(--bg)',
    border: '1px solid var(--surface-3)',
    borderTop: `3px solid ${accentColor}`,
    borderRadius: 12,
    textDecoration: 'none',
    color: 'inherit',
    transition: 'transform .12s, box-shadow .12s',
  }
}
const toolLabelStyle: React.CSSProperties = {
  fontSize: 14, fontWeight: 700, color: 'var(--txt)', marginTop: 2,
}
const toolDescStyle: React.CSSProperties = {
  fontSize: 11, color: 'var(--txt2)', lineHeight: 1.4,
}
function ToolIcon({ name, color }: { name: 'navigation' | 'trophy' | 'compass' | 'map' | 'check' | 'users'; color: string }) {
  return (
    <div style={{
      width: 32, height: 32, borderRadius: 8,
      background: `${color}15`,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      color, marginBottom: 2,
    }}>
      <Icon name={name} size={18} stroke={1.8} />
    </div>
  )
}

const ACHIEVEMENTS = [
  { threshold: 1,  iconName: 'anchor'    as const, label: 'Första turen',     sub: 'Du har satt foten i skärgården' },
  { threshold: 5,  iconName: 'waves'     as const, label: 'Skärgårds-novis',  sub: '5 öar besökta' },
  { threshold: 10, iconName: 'compass'   as const, label: 'Skärgårdsräv',     sub: '10 öar: börjar vana' },
  { threshold: 20, iconName: 'navigation' as const,label: 'Halvvägs',         sub: '20 öar: sällsynt' },
  { threshold: 35, iconName: 'sailboat'  as const, label: 'Skärgårdsmästare', sub: '35 öar: sällsynt sällskap' },
  { threshold: 60, iconName: 'trophy'    as const, label: 'Skärgårdskung',    sub: 'Få har gjort detta' },
] as const

export default async function MinSkargardPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    // RÄTTAT 2026-09-28: /auth?next=… gav 404. Middleware fångar normalt detta först.
    redirect('/logga-in?returnTo=%2Fmin-skargard&mode=ny')
  }

  const { data: savedRows } = await supabase
    .from('saved_islands')
    .select('island_slug, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  // RÄTTAT 2026-09-29: frågade efter created_at, som inte finns i visited_islands
  // (kolumnen heter visited_at). Frågan gav fel → null → "0 besökta öar" för
  // alla, oavsett hur många rader som fanns. Mätt: Tom hade 3 rader och såg 0.
  const { data: visitedRows } = await supabase
    .from('visited_islands')
    .select('island_slug, visited_at')
    .eq('user_id', user.id)
    .order('visited_at', { ascending: false })

  // Passerade öar (2026-10-26): sedda från sjön på en GPS-tur utan stopp. Visas
  // för sig och räknas inte i X av 102 eller märkena. Egen tabell, se migrationen.
  const { data: passeradeRows } = await supabase
    .from('passerade_oar')
    .select('island_slug, passerad_at, trip_id')
    .eq('user_id', user.id)
    .order('passerad_at', { ascending: false })

  const { data: userProfileRow } = await supabase
    .from('users')
    .select('username')
    .eq('id', user.id)
    .maybeSingle()
  const profileUsername = (userProfileRow as { username?: string } | null)?.username

  const savedSlugs = new Set((savedRows ?? []).map(r => GAMLA_SLUGS[r.island_slug] ?? r.island_slug))
  const visitedSlugs = new Set((visitedRows ?? []).map(r => GAMLA_SLUGS[r.island_slug] ?? r.island_slug))
  const visitedCount = Array.from(visitedSlugs).filter(s => OAR_SLUGS.has(s)).length
  const passeradTur = new Map((passeradeRows ?? []).map(r => [GAMLA_SLUGS[r.island_slug] ?? r.island_slug, (r as { trip_id: string | null }).trip_id ?? null]))
  const passeradeSlugs = [...new Set((passeradeRows ?? []).map(r => GAMLA_SLUGS[r.island_slug] ?? r.island_slug))].filter(slug => !visitedSlugs.has(slug) && OAR_SLUGS.has(slug) && getIsland(slug))
  const percentVisited = Math.round((visitedCount / TOTAL_ISLANDS) * 100)

  // Besökshistorik — grupperad per månad, nyast först
  const SV_MONTHS = ['jan','feb','mar','apr','maj','jun','jul','aug','sep','okt','nov','dec'] as const
  type VisitGroup = { label: string; items: { slug: string; name: string }[] }
  const visitGroupMap = new Map<string, VisitGroup>()
  for (const row of visitedRows ?? []) {
    const d = new Date(row.visited_at)
    const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`
    if (!visitGroupMap.has(key)) {
      visitGroupMap.set(key, { label: `${SV_MONTHS[d.getMonth()]} ${d.getFullYear()}`, items: [] })
    }
    const isl = getIsland(row.island_slug)
    if (isl) visitGroupMap.get(key)!.items.push({ slug: isl.slug, name: isl.name })
  }
  const visitGroups = [...visitGroupMap.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([, v]) => v)

  const earned = ACHIEVEMENTS.filter(a => visitedCount >= a.threshold)
  const next = ACHIEVEMENTS.find(a => visitedCount < a.threshold)

  const STOCKHOLM = { lat: 59.3293, lng: 18.0686 }
  const nearestUnvisited = ISLAND_COORDS
    .filter(c => !visitedSlugs.has(c.slug))
    .map(c => {
      const dlat = (c.lat - STOCKHOLM.lat) * 111
      const dlng = (c.lng - STOCKHOLM.lng) * 111 * Math.cos((STOCKHOLM.lat * Math.PI) / 180)
      return { ...c, distance: Math.sqrt(dlat * dlat + dlng * dlng) }
    })
    .sort((a, b) => a.distance - b.distance)[0]

  const nearestIsland = nearestUnvisited ? getIsland(nearestUnvisited.slug) : null

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 100, color: 'var(--txt)' }}>
      {/* HERO */}
      <header style={{
        background: 'linear-gradient(165deg, var(--sea-l, #1e5c82) 0%, var(--sea, #2d7d8a) 100%)',
        padding: '40px 24px 56px', color: '#fff',
      }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div style={{ fontSize: 12, opacity: 0.85, letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 8 }}>
            Min skärgård
          </div>
          <h1 style={{
            fontSize: 34, fontWeight: 700, margin: '0 0 8px', letterSpacing: '-0.6px',
            // 2026-12-14 (Tom: "Byt alla sex"): hälsningen med namnet i vanlig font, inte Playfair.
            fontFamily: 'inherit', fontVariantNumeric: 'lining-nums',
          }}>
            {/* 2026-11-22: föll tillbaka på början av e-postadressen när aliaset saknades.
                E-posten ska inte synas (samma regel som i Nav.tsx). Aliaset från users-raden först. */}
            Hej {profileUsername || user.user_metadata?.username || 'seglare'}
          </h1>
          <p style={{ fontSize: 16, opacity: 0.85, maxWidth: 540, margin: 0 }}>
            Här är din skärgårds-resa. Spara öar du vill besöka. Logga öar du har varit på.
          </p>
        </div>
      </header>

      <div style={{ maxWidth: 900, margin: '-32px auto 0', padding: '0 16px', position: 'relative' }}>
        {/* PROGRESS-CARD */}
        <section style={{
          background: 'var(--white)',
          border: '1px solid var(--surface-3)',
          borderRadius: 18,
          padding: '24px 24px 28px',
          boxShadow: '0 6px 24px rgba(0,0,0,0.06)',
          marginBottom: 20,
        }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>
              Din skärgård
            </h2>
            <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--sea)', fontFamily: "'Playfair Display', Georgia, serif" }}>
              {visitedCount}<span style={{ fontSize: 18, opacity: 0.5 }}>/{TOTAL_ISLANDS}</span>
            </div>
          </div>
          <div style={{
            background: 'var(--surface-2)', borderRadius: 999, height: 10, overflow: 'hidden',
          }}>
            <div style={{
              width: `${Math.max(2, percentVisited)}%`, height: '100%',
              background: 'linear-gradient(90deg, var(--sea) 0%, var(--sea-d, #2d7d8a) 100%)',
              borderRadius: 999, transition: 'width .5s ease',
            }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12, color: 'var(--txt2)' }}>
            <span>{percentVisited}% av {TOTAL_ISLANDS} öar</span>
            <span>{savedSlugs.size === 1 ? '1 sparad att besöka' : `${savedSlugs.size} sparade att besöka`}</span>
          </div>

          {/* Närmaste oupptäckta */}
          {nearestIsland && (
            <Link
              href={`/o/${nearestIsland.slug}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 14,
                marginTop: 18, padding: 14,
                background: 'var(--acc-l, rgba(201,110,42,0.08))',
                border: '1px solid var(--acc, #c96e2a)',
                borderRadius: 12, textDecoration: 'none',
              }}
            >
              <Icon name="navigation" size={28} stroke={2} style={{ color: 'var(--acc, #c96e2a)' }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: 'var(--acc, #c96e2a)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>
                  Närmaste oupptäckta
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--txt)' }}>
                  {nearestIsland.name}
                </div>
                <div style={{ fontSize: 12, color: 'var(--txt2)' }}>
                  {nearestUnvisited!.distance.toFixed(0)} km från Stockholm, {nearestIsland.tagline}
                </div>
              </div>
              <Icon name="arrowRight" size={18} style={{ color: 'var(--acc, #c96e2a)' }} />
            </Link>
          )}
        </section>

        {/* ACHIEVEMENTS */}
        <section style={{
          background: 'var(--white)',
          border: '1px solid var(--surface-3)',
          borderRadius: 18, padding: '20px 22px',
          marginBottom: 20,
        }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 14px', color: 'var(--txt)' }}>
            Märken
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 10 }}>
            {ACHIEVEMENTS.map(a => {
              const got = visitedCount >= a.threshold
              return (
                <div key={a.label} style={{
                  padding: '14px 10px', textAlign: 'center', borderRadius: 12,
                  background: got ? 'var(--surface-2)' : 'transparent',
                  border: got ? '1px solid var(--surface-3)' : '1px solid var(--surface-2)',
                  opacity: got ? 1 : 0.4,
                  color: got ? 'var(--sea)' : 'var(--txt3)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
                    <Icon name={a.iconName} size={24} stroke={2} />
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: got ? 'var(--sea)' : 'var(--txt2)' }}>
                    {a.label}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--txt3)', marginTop: 2 }}>
                    {a.threshold} {a.threshold === 1 ? 'ö' : 'öar'}
                  </div>
                </div>
              )
            })}
          </div>
          {next && (
            <div style={{ marginTop: 12, fontSize: 12, color: 'var(--txt2)', textAlign: 'center' }}>
              {next.threshold - visitedCount} {next.threshold - visitedCount === 1 ? 'ö' : 'öar'} till ”{next.label}”
            </div>
          )}
        </section>

        {/* SPARADE ÖAR */}
        <section style={{
          background: 'var(--white)',
          border: '1px solid var(--surface-3)',
          borderRadius: 18, padding: '20px 22px', marginBottom: 20,
        }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>
              Sparade öar
            </h2>
            <span style={{ fontSize: 13, color: 'var(--txt2)' }}>{savedSlugs.size}</span>
          </div>
          {savedSlugs.size === 0 ? (
            <p style={{ fontSize: 14, color: 'var(--txt2)', margin: '8px 0 0' }}>
              Inga sparade öar än. Klicka <em>Spara ön</em> på en ösida för att lägga till.{' '}
              <Link href="/rutter?vy=oar" style={{ color: 'var(--sea)' }}>Bläddra alla öar →</Link>
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
              {Array.from(savedSlugs).map(slug => {
                const i = getIsland(slug)
                if (!i) return null
                return (
                  <Link key={slug} href={`/o/${slug}`} style={{
                    padding: 12, borderRadius: 10,
                    background: 'var(--surface-2)', textDecoration: 'none',
                    display: 'flex', alignItems: 'center', gap: 8,
                    color: 'var(--txt)',
                  }}>
                    <Icon name="bookmark" size={18} style={{ color: 'var(--acc, #c96e2a)' }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{i.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--txt2)' }}>{i.regionLabel}</div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        {/* BESÖKTA ÖAR */}
        <section style={{
          background: 'var(--white)',
          border: '1px solid var(--surface-3)',
          borderRadius: 18, padding: '20px 22px',
        }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>
              Besökta öar
            </h2>
            <span style={{ fontSize: 13, color: 'var(--txt2)' }}>{visitedCount}</span>
          </div>
          {visitedCount === 0 ? (
            <p style={{ fontSize: 14, color: 'var(--txt2)', margin: '8px 0 0' }}>
              Tryck ”Jag har varit här” på en ösida, eller logga en tur, så dyker öarna upp här.
            </p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {Array.from(visitedSlugs).map(slug => {
                const i = getIsland(slug)
                if (!i) return null
                return (
                  <Link key={slug} href={`/o/${slug}`} style={{
                    padding: '6px 12px', borderRadius: 999,
                    background: 'rgba(46,160,90,0.10)', color: 'var(--green, #2a6e50)',
                    fontSize: 12, fontWeight: 700, textDecoration: 'none',
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                  }}>
                    <Icon name="check" size={12} stroke={2.4} />
                    {i.name}
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        {/* PASSERADE FRÅN SJÖN (2026-10-26) */}
        {passeradeSlugs.length > 0 && (
          <section style={{
            background: 'var(--white)',
            border: '1px solid var(--surface-3)',
            borderRadius: 18, padding: '20px 22px',
            marginTop: 20,
          }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
              <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>
                Passerade från sjön
              </h2>
              <span style={{ fontSize: 13, color: 'var(--txt2)' }}>{passeradeSlugs.length}</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--txt3)', margin: '0 0 14px' }}>
              Öar du har kört förbi utan att lägga till. Gick du i land, tryck så räknas ön som besökt.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {passeradeSlugs.map(slug => (
                <PasseradO key={slug} slug={slug} namn={getIsland(slug)!.name} tripId={passeradTur.get(slug) ?? null} />
              ))}
            </div>
          </section>
        )}

        {/* BESÖKSHISTORIK */}
        {visitGroups.length > 0 && (
          <section style={{
            background: 'var(--white)',
            border: '1px solid var(--surface-3)',
            borderRadius: 18, padding: '20px 22px',
            marginTop: 20, marginBottom: 20,
          }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 16 }}>
              <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>
                Din besökshistorik
              </h2>
              <span style={{ fontSize: 13, color: 'var(--txt2)' }}>{visitedCount} {visitedCount === 1 ? 'ö' : 'öar'}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {visitGroups.map(group => (
                <div key={group.label}>
                  <div style={{
                    fontSize: 11, fontWeight: 700, color: 'var(--txt3)',
                    textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 8,
                  }}>
                    {group.label}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {group.items.map(item => (
                      <Link key={item.slug} href={`/o/${item.slug}`} style={{
                        padding: '5px 11px', borderRadius: 999,
                        background: 'rgba(46,160,90,0.08)', color: 'var(--green, #2a6e50)',
                        fontSize: 12, fontWeight: 700, textDecoration: 'none',
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                      }}>
                        <Icon name="check" size={11} stroke={2.4} />
                        {item.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* DELA DIN SKARGARD */}
        {profileUsername && (
          <section style={{
            background: 'linear-gradient(135deg, var(--sea-l, #1e5c82) 0%, var(--sea, #0a7b8c) 100%)',
            borderRadius: 18, padding: '18px 20px',
            marginBottom: 20, color: '#fff',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: 'rgba(255,255,255,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Icon name="users" size={22} stroke={1.8} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 3 }}>
                  Dela din skärgård
                </div>
                <div style={{ fontSize: 12, opacity: 0.8 }}>
                  Din publika profil visar öar, turer och märken.
                </div>
              </div>
              <Link href={`/u/${encodeURIComponent(profileUsername)}`} style={{
                padding: '8px 14px', borderRadius: 10,
                background: 'rgba(255,255,255,0.20)',
                color: '#fff', fontSize: 13, fontWeight: 700,
                textDecoration: 'none', whiteSpace: 'nowrap',
                border: '1px solid rgba(255,255,255,0.25)',
                flexShrink: 0,
              }}>
                Visa profil
              </Link>
            </div>
          </section>
        )}

        {/* ── Verktyg & spel — synliggör nya features ───────────────── */}
        <section style={{
          background: 'var(--white)',
          borderRadius: 16,
          padding: '20px 22px',
          marginBottom: 16,
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}>
          <div style={{ marginBottom: 14 }}>
            <h2 style={{
              fontSize: 17, fontWeight: 700, margin: 0,
              color: 'var(--txt)',
              fontFamily: "'Playfair Display', Georgia, serif",
            }}>
              Verktyg & spel
            </h2>
            <p style={{ fontSize: 13, color: 'var(--txt2)', margin: '4px 0 0' }}>
              Planera, jämför och utforska din skärgård
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
            gap: 10,
          }}>
            <Link href="/utflykt" style={toolCardStyle('var(--sea)')}>
              <ToolIcon name="navigation" color="var(--sea)" />
              <div style={toolLabelStyle}>Din dag i skärgården</div>
              <div style={toolDescStyle}>Öar, restid och båttider för dagen</div>
            </Link>

            <Link href="/bingo" style={toolCardStyle('#7c3aed')}>
              <ToolIcon name="trophy" color="#7c3aed" />
              <div style={toolLabelStyle}>Skärgårdsbingo 2026</div>
              <div style={toolDescStyle}>25 utmaningar att bocka av</div>
            </Link>

            <Link href="/aktivitet" style={toolCardStyle('#0a7b3c')}>
              <ToolIcon name="compass" color="#0a7b3c" />
              <div style={toolLabelStyle}>Aktiviteter</div>
              <div style={toolDescStyle}>Segling, cykling, bad, vandring</div>
            </Link>

            <Link href="/oar" style={toolCardStyle('#0a7b8c')}>
              <ToolIcon name="map" color="#0a7b8c" />
              <div style={toolLabelStyle}>Hitta din ö</div>
              {/* 2026-11-22: "lyx" och "lugn" finns inte bland kategorierna. Antalet räknas nu. */}
              <div style={toolDescStyle}>{OAR_CATEGORIES.length} kategorier: barnvänliga, utan bil, segling</div>
            </Link>

            <Link href="/jamfor" style={toolCardStyle('#c96e2a')}>
              <ToolIcon name="check" color="#c96e2a" />
              <div style={toolLabelStyle}>Jämför öar</div>
              <div style={toolDescStyle}>Sandhamn eller Grinda?</div>
            </Link>

            <Link href="/forum" style={toolCardStyle('#1d4ed8')}>
              <ToolIcon name="users" color="#1d4ed8" />
              <div style={toolLabelStyle}>Forum & diskussioner</div>
              <div style={toolDescStyle}>Frågor och svar från community</div>
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
