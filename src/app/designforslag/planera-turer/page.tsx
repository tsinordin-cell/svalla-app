import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import RuttMiniatyr from '@/app/planera/RuttMiniatyr'
import { hamtaRutter, hamtaTurer, type Tur } from '../planera-nytt/data'
import { Flikar, NalBricka, Restid, INTRESSE_NAL, VINTER_TEXT } from '../planera-nytt/delar'

/**
 * Förslag 2 till en ny Planera-sida: Upptäck och planera (2026-12-15).
 * Som Komoot: börja med var du vill åka, fortsätt på dina rutter, eller utgå
 * från en utvald tur med riktig bild. Turerna och bilderna är desamma som på
 * /rutter (tabellen tours, öbilderna från Wikimedia Commons med fotograf och
 * licens). Finns bara i förhandsversioner.
 */
export const metadata: Metadata = { title: 'Förslag 2: Planera, upptäck turer', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const TRANSPORT_IKON: Record<string, 'sailboat' | 'ship' | 'paddle'> = { segelbåt: 'sailboat', motorbåt: 'ship', RIB: 'ship', kajak: 'paddle', SUP: 'paddle' }

export default async function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const [rutter, { turer, antal }] = await Promise.all([hamtaRutter(), hamtaTurer()])
  // Turer med bild först, i den ordning som /rutter visar dem (titel).
  const medBild = turer.filter(t => t.bild)
  const visade = medBild.slice(0, 4)

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingBottom: 'calc(var(--fb-top) + 16px)' }}>
      <Flikar />
      <div className="planera-innehall" style={{ padding: '22px 16px 0' }}>
        <h1 style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.1, margin: '0 0 6px', color: 'var(--txt)' }}>Vart ska du ut?</h1>
        <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--txt3)' }}>Välj mål själv eller utgå från en tur vi valt ut.</p>

        {/* Start och mål som ett kort, som en resesökning. Hela kortet leder till planeraren. */}
        <Link href="/planera/ny" style={{
          display: 'block', textDecoration: 'none', color: 'var(--txt)',
          background: 'var(--white)', borderRadius: 20, boxShadow: '0 4px 20px rgba(10,30,50,0.08)', overflow: 'hidden',
        }}>
          <Falt ikon={<span style={{ width: 12, height: 12, borderRadius: '50%', border: '3px solid var(--sea)', display: 'block' }} />} rubrik="Från" text="Välj startplats" />
          <div aria-hidden style={{ height: 1, background: 'rgba(10,123,140,0.10)', marginLeft: 48 }} />
          <Falt ikon={<span style={{ width: 12, height: 12, borderRadius: '50%', background: '#c96e2a', display: 'block' }} />} rubrik="Till" text="Välj mål" />
          <div style={{ padding: '4px 12px 12px' }}>
            <span style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '13px 0', borderRadius: 14,
              background: 'var(--sea)', color: '#fff', fontWeight: 800, fontSize: 15,
            }}>
              <Icon name="route" size={17} stroke={2.2} /> Planera rutt
            </span>
          </div>
        </Link>
      </div>

      {rutter.length > 0 && (
        <section style={{ marginTop: 28 }}>
          <Rubrik titel="Fortsätt planera" />
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '0 16px 6px', scrollSnapType: 'x mandatory' }}>
            {rutter.map(r => (
              <Link key={r.id} href={`/planera/${r.id}`} style={{
                flex: '0 0 76%', maxWidth: 300, scrollSnapAlign: 'start', textDecoration: 'none', color: 'var(--txt)',
                background: 'var(--white)', borderRadius: 18, padding: 12, display: 'flex', gap: 12, alignItems: 'center',
                boxShadow: '0 2px 12px rgba(10,30,50,0.06)',
              }}>
                <span style={{ width: 60, height: 60, borderRadius: 14, overflow: 'hidden', flexShrink: 0, background: '#aad3df' }}>
                  {r.punkter && <RuttMiniatyr id={r.id} punkter={r.punkter} reserv={null} />}
                </span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.start_name} → {r.end_name}</span>
                  {r.langdKm !== null && (
                    <span style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 3 }}>
                      <Restid km={r.langdKm} storlek={16} />
                      <span style={{ fontSize: 11.5, color: 'var(--txt3)' }}>{r.langdKm} km</span>
                    </span>
                  )}
                  <span style={{ display: 'flex', gap: 4, marginTop: 5 }}>
                    {r.hittat.slice(0, 4).map(k => INTRESSE_NAL[k] && <NalBricka key={k} kat={INTRESSE_NAL[k]!} storlek={16} />)}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section style={{ marginTop: 28 }}>
        <Rubrik titel="Utvalda turer" lank={{ href: '/rutter', text: `Alla ${antal}` }} />
        <div className="planera-innehall" style={{ padding: '0 16px', display: 'grid', gap: 14 }}>
          {visade.map(t => <TurKort key={t.id} tur={t} />)}
        </div>
      </section>

      <div className="planera-innehall" style={{ padding: '22px 16px 0', display: 'grid', gap: 10 }}>
        <Link href="/guide" style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 18, textDecoration: 'none',
          background: 'linear-gradient(135deg, #13202f 0%, #1e5c82 100%)', color: '#fff',
        }}>
          <ThorkelAvatar size={40} />
          <span style={{ flex: 1 }}>
            <span style={{ display: 'block', fontWeight: 700, fontSize: 15 }}>Vet du inte vart?</span>
            <span style={{ display: 'block', fontSize: 12.5, opacity: 0.8 }}>Fråga Thorkel, vår skärgårdsguide</span>
          </span>
          <Icon name="chevronRight" size={18} stroke={2.2} />
        </Link>
        <p style={{ margin: '4px 2px 0', fontSize: 12, color: 'var(--txt3)', lineHeight: 1.5 }}>
          <Icon name="ship" size={13} /> {VINTER_TEXT}
        </p>
        <p style={{ margin: '6px 2px 0', fontSize: 10.5, color: 'var(--txt3)', lineHeight: 1.5 }}>
          Bilder från Wikimedia Commons: {visade.filter(t => t.bild).map((t, i) => (
            <span key={t.id}>{i > 0 && ', '}{t.bild!.ort}: <a href={t.bild!.kalla} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>{t.bild!.fotograf}</a>, {t.bild!.licens}</span>
          ))}. Kartbilder © OpenStreetMap.
        </p>
      </div>
    </div>
  )
}

