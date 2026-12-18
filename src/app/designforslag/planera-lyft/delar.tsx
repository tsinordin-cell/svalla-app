/**
 * Delar som de tre utseendeförslagen för Planera har gemensamt (2026-12-15).
 * Flikraden är densamma som i dag; restiden och taggarna räknas som på
 * ruttkorten i dag (routeTime.ts, kartnal.ts).
 */
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import Icon from '@/components/Icon'
import RuttMiniatyr from '@/app/planera/RuttMiniatyr'
import type { PlannedRoute } from '@/app/planera/ruttkort'
import { PIN_META, type KartnalKategori } from '@/lib/kartnal'
import { estimateTravelTime, type BoatProfile } from '@/lib/routeTime'
import type { Vader } from './data'

export function Flikar({ stil }: { stil?: CSSProperties }) {
  return (
    <nav aria-label="Vy" className="planera-flikar" style={{
      display: 'flex', gap: 0, padding: '0 16px',
      background: 'var(--glass-96)', borderBottom: '1px solid rgba(10,123,140,0.10)',
      position: 'relative', zIndex: 3, ...stil,
    }}>
      {([
        { label: 'Planera', href: '/planera', active: true },
        { label: 'Rutter', href: '/rutter', active: false },
        { label: 'Öar', href: '/rutter?vy=oar', active: false },
        { label: 'Färjor', href: '/rutter?vy=farjor', active: false },
      ]).map(t => (
        <Link key={t.href} href={t.href} aria-current={t.active ? 'page' : undefined} style={{
          flex: 1, textAlign: 'center', padding: '12px 0 10px',
          fontSize: 14, fontWeight: t.active ? 700 : 600,
          color: t.active ? 'var(--sea)' : 'var(--txt3)', textDecoration: 'none',
          borderBottom: t.active ? '2.5px solid var(--sea)' : '2.5px solid transparent', marginBottom: -1,
        }}>{t.label}</Link>
      ))}
    </nav>
  )
}

const INTRESSE_NAL: Record<string, KartnalKategori> = {
  krog: 'krog', bastu: 'bastu', bad: 'bad', brygga: 'brygga', natur: 'naturhamn', bensin: 'bensin',
}
const BATT_NAMN: Record<BoatProfile, string> = { segel: 'segelbåt', motor: 'motorbåt', kajak: 'kajak' }

export function NalBricka({ kat, storlek = 18 }: { kat: KartnalKategori; storlek?: number }) {
  const { color, icon } = PIN_META[kat]
  return (
    <span aria-hidden="true" style={{ width: storlek, height: storlek, borderRadius: '50%', background: color, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={storlek * 0.66} height={storlek * 0.66} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5}
        strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: icon }} />
    </span>
  )
}

/** Restiden med stora siffror och små enheter, samma tal som ruttsidan. */
export function Restid({ km, batt = 'segel', storlek = 20, farg = 'var(--txt)', dampad = 'var(--txt3)', medKm = true }: {
  km: number; batt?: BoatProfile; storlek?: number; farg?: string; dampad?: string; medKm?: boolean
}) {
  const t = estimateTravelTime(km, batt)
  const enhet = { fontSize: Math.round(storlek * 0.6), fontWeight: 600, color: dampad, marginLeft: 2 } as const
  return (
    <span style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8, rowGap: 2 }}>
      <span style={{ fontSize: storlek, fontWeight: 800, color: farg, letterSpacing: '-0.01em', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
        {t.hours > 0 && <>{t.hours}<span style={enhet}>h</span>{' '}</>}
        {t.hours > 0 ? String(t.minutes).padStart(2, '0') : t.minutes}<span style={enhet}>min</span>
      </span>
      {medKm && <span style={{ fontSize: 12, color: dampad, whiteSpace: 'nowrap' }}>{km} km · {BATT_NAMN[batt]}</span>}
    </span>
  )
}

