'use client'
/**
 * Förslag 3: Läget i dag (Apple Väder). Överst vädret på sjön, sedan dina
 * rutter med det som avgör om du kan åka i dag: restid och senaste avgång för
 * att vara framme i dagsljus. Soltiderna räknas i webbläsaren (solTider.ts).
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Icon, { type IconName } from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import RuttMiniatyr from '@/app/planera/RuttMiniatyr'
import { useDagsljus } from '@/app/planera/[id]/PlaneraDagsljus'
import { solTider, svensktDatum, klockslag } from '@/lib/solTider'
import type { Rutt, Vader } from '../planera-nytt/data'
import { Flikar, NalBricka, Restid, INTRESSE_NAL, VINTER_RUBRIK, VINTER_TEXT } from '../planera-nytt/delar'

export default function LagetVy({ rutter, vader }: { rutter: Rutt[]; vader: Vader[] }) {
  const [forst, ...ovriga] = vader
  const [sol, setSol] = useState<{ upp: string; ner: string } | null>(null)
  useEffect(() => {
    // Vaxholm, samma ort som vädret överst.
    const d = svensktDatum(new Date())
    const s = solTider(d.y, d.m, d.d, 59.4022, 18.3520)
    if (s) setSol({ upp: klockslag(s.upp), ner: klockslag(s.ner) })
  }, [])

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingBottom: 'calc(var(--fb-top) + 16px)' }}>
      <Flikar />

      <section style={{
        background: 'linear-gradient(165deg, #13202f 0%, #22384f 45%, #1e5c82 100%)', color: '#fff',
        padding: '20px 20px 22px', borderRadius: '0 0 28px 28px',
      }}>
        <div className="planera-innehall">
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.7 }}>Läget på sjön i dag</div>
          {forst && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 8 }}>
              <span style={{ fontSize: 64, fontWeight: 300, lineHeight: 1, letterSpacing: '-0.03em' }}>{grader(forst.tempC)}</span>
              <span>
                <span style={{ display: 'block', fontSize: 20, fontWeight: 700 }}>{forst.ort}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, opacity: 0.9, marginTop: 2 }}>
                  <Icon name="wind" size={15} /> {forst.windMs.toLocaleString('sv-SE')} m/s {forst.vind} · {forst.beaufort}
                </span>
                <span style={{ display: 'block', fontSize: 13, opacity: 0.7, marginTop: 1 }}>{forst.text}</span>
              </span>
            </div>
          )}

          {ovriga.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${ovriga.length}, 1fr)`, gap: 8, marginTop: 16 }}>
              {ovriga.map(v => (
                <div key={v.ort} style={{ background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 14, padding: '10px 10px 9px' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>{v.ort}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
                    <Icon name={v.icon as IconName} size={15} />
                    <span style={{ fontSize: 17, fontWeight: 700 }}>{grader(v.tempC)}</span>
                  </div>
                  <div style={{ fontSize: 11.5, opacity: 0.8, marginTop: 2, whiteSpace: 'nowrap' }}>{v.windMs.toLocaleString('sv-SE')} m/s {v.vind}</div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, fontSize: 12.5, opacity: 0.85 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {sol && <><Icon name="sunrise" size={15} /> Ljust {sol.upp}–{sol.ner} i Vaxholm</>}
            </span>
            <span title="Källa: SMHI" style={{ fontSize: 11, opacity: 0.8 }}>SMHI</span>
          </div>

          <Link href="/planera/ny" style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16,
            padding: '14px 0', borderRadius: 16, background: '#fff', color: 'var(--sea)',
            fontWeight: 800, fontSize: 15, textDecoration: 'none', boxShadow: '0 6px 20px rgba(0,0,0,0.18)',
          }}>
            <Icon name="map" size={17} stroke={2.2} /> Planera ny rutt
          </Link>
        </div>
      </section>

      <div className="planera-innehall" style={{ padding: '22px 16px 0' }}>
        {rutter.length > 0 && (
          <>
            <h1 style={{ fontSize: 21, fontWeight: 700, margin: '0 0 10px', color: 'var(--txt)' }}>Mina rutter i dag</h1>
            <div style={{ display: 'grid', gap: 10 }}>
              {rutter.map(r => <RuttIdag key={r.id} r={r} />)}
            </div>
          </>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 16 }}>
          <Ruta href="/guide" bild={<ThorkelAvatar size={36} />} titel="Fråga Thorkel" under="Vart passar det i dag?" />
          <Ruta href="/rutter" bild={<span style={{ width: 36, height: 36, borderRadius: 11, background: 'rgba(10,123,140,0.10)', color: 'var(--sea)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="sailboat" size={18} /></span>} titel="Utvalda turer" under="Rutter vi valt ut" />
        </div>

        <Link href="/rutter?vy=farjor" style={{
          display: 'flex', alignItems: 'center', gap: 12, marginTop: 10, padding: '12px 14px', borderRadius: 16,
          background: 'var(--white)', textDecoration: 'none', color: 'var(--txt)', boxShadow: '0 2px 12px rgba(10,30,50,0.05)',
        }}>
          <span style={{ width: 36, height: 36, borderRadius: 11, background: 'rgba(10,123,140,0.10)', color: 'var(--sea)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name="ship" size={18} /></span>
          <span style={{ flex: 1 }}>
            <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{VINTER_RUBRIK}</span>
            <span style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', lineHeight: 1.4 }}>{VINTER_TEXT}</span>
          </span>
          <Icon name="chevronRight" size={16} stroke={2.2} />
        </Link>
      </div>
    </div>
  )
}

function RuttIdag({ r }: { r: Rutt }) {
  const dl = useDagsljus(r.langdKm ?? 0, r.slut[0], r.slut[1])
  const s = dl?.senast.segel
  return (
    <Link href={`/planera/${r.id}`} style={{ display: 'block', textDecoration: 'none', color: 'var(--txt)', background: 'var(--white)', borderRadius: 18, boxShadow: '0 2px 12px rgba(10,30,50,0.06)', overflow: 'hidden' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 12 }}>
        <span style={{ width: 56, height: 56, borderRadius: 13, overflow: 'hidden', flexShrink: 0, background: '#aad3df' }}>
          {r.punkter && <RuttMiniatyr id={r.id} punkter={r.punkter} reserv={null} />}
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.start_name} → {r.end_name}</span>
          {r.langdKm !== null && (
            <span style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2 }}>
              <Restid km={r.langdKm} storlek={17} />
              <span style={{ fontSize: 11.5, color: 'var(--txt3)' }}>{r.langdKm} km · segelbåt</span>
            </span>
          )}
        </span>
        <span style={{ display: 'flex', gap: 3 }}>
          {r.hittat.slice(0, 3).map(k => INTRESSE_NAL[k] && <NalBricka key={k} kat={INTRESSE_NAL[k]!} storlek={18} />)}
        </span>
      </div>
      {dl && s && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', fontSize: 12.5,
          background: s.ok ? 'rgba(10,123,140,0.07)' : 'rgba(201,110,42,0.10)',
          color: s.ok ? 'var(--sea)' : '#9a4f17', fontWeight: 600,
        }}>
          <Icon name="sun" size={14} />
          {s.ok
            ? <>Åk senast {s.text} för att vara framme före mörkret{dl.imorgon ? ' i morgon' : ''}</>
            : <>{s.text === 'hinns inte idag' ? 'Hinns inte före mörkret i dag' : 'Hinns inte i dagsljus med segelbåt'}. Solen går ner {dl.ner}</>}
        </div>
      )}
    </Link>
  )
}

function Ruta({ href, bild, titel, under }: { href: string; bild: React.ReactNode; titel: string; under: string }) {
  return (
    <Link href={href} style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14, borderRadius: 18, background: 'var(--white)', textDecoration: 'none', color: 'var(--txt)', boxShadow: '0 2px 12px rgba(10,30,50,0.05)' }}>
      <span style={{ display: 'flex' }}>{bild}</span>
      <span>
        <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{titel}</span>
        <span style={{ display: 'block', fontSize: 12, color: 'var(--txt3)', marginTop: 1 }}>{under}</span>
      </span>
    </Link>
  )
}

/** Riktigt minustecken (U+2212), inte bindestreck, som i Apple Väder. */
function grader(t: number) {
  return `${t < 0 ? '\u2212' : ''}${Math.abs(t)}°`
}
