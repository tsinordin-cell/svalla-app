import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { createServerSupabaseClient as createClient } from '@/lib/supabase-server'
import { haversineKm, INTEREST_LABELS, type Interest, type ScoredStop } from '@/lib/planner'
import { islandsAlongRoute } from '@/lib/islandsAlongRoute'
import MyRoutesList from './MyRoutesList'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import Icon from '@/components/Icon'
import AppTopBar from '@/components/AppTopBar'
import WeatherPillServer from '@/components/WeatherPillServer'
import { ogSida } from '@/lib/og-standard'
import { ISLAND_COORDS } from '@/lib/islandCoords'
import { ruttPath, ruttStartSlut } from '@/lib/dela-klistermarken'
import { getViewerId } from '@/lib/authClaims'

export const metadata: Metadata = {
  title: 'Planera din skärgårdsrutt',
  description: 'Välj start, mål och intressen. Svalla hittar de bästa stoppen längs din rutt: krogar, bastur, bryggor och naturupplevelser.',
  openGraph: {
    images: ogSida('https://svalla.se/planera'),
    title: 'Planera din skärgårdsrutt | Svalla',
    description: 'Smart ruttplanerare för Stockholms skärgård.',
    url: 'https://svalla.se/planera',
  },
  alternates: { canonical: 'https://svalla.se/planera' },
}

export const dynamic = 'force-dynamic'

/**
 * Vädret på Planera gällde förut en punkt utan namn (59.32, 18.20). Nu en
 * namngiven ort ur islandCoords, så man vet var vädret gäller. Vaxholm är
 * porten till innerskärgården, dit de flesta rutter börjar.
 */
const VADERORT = ISLAND_COORDS.find(o => o.slug === 'vaxholm') ?? { name: 'Vaxholm', lat: 59.4022, lng: 18.3520 }

type PlannedRoute = {
  id: string
  start_name: string
  end_name: string
  interests: string[]
  status: string
  created_at: string
  /** Sjövägen i km, samma tal som ruttsidan visar. null när den inte är känd. */
  langdKm: number | null
  /** Sjövägens form för minikartan på kortet, i en ruta på KARTRUTA px. null när längden är okänd. */
  karta: { d: string; start: [number, number]; slut: [number, number] } | null
  /** Samma antal som rubriken Längs vägen på ruttsidan: öar längs linjen plus stoppen. */
  langsVagen: number
  /** De slags stopp som faktiskt hittades längs rutten, i den ordning man valde intressena. */
  hittat: Interest[]
}

type RuttRad = Omit<PlannedRoute, 'langdKm' | 'karta' | 'langsVagen' | 'hittat'> & {
  suggested_stops: ScoredStop[] | null
  start_lat: number; start_lng: number; end_lat: number; end_lng: number
  cached_path: [number, number][] | null
  cached_quality: string | null
}

/** Samma uträkning som ruttsidan (PlaneraRouteSection.tsx): summan av vägens delsträckor. */
function vagKm(path: [number, number][]): number {
  let d = 0
  for (let i = 1; i < path.length; i++) {
    d += haversineKm(path[i - 1]![0], path[i - 1]![1], path[i]![0], path[i]![1])
  }
  return d
}

/**
 * 2026-12-09 (Tom, "Kör 1–3"): längd på ruttkortet. Bara från vägen som redan
 * är beräknad och sparad (cached_path), ingen ny uträkning eller gissning.
 * Ingen längd när vägen saknas, när ingen vattenväg finns, eller när vägen är
 * mer än 2,5 gånger fågelvägen: då varnar ruttsidan för orimlig omväg, och
 * kortet ska inte visa en siffra utan den varningen (OMVAG_TROSKEL där).
 */
