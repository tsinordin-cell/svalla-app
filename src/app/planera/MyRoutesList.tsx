'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import type { Interest } from '@/lib/planner'
import { PIN_META, type KartnalKategori } from '@/lib/kartnal'
import EmptyState from '@/components/EmptyState'
import { estimateTravelTime, type BoatProfile } from '@/lib/routeTime'
import { useEgenFart } from '@/lib/egenFart'
import RuttMiniatyr from './RuttMiniatyr'

type PlannedRoute = {
  id: string
  start_name: string
  end_name: string
  interests: string[]
  status: string
  created_at: string
  /** Sjövägen i km, räknad på servern ur den sparade vägen. null = okänd. */
  langdKm: number | null
  /** Sjövägens form i en ruta på 60 px, ritad på servern. null = ingen karta. */
  karta: { d: string; start: [number, number]; slut: [number, number] } | null
  /** Vägen förenklad, för kartbilden (RuttMiniatyr). null = ingen kartbild. */
  punkter: [number, number][] | null
  /** Samma antal som rubriken Längs vägen på ruttsidan (öar plus stopp). */
  langsVagen: number
  /** De slags stopp som faktiskt finns längs rutten, inte bara de valda intressena. */
  hittat: Interest[]
}

/**
 * 2026-12-10 (Tom, punkt 4): en enda stil på taggarna. Varje tagg får en liten
 * rund bricka i nålens färg med nålens vita ikon (kartnal.ts), så att den ser
 * ut som nålarna i Utforska. Natur har ingen egen nål; den lånar naturhamnens.
 */
const INTEREST_NAL: Record<string, KartnalKategori> = {
  krog: 'krog', bastu: 'bastu', bad: 'bad', brygga: 'brygga', natur: 'naturhamn', bensin: 'bensin',
}

function NalBricka({ kategori }: { kategori: KartnalKategori }) {
  const { color, icon } = PIN_META[kategori]
  return (
    <span aria-hidden="true" style={{
      width: 18, height: 18, borderRadius: '50%', background: color, flexShrink: 0,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5}
        strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: icon }} />
    </span>
  )
}

const TAGG_STIL: React.CSSProperties = {
  fontSize: 11, lineHeight: '18px', padding: '2px 9px 2px 2px', borderRadius: 20,
  background: 'var(--surface-2)', color: 'var(--txt2)', fontWeight: 600,
  display: 'inline-flex', alignItems: 'center', gap: 5,
}

const BATT_NAMN: Record<BoatProfile, string> = { segel: 'segelbåt', motor: 'motorbåt', kajak: 'kajak' }

/**
 * 2026-12-10 (Tom, punkt 2): en stor restid i stället för två rader. Båttypen
 * kommer från profilen (users.vessel_type); utan den segelbåt, som ruttsidan
 * börjar med. Siffrorna stora och enheterna små, som på ruttsidan.
 */
function Restid({ km, batt }: { km: number; batt: BoatProfile }) {
  // Samma fart som ruttsidan: användarens egen om den är inställd där.
  const [fart] = useEgenFart()
  const t = estimateTravelTime(km, batt, fart[batt])
  const enhet = { fontSize: 12, fontWeight: 600, color: 'var(--txt3)', marginLeft: 2 } as const
  return (
    <div
      title={`Restid för ${BATT_NAMN[batt]} i ${String(fart[batt]).replace('.', ',')} knop`}
      style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8, rowGap: 2, marginBottom: 7 }}
    >
      <span style={{ fontSize: 19, fontWeight: 800, color: 'var(--txt)', letterSpacing: '-0.01em', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
        {/* Samma form som ruttsidan: "2 h 09 min", "39 min". */}
        {t.hours > 0 && <>{t.hours}<span style={enhet}>h</span>{' '}</>}
        {t.hours > 0 ? String(t.minutes).padStart(2, '0') : t.minutes}<span style={enhet}>min</span>
      </span>
      <span style={{ fontSize: 12, color: 'var(--txt3)', whiteSpace: 'nowrap' }}>
        {km} km · {BATT_NAMN[batt]}
      </span>
    </div>
  )
}

