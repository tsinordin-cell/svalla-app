/**
 * Förslag B, "Ljust och luftigt" (2026-12-15), som Apple Kartor och iOS:
 * inget färgat fält, en stor rubrik till vänster och en stor knapp som ser ut
 * som ett sökfält. Ruttkorten större, med kartbilden som huvudsak, och
 * genvägarna i en grupperad lista som i iOS Inställningar.
 */
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import type { PlannedRoute } from '@/app/planera/ruttkort'
import type { Vader } from './data'
import { Flikar, Karta, Pil, Restid, Sida, Taggar, UtvaldaIkon, VaderRad, vinterNu, VINTER_RUBRIK, VINTER_TEXT } from './delar'

export default function VyB({ rutter, vader }: { rutter: PlannedRoute[]; vader: Vader | null }) {
  return (
    <Sida>
      <Flikar />
      <div style={{ padding: '22px 16px 0' }}>
        <div className="planera-innehall">
          <h1 style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 34, fontWeight: 700, lineHeight: 1.08, color: 'var(--txt)', margin: '0 2px 6px', letterSpacing: '-0.015em' }}>
            Planera
          </h1>
          <p className="planera-sekundar" style={{ fontSize: 14.5, color: 'var(--txt3)', margin: '0 2px 16px', lineHeight: 1.45 }}>
            Din rutt i skärgården, med stoppen längs vägen.
          </p>

          <Link href="/planera/ny" className="planera-yta" style={{
            display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', borderRadius: 18,
            background: 'var(--white)', textDecoration: 'none', color: 'var(--txt)',
            boxShadow: '0 1px 2px rgba(10,30,50,0.06), 0 10px 28px rgba(10,30,50,0.08)',
            border: '1px solid rgba(10,37,64,0.06)',
          }}>
            <span style={{ width: 42, height: 42, borderRadius: 13, background: 'linear-gradient(140deg, #1e5c82, #2a7a9c)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 12px rgba(30,92,130,0.35)' }}>
              <Icon name="map" size={20} stroke={2} />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 16, fontWeight: 700 }}>Planera ny rutt</span>
              <span className="planera-sekundar" style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', marginTop: 1 }}>Välj start och mål</span>
            </span>
            <Pil storlek={18} />
          </Link>

          {vader && <div style={{ margin: '12px 4px 0', display: 'flex' }}><VaderRad vader={vader} ljus={false} /></div>}

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: '28px 2px 12px' }}>
            <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0, color: 'var(--txt)', letterSpacing: '-0.01em' }}>Mina rutter</h2>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--txt3)' }}>{rutter.length} sparade</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {rutter.map(r => (
              <Link key={r.id} href={`/planera/${r.id}`} className="planera-yta" style={{
                display: 'flex', gap: 14, padding: 10, borderRadius: 22,
                background: 'var(--white)', textDecoration: 'none',
                boxShadow: '0 1px 2px rgba(10,30,50,0.05), 0 10px 26px rgba(10,30,50,0.07)',
              }}>
                <Karta rutt={r} storlek={112} radie={16} />
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingRight: 4 }}>
                  <span style={{ display: 'block', fontSize: 15.5, fontWeight: 700, color: 'var(--txt)', lineHeight: 1.25, marginBottom: 6 }}>
                    {r.start_name} → {r.end_name}
                  </span>
                  {r.langdKm !== null && <span style={{ display: 'block', marginBottom: 8 }}><Restid km={r.langdKm} storlek={22} /></span>}
                  <Taggar rutt={r} piller={false} />
                </span>
              </Link>
            ))}
          </div>

          <div className="planera-yta" style={{ marginTop: 24, borderRadius: 18, overflow: 'hidden', background: 'var(--white)', boxShadow: '0 1px 2px rgba(10,30,50,0.05), 0 8px 22px rgba(10,30,50,0.05)' }}>
            <Rad href="/rutter" titel="Utvalda turer" under="Rutter vi valt ut" ikon={<Rund><UtvaldaIkon storlek={18} /></Rund>} />
            <Linje />
            <Rad href="/guide" titel="Fråga Thorkel" under="Vår skärgårdsguide" ikon={<ThorkelAvatar size={34} />} />
            {vinterNu() && (<>
              <Linje />
              <Rad href="/rutter?vy=farjor" titel={VINTER_RUBRIK} under={VINTER_TEXT} ikon={<Rund><Icon name="ship" size={18} stroke={1.9} /></Rund>} />
            </>)}
          </div>
        </div>
      </div>
    </Sida>
  )
}

function Rund({ children }: { children: React.ReactNode }) {
  return <span className="planera-ikon" style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(30,92,130,0.10)', color: '#1e5c82', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</span>
}

function Linje() {
  return <div aria-hidden style={{ height: 1, background: 'rgba(10,37,64,0.08)', marginLeft: 62 }} />
}

function Rad({ href, ikon, titel, under }: { href: string; ikon: React.ReactNode; titel: string; under: string }) {
  return (
    <Link href={href} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', textDecoration: 'none', color: 'var(--txt)' }}>
      <span style={{ flexShrink: 0, display: 'flex' }}>{ikon}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700 }}>{titel}</span>
        <span className="planera-sekundar" style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', marginTop: 1, lineHeight: 1.4 }}>{under}</span>
      </span>
      <Pil />
    </Link>
  )
}