/** Det som faktiskt finns längs rutten, som på korten i dag. */
export function Taggar({ rutt, piller = true }: { rutt: PlannedRoute; piller?: boolean }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: piller ? 6 : 10, flexWrap: 'wrap', rowGap: 6 }}>
      {rutt.hittat.map(k => {
        const nal = INTRESSE_NAL[k]
        return (
          <span key={k} style={{
            display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: 'var(--txt2)',
            ...(piller ? { padding: '3px 10px 3px 3px', borderRadius: 20, background: 'var(--surface-2)' } : {}),
          }}>
            {nal && <NalBricka kat={nal} />}{k.charAt(0).toUpperCase() + k.slice(1)}
          </span>
        )
      })}
      {rutt.langsVagen > 0 && (
        <span style={{ fontSize: 12, color: 'var(--txt3)', ...(piller ? { padding: '3px 10px', borderRadius: 20, background: 'var(--surface-2)' } : {}) }}>
          {rutt.langsVagen} längs vägen
        </span>
      )}
    </span>
  )
}

/** Kartbilden av rutten, samma som i dag, i valfri storlek. */
export function Karta({ rutt, storlek, radie }: { rutt: PlannedRoute; storlek: number; radie: number }) {
  const reserv = (
    <div style={{ width: storlek, height: storlek, borderRadius: radie, background: 'rgba(10,123,140,0.08)' }}>
      {rutt.karta && (
        <svg viewBox="0 0 60 60" width={storlek} height={storlek} style={{ display: 'block' }}>
          <path d={rutt.karta.d} fill="none" stroke="var(--sea)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  )
  if (!rutt.karta) return reserv
  return <RuttMiniatyr id={rutt.id} punkter={rutt.punkter ?? []} reserv={reserv} storlek={storlek} radie={radie} />
}

export function VaderRad({ vader, ljus }: { vader: Vader; ljus: boolean }) {
  const farg = ljus ? 'rgba(255,255,255,0.95)' : 'var(--txt)'
  const dampad = ljus ? 'rgba(255,255,255,0.65)' : 'var(--txt3)'
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: farg, whiteSpace: 'nowrap', maxWidth: '100%', minWidth: 0 }}>
      <strong style={{ fontWeight: 700 }}>{vader.ort}</strong>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700 }}><Icon name={vader.icon} size={15} />{grader(vader.tempC)}</span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="wind" size={14} />{vader.windMs.toLocaleString('sv-SE')} m/s {vader.vind}</span>
      <span style={{ color: dampad, overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{vader.text}</span>
      <span title="Källa: SMHI" style={{ color: dampad, fontSize: 11 }}>SMHI</span>
    </span>
  )
}

/** Riktigt minustecken, så att "−2°" inte ser ut som ett bindestreck. */
export function grader(t: number): string {
  return `${t < 0 ? '−' : ''}${Math.abs(t)}°`
}

/**
 * Vinterraden, samma text, källa och period som på /planera i dag (PlaneraVy.tsx):
 * https://kund.printhuset-sthlm.se/wa/w11.pdf, "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027".
 */
export function vinterNu(): boolean {
  const idag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
  return idag >= '2026-12-01' && idag <= '2027-04-11'
}
export const VINTER_RUBRIK = 'Vintertid på båtarna'
export const VINTER_TEXT = 'Waxholmsbolaget kör vintertabell 13 december till 11 april. Kolla tiderna innan du åker.'

export function Pil({ farg = 'var(--txt3)', storlek = 16 }: { farg?: string; storlek?: number }) {
  return <span style={{ color: farg, display: 'flex', flexShrink: 0 }}><Icon name="chevronRight" size={storlek} stroke={2.2} /></span>
}

export function UtvaldaIkon({ storlek = 20 }: { storlek?: number }) {
  return (
    <svg width={storlek} height={storlek} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 20h20M12 4v12M12 4L5 16h14L12 4Z" />
    </svg>
  )
}

export function Sida({ children }: { children: ReactNode }) {
  return <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingBottom: 'calc(var(--fb-top) + 16px)' }}>{children}</div>
}
