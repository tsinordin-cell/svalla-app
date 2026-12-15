/**
 * Delar som de tre Planera-förslagen har gemensamt (2026-12-15). Flikraden är
 * densamma som på /planera i dag, så att förslagen bara ändrar sidans innehåll.
 */
import Link from 'next/link'
import { PIN_META, type KartnalKategori } from '@/lib/kartnal'
import { estimateTravelTime, type BoatProfile } from '@/lib/routeTime'

export function Flikar() {
  return (
    <nav aria-label="Vy" className="planera-flikar" style={{
      display: 'flex', gap: 0, padding: '0 16px',
      background: 'var(--glass-96)',
      borderBottom: '1px solid rgba(10,123,140,0.10)',
      position: 'relative', zIndex: 3,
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
          color: t.active ? 'var(--sea)' : 'var(--txt3)',
          textDecoration: 'none',
          borderBottom: t.active ? '2.5px solid var(--sea)' : '2.5px solid transparent',
          marginBottom: -1,
        }}>{t.label}</Link>
      ))}
    </nav>
  )
}

/** Rund bricka i nålens färg med nålens vita ikon, som taggarna på ruttkorten i dag. */
export function NalBricka({ kat, storlek = 18 }: { kat: KartnalKategori; storlek?: number }) {
  const { color, icon } = PIN_META[kat]
  return (
    <span aria-hidden="true" style={{
      width: storlek, height: storlek, borderRadius: '50%', background: color, flexShrink: 0,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <svg width={storlek * 0.66} height={storlek * 0.66} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5}
        strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: icon }} />
    </span>
  )
}

/** Intressena på ruttkorten (planner.ts) till nålens kategori, samma som MyRoutesList. */
export const INTRESSE_NAL: Record<string, KartnalKategori> = {
  krog: 'krog', bastu: 'bastu', bad: 'bad', brygga: 'brygga', natur: 'naturhamn', bensin: 'bensin',
}
export const INTRESSE_NAMN: Record<string, string> = {
  krog: 'Krog', bastu: 'Bastu', bad: 'Bad', brygga: 'Brygga', natur: 'Natur', bensin: 'Bensin',
}

export const BATT_NAMN: Record<BoatProfile, string> = { segel: 'segelbåt', motor: 'motorbåt', kajak: 'kajak' }

/** Restiden som på ruttkorten i dag: stora siffror, små enheter. */
export function Restid({ km, batt = 'segel', storlek = 19 }: { km: number; batt?: BoatProfile; storlek?: number }) {
  const t = estimateTravelTime(km, batt)
  const enhet = { fontSize: Math.round(storlek * 0.6), fontWeight: 600, color: 'var(--txt3)', marginLeft: 2 } as const
  return (
    <span style={{ fontSize: storlek, fontWeight: 800, color: 'var(--txt)', letterSpacing: '-0.01em', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
      {t.hours > 0 && <>{t.hours}<span style={enhet}>h</span>{' '}</>}
      {t.hours > 0 ? String(t.minutes).padStart(2, '0') : t.minutes}<span style={enhet}>min</span>
    </span>
  )
}

/**
 * Vinterraden, samma text och källa som /planera i dag (PlaneraVy.tsx):
 * https://kund.printhuset-sthlm.se/wa/w11.pdf, "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027".
 */
export const VINTER_RUBRIK = 'Vintertid på båtarna'
export const VINTER_TEXT = 'Waxholmsbolaget kör vintertabell 13 december till 11 april. Kolla tiderna innan du åker.'

export const KART_KALLA = '© OpenStreetMap · OpenMapTiles · OpenFreeMap'