export default function MyRoutesList({ initialRoutes, batt = 'segel' }: {
  initialRoutes: PlannedRoute[]
  /** Båttypen ur profilen; segelbåt när den saknas. */
  batt?: BoatProfile
}) {
  const [routes, setRoutes] = useState(initialRoutes)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  // 2026-12-09 (Tom, "Kör 1–3"): radera ligger i en meny bakom tre prickar,
  // inte som papperskorg direkt bredvid kortet där den var lätt att råka trycka på.
  const [menyId, setMenyId] = useState<string | null>(null)
  const menyRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!menyId) return
    const stang = (e: Event) => {
      if (menyRef.current && e.target instanceof Node && menyRef.current.contains(e.target)) return
      setMenyId(null)
    }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenyId(null) }
    document.addEventListener('pointerdown', stang)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', stang)
      document.removeEventListener('keydown', esc)
    }
  }, [menyId])

  async function handleDelete(e: React.MouseEvent, routeId: string, label: string) {
    e.preventDefault()
    e.stopPropagation()
    setMenyId(null)
    if (deletingId) return
    if (!confirm(`Radera rutten "${label}"?`)) return
    setDeletingId(routeId)
    const supabase = createClient()
    const { error } = await supabase.from('planned_routes').delete().eq('id', routeId)
    setDeletingId(null)
    if (error) {
      alert('Kunde inte radera rutten. Försök igen.')
      return
    }
    setRoutes(prev => prev.filter(r => r.id !== routeId))
  }

  if (routes.length === 0) {
    return (
      <section style={{ marginBottom: 32 }}>
        <EmptyState
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ width: 28, height: 28 }}>
              <circle cx="5" cy="6" r="2" />
              <circle cx="19" cy="18" r="2" />
              <path d="M5 8c0 5 6 3 9 8" />
            </svg>
          }
          title="Inga sparade rutter ännu"
          body="Planera din första rutt så hittar du den här när du behöver den."
          cta={{ label: 'Planera ny rutt', href: '/planera/ny' }}
          marginTop={0}
        />
      </section>
    )
  }

  return (
    <section id="mina-rutter" style={{ marginBottom: 4, scrollMarginTop: 'calc(env(safe-area-inset-top, 0px) + 72px)' }}>
      {/* 2026-12-15 (Tom, förslag A): rubriken i Playfair med antalet bredvid. */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '0 2px 12px' }}>
        <h2 style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 22, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>Mina rutter</h2>
        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt3)' }}>{routes.length}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {routes.map(route => {
          const label = `${route.start_name} → ${route.end_name}`
          const isDeleting = deletingId === route.id
          return (
            <Link
              key={route.id}
              href={`/planera/${route.id}`}
              style={{ textDecoration: 'none', opacity: isDeleting ? 0.4 : 1, pointerEvents: isDeleting ? 'none' : 'auto' }}
            >
              <div className="planera-yta" style={{
                background: 'var(--white)', borderRadius: 20, padding: '12px 8px 12px 12px',
                boxShadow: '0 1px 2px rgba(10,30,50,0.05), 0 8px 24px rgba(10,30,50,0.07)',
                display: 'flex', alignItems: 'center', gap: 14,
              }}>
                {/* 2026-12-10: kartbild av rutten (RuttMiniatyr); tills den är klar,
                    och om den inte går att rita, den ritade formen som förut. */}
                {route.karta ? (
                  <RuttMiniatyr
                    punkter={route.punkter ?? []}
                    storlek={78}
                    radie={16}
                    reserv={
                      <div style={{
                        width: 78, height: 78, borderRadius: 16,
                        background: 'rgba(10,123,140,0.08)',
                        border: '1px solid rgba(10,123,140,0.10)',
                        overflow: 'hidden', boxSizing: 'border-box',
                      }}>
                        <svg viewBox="0 0 60 60" width={78} height={78} style={{ display: 'block' }}>
                          <path d={route.karta.d} fill="none" stroke="var(--sea)" strokeOpacity={0.18} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
                          <path d={route.karta.d} fill="none" stroke="var(--sea)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
                          <circle cx={route.karta.start[0]} cy={route.karta.start[1]} r={3.2} fill="var(--white)" stroke="var(--sea)" strokeWidth={1.8} />
                          <circle cx={route.karta.slut[0]} cy={route.karta.slut[1]} r={3.8} fill="#e8924a" stroke="var(--white)" strokeWidth={1.5} />
                        </svg>
                      </div>
                    }
                  />
                ) : (
                <div style={{
                  width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                  background: 'rgba(10,123,140,0.08)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--sea)',
                }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ width: 18, height: 18 }}>
                    <circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/>
                    <path d="M5 8c0 5 6 3 9 8"/>
                  </svg>
                </div>
                )}
                {/* Innehåll */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--txt)', marginBottom: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {label}
                  </div>
                  {/* Restid för användarens båttyp och längd: samma tal som ruttsidan
                      (sjövägen och routeTime.ts). Visas bara när vägen är känd. */}
                  {route.langdKm !== null && <Restid km={route.langdKm} batt={batt} />}
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    {/* 2026-12-10 (Tom, "Gör 1–3"): bara det som faktiskt finns längs rutten. */}
                    {(route.hittat ?? []).map(i => {
                      const nal = INTEREST_NAL[i]
                      return (
                        <span key={i} style={nal ? TAGG_STIL : { ...TAGG_STIL, padding: '2px 9px' }}>
                          {nal && <NalBricka kategori={nal} />}
                          {i.charAt(0).toUpperCase() + i.slice(1)}
                        </span>
                      )
                    })}
                    {route.langsVagen > 0 && (
                      <span style={{ ...TAGG_STIL, padding: '2px 9px', color: 'var(--txt3)' }}>
                        {route.langsVagen} längs vägen
                      </span>
                    )}
                  </div>
                </div>
                {/* Meny med Radera */}
                <div
                  ref={menyId === route.id ? menyRef : undefined}
                  style={{ position: 'relative', flexShrink: 0 }}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      setMenyId(id => id === route.id ? null : route.id)
                    }}
                    aria-label={`Fler val för ${label}`}
                    aria-haspopup="menu"
                    aria-expanded={menyId === route.id}
                    disabled={isDeleting}
                    style={{
                      width: 36, height: 36, borderRadius: 10,
                      background: menyId === route.id ? 'rgba(10,123,140,0.08)' : 'transparent',
                      border: 'none',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: isDeleting ? 'default' : 'pointer',
                      color: 'var(--txt3)',
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden style={{ width: 18, height: 18 }}>
                      <circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/>
                    </svg>
                  </button>
                  {menyId === route.id && (
                    <div
                      role="menu"
                      tabIndex={-1}
                      onClick={(e) => { e.preventDefault(); e.stopPropagation() }}
                      style={{
                        position: 'absolute', top: 'calc(100% + 4px)', right: 0, zIndex: 20,
                        minWidth: 160, padding: 6, borderRadius: 12,
                        background: 'var(--white)',
                        border: '1px solid rgba(10,123,140,0.12)',
                        boxShadow: '0 8px 24px rgba(0,45,60,0.16)',
                      }}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(e) => handleDelete(e, route.id, label)}
                        style={{
                          width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                          padding: '10px 12px', borderRadius: 8, border: 'none',
                          background: 'transparent', cursor: 'pointer',
                          color: '#dc2626', fontSize: 14, fontWeight: 600, fontFamily: 'inherit',
                          textAlign: 'left',
                        }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ width: 16, height: 16 }}>
                          <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14zM10 11v6M14 11v6"/>
                        </svg>
                        Radera rutt
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </Link>
          )
        })}
      </div>
      {/* Båda krävs av sina licenser. Miniatyrerna är för små för en egen rad. */}
      {routes.some(r => r.karta) && (
        <div style={{ fontSize: 10, color: 'var(--txt3)', marginTop: 8, textAlign: 'right' }}>
          Kartbilder © OpenMapTiles © OpenStreetMap
        </div>
      )}
    </section>
  )
}
