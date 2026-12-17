'use client'
import Link from 'next/link'
import Icon from '@/components/Icon'
import type { FardigTur } from './fardigaTurer'
import { useSatt } from './sattKontext'
import { kortHamn } from '@/lib/kollektivResa'

/**
 * Den tomma sidan (2026-12-15, Tom: punkt 1). Vid lansering har alla noll
 * rutter, så det här är det första en ny användare ser. Tre färdiga turer från
 * Utvalda turer; ett tryck öppnar guiden med start och mål ifyllda.
 * Med Färja och buss valt (2026-12-17) leder samma kort till resesidan för
 * målet, med båtens avgångshamn, och kort vars mål saknar båttider visas inte.
 */
export default function FardigaTurer({ turer: allaTurer }: { turer: FardigTur[] }) {
  const { satt, mal } = useSatt()
  const farja = satt === 'farja'
  const turer = farja ? allaTurer.filter(t => mal.some(m => m.slug === t.till)) : allaTurer
  if (turer.length === 0) return null
  return (
    <section aria-labelledby="fardiga-rubrik">
      <h2 id="fardiga-rubrik" style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 20, fontWeight: 700, margin: '0 2px 2px', color: 'var(--txt)' }}>
        Börja med en färdig tur
      </h2>
      <p className="planera-sekundar" style={{ fontSize: 13, color: 'var(--txt3)', margin: '0 2px 10px', lineHeight: 1.45 }}>
        {farja ? 'Tryck på en tur, så visar Svalla båten dit och sista båten hem.' : 'Tryck på en tur, så visar Svalla stoppen längs vägen.'}
      </p>
      {/* Telefon: korten bläddras i sidled. Dator: tre i bredd, inget som klipps. */}
      <style>{`@media (min-width: 900px) {
        .fardiga-rad { display: grid !important; grid-template-columns: repeat(3, 1fr); margin: 0 !important; padding: 2px 0 14px !important; overflow: visible !important; }
        .fardiga-rad > a { max-width: none !important; }
        .fardiga-planera .fardiga-ord { display: none; }
      }`}</style>
      <div className="fardiga-rad" style={{
        display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', scrollPaddingInline: 16,
        margin: '0 -16px', padding: '2px 16px 14px', scrollbarWidth: 'none',
      }}>
        {turer.map(t => (
          <Link key={t.slug} href={farja ? `/planera/kollektivt?till=${encodeURIComponent(t.till)}` : `/planera/ny?fran=${encodeURIComponent(t.fran)}&till=${encodeURIComponent(t.till)}`} style={{
            position: 'relative', flex: '0 0 62%', maxWidth: 240, aspectRatio: '1 / 1', borderRadius: 20, overflow: 'hidden',
            scrollSnapAlign: 'start', textDecoration: 'none', background: '#1b3550',
            boxShadow: '0 1px 2px rgba(10,30,50,0.08), 0 10px 28px rgba(10,30,50,0.14)',
          }}>
            {t.bild && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={t.bild.url} srcSet={`${t.bild.url} 1x, ${t.bild.url2x} 2x`} alt="" loading="lazy"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
            )}
            <span aria-hidden style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,20,32,0) 40%, rgba(10,20,32,0.82) 100%)' }} />
            {t.bild && (
              <span style={{ position: 'absolute', top: 10, right: 12, left: 12, textAlign: 'right', lineHeight: 1.3, color: 'rgba(255,255,255,0.82)', fontSize: 9.5, letterSpacing: '0.01em', textShadow: '0 1px 3px rgba(0,0,0,0.7)' }}>
                Foto: {t.bild.fotograf}, <span style={{ whiteSpace: 'nowrap' }}>{t.bild.licens}</span>
              </span>
            )}
            <span style={{ position: 'absolute', left: 14, right: 14, bottom: 13 }}>
              {t.tid && (
                <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 20, background: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', color: '#fff', fontSize: 11, fontWeight: 700, marginBottom: 6 }}>
                  {t.tid}
                </span>
              )}
              <span style={{ display: 'block', fontFamily: 'var(--font-display), Georgia, serif', fontSize: 19, fontWeight: 700, color: '#fff', lineHeight: 1.15 }}>
                {t.tillNamn}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3, fontSize: 12.5, color: 'rgba(255,255,255,0.85)' }}>
                <span style={{ minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Från {farja ? kortHamn(mal.find(m => m.slug === t.till)?.avgangshamn ?? t.franNamn) : t.franNamn}</span>
                <span className="fardiga-planera" style={{ marginLeft: 'auto', flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 800, color: '#fff' }}>
                  <span className="fardiga-ord">{farja ? 'Visa resan' : 'Planera'}</span> <Icon name="arrowRight" size={14} stroke={2.4} />
                </span>
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