function sjovagKm(r: RuttRad): number | null {
  const path = Array.isArray(r.cached_path) ? r.cached_path : null
  if (!path || path.length < 2) return null
  if (!r.cached_quality || r.cached_quality === 'unavailable') return null
  const km = Math.round(vagKm(path))
  if (km <= 0) return null
  const fagel = Math.round(haversineKm(r.start_lat, r.start_lng, r.end_lat, r.end_lng))
  if (fagel > 0.5 && km / fagel > 2.5 && (r.cached_quality === 'precomputed' || r.cached_quality === 'grid')) return null
  return km
}

/**
 * 2026-12-10 (Tom, "Gör förhandsvisning"): liten karta av sjövägen på ruttkortet.
 * Ritas bara när kortet också visar längd (samma villkor som sjovagKm), så en
 * väg som ruttsidan varnar för aldrig ritas. Samma projektion som delningskorten
 * (dela-klistermarken.ts). Bara formen skickas till webbläsaren, inte vägen.
 */
const KARTRUTA = 60
/**
 * 2026-12-10 (Tom, "Gör 1–3"): kortet visade de intressen man valde som om de
 * fanns längs rutten, och "N stopp" räknade bara stoppen medan ruttsidan
 * räknar öar plus stopp. Nu räknas båda på samma sätt som ruttsidan
 * ([id]/page.tsx): islandsAlongRoute + suggested_stops, och taggarna är bara
 * de slags stopp som faktiskt finns bland stoppen.
 */
const INTRESSE_FOR_SKAL = Object.fromEntries(
  (Object.entries(INTEREST_LABELS) as [Interest, string][]).map(([k, v]) => [v, k]),
) as Record<string, Interest>

function langsVagenFor(r: RuttRad): { langsVagen: number; hittat: Interest[] } {
  const stopp = Array.isArray(r.suggested_stops) ? r.suggested_stops : []
  const oar = islandsAlongRoute(r.start_lat, r.start_lng, r.end_lat, r.end_lng)
  const funna = new Set<Interest>()
  for (const s of stopp) {
    const k = INTRESSE_FOR_SKAL[s.reason]
    if (k) funna.add(k)
  }
  const valda = Array.isArray(r.interests) ? r.interests : []
  const hittat = [
    ...valda.filter((k): k is Interest => funna.has(k as Interest)),
    ...[...funna].filter(k => !valda.includes(k)),
  ]
  return { langsVagen: oar.length + stopp.length, hittat: [...new Set(hittat)] }
}

