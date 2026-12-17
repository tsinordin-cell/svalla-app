import type { ReactNode } from 'react'
import Link from 'next/link'
import MessageBell from '@/components/MessageBell'
import NotificationBell from '@/components/NotificationBell'
import SilentBoundary from '@/components/SilentBoundary'
import Icon from '@/components/Icon'
import { TOPPKNAPP_STIL } from '@/components/toppradStil'
import ToppradLogga from '@/components/ToppradLogga'
import ToppradGom from '@/components/ToppradGom'
import ToppradGenomskinlig from '@/components/ToppradGenomskinlig'

/**
 * Appens topprad, samma på huvudsidorna (menyförslaget, Toms ja 2026-11-23).
 *
 * 2026-12-14 (Tom: "Gå live med B2"): havsbandet. Djupblå toning med vit logga i mitten,
 * sök till vänster, meddelanden och notiser till höger, tunnare ikoner och en skeppsklocka.
 * Under raden en våg (HavVag) som skrollar bort med sidan. Raden är fortfarande 44 + 1 px,
 * så Profilens hero, notispanelen och Flödets mått fungerar som förut. Färgerna ligger i
 * globals.css (.app-topbar--hav), eftersom mörkt tema skriver över headerns bakgrund.
 *
 * Före: Flöde, Profil, Rutter och Topplista hade var sin header. Planera och
 * Utforska saknade meddelanden och notiser, och ett hus ledde till
 * marknadssajten på Flöde och Profil.
 *
 * Till vänster: loggan (till Flöde, eller startsidan utloggad), annars sidans namn.
 * Till höger: sök, meddelanden och notiser. På Profil byts sök mot kugghjulet.
 *
 * Från 1024 px finns sök, meddelanden och notiser i sidomenyn, så knapparna
 * döljs där (klassen app-topbar-atgarder i globals.css). Kugghjulet syns alltid.
 */
