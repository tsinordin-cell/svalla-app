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
import FranTill from './FranTill'
import FardigaTurer from './FardigaTurer'
import type { FardigTur } from './fardigaTurer'

/** Heron (2026-12-15, Tom valde förslag A "Havsband"): samma djupblå som toppraden B2 Havet. */
const HAV = 'linear-gradient(160deg, #13202f 0%, #1b3550 50%, #1e5c82 100%)'

export default function PlaneraVy({
  inloggad,
  myRoutes,
  vader,
  batt,
  turer = [],
  medTopprad = false,
}: {
  inloggad: boolean
  myRoutes: PlannedRoute[]
  vader: ReactNode
  /** Båttypen ur profilen, för restiden på korten. Saknas den räknas segelbåt. */
  batt?: BoatProfile | null
  /** Färdiga turer att börja med när man inte har några egna rutter. */
  turer?: FardigTur[]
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

      {/* Hero (2026-12-15, Tom: förslag A "Havsband", "ser mycket mer premium ut").
          Rubrik, en rad om vad sidan gör, vädret och Från/Till direkt på sidan.
          Knappen tar en till guiden med start och mål ifyllda (steg 3 av 3).
          Förut: rubrik, knappen Planera ny rutt och vädret på det turkosa fältet. */}
      <div style={{ position: 'relative', background: HAV, padding: '22px 20px 46px', overflow: 'hidden' }}>
        <div className="planera-innehall">
          <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)', marginBottom: 6 }}>
            Ruttplaneraren
          </div>
          <h1 style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 30, fontWeight: 700, lineHeight: 1.12, color: '#fff', margin: '0 0 8px', letterSpacing: '-0.01em' }}>
            Planera din skärgårdsrutt
          </h1>
          <p style={{ fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,0.78)', margin: '0 0 16px', maxWidth: 340 }}>
            Välj start och mål, så hittar Svalla krogar, bad och bryggor längs vägen.
          </p>
          {/* Väder för innerskärgården, serverrenderat (se WeatherPillServer), i en glasruta. */}
          <div style={{
            marginBottom: 14, display: 'inline-flex', maxWidth: '100%', padding: '8px 12px', borderRadius: 14,
            background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.14)',
            backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
          }}>
            {vader}
          </div>
          <FranTill />
        </div>
        {/* Vågen i underkanten, samma form som i toppraden. */}
        <svg aria-hidden viewBox="0 0 390 28" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -1, width: '100%', height: 28, display: 'block' }}>
          <path d="M0 18 C 65 4, 130 4, 195 14 S 325 26, 390 10 L 390 28 L 0 28 Z" fill="var(--bg)" />
        </svg>
      </div>

      <div style={{ padding: '8px 16px 0' }}>
      <div className="planera-innehall">

        {/* Mina rutter */}
        {inloggad && myRoutes.length > 0 && (
          <MyRoutesList initialRoutes={myRoutes} batt={batt ?? 'segel'} />
        )}

        {/* Inga egna rutter, inloggad eller inte (2026-12-15, Tom: "Kör" på punkt 1):
            färdiga turer att börja med. Ersätter rutan "Inga rutter ännu" och, utloggad,
            exempelrutan med Prova planera och Logga in. */}
        {(!inloggad || myRoutes.length === 0) && <FardigaTurer turer={turer} />}

        {!inloggad && (
          <Link href="/logga-in" className="planera-yta" style={{
            display: 'flex', alignItems: 'center', gap: 12, marginTop: 4, padding: '14px 16px', borderRadius: 18,
            background: 'var(--white)', textDecoration: 'none',
            boxShadow: '0 1px 2px rgba(19,32,47,0.05), 0 6px 18px rgba(19,32,47,0.06)',
          }}>
            <span className="planera-ikon" style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(30,92,130,0.10)', color: '#1e5c82', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon name="user" size={19} stroke={2} />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--txt)' }}>Logga in för att spara</span>
              <span className="planera-sekundar" style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', lineHeight: 1.45, marginTop: 2 }}>Du kan planera utan konto. Med konto hittar du rutterna här.</span>
            </span>
            <Pil />
          </Link>
        )}

        {/* Vinterrad (2026-12-09, Tom: punkt 6) */}
        <VinterRad />

        {/* Thorkel och Utvalda turer (2026-12-10, Tom: punkt 5; 2026-12-15 förslag A:
            två lika stora rutor i stället för en delad rad). */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
          <Ruta href="/guide" bild={<ThorkelAvatar size={44} />} titel="Fråga Thorkel" under="Vår skärgårdsguide" />
          <Ruta href="/rutter" titel="Utvalda turer" under="Rutter vi valt ut" bild={
            <span className="planera-ikon" style={{ width: 44, height: 44, borderRadius: 14, background: 'rgba(30,92,130,0.10)', color: '#1e5c82', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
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

function Ruta({ href, bild, titel, under }: { href: string; bild: ReactNode; titel: string; under: string }) {
  return (
    <Link href={href} className="planera-yta" style={{
      display: 'flex', flexDirection: 'column', gap: 10, padding: 14, borderRadius: 18,
      background: 'var(--white)', textDecoration: 'none',
      boxShadow: '0 1px 2px rgba(10,30,50,0.05), 0 8px 24px rgba(10,30,50,0.06)',
    }}>
      <span style={{ display: 'flex' }}>{bild}</span>
      <span>
        <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700, color: 'var(--txt)' }}>{titel}</span>
        <span className="planera-sekundar" style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', marginTop: 1 }}>{under}</span>
      </span>
    </Link>
  )
}

function Pil() {
  return <span style={{ color: 'var(--txt3)', display: 'flex', flexShrink: 0 }}><Icon name="chevronRight" size={16} stroke={2.2} /></span>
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
    <Link href="/rutter?vy=farjor" className="planera-yta" style={{
      display: 'flex', alignItems: 'center', gap: 12, marginTop: 20, padding: '14px 16px', borderRadius: 18,
      background: 'var(--white)', borderLeft: '4px solid #1e5c82',
      boxShadow: '0 1px 2px rgba(19,32,47,0.05), 0 6px 18px rgba(19,32,47,0.06)', textDecoration: 'none',
    }}>
      <span className="planera-ikon" aria-hidden style={{ width: 40, height: 40, borderRadius: 12, background: '#1e5c82', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon name="ship" size={20} stroke={1.9} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--txt)' }}>Vintertid på båtarna</span>
        <span className="planera-sekundar" style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', lineHeight: 1.45, marginTop: 2 }}>
          Waxholmsbolaget kör vintertabell 13 december till 11 april. Kolla tiderna innan du åker.
        </span>
      </span>
      <Pil />
    </Link>
  )
}
