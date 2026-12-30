'use client'
/**
 * FÖRHANDSVISNING 2026-11-20: interaktiv karta på startsidan, efter förebild från
 * nyctourism.com ("On the map"-panelen med antal per kategori och sökrutan på kartan).
 *
 * Platserna är samma som på /upptack (/api/discovery?type=poi) och öarna kommer
 * ur island-data via /api/sokindex. Antalen räknas ur datan, inget skrivs in för hand.
 * Kartmotorn (MapLibre, sedan 2026-11-28 samma karta och stil som Utforska) och
 * kartdatan laddas först när kartan närmar sig skärmen, så startsidan blir inte
 * långsammare.
 *
 * På mobil följer sidan med när man drar med ett finger; kartan tar över först
 * när man tryckt på den.
 */
import 'maplibre-gl/dist/maplibre-gl.css'
import Supercluster from 'supercluster'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Map as MLMap, Marker as MLMarker } from 'maplibre-gl'
import { hamtaMaplibre, tillMaplibreZoom, tillLeafletZoom, aktuellKartstil, foljTema } from '@/app/upptack/maplibre'
import { bevakaKartfel, giltigtCentrum, kartanSitterKvar, webglFinns } from '@/lib/kartskydd'
import KartaUtanWebGL from '@/components/KartaUtanWebGL'
import { SEAMARK_TILE } from '@/lib/map-tiles'
import SnabbSok, { hamtaSokindex, type Post } from './SnabbSok'
import { platsKategori } from '@/lib/platskategori'
import { pinHtml, pinMiniSvg } from '@/lib/kartnal'

type Poi = { id: string; name: string; latitude: number; longitude: number; type: string | null; categories: string[] | null; description: string | null; image_url: string | null; slug: string | null; island: string | null }
type Kat = 'o' | 'krog' | 'butik' | 'hamn' | 'naturhamn' | 'brygga' | 'boende' | 'bad' | 'bastu' | 'bensin' | 'sevardhet' | 'annat'
type Punkt = { id: string; namn: string; lat: number; lng: number; kat: Kat; under: string; bild?: string; href?: string }

/** Samma indelning som /upptack (src/lib/platskategori.ts), plus öarna. */
const kategori = (p: Poi): Kat => platsKategori(p)

const KAT: Record<Kat, { namn: string }> = {
  o:         { namn: 'Öar' },
  krog:      { namn: 'Krogar och caféer' },
  butik:     { namn: 'Butiker' },
  hamn:      { namn: 'Gästhamnar' },
  naturhamn: { namn: 'Naturhamnar' },
  brygga:    { namn: 'Bryggor' },
  boende:    { namn: 'Boende' },
  bad:       { namn: 'Bad' },
  bastu:     { namn: 'Bastu' },
  bensin:    { namn: 'Sjömackar' },
  sevardhet: { namn: 'Sevärdheter' },
  annat:     { namn: 'Övrigt' },
}
const ORDNING: Kat[] = ['o', 'krog', 'butik', 'hamn', 'naturhamn', 'brygga', 'boende', 'bad', 'bastu', 'bensin', 'sevardhet', 'annat']

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

// Nålarna ritas av src/lib/kartnal.ts, samma formfamiljer som Utforska.
// Förklaringen i panelen visar samma nålar i liten storlek (pinMiniSvg).

/** Popupens avstånd från nålen (40 px hög, spetsen nederst), samma som Utforska. */
const POPUP_FORSKJUTNING: { [k in 'center' | 'bottom' | 'bottom-left' | 'bottom-right' | 'top' | 'top-left' | 'top-right' | 'left' | 'right']: [number, number] } = {
  center: [0, -20],
  bottom: [0, -40], 'bottom-left': [0, -40], 'bottom-right': [0, -40],
  top: [0, 4], 'top-left': [0, 4], 'top-right': [0, 4],
  left: [16, -20], right: [-16, -20],
}

/** Startvy: hela kusten från Bohuslän till Höga kusten (Leaflet-zoom 6). */
const START = { center: [16.5, 59.0] as [number, number], zoom: tillMaplibreZoom(6) }