function minikarta(r: RuttRad, km: number | null): PlannedRoute['karta'] {
  if (km === null || !Array.isArray(r.cached_path)) return null
  const pts = r.cached_path
    .filter((p): p is [number, number] => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
    .map(([lat, lng]) => ({ lat, lng }))
  if (pts.length < 2) return null
  const d = ruttPath(pts, KARTRUTA, KARTRUTA, 0.18, 60)
  const ss = ruttStartSlut(pts, KARTRUTA, KARTRUTA, 0.18)
  if (!d || !ss) return null
  return { d, start: ss.start, slut: ss.slut }
}

export default async function PlaneraPage() {
  const supabase = await createClient()
  // getViewerId verifierar token (getClaims); session.user ur cookien är overifierad
  const viewerId = await getViewerId(supabase)

  let myRoutes: PlannedRoute[] = []
  if (viewerId) {
    const { data } = await supabase
      .from('planned_routes')
      .select('id, start_name, end_name, interests, suggested_stops, status, created_at, start_lat, start_lng, end_lat, end_lng, cached_path, cached_quality')
      .eq('user_id', viewerId)
      .order('created_at', { ascending: false })
      .limit(20)
    // Vägen räknas om till km här på servern, så den inte skickas till webbläsaren.
    myRoutes = ((data ?? []) as RuttRad[]).map(r => {
      const km = sjovagKm(r)
      return {
        id: r.id, start_name: r.start_name, end_name: r.end_name,
        interests: r.interests,
        status: r.status, created_at: r.created_at,
        langdKm: km,
        karta: minikarta(r, km),
        ...langsVagenFor(r),
      }
    })
  }

  return (
    <PlaneraVy
      inloggad={!!viewerId}
      myRoutes={myRoutes}
      vader={<WeatherPillServer lat={VADERORT.lat} lng={VADERORT.lng} plats={VADERORT.name} />}
    />
  )
}

function PlaneraVy({
  inloggad,
  myRoutes,
  vader,
}: {
  inloggad: boolean
  myRoutes: PlannedRoute[]
  vader: ReactNode
}) {
  return (
    <div style={{
      minHeight: '100dvh', background: 'var(--bg)',
      // 2026-12-09 (Tom): den flytande Tipsa oss-knappen låg över "Se alla" på
      // sista kortet. --fb-top är avståndet upp till knappens överkant
      // (globals.css), så sidans slut hamnar ovanför knappen.
      paddingBottom: 'calc(var(--fb-top) + 16px)',
    }}>
      {/* 2026-11-23 (menyförslaget): samma topprad som övriga huvudsidor. Planera
          saknade sök-, meddelande- och notisknapp. */}
      {/* 2026-11-24 (Tom): loggan i stället för sidnamnet, som Flöde, Forum och Topplista. */}
      <AppTopBar doljPaDesktop />

      {/* Delade flikar: Planera / Rutter / Öar / Färjor. Länkar till egna sidor,
          så en navigering med aria-current, som på /rutter (granskningen 2026-11-22). */}
      <nav aria-label="Vy" style={{
        display: 'flex', gap: 0, padding: '0 16px',
        background: 'var(--glass-96)',
        borderBottom: '1px solid rgba(10,123,140,0.10)',
      }}>
        {([
          { label: 'Planera', href: '/planera',          active: true },
          { label: 'Rutter',  href: '/rutter',           active: false },
          { label: 'Öar',     href: '/rutter?vy=oar',    active: false },
          { label: 'Färjor',  href: '/rutter?vy=farjor', active: false },
        ]).map(t => (
          <Link key={t.href} href={t.href} aria-current={t.active ? 'page' : undefined} style={{
            flex: 1, textAlign: 'center', padding: '12px 0 10px',
            fontSize: 14, fontWeight: t.active ? 700 : 600,
            color: t.active ? 'var(--sea)' : 'var(--txt3)',
            textDecoration: 'none',
            borderBottom: t.active ? '2.5px solid var(--sea)' : '2.5px solid transparent',
            transition: 'color 160ms ease, border-color 160ms ease',
            marginBottom: -1,
          }}>{t.label}</Link>
        ))}
      </nav>

      {/* Hero */}
      <div style={{
        background: 'var(--grad-sea)',
        padding: '16px 16px 28px',
      }}>
        <div className="planera-innehall">
          {/* 2026-12-09 (Tom, "Kör 1–3"): etiketten Ruttplanerare och underrubriken
              borttagna, så Mina rutter syns utan att skrolla. */}
          <h1 style={{ fontSize: 26, fontWeight: 900, color: '#fff', margin: '0 0 16px', lineHeight: 1.15 }}>
            Planera din skärgårdsrutt
          </h1>
          <Link href="/planera/ny" className="planera-ny-rutt" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '13px 24px', borderRadius: 50,
            background: '#fff', color: 'var(--sea)',
            fontSize: 14, fontWeight: 800, textDecoration: 'none',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          }}>
            <Icon name="map" size={16} stroke={2} />
            Planera ny rutt
          </Link>
          {/* Väder för innerskärgården — hjälper användaren bedöma om det är värt
              att ge sig ut. Serverrenderad sedan 2026-08-05: klientwidgeten satt
              fast i "Laddar väder…" eftersom hero-delträdet aldrig hydrerades. */}
          <div style={{ marginTop: 16 }}>
            {vader}
          </div>
        </div>
      </div>

      <div style={{ padding: '20px 16px' }}>
      <div className="planera-innehall">

        {/* Mina rutter */}
        {inloggad && myRoutes.length > 0 && (
          <MyRoutesList initialRoutes={myRoutes} />
        )}

        {/* Inte inloggad — Visa exempel-rutt */}
        {!inloggad && (
          <>
            <div className="planera-yta" style={{
              background: 'var(--white)', borderRadius: 16, padding: '24px',
              border: '1px solid rgba(10,123,140,0.08)', marginBottom: 24,
            }}>
              <div style={{
                display: 'flex', alignItems: 'flex-start', gap: 16,
              }}>
                <div className="planera-ikon" style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  width: 56, height: 56, borderRadius: 14,
                  background: 'rgba(10,123,140,0.08)', color: 'var(--sea)',
                  flexShrink: 0,
                }}>
                  <Icon name="map" size={28} stroke={1.8} />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--txt)', margin: '0 0 4px' }}>Planera en rutt utan att logga in</p>
                  <p className="planera-sekundar" style={{ fontSize: 13, color: 'var(--txt3)', margin: '0 0 14px', lineHeight: 1.5 }}>
                    Testa ruttplaneringen direkt: se hur Svalla hittar krogar, hamnar och stopp längs vägen. Logga in när du vill spara och dela.
                  </p>
                  <div className="planera-inre" style={{
                    background: 'rgba(10,123,140,0.04)', borderRadius: 12, padding: '12px 16px',
                    fontSize: 13, color: 'var(--txt)', lineHeight: 1.6, marginBottom: 14,
                  }}>
                    <div style={{ fontWeight: 600, marginBottom: 6, color: 'var(--sea)' }}>Exempel: Strömkajen → Sandhamn</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12 }}>
                      <div>Distans: ~50 km</div>
                      <div>Segling: ~5h</div>
                      <div>Motorbåt: ~1h 30m</div>
                      <div>Stopp: 12+</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24,
            }}>
              <Link href="/planera/ny" style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '14px 20px', borderRadius: 50,
                background: 'var(--grad-sea)', color: '#fff', fontSize: 14, fontWeight: 700, textDecoration: 'none',
                transition: 'transform 120ms, box-shadow 120ms',
              }}>
                <Icon name="map" size={16} stroke={2} />
                Prova planera
              </Link>
              <Link href="/logga-in" style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '14px 20px', borderRadius: 50,
                background: 'rgba(10,123,140,0.08)', color: 'var(--sea)', fontSize: 14, fontWeight: 700, textDecoration: 'none',
                border: '1.5px solid rgba(10,123,140,0.16)',
                transition: 'transform 120ms, background 120ms',
              }}>
                <Icon name="user" size={16} stroke={2} />
                Logga in
              </Link>
            </div>
          </>
        )}

        {/* Tom state */}
        {inloggad && myRoutes.length === 0 && (
          <div className="planera-yta" style={{
            background: 'var(--white)', borderRadius: 16, padding: '32px 20px',
            border: '1px solid rgba(10,123,140,0.08)', textAlign: 'center',
          }}>
            <div className="planera-ikon" style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: 60, height: 60, borderRadius: 16,
              background: 'rgba(10,123,140,0.08)', color: 'var(--sea)',
              marginBottom: 14,
            }}>
              <Icon name="map" size={32} stroke={1.6} />
            </div>
            <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--txt)', margin: '0 0 6px' }}>Inga rutter ännu</p>
            {/* Knappen "Planera din första rutt" togs bort: heron har redan
                "Planera ny rutt" till samma sida (beslut 9, 2026-11-22). */}
            <p className="planera-sekundar" style={{ fontSize: 13, color: 'var(--txt3)', margin: 0 }}>
              Tryck på Planera ny rutt ovan för att se vilka stopp som passar din första skärgårdsrutt.
            </p>
          </div>
        )}

        {/* Vinterrad (2026-12-09, Tom: punkt 6) */}
        <VinterRad />

        {/* Länk till Thorkel. Vitt kort som ruttkortet (2026-12-09, Tom: punkt 4);
            förut grått rgba(10,123,140,0.05) och såg avstängt ut. */}
        <div className="planera-yta" style={{
          background: 'var(--white)', borderRadius: 16, padding: '16px',
          border: '1px solid rgba(10,123,140,0.08)', marginTop: 8,
          display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <ThorkelAvatar size={56} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt)', marginBottom: 3 }}>Fråga Thorkel</div>
            <div className="planera-sekundar" style={{ fontSize: 12, color: 'var(--txt3)', lineHeight: 1.45 }}>Berätta vad du letar efter, vår skärgårdsguide svarar på sekunder.</div>
          </div>
          <Link href="/guide" className="planera-chip" style={{
            fontSize: 12, fontWeight: 700, color: 'var(--sea)', textDecoration: 'none',
            padding: '7px 14px', borderRadius: 20, background: 'rgba(10,123,140,0.1)',
            flexShrink: 0,
          }}>
            Testa →
          </Link>
        </div>

        {/* Länk till kurerade turer. Vitt kort som ovan (punkt 4). */}
        <div className="planera-yta" style={{
          background: 'var(--white)', borderRadius: 16, padding: '14px 16px',
          border: '1px solid rgba(10,123,140,0.08)', marginTop: 8,
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <span className="planera-ikon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 10, background: 'rgba(10,123,140,0.10)', color: 'var(--sea)' }}>
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 20h20M12 4v12M12 4L5 16h14L12 4Z" />
            </svg>
          </span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)', marginBottom: 2 }}>Utforska utvalda turer</div>
            <div className="planera-sekundar" style={{ fontSize: 12, color: 'var(--txt3)' }}>Redaktionella rutter med vägpunkter, svårighetsgrad och tips.</div>
          </div>
          <Link href="/rutter" className="planera-chip" style={{
            fontSize: 12, fontWeight: 700, color: 'var(--sea)', textDecoration: 'none',
            padding: '6px 12px', borderRadius: 20, background: 'rgba(10,123,140,0.1)',
          }}>
            Se alla →
          </Link>
        </div>
      </div>
      </div>
    </div>
  )
}

