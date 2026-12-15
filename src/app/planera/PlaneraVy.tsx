/**
 * Själva Planera-sidan utan datahämtning (2026-12-10). page.tsx hämtar
 * rutterna och vädret; förhandsvisningen /designforslag/planera-lista ritar
 * samma vy med två riktiga rutter, så att korten kan visas utan inloggning.
 */
import type { ReactNode } from 'react'
import Link from 'next/link'
import MyRoutesList from './MyRoutesList'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import Icon from '@/components/Icon'
import AppTopBar from '@/components/AppTopBar'
import type { PlannedRoute } from './ruttkort'
import type { BoatProfile } from '@/lib/routeTime'

export default function PlaneraVy({
  inloggad,
  myRoutes,
  vader,
  batt,
  medTopprad = false,
}: {
  inloggad: boolean
  myRoutes: PlannedRoute[]
  vader: ReactNode
  /** Båttypen ur profilen, för restiden på korten. Saknas den räknas segelbåt. */
  batt?: BoatProfile | null
  /** Bara för förhandsvisningens före-bild (/designforslag/planera-lista?fore=1). */
  medTopprad?: boolean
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
      {/* 2026-12-15 (Tom: "Funderar på att skippa top baren helt på denna sida", som Instagram
          som bara har topprad i flödet): ingen topprad på Planera. Flikraden ligger överst och
          heron direkt under, som förut. Statusraden i appen täcks redan av html:s padding
          (safe area). På dator var raden redan dold (doljPaDesktop), så där ändras inget. */}
      {medTopprad && <AppTopBar doljPaDesktop />}

      {/* Delade flikar: Planera / Rutter / Öar / Färjor. Länkar till egna sidor,
          så en navigering med aria-current, som på /rutter (granskningen 2026-11-22). */}
      <nav aria-label="Vy" className={medTopprad ? undefined : 'planera-flikar'} style={{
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

      {/* Hero. 2026-12-10 (Tom, punkt 3): mindre blått fält så att första
          rutten syns tidigare. Samma ordning som förut (rubrik, knapp, väder),
          men vädret är en rad utan ruta och luften runt om är mindre. */}
      <div style={{
        background: 'var(--grad-sea)',
        padding: '14px 16px 18px',
      }}>
        <div className="planera-innehall">
          <h1 style={{ fontSize: 26, fontWeight: 900, color: '#fff', margin: '0 0 12px', lineHeight: 1.15 }}>
            Planera din skärgårdsrutt
          </h1>
          <Link href="/planera/ny" className="planera-ny-rutt" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '12px 22px', borderRadius: 50,
            background: '#fff', color: 'var(--sea)',
            fontSize: 14, fontWeight: 800, textDecoration: 'none',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          }}>
            <Icon name="map" size={16} stroke={2} />
            Planera ny rutt
          </Link>
          {/* Väder för innerskärgården, serverrenderat (se WeatherPillServer). */}
          <div style={{ marginTop: 12 }}>
            {vader}
          </div>
        </div>
      </div>

      <div style={{ padding: '20px 16px' }}>
      <div className="planera-innehall">

        {/* Mina rutter */}
        {inloggad && myRoutes.length > 0 && (
          <MyRoutesList initialRoutes={myRoutes} batt={batt ?? 'segel'} />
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

        {/* Thorkel och utvalda turer på en rad (2026-12-10, Tom: punkt 5).
            Ett vitt kort i två halvor; hela halvan är länken. Förut två
            kort med beskrivning och knapp. */}
        <div className="planera-yta" style={{
          background: 'var(--white)', borderRadius: 16, marginTop: 8,
          border: '1px solid rgba(10,123,140,0.08)',
          display: 'grid', gridTemplateColumns: '1fr 1px 1fr', alignItems: 'stretch',
          overflow: 'hidden',
        }}>
          <TipsHalva href="/guide" titel="Fråga Thorkel" under="Vår skärgårdsguide"
            bild={<ThorkelAvatar size={40} />} />
          <span aria-hidden="true" style={{ background: 'rgba(10,123,140,0.10)', margin: '12px 0' }} />
          <TipsHalva href="/rutter" titel="Utvalda turer" under="Rutter vi valt ut"
            bild={
              <span className="planera-ikon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 12, background: 'rgba(10,123,140,0.10)', color: 'var(--sea)' }}>
                <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 20h20M12 4v12M12 4L5 16h14L12 4Z" />
                </svg>
              </span>
            } />
        </div>
      </div>
      </div>
    </div>
  )
}

function TipsHalva({ href, titel, under, bild }: { href: string; titel: string; under: string; bild: ReactNode }) {
  return (
    <Link href={href} style={{
      display: 'flex', alignItems: 'center', gap: 10, padding: '12px 12px 12px 14px',
      textDecoration: 'none', minWidth: 0,
    }}>
      <span style={{ flexShrink: 0, display: 'flex' }}>{bild}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--txt)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{titel}</span>
        <span className="planera-sekundar" style={{ display: 'block', fontSize: 11.5, color: 'var(--txt3)', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{under}</span>
      </span>
      <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
        <path d="m9 6 6 6-6 6" />
      </svg>
    </Link>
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