export default function StartKarta() {
  const rot = useRef<HTMLDivElement>(null)
  const kartDiv = useRef<HTMLDivElement>(null)
  const karta = useRef<MLMap | null>(null)
  const index = useRef<Supercluster<{ i: number }> | null>(null)
  const visadeRef = useRef<Punkt[]>([])
  const markorer = useRef(new Map<string, MLMarker>())
  const [synlig, setSynlig] = useState(false)
  const [kartaKlar, setKartaKlar] = useState(false)
  const [utanWebgl, setUtanWebgl] = useState(false)
  const [punkter, setPunkter] = useState<Punkt[] | null>(null)
  const [fel, setFel] = useState(false)
  const [vald, setVald] = useState<Kat | 'alla'>('alla')
  const [aktiv, setAktiv] = useState(false)
  const [mobil, setMobil] = useState(false)

  // Ladda först när kartan närmar sig skärmen.
  useEffect(() => {
    const el = rot.current
    if (!el) return
    const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { setSynlig(true); io.disconnect() } }, { rootMargin: '600px 0px' })
    io.observe(el)
    setMobil(window.matchMedia('(max-width: 820px)').matches)
    return () => io.disconnect()
  }, [])

  // Data: platserna från /upptack och öarna ur island-data.
  useEffect(() => {
    if (!synlig) return
    Promise.all([
      fetch('/api/discovery?type=poi').then(r => (r.ok ? r.json() : [])).catch(() => []),
      hamtaSokindex().catch(() => [] as Post[]),
    ]).then(([pois, idx]: [Poi[], Post[]]) => {
      const p: Punkt[] = []
      for (const o of idx) {
        if (o.k === 'Ö' && typeof o.la === 'number' && typeof o.lo === 'number') {
          p.push({ id: 'o-' + o.h, namn: o.t, lat: o.la, lng: o.lo, kat: 'o', under: o.u ?? 'Ö', bild: o.b, href: o.h })
        }
      }
      for (const x of Array.isArray(pois) ? pois : []) {
        if (typeof x.latitude !== 'number' || typeof x.longitude !== 'number') continue
        const k = kategori(x)
        p.push({ id: x.id, namn: x.name, lat: x.latitude, lng: x.longitude, kat: k, under: [KAT[k].namn, x.island].filter(Boolean).join(' · '), bild: x.image_url ?? undefined, href: x.slug ? `/upptack/${x.slug}` : undefined })
      }
      if (p.length === 0) setFel(true)
      setPunkter(p)
    })
  }, [synlig])

  const antal = useMemo(() => {
    const m = new Map<Kat, number>()
    punkter?.forEach(p => m.set(p.kat, (m.get(p.kat) ?? 0) + 1))
    return m
  }, [punkter])
  const visade = useMemo(() => (punkter ?? []).filter(p => vald === 'alla' || p.kat === vald), [punkter, vald])

  // Skapa kartan (MapLibre och skärgårdsstilen, samma som Utforska sedan 2026-11-28).
  useEffect(() => {
    if (!synlig || !kartDiv.current || karta.current || utanWebgl) return
    if (!webglFinns()) {
      setUtanWebgl(true)
      return
    }
    let avbruten = false
    hamtaMaplibre().then(ml => {
      if (avbruten || !kartDiv.current || karta.current) return
      const arMobil = window.matchMedia('(max-width: 820px)').matches
      let m: MLMap
      try {
        m = new ml.Map({
          container: kartDiv.current,
          style: aktuellKartstil(),
          center: START.center,
          zoom: START.zoom,
          maxZoom: tillMaplibreZoom(18),
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
          scrollZoom: false,
          locale: { 'NavigationControl.ZoomIn': 'Zooma in', 'NavigationControl.ZoomOut': 'Zooma ut' },
        })
      } catch {
        if (!avbruten) setUtanWebgl(true)
        return
      }
      bevakaKartfel(m, () => {
        if (avbruten) return
        try { m.remove() } catch { /* redan borta */ }
        if (karta.current === m) karta.current = null
        setKartaKlar(false)
        setUtanWebgl(true)
      })
      m.touchZoomRotate.disableRotation()
      m.keyboard.disableRotation()
      // På mobil följer sidan med när man drar med ett finger; kartan tar över
      // först när man tryckt på den (se aktivera nedan).
      if (arMobil) { m.dragPan.disable(); m.touchZoomRotate.disable() }
      m.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right')
      foljTema(m)
      m.on('style.load', () => {
        if (!kartanSitterKvar(m) || m.getSource('sjomarken')) return
        m.addSource('sjomarken', { type: 'raster', tiles: [SEAMARK_TILE], tileSize: 256, maxzoom: 18 })
        m.addLayer({ id: 'sjomarken', type: 'raster', source: 'sjomarken', minzoom: 10, paint: { 'raster-opacity': 0.6 } })
      })
      m.on('moveend', () => { void ritaRef.current() })
      karta.current = m
      setKartaKlar(true)
    }).catch(() => { if (!avbruten) setUtanWebgl(true) })
    return () => { avbruten = true }
  }, [synlig, utanWebgl])

  useEffect(() => () => {
    try { karta.current?.remove() } catch { /* redan borta */ }
    karta.current = null
  }, [])

  // Rita nålar och kluster för det som syns. Klustringen räknas i Leaflet-skala
  // (256 px rutor) som förut och släpps från zoomnivå 13.
  const rita = useCallback(async () => {
    const m = karta.current, idx = index.current
    if (!kartanSitterKvar(m) || !idx) return
    const ml = await hamtaMaplibre()
    const b = m.getBounds()
    const z = Math.round(tillLeafletZoom(m.getZoom()))
    const delar = idx.getClusters([b.getWest() - 0.5, b.getSouth() - 0.3, b.getEast() + 0.5, b.getNorth() + 0.3], Math.min(Math.max(z, 0), 20))
    const kvar = new Set<string>()
    for (const d of delar) {
      const [lng, lat] = d.geometry.coordinates as [number, number]
      if (!giltigtCentrum(lng, lat)) continue
      const pr = d.properties as { cluster?: boolean; cluster_id?: number; point_count?: number; i?: number }
      if (pr.cluster && pr.cluster_id !== undefined) {
        const nyckel = `k${pr.cluster_id}-${z}`
        kvar.add(nyckel)
        if (markorer.current.has(nyckel)) continue
        const n = pr.point_count ?? 0
        const s = n >= 100 ? 50 : n >= 20 ? 44 : 38
        const el = document.createElement('button')
        el.type = 'button'
        el.className = 'skn-kluster'
        el.style.width = el.style.height = `${s}px`
        el.textContent = String(n)
        el.setAttribute('aria-label', `${n} platser, zooma in`)
        const kid = pr.cluster_id
        el.addEventListener('click', e => {
          e.stopPropagation()
          const zIn = idx.getClusterExpansionZoom(kid)
          if (!kartanSitterKvar(m) || !giltigtCentrum(lng, lat)) return
          m.easeTo({ center: [lng, lat], zoom: tillMaplibreZoom(Math.min(zIn, 13)), duration: 500 })
        })
        markorer.current.set(nyckel, new ml.Marker({ element: el }).setLngLat([lng, lat]).addTo(m))
      } else if (pr.i !== undefined) {
        const p = visadeRef.current[pr.i]
        if (!p) continue
        kvar.add(p.id)
        if (markorer.current.has(p.id)) continue
        const el = document.createElement('div')
        el.className = 'skn-pin'
        el.innerHTML = pinHtml(p.kat)
        el.setAttribute('role', 'button')
        el.setAttribute('tabindex', '0')
        el.setAttribute('aria-label', `${p.namn}, ${KAT[p.kat].namn}`)
        const popup = new ml.Popup({ offset: POPUP_FORSKJUTNING, closeButton: true, maxWidth: '260px', className: 'skn-popup' }).setHTML(
          `<div class="skn-pop">${p.bild ? `<img src="${esc(p.bild)}" alt="" loading="lazy">` : ''}<div class="skn-pop-t"><strong>${esc(p.namn)}</strong><span>${esc(p.under)}</span>${p.href ? `<a href="${esc(p.href)}">${p.kat === 'o' ? 'Till ön' : 'Se mer'} →</a>` : ''}</div></div>`,
        )
        markorer.current.set(p.id, new ml.Marker({ element: el, anchor: 'bottom', offset: [0, 1] }).setLngLat([p.lng, p.lat]).setPopup(popup).addTo(m))
      }
    }
    for (const [nyckel, mk] of markorer.current) {
      if (!kvar.has(nyckel)) { mk.remove(); markorer.current.delete(nyckel) }
    }
  }, [])
  const ritaRef = useRef(rita)
  ritaRef.current = rita

  // Nytt urval: bygg om klustren, rita om och passa in vyn.
  useEffect(() => {
    const m = karta.current
    if (!kartanSitterKvar(m) || !kartaKlar || !punkter) return
    const giltiga = visade.filter(p => giltigtCentrum(p.lng, p.lat))
    const idx = new Supercluster<{ i: number }>({ radius: 50, extent: 256, maxZoom: 12 })
    idx.load(giltiga.map((p, i) => ({ type: 'Feature' as const, properties: { i }, geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] } })))
    index.current = idx
    visadeRef.current = giltiga
    for (const mk of markorer.current.values()) mk.remove()
    markorer.current.clear()
    if (giltiga.length) {
      let v = giltiga[0]!.lng, o = v, s = giltiga[0]!.lat, n = s
      for (const p of giltiga) { v = Math.min(v, p.lng); o = Math.max(o, p.lng); s = Math.min(s, p.lat); n = Math.max(n, p.lat) }
      if (giltigtCentrum(v, s) && giltigtCentrum(o, n)) {
        const desk = window.matchMedia('(min-width: 821px)').matches
        m.fitBounds([[v, s], [o, n]], { padding: desk ? { top: 30, left: 300, right: 30, bottom: 115 } : { top: 120, left: 30, right: 30, bottom: 100 }, maxZoom: tillMaplibreZoom(11), duration: 0 })
      }
    }
    void rita()
  }, [punkter, visade, kartaKlar, rita])

  const aktivera = () => {
    setAktiv(true)
    const m = karta.current
    if (m) { m.dragPan.enable(); m.touchZoomRotate.enable(); m.touchZoomRotate.disableRotation() }
  }
  const aterstall = () => {
    setVald('alla')
    for (const mk of markorer.current.values()) { const p = mk.getPopup(); if (p?.isOpen()) p.remove() }
  }
  const totalt = punkter?.length ?? 0

  return (
    <div className="skn" ref={rot}>
      <style>{SKN_CSS}</style>
      <div className="skn-ram">
        <div ref={kartDiv} className="skn-karta" role="region" aria-label="Karta över skärgården med öar, krogar, hamnar och boenden">
          {utanWebgl && (
            <div style={{ position: 'absolute', inset: 0, zIndex: 2 }}>
              <KartaUtanWebGL text="Den här webbläsaren saknar stöd för kartgrafik." />
            </div>
          )}
        </div>

        <div className="skn-panel">
          <div className="skn-tagg">Svalla-kartan</div>
          <div className="skn-lista" role="radiogroup" aria-label="Visa på kartan">
            <div className="skn-lista-rubrik">På kartan</div>
            <button type="button" role="radio" aria-checked={vald === 'alla'} className={vald === 'alla' ? 'pa' : undefined} onClick={() => setVald('alla')}>
              <span className="skn-prick skn-alla" aria-hidden="true" /><span className="skn-namn">Hela skärgården</span><span className="skn-antal">{punkter ? totalt : ''}</span>
            </button>
            <div className="skn-linje" />
            {ORDNING.filter(k => (antal.get(k) ?? 0) > 0).map(k => (
              <button key={k} type="button" role="radio" aria-checked={vald === k} className={vald === k ? 'pa' : undefined} onClick={() => setVald(k)}>
                <span className="skn-nal" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pinMiniSvg(k, 22) }} />
                <span className="skn-namn">{KAT[k].namn}</span><span className="skn-antal">{antal.get(k)}</span>
              </button>
            ))}
            {!punkter && !fel && <div className="skn-laddar">Laddar platser…</div>}
            {fel && <div className="skn-laddar">Kartan gick inte att ladda just nu.</div>}
          </div>
        </div>

        <button type="button" className="skn-aterstall" onClick={aterstall}>Återställ</button>

        {mobil && !aktiv && (
          <button type="button" className="skn-aktivera" onClick={aktivera}>Tryck för att flytta i kartan</button>
        )}

        <div className="skn-sok"><SnabbSok lage="karta" /></div>

        {/* Källhänvisning, alltid synlig (OSM:s riktlinjer, samma rad som Utforska). */}
        <a className="skn-attr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          © OpenStreetMap · OpenMapTiles · OpenFreeMap · OpenSeaMap
        </a>
      </div>
    </div>
  )
}

