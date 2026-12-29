'use client'

/**
 * Svallas egen karta för Thorkel ombord: samma baskarta, sjömärken och
 * ruttlinje som ruttsidan i Planera. Ovanpå ligger bryggorna, historierna och
 * båten. Båten ritas om varje bildruta ur `bat`, utan att React ritar om sidan.
 */
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import type { LatLngBoundsExpression, Map as LeafletMap, Marker, Polyline } from 'leaflet'
import { SEAMARK_TILE, ZOOM_SV } from '@/lib/map-tiles'
import { BASKARTA_ATTR, laggTillBaskarta } from '@/lib/baskarta'
import { spridNalar } from '@/app/planera/[id]/spridNalar'
import { RUTT, type Riktning } from './data'
import { kurs, plats } from './linje'

export type Nal = { id: string; nr: number; namn: string; lat: number; lng: number; lage: 'vantar' | 'nu' | 'klar' }
export type Fokus = { typ: 'allt' } | { typ: 'bat' } | { typ: 'plats'; lat: number; lng: number }
export type Bat = { km: number; riktning: Riktning }

type Props = {
  nalar: Nal[]
  bryggor: Array<{ namn: string; lat: number; lng: number }>
  /** null = ingen båt och ingen linje, till exempel på en brygga. */
  bat: MutableRefObject<Bat> | null
  fokus: Fokus
  /** Så mycket av kartans nederkant panelen täcker, i pixlar. */
  tackt: number
  luftTopp?: number
  onNal?: (id: string) => void
  foljText: string
  /** Namnet på det kartan visar, för uppläsare. */
  etikett: string
}

/** Från den här zoomen är det plats för Thorkel och namnen. Längre ut räcker en siffra. */
const NARA = 11.75

const sakra = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)

function nalHtml(n: Nal, nara: boolean): { html: string; d: number } {
  const nu = n.lage === 'nu'
  const d = nu ? 54 : nara ? 40 : 26
  const bild = nu || nara
  return {
    d,
    html: `<span class="ob-nal ob-nal-${n.lage}" style="width:${d}px;height:${d}px">` +
      (bild ? '<img src="/thorkel-avatar.svg" alt="" width="100%" height="100%"/>' : `<b>${n.nr}</b>`) +
      (bild ? `<i>${sakra(n.namn)}</i>` : '') + '</span>',
  }
}

/** Skärgårdsbåten uppifrån. Egen ritning, ingen verklig båt. */
const BAT_SVG = '<svg viewBox="0 0 40 64" width="34" height="54" aria-hidden="true">' +
  '<path d="M20 2C29 12 34 21 34 32v22a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V32C6 21 11 12 20 2z" fill="white" stroke="var(--sea)" stroke-width="2.6" stroke-linejoin="round"/>' +
  '<path d="M20 13c4.6 5 7 10.4 7 16H13c0-5.6 2.4-11 7-16z" fill="var(--sea-xl)"/>' +
  '<rect x="12" y="31" width="16" height="22" rx="3" fill="var(--sea)"/>' +
  '<path d="M12 36h16M12 41h16M12 46h16" stroke="white" stroke-width="1.6" opacity=".55"/>' +
  '<circle cx="20" cy="50" r="2.6" fill="var(--acc)"/></svg>'