export default function AppTopBar({
  titel,
  undertitel,
  variant = 'standard',
  hoger,
  doljPaDesktop = false,
  sticky = true,
  huvudrubrik = false,
  onSok,
  overMorkYta = false,
}: {
  /** Sidans namn. Utan titel visas loggan som länk till Flöde. */
  titel?: ReactNode
  undertitel?: ReactNode
  /** 'profil' byter sök mot kugghjulet till inställningarna. */
  variant?: 'standard' | 'profil'
  /** Extra innehåll längst till höger, efter knapparna (t.ex. Thorkel på Rutter). */
  hoger?: ReactNode
  /** Döljer hela raden från 1024 px, där sidomenyn redan har allt (Flöde, Utforska). */
  doljPaDesktop?: boolean
  sticky?: boolean
  /** Används inte längre: havsbandet har samma bakgrund på alla sidor (2026-12-14). */
  bakgrund?: string
  /** Titeln blir sidans h1. Bara där sidan saknar en egen h1 (Topplista). */
  huvudrubrik?: boolean
  /** Sidan har ett eget sök (Utforska): förstoringsglaset öppnar det i stället för /sok. */
  onSok?: () => void
  /** Raden ligger genomskinlig med vita ikoner över sidans mörka yta (data-topprad-mork-yta)
   *  och blir den vanliga raden när man skrollat förbi den (Profil, Tom 2026-11-25). */
  overMorkYta?: boolean
}) {
  const Rubrik = huvudrubrik ? 'h1' : 'p'
  // Profilen (Tom 2026-12-14 23:29Z: "Jag bad dig aldrig ändra denna. Ändra tillbaka"):
  // samma topprad som före havsbandet. Loggan till vänster, meddelanden, notiser och
  // kugghjulet till höger, genomskinlig över profilens mörka yta.
  if (overMorkYta) {
    return (
      <header
        className={`app-topbar app-topbar--profil${doljPaDesktop ? ' app-topbar--dold-desktop' : ''} app-topbar--genomskinlig mork-yta`}
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          minHeight: 44,
          padding: '2px 8px 2px 16px',
          background: 'var(--header-bg)',
          backdropFilter: 'saturate(1.4) blur(16px)', WebkitBackdropFilter: 'saturate(1.4) blur(16px)',
          borderBottom: '1px solid rgba(10,123,140,0.10)',
          position: sticky ? 'sticky' : 'relative', top: sticky ? 'env(safe-area-inset-top, 0px)' : 0, zIndex: 50,
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          {titel ? (
            <Rubrik className="app-topbar-titel" style={{
              fontSize: 20, fontWeight: 700, color: 'var(--sea)', margin: 0,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {titel}
            </Rubrik>
          ) : (
            <ToppradLogga />
          )}
        </div>
        <TopBarAtgarder variant={variant} onSok={onSok} />
        {hoger}
        {sticky && <ToppradGom />}
        <ToppradGenomskinlig />
      </header>
    )
  }
  const sok = onSok ? (
    <button type="button" onClick={onSok} aria-label="Sök på kartan" className="press-feedback toppknapp" style={{ ...TOPPKNAPP_STIL, border: 'none', padding: 0, cursor: 'pointer' }}>
      <Icon name="search" size={25} stroke={1.5} />
    </button>
  ) : (
    <Link href="/sok" aria-label="Sök" className="press-feedback toppknapp" style={{ ...TOPPKNAPP_STIL, textDecoration: 'none' }}>
      <Icon name="search" size={25} stroke={1.5} />
    </Link>
  )
  // B2 som på bilden (Tom 2026-12-14: "följ bilden", "viktigast är att det ser proportionerligt ut"):
  // överst på sidan är loggan stor och raden sitter lägre i ett högre band. Skrollat blir raden den smala.
  const stor = !titel && !overMorkYta
  const kugghjul = (
    <Link href="/profil/installningar" aria-label="Inställningar" className="press-feedback toppknapp" style={{ ...TOPPKNAPP_STIL, textDecoration: 'none' }}>
      <Icon name="settings" size={24} stroke={1.5} />
    </Link>
  )
  return (
    <>
      <header
        className={`app-topbar app-topbar--hav mork-yta${doljPaDesktop ? ' app-topbar--dold-desktop' : ''}${overMorkYta ? ' app-topbar--genomskinlig' : ''}${stor ? ' app-topbar--stor app-topbar--overst' : ''}`}
        style={{
          display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 6,
          minHeight: 44,
          padding: '2px 8px',
          // Kanten är genomskinlig men finns kvar: raden är 44 + 1 px, som profilens hero räknar med.
          borderBottom: '1px solid transparent',
          position: sticky ? 'sticky' : 'relative', top: sticky ? 'env(safe-area-inset-top, 0px)' : 0, zIndex: 50,
        }}
      >
        <HavLjus />
        <div className="app-topbar-atgarder" style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
          {variant === 'standard' ? sok : kugghjul}
        </div>
        <div style={{ minWidth: 0, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {titel ? (
            <>
              <Rubrik className="app-topbar-titel" style={{
                fontSize: 18, fontWeight: 700, color: '#ffffff', margin: 0,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {titel}
              </Rubrik>
              {undertitel && (
                <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)', margin: '2px 0 0', fontWeight: 500 }}>{undertitel}</p>
              )}
            </>
          ) : (
            <ToppradLogga />
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 2, position: 'relative' }}>
          <div className="app-topbar-atgarder" style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <SilentBoundary><MessageBell hav /></SilentBoundary>
            <SilentBoundary><NotificationBell hav /></SilentBoundary>
          </div>
          {hoger}
        </div>
        {/* 2026-11-25: raden glider undan när man skrollar ner och kommer tillbaka
            när man skrollar upp. Bara där den ligger fast överst (inte kartan på Utforska). */}
        {sticky && <ToppradGom />}
        {overMorkYta && <ToppradGenomskinlig />}
      </header>
      {/* Havsbandets fortsättning med vågen. Ligger i sidan, inte i den fasta raden, så den
          skrollar bort med innehållet och raden som kommer tillbaka är smal (B2, Tom 2026-12-14).
          Inte på Profil, där sidans egen mörka yta redan ligger under raden. */}
      {!overMorkYta && <HavVag doljPaDesktop={doljPaDesktop} hog={stor} />}
    </>
  )
}

/** Svaga ljuspunkter i havsbandet, samma bildspråk som havsbilden på inloggningssidan. */
function HavLjus() {
  return (
    <svg className="app-topbar-ljus" viewBox="0 0 390 44" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      {[[34, 30, .45], [96, 9, .3], [150, 34, .25], [214, 8, .35], [262, 36, .22], [318, 14, .4], [366, 32, .3]].map(([x, y, o], i) =>
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.1 : 0.8} fill="#ffffff" fillOpacity={o} />)}
    </svg>
  )
}

/** Bandets nedre del: samma blå toning som raden, och en våg mot sidan under.
 *  hog: 8 px högre band under den stora loggan, som på bilden av B2. */
function HavVag({ doljPaDesktop, hog }: { doljPaDesktop: boolean; hog: boolean }) {
  const h = hog ? 38 : 30
  const y = (n: number) => n + (hog ? 8 : 0)
  return (
    <div className={`app-topbar-vag${doljPaDesktop ? ' app-topbar-vag--dold-desktop' : ''}`} aria-hidden="true">
      <svg viewBox={`0 0 390 ${h}`} preserveAspectRatio="none" focusable="false" style={{ display: 'block', width: '100%', height: h }}>
        <defs>
          <linearGradient id="app-topbar-hav" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" className="app-topbar-vag-1" />
            <stop offset=".45" className="app-topbar-vag-2" />
            <stop offset="1" className="app-topbar-vag-3" />
          </linearGradient>
        </defs>
        {/* Vågen håller sig under höjden minus 12 px, där raden under börjar (marginalen -12 px
            i globals.css), så att inget av sidans bakgrund syns mellan vågen och flikraden. */}
        <path d={`M0 0 H390 V${y(24)} C 340 ${y(29)}, 270 ${y(28)}, 205 ${y(25)} C 130 ${y(21)}, 60 ${y(22)}, 0 ${y(26)} Z`} fill="url(#app-topbar-hav)" fillOpacity=".45" />
        <path d={`M0 0 H390 V${y(20)} C 340 ${y(26)}, 270 ${y(26)}, 195 ${y(21)} C 120 ${y(16)}, 60 ${y(18)}, 0 ${y(23)} Z`} fill="url(#app-topbar-hav)" />
        <circle cx="58" cy={y(7) - (hog ? 4 : 0)} r=".9" fill="#ffffff" fillOpacity=".35" />
        <circle cx="244" cy={y(5) - (hog ? 2 : 0)} r=".8" fill="#ffffff" fillOpacity=".25" />
        {hog && <circle cx="338" cy="15" r=".8" fill="#ffffff" fillOpacity=".3" />}
      </svg>
    </div>
  )
}

/**
 * Knapparna till höger i toppraden. Används också på sidor som behåller sin
 * egen header (Rutter, Meddelanden), så att knapparna ser lika ut överallt.
 */
export function TopBarAtgarder({ variant = 'standard', utanMeddelanden = false, onSok }: { variant?: 'standard' | 'profil'; utanMeddelanden?: boolean; onSok?: () => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
      <div className="app-topbar-atgarder" style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {variant === 'standard' && (onSok ? (
          <button type="button" onClick={onSok} aria-label="Sök på kartan" className="press-feedback toppknapp" style={{ ...TOPPKNAPP_STIL, border: 'none', padding: 0, cursor: 'pointer' }}>
            <Icon name="search" size={22} stroke={2} />
          </button>
        ) : (
          <Link href="/sok" aria-label="Sök" className="press-feedback toppknapp" style={{ ...TOPPKNAPP_STIL, textDecoration: 'none' }}>
            <Icon name="search" size={22} stroke={2} />
          </Link>
        ))}
        {!utanMeddelanden && <SilentBoundary><MessageBell /></SilentBoundary>}
        <SilentBoundary><NotificationBell /></SilentBoundary>
      </div>
      {variant === 'profil' && (
        <Link href="/profil/installningar" aria-label="Inställningar" className="press-feedback toppknapp" style={{ ...TOPPKNAPP_STIL, textDecoration: 'none' }}>
          <Icon name="settings" size={22} stroke={2} />
        </Link>
      )}
    </div>
  )
}
