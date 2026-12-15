'use client'
/**
 * Förslag 1: Kartan först (Apple Maps, Komoot). Sidan är en karta med dina
 * rutter och stoppen längs dem, ett sökfält överst och ett ark nederst med
 * dina rutter. Tryck på ett ruttkort så zoomar kartan till rutten.
 * Nålarna visar vad stoppet är (krog, bad, bastu ...), aldrig siffror.
 */
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { Map as LMap, Polyline } from 'leaflet'
import { laggTillBaskarta } from '@/lib/baskarta'
import { pinHtml } from '@/lib/kartnal'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import type { Rutt, Vader } from '../planera-nytt/data'
import { Flikar, NalBricka, Restid, INTRESSE_NAL, INTRESSE_NAMN, VINTER_RUBRIK, VINTER_TEXT, KART_KALLA } from '../planera-nytt/delar'

const LINJE = '#1e5c82'

export default function KartaVy({ rutter, vader }: { rutter: Rutt[]; vader: Vader | null }) {
  const kartDiv = useRef<HTMLDivElement | null>(null)
  const karta = useRef<LMap | null>(null)
  const linjer = useRef(new Map<string, { kant: Polyline; linje: Polyline }>())
  const [vald, setVald] = useState<string | null>(null)
  const [klar, setKlar] = useState(false)

  // Samma kartmotor och baskarta som ruttsidan (Leaflet + laggTillBaskarta), som
  // också fungerar utan WebGL.
  useEffect(() => {
    let avbruten = false
    const lista = linjer.current
    ;(async () => {
      const L = (await import('leaflet')).default
      if (avbruten || !kartDiv.current) return
      const m = L.map(kartDiv.current, { zoomControl: false, attributionControl: false, center: [59.33, 18.3], zoom: 10 })
      karta.current = m
      laggTillBaskarta(L, m)
      for (const r of rutter) {
        if (!r.punkter) continue
        const kant = L.polyline(r.punkter, { color: '#ffffff', weight: 8, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(m)
        const linje = L.polyline(r.punkter, { color: LINJE, weight: 4.5, opacity: 1, lineCap: 'round', lineJoin: 'round' }).addTo(m)
        lista.set(r.id, { kant, linje })
      }
      const prick = (farg: string) => L.divIcon({ className: '', iconSize: [16, 16], iconAnchor: [8, 8],
        html: `<div style="width:16px;height:16px;border-radius:50%;background:${farg};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);box-sizing:border-box"></div>` })
      const sedda = new Set<string>()
      for (const r of rutter) {
        L.marker(r.start, { icon: prick('#ffffff'), keyboard: false }).addTo(m)
        L.marker(r.slut, { icon: prick('#c96e2a'), keyboard: false }).addTo(m)
        for (const st of r.stopp) {
          if (sedda.has(st.id)) continue
          sedda.add(st.id)
          L.marker([st.lat, st.lng], {
            title: st.namn, keyboard: false,
            icon: L.divIcon({ className: '', iconSize: [32, 40], iconAnchor: [16, 40], html: pinHtml(st.kat) }),
          }).addTo(m)
        }
      }
      passa(m, rutter, false)
      setKlar(true)
    })()
    return () => { avbruten = true; lista.clear(); karta.current?.remove(); karta.current = null }
  }, [rutter])

  // Vald rutt: den blir tydlig och kartan zoomar till den, de andra tonas ned.
  useEffect(() => {
    const m = karta.current
    if (!m || !klar) return
    for (const [id, { kant, linje }] of linjer.current) {
      const tonad = vald !== null && vald !== id
      linje.setStyle({ opacity: tonad ? 0.25 : 1 })
      kant.setStyle({ opacity: tonad ? 0.3 : 0.95 })
    }
    passa(m, vald ? rutter.filter(r => r.id === vald) : rutter, true)
  }, [vald, klar, rutter])

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingBottom: 'calc(var(--fb-top) + 16px)' }}>
      <Flikar />

      <div style={{ position: 'relative', height: 'min(56vh, 480px)', minHeight: 360, background: '#aad3df' }}>
        <div ref={kartDiv} style={{ position: 'absolute', inset: 0, zIndex: 0 }} aria-label="Karta över dina rutter" role="img" />

        {/* Sökfältet: hela rutan leder till ruttplaneraren. */}
        <Link href="/planera/ny" style={{
          position: 'absolute', top: 12, left: 12, right: 12, zIndex: 1000,
          display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
          background: 'rgba(255,253,248,0.96)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
          borderRadius: 16, boxShadow: '0 6px 24px rgba(10,30,50,0.18), 0 1px 2px rgba(10,30,50,0.10)',
          textDecoration: 'none', color: 'var(--txt)',
        }}>
          <span style={{ width: 36, height: 36, borderRadius: 11, background: 'var(--sea)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon name="search" size={18} stroke={2.2} />
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 16, fontWeight: 700 }}>Vart vill du åka?</span>
            <span style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', marginTop: 1 }}>Välj start och mål, så hittar vi stoppen</span>
          </span>
          <Icon name="chevronRight" size={18} stroke={2.2} />
        </Link>

        {vader && (
          <div style={{
            position: 'absolute', top: 90, left: 12, zIndex: 1000,
            display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px',
            background: 'rgba(255,253,248,0.92)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
            borderRadius: 20, fontSize: 12, color: 'var(--txt)', boxShadow: '0 2px 10px rgba(10,30,50,0.12)',
          }}>
            <strong>{vader.ort}</strong>
            <span>{vader.tempC}°</span>
            <Icon name="wind" size={13} />
            <span>{vader.windMs.toLocaleString('sv-SE')} m/s {vader.vind}</span>
            <span title="Källa: SMHI" style={{ color: 'var(--txt3)', fontSize: 10.5 }}>SMHI</span>
          </div>
        )}

        <span style={{ position: 'absolute', right: 8, bottom: 34, zIndex: 1000, fontSize: 9.5, color: 'rgba(20,40,60,0.6)', background: 'rgba(255,255,255,0.6)', padding: '1px 5px', borderRadius: 4 }}>{KART_KALLA}</span>
      </div>

      {/* Arket över kartans nederkant, som i Apple Kartor. */}
      <div style={{
        position: 'relative', zIndex: 1001, marginTop: -26,
        background: 'var(--bg)', borderRadius: '24px 24px 0 0',
        boxShadow: '0 -8px 24px rgba(10,30,50,0.10)', paddingTop: 8,
      }}>
        <div aria-hidden style={{ width: 38, height: 5, borderRadius: 3, background: 'rgba(10,37,64,0.18)', margin: '0 auto 12px' }} />
        <div className="planera-innehall" style={{ padding: '0 16px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>Mina rutter</h1>
            {vald && <button type="button" onClick={() => setVald(null)} style={{ border: 0, background: 'none', color: 'var(--sea)', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Visa alla</button>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '2px 16px 14px', scrollSnapType: 'x mandatory' }}>
          {rutter.map(r => {
            const aktiv = vald === r.id
            return (
              <button key={r.id} type="button" onClick={() => setVald(aktiv ? null : r.id)} style={{
                flex: '0 0 78%', maxWidth: 300, scrollSnapAlign: 'start', textAlign: 'left', cursor: 'pointer',
                background: 'var(--white)', borderRadius: 18, padding: '14px 16px',
                border: aktiv ? '2px solid var(--sea)' : '2px solid transparent',
                boxShadow: '0 2px 12px rgba(10,30,50,0.07)', font: 'inherit', color: 'inherit',
              }}>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {r.start_name} → {r.end_name}
                </div>
                {r.langdKm !== null && (
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
                    <Restid km={r.langdKm} />
                    <span style={{ fontSize: 12, color: 'var(--txt3)' }}>{r.langdKm} km · segelbåt</span>
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {r.hittat.slice(0, 3).map(k => INTRESSE_NAL[k] && (
                    <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 600, color: 'var(--txt2)' }}>
                      <NalBricka kat={INTRESSE_NAL[k]!} />{INTRESSE_NAMN[k]}
                    </span>
                  ))}
                  <span style={{ fontSize: 11.5, color: 'var(--txt3)', marginLeft: 'auto' }}>{r.langsVagen} längs vägen</span>
                </div>
              </button>
            )
          })}
        </div>

        <div className="planera-innehall" style={{ padding: '4px 16px 0' }}>
          <div style={{ background: 'var(--white)', borderRadius: 18, overflow: 'hidden', boxShadow: '0 2px 12px rgba(10,30,50,0.05)' }}>
            <Rad href="/rutter" ikon={<RundIkon><Icon name="sailboat" size={18} /></RundIkon>} titel="Utvalda turer" under="Rutter vi valt ut" />
            <Linje />
            <Rad href="/guide" ikon={<ThorkelAvatar size={34} />} titel="Fråga Thorkel" under="Vår skärgårdsguide" />
            <Linje />
            <Rad href="/rutter?vy=farjor" ikon={<RundIkon><Icon name="ship" size={18} /></RundIkon>} titel={VINTER_RUBRIK} under={VINTER_TEXT} />
          </div>
        </div>
      </div>
    </div>
  )
}

function passa(m: LMap, rutter: Rutt[], animera: boolean) {
  const pts = rutter.flatMap(r => [...(r.punkter ?? []), r.start, r.slut, ...r.stopp.map(st => [st.lat, st.lng] as [number, number])])
  if (pts.length < 2) return
  m.fitBounds(pts, { paddingTopLeft: [30, 150], paddingBottomRight: [30, 50], maxZoom: 13, animate: animera })
}

function RundIkon({ children }: { children: React.ReactNode }) {
  return <span style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(10,123,140,0.10)', color: 'var(--sea)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</span>
}

function Linje() {
  return <div aria-hidden style={{ height: 1, background: 'rgba(10,123,140,0.10)', marginLeft: 62 }} />
}

function Rad({ href, ikon, titel, under }: { href: string; ikon: React.ReactNode; titel: string; under: string }) {
  return (
    <Link href={href} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', textDecoration: 'none', color: 'var(--txt)' }}>
      <span style={{ flexShrink: 0, display: 'flex' }}>{ikon}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700 }}>{titel}</span>
        <span style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', marginTop: 1, lineHeight: 1.4 }}>{under}</span>
      </span>
      <Icon name="chevronRight" size={16} stroke={2.2} />
    </Link>
  )
}
