/**
 * Själva Planera-sidan utan datahämtning (2026-12-10). page.tsx hämtar
 * rutterna och vädret; förhandsvisningen /designforslag/planera-lista ritar
 * samma vy med två riktiga rutter, så att korten kan visas utan inloggning.
 */
import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'
import PlaneraKarta from './PlaneraKarta'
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

      {/* 2026-12-15 (Tom valde förslag 1 "Kartan först": "Kör 1: vill prova använda det"):
          kartan med dina rutter överst och ett ark med ruttkorten, i stället för det
          blå fältet och listan. Se PlaneraKarta.tsx. */}
      <PlaneraKarta
        inloggad={inloggad}
        initialRoutes={myRoutes}
        batt={batt ?? 'segel'}
        vader={vader}
        utloggad={<>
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
          </>}
      />

      <div style={{ padding: '8px 16px 20px' }}>
      <div className="planera-innehall">

        {/* Genvägarna i en grupperad lista, som inställningar i iOS (förslag 1, 2026-12-15).
            Samma tre som förut: Utvalda turer, Fråga Thorkel och vinterraden. */}
        <div className="planera-yta" style={{
          background: 'var(--white)', borderRadius: 18, overflow: 'hidden',
          boxShadow: '0 2px 12px rgba(10,30,50,0.05)',
        }}>
          <ListRad href="/rutter" titel="Utvalda turer" under="Rutter vi valt ut" ikon={
            <span className="planera-ikon" style={RUND_IKON}>
              <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 20h20M12 4v12M12 4L5 16h14L12 4Z" />
              </svg>
            </span>
          } />
          <ListLinje />
          <ListRad href="/guide" titel="Fråga Thorkel" under="Vår skärgårdsguide" ikon={<ThorkelAvatar size={34} />} />
          <VinterRad />
        </div>
      </div>
      </div>
    </div>
  )
}

const RUND_IKON: CSSProperties = {
  width: 34, height: 34, borderRadius: 10, background: 'rgba(10,123,140,0.10)', color: 'var(--sea)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}

function ListLinje() {
  return <div aria-hidden style={{ height: 1, background: 'rgba(10,123,140,0.10)', marginLeft: 62 }} />
}

function ListRad({ href, ikon, titel, under }: { href: string; ikon: ReactNode; titel: string; under: string }) {
  return (
    <Link href={href} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', textDecoration: 'none', color: 'var(--txt)' }}>
      <span style={{ flexShrink: 0, display: 'flex' }}>{ikon}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700 }}>{titel}</span>
        <span className="planera-sekundar" style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', marginTop: 1, lineHeight: 1.4 }}>{under}</span>
      </span>
      <span style={{ color: 'var(--txt3)', display: 'flex', flexShrink: 0 }}><Icon name="chevronRight" size={16} stroke={2.2} /></span>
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
    <>
      <ListLinje />
      <ListRad href="/rutter?vy=farjor" titel="Vintertid på båtarna"
        under="Waxholmsbolaget kör vintertabell 13 december till 11 april. Kolla tiderna innan du åker."
        ikon={<span className="planera-ikon" style={RUND_IKON}><Icon name="ship" size={18} stroke={1.9} /></span>} />
    </>
  )
}