const SKN_CSS = `
.skn{margin-top:8px}
.skn-ram{position:relative;height:540px;border-radius:20px;overflow:hidden;border:1px solid rgba(150,110,60,.18);box-shadow:0 14px 40px rgba(60,40,15,.12);background:#dfe9ec}
.skn-karta{position:absolute;inset:0;z-index:1}
.skn-karta .maplibregl-ctrl-top-right{margin:16px 16px 0 0}
.skn-karta .maplibregl-ctrl-group{border-radius:6px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.25)}
.skn-karta .maplibregl-ctrl-group button{width:36px;height:36px}
.skn-attr{position:absolute;left:50%;bottom:4px;transform:translateX(-50%);z-index:6;font-size:10px;line-height:1.4;color:rgba(30,48,58,.7);background:rgba(255,253,248,.75);padding:1px 7px;border-radius:4px;text-decoration:none;white-space:nowrap}
.skn-attr:hover{color:rgba(30,48,58,.9)}
.skn-panel{position:absolute;top:16px;left:16px;z-index:5;width:258px;pointer-events:none}
.skn-panel>*{pointer-events:auto}
.skn-tagg{display:inline-block;background:#14202a;color:#fff;font-weight:800;font-size:15px;padding:9px 13px;margin-bottom:8px;border-radius:4px}
.skn-lista{background:#14202a;color:#fff;border-radius:6px;padding:8px 6px;box-shadow:0 10px 28px rgba(0,0,0,.28)}
.skn-lista-rubrik{font-size:10.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#b9c4cb;padding:4px 8px 8px}
.skn-lista button{display:flex;align-items:center;gap:10px;width:100%;border:none;background:none;color:#fff;font:inherit;font-size:13.5px;text-align:left;padding:4px 8px;border-radius:5px;cursor:pointer}
.skn-lista button:hover{background:rgba(255,255,255,.07)}
.skn-lista button.pa{background:rgba(255,255,255,.14);font-weight:700}
.skn-prick{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#fff;border:2px solid #fff}
.skn-nal{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px}
.skn-alla{background:conic-gradient(#1e5c82 0 25%,#c96e2a 0 50%,#0a7b3c 0 75%,#6d28d9 0)}
.skn-namn{flex:1;min-width:0}
.skn-antal{font-variant-numeric:tabular-nums;color:#c9d2d8;font-size:12.5px}
.skn-linje{height:1px;background:rgba(255,255,255,.12);margin:5px 8px}
.skn-laddar{font-size:12.5px;color:#c9d2d8;padding:8px}
.skn-aterstall{position:absolute;top:100px;right:16px;z-index:5;background:#14202a;color:#fff;border:none;border-radius:4px;font:inherit;font-size:12.5px;font-weight:700;padding:9px 12px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}
.skn-aterstall:hover{background:#1e5c82}
.skn-sok{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);z-index:6;width:min(620px,calc(100% - 32px))}
.skn-aktivera{position:absolute;inset:0;z-index:4;border:none;background:transparent;color:transparent;font:inherit;cursor:pointer}
.skn-aktivera::after{content:'Tryck för att flytta i kartan';position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(20,32,42,.82);color:#fff;font-size:13px;font-weight:700;padding:9px 14px;border-radius:999px;white-space:nowrap}
.skn-pin{cursor:pointer;line-height:0}
.skn-kluster{display:flex;cursor:pointer;padding:0;align-items:center;justify-content:center;border-radius:50%;background:#fff;color:#14202a;font:800 14px Inter,system-ui,sans-serif;border:4px solid #1e5c82;box-shadow:0 0 0 3px rgba(255,255,255,.75),0 4px 12px rgba(0,0,0,.28);box-sizing:border-box}
.skn-popup .maplibregl-popup-content{border-radius:14px;padding:0;overflow:hidden;width:240px;box-shadow:0 6px 20px rgba(0,0,0,.2)}
.skn-popup .maplibregl-popup-close-button{width:26px;height:26px;font-size:18px;color:#14202a;background:rgba(255,253,248,.85);border-radius:0 14px 0 8px}
.skn-pop img{display:block;width:100%;height:120px;object-fit:cover}
.skn-pop-t{display:flex;flex-direction:column;gap:3px;padding:10px 13px 12px;font-family:Inter,system-ui,sans-serif}
.skn-pop-t strong{font-size:14px;color:#14202a}
.skn-pop-t span{font-size:12px;color:#5b6b72}
.skn-pop-t a{margin-top:4px;font-size:13px;font-weight:700;color:#1e5c82;text-decoration:none}
@media (max-width:820px){
  .skn-ram{height:560px;border-radius:16px}
  .skn-panel{top:10px;left:10px;right:10px;width:auto}
  .skn-tagg{display:none}
  .skn-lista{display:flex;gap:6px;overflow-x:auto;padding:6px;border-radius:999px;scrollbar-width:none}
  .skn-lista::-webkit-scrollbar{display:none}
  .skn-lista-rubrik,.skn-linje{display:none}
  .skn-lista button{flex-shrink:0;width:auto;border-radius:999px;padding:6px 11px 6px 6px;font-size:12.5px;white-space:nowrap}
  .skn-karta .maplibregl-ctrl-top-right{display:none}
  .skn-aterstall{top:64px;right:10px}
  .skn-sok{bottom:24px}
  .skn-attr{font-size:9px;bottom:3px}
}
`
