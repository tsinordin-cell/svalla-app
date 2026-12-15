/**
 * Förslag C, "Mörkt och samlat" (2026-12-15), som en bank- eller resapp: hela
 * överdelen djupblå med rubrik, knapp och väder, och ruttkorten ligger på det
 * blå och sticker ut över kanten. Genvägarna blir tre lika rutor med ikon.
 */
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import type { PlannedRoute } from '@/app/planera/ruttkort'
import type { Vader } from './data'
import { Flikar, Karta, Restid, Sida, Taggar, UtvaldaIkon, VaderRad, vinterNu } from './delar'

const HAV = 'linear-gradient(180deg, #13202f 0%, #1a3450 70%, #1e4d70 100%)'

export default function VyC({ rutter, vader }: { rutter: PlannedRoute[]; vader: Vader | null }) {
  return (
    <Sida>
      <Flikar />
      <div style={{ background: HAV, padding: '20px 16px 64px' }}>
        <div className="planera-innehall">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <h1 style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 28, fontWeight: 700, lineHeight: 1.12, color: '#fff', margin: 0 }}>
              Planera din<br />skärgårdsrutt
            </h1>
          </div>
          <p style={{ fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,0.78)', margin: '8px 0 0', maxWidth: 340 }}>
            Välj start och mål, så hittar Svalla krogar, bad och bryggor längs vägen.
          </p>
          {vader && <div style={{ marginTop: 12, display: 'flex' }}><VaderRad vader={vader} ljus /></div>}
          <Link href="/planera/ny" style={{
            marginTop: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '15px 20px', borderRadius: 16,
            background: '#fff', color: '#13324a', fontSize: 15.5, fontWeight: 800, textDecoration: 'none',
            boxShadow: '0 10px 28px rgba(0,0,0,0.28)',
          }}>
            <Icon name="map" size={18} stroke={2} />
            Planera ny rutt
          </Link>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: '26px 2px 0' }}>
            <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)' }}>Mina rutter</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,0.55)' }}>{rutter.length}</span>
          </div>
        </div>
      </div>

      <div style={{ padding: '0 16px', marginTop: -50 }}>
        <div className="planera-innehall">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {rutter.map(r => (
              <Link key={r.id} href={`/planera/${r.id}`} className="planera-yta" style={{
                display: 'flex', alignItems: 'center', gap: 14, padding: 12, borderRadius: 20,
                background: 'var(--white)', textDecoration: 'none',
                boxShadow: '0 12px 30px rgba(10,25,45,0.16), 0 1px 3px rgba(10,25,45,0.08)',
              }}>
                <Karta rutt={r} storlek={72} radie={14} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: 'var(--txt)', marginBottom: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {r.start_name} → {r.end_name}
                  </span>
                  {r.langdKm !== null && <span style={{ display: 'block', marginBottom: 7 }}><Restid km={r.langdKm} /></span>}
                  <Taggar rutt={r} piller={false} />
                </span>
              </Link>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: vinterNu() ? '1fr 1fr 1fr' : '1fr 1fr', gap: 10, marginTop: 18 }}>
            <Ruta href="/guide" bild={<ThorkelAvatar size={40} />} titel="Fråga Thorkel" />
            <Ruta href="/rutter" bild={<Rund><UtvaldaIkon storlek={20} /></Rund>} titel="Utvalda turer" />
            {vinterNu() && <Ruta href="/rutter?vy=farjor" bild={<Rund><Icon name="ship" size={20} stroke={1.9} /></Rund>} titel="Vintertider" />}
          </div>
          {vinterNu() && (
            <p className="planera-sekundar" style={{ fontSize: 12.5, color: 'var(--txt3)', lineHeight: 1.5, margin: '12px 4px 0' }}>
              Waxholmsbolaget kör vintertabell 13 december till 11 april. Kolla tiderna innan du åker.
            </p>
          )}
        </div>
      </div>
    </Sida>
  )
}

function Rund({ children }: { children: React.ReactNode }) {
  return <span className="planera-ikon" style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(30,92,130,0.10)', color: '#1e5c82', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</span>
}

function Ruta({ href, bild, titel }: { href: string; bild: React.ReactNode; titel: string }) {
  return (
    <Link href={href} className="planera-yta" style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '14px 8px', borderRadius: 18,
      background: 'var(--white)', textDecoration: 'none', textAlign: 'center',
      boxShadow: '0 1px 2px rgba(10,30,50,0.05), 0 8px 20px rgba(10,30,50,0.06)',
    }}>
      <span style={{ display: 'flex' }}>{bild}</span>
      <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)', lineHeight: 1.25 }}>{titel}</span>
    </Link>
  )
}
