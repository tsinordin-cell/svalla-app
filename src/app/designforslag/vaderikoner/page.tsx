import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import VaderRad from '@/components/VaderRad'
import type { Ikonval } from '@/lib/vaderradIkon'

/**
 * Förhandsvisning (2026-12-31): väderraden på Planera i alla väder, med ikonerna
 * före och efter. Samma komponent, bakgrund och glasruta som på /planera. Finns
 * bara i förhandsversioner, aldrig på svalla.se.
 *  ?visa=forut | ljusa | fler visar bara den kolumnen (annars alla under varandra).
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: väderikoner',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

const LAGEN: { symbol: number; dag: boolean; temp: number; vind: number }[] = [
  { symbol: 1, dag: true, temp: 21, vind: 2.1 },
  { symbol: 1, dag: false, temp: 9, vind: 1.2 },
  { symbol: 4, dag: false, temp: 8, vind: 3.1 },
  { symbol: 6, dag: true, temp: 12, vind: 4.4 },
  { symbol: 7, dag: true, temp: 5, vind: 0.8 },
  { symbol: 19, dag: true, temp: 7, vind: 6.2 },
  { symbol: 26, dag: true, temp: -3, vind: 5.7 },
  { symbol: 21, dag: true, temp: 17, vind: 9.6 },
]
const GRUPPER: { val: Ikonval; rubrik: string }[] = [
  { val: 'forut', rubrik: 'Före' },
  { val: 'ljusa', rubrik: 'Efter: ljusa väderikoner' },
  { val: 'fler', rubrik: 'Efter: även vind, åska och natt' },
]

export default async function Page({ searchParams }: { searchParams: Promise<{ visa?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { visa } = await searchParams
  const grupper = GRUPPER.filter(g => !visa || g.val === visa)
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, overflow: 'auto', background: 'linear-gradient(160deg, #13202f 0%, #1b3550 50%, #1e5c82 100%)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px 32px', padding: 20 }}>
        {grupper.map(g => (
          <section key={g.val} style={{ minWidth: 0, maxWidth: '100%' }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 16, color: '#fff' }}>{g.rubrik}</h2>
            {LAGEN.map(l => (
              <div key={`${l.symbol}${l.dag}`} style={{ marginBottom: 10 }}>
                <div style={{
                  display: 'inline-flex', maxWidth: '100%', padding: '6px 12px', borderRadius: 14,
                  background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.14)',
                }}>
                  <div className="planera-vader" data-vader="klar">
                    <VaderRad plats="Sandhamn" ikoner={g.val} vader={{ tempC: l.temp, windMs: l.vind, windDir: 225, weatherCode: l.symbol, isDay: l.dag }} />
                  </div>
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