export default function OmbordKarta({ nalar, bryggor, bat, fokus, tackt, luftTopp = 56, onNal, foljText, etikett }: Props) {
  const ytaRef = useRef<HTMLDivElement>(null)
  const kartaRef = useRef<LeafletMap | null>(null)
  const LRef = useRef<typeof import('leaflet') | null>(null)
  const [klar, setKlar] = useState(false)
  const [flyttad, setFlyttad] = useState(false)
  const [nara, setNara] = useState(false)
  const egen = useRef(0)
  const nalRef = useRef<Map<string, Marker>>(new Map())
  const akt = useRef<Polyline | null>(null)
  const nu = useRef({ tackt, fokus, onNal, nalar, luftTopp })
  nu.current = { tackt, fokus, onNal, nalar, luftTopp }

  /** Kartans egna rörelser ska inte räknas som att någon har dragit i den. */
  function sjalv(gor: () => void, ms = 0) {
    const nr = ++egen.current
    gor()
    window.setTimeout(() => { if (egen.current === nr) egen.current = 0 }, ms + 120)
  }

  /** Mitten av den del av kartan som syns ovanför panelen. */
  function synligMitt(map: LeafletMap) {
    const s = map.getSize()
    return { x: s.x / 2, y: nu.current.luftTopp + (s.y - nu.current.tackt - nu.current.luftTopp) / 2, h: s.y - nu.current.tackt - nu.current.luftTopp, w: s.x }
  }

  function stallIn(mjukt: boolean) {
    const map = kartaRef.current, L = LRef.current
    if (!map || !L) return
    const f = nu.current.fokus
    const luft = { paddingTopLeft: [44, nu.current.luftTopp + 34] as [number, number], paddingBottomRight: [44, nu.current.tackt + 40] as [number, number] }
    const lugn = !mjukt || window.matchMedia('(prefers-reduced-motion:reduce)').matches
    const till = (g: LatLngBoundsExpression, maxZoom: number) => {
      sjalv(() => {
        if (lugn) map.fitBounds(g, { ...luft, maxZoom, animate: false })
        else map.flyToBounds(g, { ...luft, maxZoom, duration: 1.4 })
      }, lugn ? 0 : 1400)
    }
    const har = bat ? plats(bat.current.km) : null
    if (f.typ === 'allt') till(har || bat ? RUTT.map(p => [p[0], p[1]] as [number, number]) : nu.current.nalar.map(n => [n.lat, n.lng] as [number, number]), 14)
    else if (f.typ === 'plats') till(har ? [har, [f.lat, f.lng]] : [[f.lat, f.lng], [f.lat, f.lng]], har ? 14 : 13.25)
    else if (har) till([har, har], 12.75)
    setFlyttad(false)
  }

  useEffect(() => {
    let borta = false
    let raf = 0
    let sen = 0
    ;(async () => {
      const L = (await import('leaflet')).default
      if (borta || !ytaRef.current || kartaRef.current) return
      LRef.current = L
      const map = L.map(ytaRef.current, { zoomControl: false, attributionControl: false, scrollWheelZoom: true, zoomSnap: 0.25 })
      kartaRef.current = map
      map.setView([59.36, 18.22], 11)
      laggTillBaskarta(L, map)
      L.tileLayer(SEAMARK_TILE, { maxZoom: 18, opacity: 0.85, crossOrigin: '' }).addTo(map)
      L.control.zoom({ position: 'bottomright', ...ZOOM_SV }).addTo(map)

      for (const b of bryggor) {
        L.marker([b.lat, b.lng], {
          interactive: false, keyboard: false, zIndexOffset: -500,
          icon: L.divIcon({ className: '', iconSize: [14, 14], iconAnchor: [7, 7], html: `<span class="ob-brygga${b.namn === 'Vaxholm' ? ' ob-brygga-v' : ''}"><i>${sakra(b.namn)}</i></span>` }),
        }).addTo(map)
      }

      if (bat) {
        const linje = RUTT.map(p => [p[0], p[1]] as [number, number])
        L.polyline(linje, { color: 'rgba(30,92,130,0.30)', weight: 9, lineJoin: 'round', interactive: false }).addTo(map)
        L.polyline(linje, { color: 'white', weight: 4, opacity: 0.9, lineJoin: 'round', dashArray: '1 9', lineCap: 'round', interactive: false }).addTo(map)
        akt.current = L.polyline([], { color: 'var(--sea)', weight: 4.5, opacity: 0.95, lineJoin: 'round', interactive: false }).addTo(map)
        const start = plats(bat.current.km)
        const skepp = L.marker(start, {
          interactive: false, keyboard: false, zIndexOffset: 900,
          icon: L.divIcon({ className: '', iconSize: [34, 54], iconAnchor: [17, 27], html: `<span class="ob-bat">${BAT_SVG}</span>` }),
        }).addTo(map)
        let vrid: number | null = null
        let ritadKm = -1
        const rita = (t: number) => {
          raf = requestAnimationFrame(rita)
          const { km, riktning } = bat.current
          const mal = kurs(km, riktning)
          const diff = vrid === null ? 0 : ((mal - vrid + 540) % 360) - 180
          vrid = vrid === null ? mal : vrid + diff * 0.08
          if (km !== ritadKm || Math.abs(diff) > 0.2) {
            ritadKm = km
            const p = plats(km)
            skepp.setLatLng(p)
            const el = skepp.getElement()?.querySelector<HTMLElement>('.ob-bat')
            if (el) el.style.transform = `rotate(${vrid.toFixed(1)}deg)`
            const akta = riktning === 'ut' ? linje.filter((_, i) => RUTT[i]![2] < km) : linje.filter((_, i) => RUTT[i]![2] > km)
            akt.current?.setLatLngs(riktning === 'ut' ? [...akta, p] : [p, ...akta])
          }
          // Kartan följer med i lugna steg när båten närmar sig kanten.
          if (nu.current.fokus.typ === 'bat' && t - sen > 700 && egen.current === 0 && !flyttadRef.current) {
            sen = t
            const m = synligMitt(map), p = map.latLngToContainerPoint(skepp.getLatLng())
            if (Math.abs(p.x - m.x) > m.w * 0.2 || Math.abs(p.y - m.y) > m.h * 0.2) {
              sjalv(() => map.panBy([p.x - m.x, p.y - m.y], { animate: true, duration: 1.6, easeLinearity: 0.5 }), 1600)
            }
          }
        }
        raf = requestAnimationFrame(rita)
      }

      map.on('dragstart zoomstart', () => { if (egen.current === 0) setFlyttad(true) })
      const zoomat = () => setNara(map.getZoom() >= NARA)
      map.on('zoomend', zoomat)
      zoomat()
      setKlar(true)
    })().catch(console.error)
    const nalarna = nalRef.current
    return () => {
      borta = true
      cancelAnimationFrame(raf)
      kartaRef.current?.remove()
      kartaRef.current = null
      nalarna.clear()
      setKlar(false)
    }
  // Kartan byggs en gång. Allt som ändras läses ur nu.current eller bat.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const flyttadRef = useRef(false)
  flyttadRef.current = flyttad

  // Nålarna: Thorkel där det finns plats, annars en siffra som i listan.
  const nyckel = nalar.map(n => `${n.id}:${n.lage}:${n.namn}`).join('|')
  useEffect(() => {
    const map = kartaRef.current, L = LRef.current
    if (!klar || !map || !L) return
    const lista = nu.current.nalar
    const dx = spridNalar(lista.map(n => map.project([n.lat, n.lng], map.getZoom())), nara ? 44 : 29)
    lista.forEach((n, i) => {
      const { html, d } = nalHtml(n, nara)
      const icon = L.divIcon({ className: '', html, iconSize: [d, d], iconAnchor: [d / 2 - (n.lage === 'nu' ? 0 : dx[i]!), d / 2] })
      let m = nalRef.current.get(n.id)
      if (!m) {
        m = L.marker([n.lat, n.lng], { icon, title: n.namn, alt: n.namn }).addTo(map)
        m.on('click', () => nu.current.onNal?.(n.id))
        nalRef.current.set(n.id, m)
      } else m.setIcon(icon)
      m.setZIndexOffset(n.lage === 'nu' ? 700 : 0)
    })
  }, [nyckel, nara, klar])

  const fokusNyckel = fokus.typ === 'plats' ? `${fokus.lat},${fokus.lng}` : fokus.typ
  const forsta = useRef(true)
  useEffect(() => {
    if (!klar) return
    stallIn(!forsta.current)
    forsta.current = false
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fokusNyckel, klar])
  useEffect(() => {
    if (klar && !flyttadRef.current) stallIn(false)
  // Bara panelens läge ska utlösa inpassningen.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tackt])

  return (
    <div className={nara ? undefined : 'ob-langt'} style={{ position: 'relative' }}>
      <div ref={ytaRef} className="ob-yta" role="region" aria-label={etikett} />
      <div className="ob-kallor" dangerouslySetInnerHTML={{ __html: BASKARTA_ATTR }} />
      {flyttad && <button type="button" className="ob-folj" onClick={() => stallIn(true)}>{foljText}</button>}
    </div>
  )
}