function Falt({ ikon, rubrik, text }: { ikon: React.ReactNode; rubrik: string; text: string }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px' }}>
      <span style={{ width: 18, display: 'flex', justifyContent: 'center' }}>{ikon}</span>
      <span style={{ flex: 1 }}>
        <span style={{ display: 'block', fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--txt3)' }}>{rubrik}</span>
        <span style={{ display: 'block', fontSize: 16, fontWeight: 600, color: 'var(--txt2)', marginTop: 1 }}>{text}</span>
      </span>
    </span>
  )
}

function Rubrik({ titel, lank }: { titel: string; lank?: { href: string; text: string } }) {
  return (
    <div className="planera-innehall" style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '0 16px', marginBottom: 10 }}>
      <h2 style={{ fontSize: 21, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>{titel}</h2>
      {lank && <Link href={lank.href} style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--sea)', textDecoration: 'none' }}>{lank.text}</Link>}
    </div>
  )
}

function TurKort({ tur }: { tur: Tur }) {
  const b = tur.bild!
  const ikoner = [...new Set(tur.transport.flatMap(x => TRANSPORT_IKON[x] ? [TRANSPORT_IKON[x]!] : []))]
  return (
    <Link href={`/rutter/${tur.id}`} style={{ display: 'block', position: 'relative', borderRadius: 20, overflow: 'hidden', aspectRatio: '16 / 11', textDecoration: 'none', background: '#1e5c82', boxShadow: '0 6px 22px rgba(10,30,50,0.14)' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={b.url} srcSet={`${b.url} 500w, ${b.url2x} 960w`} sizes="(max-width: 600px) 100vw, 560px" alt={b.ort} loading="lazy"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <span aria-hidden style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,25,40,0) 40%, rgba(10,25,40,0.78) 100%)' }} />
      <span style={{ position: 'absolute', left: 16, right: 16, bottom: 14, color: '#fff' }}>
        <span style={{ display: 'block', fontFamily: 'var(--font-display), Georgia, serif', fontSize: 23, fontWeight: 700, lineHeight: 1.15, textShadow: '0 1px 8px rgba(0,0,0,0.3)' }}>{tur.titel}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, fontSize: 12.5, fontWeight: 600, opacity: 0.95 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="clock" size={14} />{tur.tid}</span>
          <span style={{ display: 'inline-flex', gap: 6 }}>{ikoner.map(n => <Icon key={n} name={n} size={15} />)}</span>
        </span>
      </span>
    </Link>
  )
}
