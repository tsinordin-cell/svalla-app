'use client'
import { useEffect, useRef, useState } from 'react'
import SvallaLogo from '@/components/SvallaLogo'
import Icon from '@/components/Icon'
import { hamtaMaplibre, KARTSTIL_LJUS } from '@/app/upptack/maplibre'

/** Färgen bakom klockan i varje läge. Samma färg som ytan precis under. */
const LAGEN = [
  { id: 'profil', namn: '1 Profil', farg: '#0d2240' },
  { id: 'karta', namn: '2 Karta', farg: '#bcdde8' },
  { id: 'lista', namn: '3 Lista', farg: '#13202f' },
] as const
type Lage = (typeof LAGEN)[number]['id']

/** Samma vattenfärg som Utforska (LUGNA_FARGER i UpptackExplorer.tsx). */
const KARTFARGER = [
  ['water', 'fill-color', '#bcdde8'],
  ['waterway', 'line-color', '#bcdde8'],
  ['background', 'background-color', '#f6f3ed'],
] as const

function Rad({ namn }: { namn?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, minHeight: 44, padding: '2px 16px', color: '#fff' }}>
      {namn
        ? <strong style={{ fontSize: 17, flex: 1 }}>{namn}</strong>
        : <span style={{ flex: 1, display: 'flex' }}><SvallaLogo color="#fff" /></span>}
      <Icon name="messageCircle" size={22} stroke={2} />
      <Icon name="bell" size={22} stroke={2} />
      <Icon name="settings" size={22} stroke={2} />
    </div>
  )
}

function Karta() {
  const ruta = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let karta: import('maplibre-gl').Map | null = null
    let borta = false
    hamtaMaplibre().then(ml => {
      if (borta || !ruta.current) return
      const k = new ml.Map({
        container: ruta.current, style: KARTSTIL_LJUS, center: [18.72, 59.36], zoom: 9,
        attributionControl: { compact: false }, dragRotate: false,
      })
      karta = k
      k.on('style.load', () => {
        for (const [lager, egenskap, varde] of KARTFARGER) {
          if (k.getLayer(lager)) k.setPaintProperty(lager, egenskap, varde)
        }
      })
    }).catch(() => undefined)
    return () => { borta = true; karta?.remove() }
  }, [])
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#bcdde8' }}>
      <div ref={ruta} style={{ position: 'absolute', inset: 0 }} />
    </div>
  )
}

export default function Prov() {
  const [lage, setLage] = useState<Lage>('profil')
  const [matt, setMatt] = useState('')
  const matare = useRef<HTMLDivElement>(null)
  const farg = LAGEN.find(l => l.id === lage)!.farg

  // Listan visas skrollad, för det är då innehåll går upp bakom klockan.
  useEffect(() => { window.scrollTo(0, lage === 'lista' ? 260 : 0) }, [lage])
  // Måtten syns på skärmbilden, så att det går att se vilket läge telefonen faktiskt gav.
  useEffect(() => {
    const app = window.matchMedia('(display-mode: standalone)').matches
    setMatt(`${app ? 'app' : 'webbläsare'} · ${window.innerWidth}×${window.innerHeight} · remsa ${matare.current?.offsetHeight ?? 0}`)
  }, [])

  return (
    <div data-prov={lage} style={{ minHeight: '100dvh', background: lage === 'lista' ? '#f4efe6' : farg }}>
      {/* Osynlig: background-clip text gör att inget ritas, men färgen står i stilen och det är den
          iOS läser. 11 px hög, för WebKit läser färgen ur stilen först när rutan är högre än 10 px. */}
      <div data-remsa aria-hidden style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 11, zIndex: 2147483647, pointerEvents: 'none', backgroundColor: farg, WebkitBackgroundClip: 'text', backgroundClip: 'text' }} />
      <div ref={matare} aria-hidden style={{ position: 'absolute', height: 'env(safe-area-inset-top, 0px)', width: 1, visibility: 'hidden' }} />

      {lage === 'profil' && (
        <div style={{ background: 'linear-gradient(180deg, #0d2240 0%, rgba(13,34,64,0) 90px), linear-gradient(160deg, #0d2240 0%, #1a4a5e 50%, #0a7b8c 100%)', minHeight: '100dvh', color: '#fff' }}>
          <Rad />
          <p style={{ padding: '26px 20px', fontSize: 17, lineHeight: 1.5, margin: 0 }}>
            Är loggan och de tre ikonerna skarpa?<br />Ta en skärmbild. Tryck sedan på 2 Karta.
          </p>
        </div>
      )}
      {lage === 'karta' && <Karta />}
      {lage === 'lista' && (
        <div style={{ color: '#14202a' }}>
          <div style={{ position: 'sticky', top: 0, zIndex: 40, background: farg }}><Rad namn="Notiser" /></div>
          <div style={{ padding: 16, display: 'grid', gap: 12, paddingBottom: 260 }}>
            {Array.from({ length: 16 }, (_, i) => (
              <div key={i} style={{ background: '#fff', borderRadius: 14, padding: '16px 18px', fontSize: 16 }}>Rad {i + 1}. Texten ska vara skarp ända upp till kanten.</div>
            ))}
          </div>
        </div>
      )}

      {/* Mitt på skärmen: cookierutan ligger nederst i en ny ikon och får inte täcka knapparna. */}
      <div style={{ position: 'fixed', left: 16, right: 16, top: '42%', zIndex: 1000, background: '#fff', borderRadius: 18, padding: 10, boxShadow: '0 6px 24px rgba(0,20,40,.28)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
          {LAGEN.map(l => (
            <button key={l.id} type="button" onClick={() => setLage(l.id)} aria-pressed={lage === l.id}
              style={{ minHeight: 48, borderRadius: 12, border: 0, fontSize: 15, fontWeight: 700, background: lage === l.id ? '#0d2240' : '#e6edf2', color: lage === l.id ? '#fff' : '#0d2240' }}>{l.namn}</button>
          ))}
        </div>
        <div style={{ textAlign: 'center', fontSize: 12, color: '#4a5b68', marginTop: 8 }}>{matt}</div>
      </div>
    </div>
  )
}
