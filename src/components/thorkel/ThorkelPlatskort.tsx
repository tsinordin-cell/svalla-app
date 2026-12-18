'use client'
/**
 * Platskorten under Thorkels svar (svarsstil B, Toms val 2026-12-12).
 *
 * Svepbar rad med ett kort per plats som Thorkel länkade. Allt på korten kommer
 * ur Svallas databas (src/lib/thorkel/platskort.ts), aldrig ur modellens text.
 * Ett ställe utan foto får sin kategoris ikon och färg, samma som nålarna på
 * Utforska (src/lib/kartnal.ts), i stället för en tom ruta.
 */
import Link from 'next/link'
import { forwardRef, type CSSProperties } from 'react'
import { PIN_META } from '@/lib/kartnal'
import type { Platskort } from '@/lib/thorkel/platskort'

const KATEGORINAMN: Record<string, string> = {
  krog: 'Krog', butik: 'Butik', hamn: 'Gästhamn', naturhamn: 'Naturhamn', brygga: 'Brygga', bastu: 'Bastu',
  bensin: 'Bränsle', boende: 'Boende', bad: 'Bad', sevardhet: 'Sevärdhet', annat: 'Plats',
}

const KNAPP: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', minHeight: 36, padding: '0 14px', borderRadius: 999,
  fontSize: 13, fontWeight: 700, textDecoration: 'none', boxSizing: 'border-box',
}
const KNAPP_FYLLD: CSSProperties = { ...KNAPP, background: 'var(--sea-knapp)', color: '#fff' }
const KNAPP_KONTUR: CSSProperties = { ...KNAPP, background: 'transparent', color: 'var(--sea)', border: '1.5px solid rgba(30,92,130,0.35)' }

function KategoriRuta({ kort }: { kort: Platskort }) {
  const { color, icon } = PIN_META[kort.kategori]
  return (
    <div style={{ height: '100%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#fff" strokeWidth={1.8}
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon }} />
    </div>
  )
}

const Kort = forwardRef<HTMLDivElement, { kort: Platskort; aktiv: boolean }>(function Kort({ kort, aktiv }, ref) {
  return (
    <div ref={ref} style={{
      flex: '0 0 auto', width: 208, background: 'var(--white)', borderRadius: 16, overflow: 'hidden',
      boxShadow: aktiv ? '0 0 0 2px var(--sea), 0 4px 14px rgba(0,30,45,0.12)' : '0 1px 3px rgba(0,30,45,0.10), 0 4px 12px rgba(0,30,45,0.06)',
      display: 'flex', flexDirection: 'column', scrollSnapAlign: 'start', transition: 'box-shadow 150ms ease',
    }}>
      <Link href={kort.lank} prefetch={false} style={{ textDecoration: 'none', color: 'var(--txt)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ height: 116, background: 'var(--thor-l)' }}>
          {kort.bild
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={kort.bild} alt="" loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            : <KategoriRuta kort={kort} />}
        </div>
        <div style={{ padding: '10px 12px 4px', display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{kort.namn}</span>
          <span style={{ fontSize: 12.5, color: 'var(--txt2)', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', overflow: 'hidden' }}>
            {kort.betyg && (
              <>
                <svg viewBox="0 0 24 24" width="12" height="12" fill="#c96e2a" aria-hidden="true" style={{ flexShrink: 0 }}><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" /></svg>
                <span style={{ fontWeight: 600, color: 'var(--txt)' }}>{kort.betyg}</span>
                {kort.antalOmdomen && <span>({kort.antalOmdomen})</span>}
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{KATEGORINAMN[kort.kategori]}</span>
          </span>
          <span style={{ fontSize: 12, color: 'var(--txt3)', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {kort.oppettider ?? 'Öppettider saknas, ring innan'}
          </span>
        </div>
      </Link>
      <div style={{ padding: '6px 12px 12px', marginTop: 'auto' }}>
        {kort.bokning ? (
          <a href={kort.bokning} target="_blank" rel="noopener noreferrer" style={KNAPP_FYLLD}>
            {kort.bokasSomBoende ? 'Boka' : 'Boka bord'}
          </a>
        ) : kort.telefon ? (
          <a href={`tel:${kort.telefon}`} style={KNAPP_KONTUR} aria-label={`Ring ${kort.namn}`}>Ring</a>
        ) : (
          <Link href={kort.lank} prefetch={false} style={KNAPP_KONTUR} aria-label={`Visa ${kort.namn}`}>Visa stället</Link>
        )}
      </div>
    </div>
  )
})

export default function ThorkelPlatskort({ kort, aktivId, kortRef }: {
  kort: Platskort[]
  aktivId?: string | null
  /** Kartan använder referenserna för att visa kortet när en nål trycks. */
  kortRef?: (id: string, el: HTMLDivElement | null) => void
}) {
  if (kort.length === 0) return null
  return (
    <div role="list" aria-label="Platser i svaret" className="thorkel-kortrad" style={{
      display: 'flex', gap: 10, overflowX: 'auto', scrollSnapType: 'x mandatory',
      padding: '2px 14px 8px 0', scrollbarWidth: 'none',
    }}>
      {kort.map(k => (
        <div role="listitem" key={k.id} style={{ display: 'flex' }}>
          <Kort kort={k} aktiv={aktivId === k.id} ref={el => kortRef?.(k.id, el)} />
        </div>
      ))}
      <style>{`.thorkel-kortrad::-webkit-scrollbar{display:none}`}</style>
    </div>
  )
}
