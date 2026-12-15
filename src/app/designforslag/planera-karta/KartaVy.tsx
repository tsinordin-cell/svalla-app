'use client'
/**
 * Förslag 1: Kartan först (Apple Maps, Komoot). Sidan är en karta med dina
 * rutter och stoppen längs dem, ett sökfält överst och ett ark nederst med
 * dina rutter. Tryck på ett ruttkort så zoomar kartan till rutten.
 * Nålarna visar vad stoppet är (krog, bad, bastu ...), aldrig siffror.
 */
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { Map as MLMap, Marker as MLMarker } from 'maplibre-gl'
import { hamtaMaplibre, aktuellKartstil } from '@/app/upptack/maplibre'
import { pinHtml } from '@/lib/kartnal'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import type { Rutt, Vader } from '../planera-nytt/data'
import { Flikar, NalBricka, Restid, INTRESSE_NAL, INTRESSE_NAMN, VINTER_RUBRIK, VINTER_TEXT, KART_KALLA } from '../planera-nytt/delar'

const LINJE = '#1e5c82'

export default function KartaVy({ rutter, vader }: { rutter: Rutt[]; vader: Vader | null }) {
  const kartDiv = useRef<HTMLDivElement | null>(null)
  const karta = useRef<MLMap | null>(null)
  const markorer = useRef<MLMarker[]>([])
  const [vald, setVald] = useState<string | null>(null)
  const [klar, setKlar] = useState(false)
  const [utanKarta, setUtanKarta] = useState(false)

  useEffect(() => {
    let avbruten = false
    hamtaMaplibre().then(ml => {
      if (avbruten || !kartDiv.current) return
      let m: MLMap
      try {
        m = new ml.Map({
          container: kartDiv.current, style: aktuellKartstil(),
          center: [18.3, 59.33], zoom: 9, attributionControl: false,
          dragRotate: false, pitchWithRotate: false,
        })
      } catch { setUtanKarta(true); return }
      karta.current = m
      m.on('load', () => {
        for (const r of rutter) {
          if (!r.punkter) continue
          m.addSource(`r-${r.id}`, { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: r.punkter.map(([la, lo]) => [lo, la]) } } })
          m.addLayer({ id: `k-${r.id}`, type: 'line', source: `r-${r.id}`, paint: { 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.95 }, layout: { 'line-cap': 'round', 'line-join': 'round' } })
          m.addLayer({ id: `l-${r.id}`, type: 'line', source: `r-${r.id}`, paint: { 'line-color': LINJE, 'line-width': 4 }, layout: { 'line-cap': 'round', 'line-join': 'round' } })
        }
        const ny = (html: string, lng: number, lat: number, anchor: 'bottom' | 'center' = 'bottom') => {
          const el = document.createElement('div')
          el.innerHTML = html
          markorer.current.push(new ml.Marker({ element: el, anchor }).setLngLat([lng, lat]).addTo(m))
        }
        const sedda = new Set<string>()
        for (const r of rutter) {
          for (const s of r.stopp) {
            if (sedda.has(s.id)) continue
            sedda.add(s.id)
            ny(`<div title="${s.namn.replace(/"/g, '')}">${pinHtml(s.kat)}</div>`, s.lng, s.lat)
          }
          const prick = (farg: string) => `<div style="width:14px;height:14px;border-radius:50%;background:${farg};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)"></div>`
          ny(prick('#ffffff'), r.start[1], r.start[0], 'center')
          ny(prick('#c96e2a'), r.slut[1], r.slut[0], 'center')
        }
        passa(m, rutter)
        setKlar(true)
      })
    }).catch(() => setUtanKarta(true))
    const lista = markorer.current
    return () => { avbruten = true; lista.forEach(mk => mk.remove()); karta.current?.remove(); karta.current = null }
  }, [rutter])

  // Vald rutt: den blir tydlig och kartan zoomar till den, de andra tonas ned.
  useEffect(() => {
    const m = karta.current
    if (!m || !klar) return
    for (const r of rutter) {
      if (!m.getLayer(`l-${r.id}`)) continue
      const tonad = vald !== null && vald !== r.id
      m.setPaintProperty(`l-${r.id}`, 'line-opacity', tonad ? 0.25 : 1)
      m.setPaintProperty(`k-${r.id}`, 'line-opacity', tonad ? 0.3 : 0.95)
    }
    passa(m, vald ? rutter.filter(r => r.id === vald) : rutter)
  }, [vald, klar, rutter])

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingBottom: 'calc(var(--fb-top) + 16px)' }}>
      <Flikar />

      <div style={{ position: 'relative', height: 'min(56vh, 480px)', minHeight: 360, background: '#aad3df' }}>
        <div ref={kartDiv} style={{ position: 'absolute', inset: 0 }} aria-label="Karta över dina rutter" role="img" />
        {utanKarta && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--txt3)', fontSize: 13 }}>
            Kartan kan inte visas i den här webbläsaren.
          </div>
        )}

        {/* Sökfältet: hela rutan leder till ruttplaneraren. */}
        <Link href="/planera/ny" style={{
          position: 'absolute', top: 12, left: 12, right: 12, zIndex: 2,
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
            position: 'absolute', top: 84, left: 12, zIndex: 2,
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

        <span style={{ position: 'absolute', right: 8, bottom: 34, zIndex: 2, fontSize: 9.5, color: 'rgba(20,40,60,0.6)', background: 'rgba(255,255,255,0.6)', padding: '1px 5px', borderRadius: 4 }}>{KART_KALLA}</span>
      </div>

      {/* Arket över kartans nederkant, som i Apple Kartor. */}
      <div style={{
        position: 'relative', zIndex: 2, marginTop: -26,
        background: 'var(--bg)', borderRadius: '24px 24px 0 0',
        boxShadow: '0 -8px 24px rgba(10,30,50,0.10)', paddingTop: 8,
      }}>
        <div aria-hidden style={{ width: 38, height: 5, borderRadius: 3, background: 'rgba(10,37,64,0.18)', margin: '0 auto 12px' }} />
        <div className="planera-innehall" style={{ padding: '0 16px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
            <h1 style={{ fontSize: 22, margin: 0, color: 'var(--txt)' }}>Mina rutter</h1>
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

function passa(m: MLMap, rutter: Rutt[]) {
  const pts = rutter.flatMap(r => [...(r.punkter ?? []), r.start, r.slut, ...r.stopp.map(s => [s.lat, s.lng] as [number, number])])
  if (pts.length < 2) return
  const lats = pts.map(p => p[0]), lngs = pts.map(p => p[1])
  m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], {
    padding: { top: 140, bottom: 50, left: 36, right: 36 }, duration: 600, maxZoom: 13,
  })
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
