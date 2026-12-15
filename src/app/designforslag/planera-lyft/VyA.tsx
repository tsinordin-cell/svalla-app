/**
 * Förslag A, "Havsband" (2026-12-15): samma djupblå som toppraden B2 Havet,
 * med en våg i underkanten. Rubriken i Playfair, stor vit knapp och vädret i en
 * glasruta. Ruttkorten luftigare med större kartbild, och Thorkel och Utvalda
 * turer som två lika stora rutor i stället för en delad rad.
 */
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import type { PlannedRoute } from '@/app/planera/ruttkort'
import type { Vader } from './data'
import { Flikar, Karta, Pil, Restid, Sida, Taggar, UtvaldaIkon, VaderRad, vinterNu, VINTER_RUBRIK, VINTER_TEXT } from './delar'

const HAV = 'linear-gradient(160deg, #13202f 0%, #1b3550 50%, #1e5c82 100%)'

export default function VyA({ rutter, vader }: { rutter: PlannedRoute[]; vader: Vader | null }) {
  return (
    <Sida>
      <Flikar />
      <div style={{ position: 'relative', background: HAV, padding: '22px 20px 46px', overflow: 'hidden' }}>
        <div className="planera-innehall">
          <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)', marginBottom: 6 }}>
            Ruttplaneraren
          </div>
          <h1 style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 30, fontWeight: 700, lineHeight: 1.12, color: '#fff', margin: '0 0 8px', letterSpacing: '-0.01em' }}>
            Planera din skärgårdsrutt
          </h1>
          <p style={{ fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,0.78)', margin: '0 0 18px', maxWidth: 340 }}>
            Välj start och mål, så hittar Svalla krogar, bad och bryggor längs vägen.
          </p>
          <Link href="/planera/ny" style={{
            display: 'inline-flex', alignItems: 'center', gap: 10, padding: '14px 22px', borderRadius: 50,
            background: '#fff', color: '#13324a', fontSize: 15, fontWeight: 800, textDecoration: 'none',
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
          }}>
            <Icon name="map" size={18} stroke={2} />
            Planera ny rutt
          </Link>
          {vader && (
            <div style={{
              marginTop: 16, display: 'inline-flex', maxWidth: '100%', padding: '8px 12px', borderRadius: 14,
              background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.14)',
              backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
            }}>
              <VaderRad vader={vader} ljus />
            </div>
          )}
        </div>
        {/* Vågen i underkanten, samma form som i toppraden. */}
        <svg aria-hidden viewBox="0 0 390 28" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -1, width: '100%', height: 28, display: 'block' }}>
          <path d="M0 18 C 65 4, 130 4, 195 14 S 325 26, 390 10 L 390 28 L 0 28 Z" fill="var(--bg)" />
        </svg>
      </div>

      <div style={{ padding: '8px 16px 0' }}>
        <div className="planera-innehall">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '0 2px 12px' }}>
            <h2 style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 22, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>Mina rutter</h2>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt3)' }}>{rutter.length}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {rutter.map(r => (
              <Link key={r.id} href={`/planera/${r.id}`} className="planera-yta" style={{
                display: 'flex', alignItems: 'center', gap: 14, padding: 12, borderRadius: 20,
                background: 'var(--white)', textDecoration: 'none',
                boxShadow: '0 1px 2px rgba(10,30,50,0.05), 0 8px 24px rgba(10,30,50,0.07)',
              }}>
                <Karta rutt={r} storlek={78} radie={16} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: 'var(--txt)', marginBottom: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {r.start_name} → {r.end_name}
                  </span>
                  {r.langdKm !== null && <span style={{ display: 'block', marginBottom: 8 }}><Restid km={r.langdKm} /></span>}
                  <Taggar rutt={r} />
                </span>
                <Pil />
              </Link>
            ))}
          </div>

          {vinterNu() && (
            <Link href="/rutter?vy=farjor" className="planera-yta" style={{
              display: 'flex', alignItems: 'center', gap: 12, marginTop: 20, padding: '14px 16px', borderRadius: 18,
              background: 'var(--white)', borderLeft: '4px solid #1e5c82',
              boxShadow: '0 1px 2px rgba(19,32,47,0.05), 0 6px 18px rgba(19,32,47,0.06)', textDecoration: 'none',
            }}>
              <span className="planera-ikon" style={{ width: 40, height: 40, borderRadius: 12, background: '#1e5c82', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon name="ship" size={20} stroke={1.9} />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--txt)' }}>{VINTER_RUBRIK}</span>
                <span className="planera-sekundar" style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', lineHeight: 1.45, marginTop: 2 }}>{VINTER_TEXT}</span>
              </span>
              <Pil />
            </Link>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
            <Ruta href="/guide" bild={<ThorkelAvatar size={44} />} titel="Fråga Thorkel" under="Vår skärgårdsguide" />
            <Ruta href="/rutter" bild={
              <span className="planera-ikon" style={{ width: 44, height: 44, borderRadius: 14, background: 'rgba(30,92,130,0.10)', color: '#1e5c82', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><UtvaldaIkon storlek={22} /></span>
            } titel="Utvalda turer" under="Rutter vi valt ut" />
          </div>
        </div>
      </div>
    </Sida>
  )
}

function Ruta({ href, bild, titel, under }: { href: string; bild: React.ReactNode; titel: string; under: string }) {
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