/**
 * Vinterrad (2026-12-09, Tom valde punkt 6): de flesta båtar går efter
 * vintertabell, och den som planerar en tur ska kolla tiderna först.
 * Visas 1 december 2026 till 11 april 2027 (svensk tid), annars inget.
 *
 * KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf — "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027" (läst 2026-12-09)
 *   Samma period i 28 av 30 av Waxholmsbolagets vintertabeller (mätt 2026-11-28, se /vintertidtabeller).
 * Nästa säsong: byt datumen mot de nya tabellerna, annars visas raden inte.
 */
const VINTER_VISA_FRAN = '2026-12-01'
const VINTER_VISA_TILL = '2027-04-11'

function VinterRad() {
  const idag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
  if (idag < VINTER_VISA_FRAN || idag > VINTER_VISA_TILL) return null
  return (
    <div className="planera-yta" style={{
      background: 'var(--white)', borderRadius: 16, padding: '14px 16px',
      border: '1px solid rgba(10,123,140,0.08)', marginTop: 8,
      display: 'flex', alignItems: 'center', gap: 12,
    }}>
      <span className="planera-ikon" aria-hidden style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 10, background: 'rgba(10,123,140,0.10)', color: 'var(--sea)', flexShrink: 0 }}>
        <Icon name="ship" size={18} stroke={1.9} />
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)', marginBottom: 2 }}>Vintertid på båtarna</div>
        <div className="planera-sekundar" style={{ fontSize: 12, color: 'var(--txt3)', lineHeight: 1.45 }}>
          Waxholmsbolaget kör vintertabell 13 december till 11 april. Kolla tiderna innan du åker.
        </div>
      </div>
      <Link href="/rutter?vy=farjor" className="planera-chip" style={{
        fontSize: 12, fontWeight: 700, color: 'var(--sea)', textDecoration: 'none',
        padding: '6px 12px', borderRadius: 20, background: 'rgba(10,123,140,0.1)',
        flexShrink: 0,
      }}>
        Färjor →
      </Link>
    </div>
  )
}
