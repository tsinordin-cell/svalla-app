'use client'
// Kartbibliotekets stilmall. Utan den staplas kartans lager under varandra och
// kartan blir en tom ruta: MÄTT 2026-12-26 på svalla.se vid direktbesök på en
// tur (0 regler för .leaflet-pane, linjen låg 1 500 bildpunkter under rutan).
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import type { TourWaypoint } from '@/lib/supabase'
import type { Map as LeafletMap, Marker, Polyline } from 'leaflet'
import { ZOOM_SV } from '@/lib/map-tiles'
import { laggTillBaskarta } from '@/lib/baskarta'
import { giltigtCentrum, kartanSitterKvar } from '@/lib/kartskydd'
import { skillnadsruta } from '@/lib/linjeskillnad'

interface Props {
 /** Turens namngivna stopp i turordning: första är start, sista är mål. */
 stopp: TourWaypoint[]
 /**
  * Sjövägen som [lat, lng], räknad på servern av ruttmotorn och godkänd av
  * landkontrollen (src/lib/turLinje.ts). null: ingen linje ritas, bara stoppen.
  * Kartan ritar aldrig egna streck mellan stoppen (2026-12-26).
  * Byts linjen (vald båt på tursidan, TurKarta.tsx) flyttas den på kartan
  * som redan är ritad. Med visaByte flyttar sig kartan också till stället
  * där den nya linjen går en annan väg än den förra.
  */
 linje: [number, number][] | null
 height?: string
 /**
  * Flytta kartan till stället där en ny linje går en annan väg än den förra.
  * Sätts när besökaren själv har bytt båt eller höjd. Utan den byts linjen
  * på plats: en sparad båttyp som läses in efter första ritningen ska inte
  * få kartan att zooma av sig själv (MÄTT 2026-12-30 av en granskning: med
  * sparad motorbåt zoomade kartan in på Skarpö vid andra besöket).
  */
 visaByte?: boolean
}

export default function RouteMap({ stopp, linje, height = '320px', visaByte = false }: Props) {
 // Start och mål står där linjen börjar och slutar, så att prick och linje
 // alltid hänger ihop. Utan linje står de på turens egna stopp.
 const waypoints: TourWaypoint[] = linje && linje.length >= 2
  ? stopp.map((w, i) => {
    const p = i === 0 ? linje[0]! : i === stopp.length - 1 ? linje[linje.length - 1]! : null
    return p ? { ...w, lat: p[0], lng: p[1] } : w
   })
  : stopp
 const containerRef = useRef<HTMLDivElement>(null)
 const mapRef = useRef<LeafletMap | null>(null)
 const initializedRef = useRef(false)
 // Den linje som gäller just nu. Kartan ritas först när kartbiblioteket har
 // laddats, och då kan linjen redan ha bytts: ritningen läser den härifrån.
 const linjeRef = useRef(linje)
 const lagerRef = useRef<{ kant: Polyline; linje: Polyline; start: Marker; mal: Marker; ritad: [number, number][] } | null>(null)

 useEffect(() => {
 linjeRef.current = linje
 const lager = lagerRef.current
 if (!lager || !linje || linje.length < 2) return
 lager.kant.setLatLngs(linje)
 lager.linje.setLatLngs(linje)
 lager.start.setLatLng(linje[0]!)
 lager.mal.setLatLng(linje[linje.length - 1]!)
 // Visa stället där den nya linjen går en annan väg än den förra: på en
 // karta över hela turen är skillnaden annars några bildpunkter.
 const map = mapRef.current
 const ruta = skillnadsruta(lager.ritad, linje)
 lager.ritad = linje
 if (visaByte && ruta && kartanSitterKvar(map)) {
 const stilla = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 map.flyToBounds(ruta, { padding: [36, 36], maxZoom: 13, animate: !stilla, duration: 0.6 })
 }
 }, [linje, visaByte])

 useEffect(() => {
 if (!containerRef.current || initializedRef.current || waypoints.length < 2) return
 initializedRef.current = true

 async function init() {
 const L = (await import('leaflet')).default

 const nu = linjeRef.current
 const allaPunkter: [number, number][] = [
 ...waypoints.map(w => [w.lat, w.lng] as [number, number]),
 ...(nu ?? []),
 ]
 const lats = allaPunkter.map(p => p[0])
 const lngs = allaPunkter.map(p => p[1])
 const bounds = L.latLngBounds(
 [Math.min(...lats) - 0.01, Math.min(...lngs) - 0.01],
 [Math.max(...lats) + 0.01, Math.max(...lngs) + 0.01],
 )

 const map = L.map(containerRef.current!, {
 zoomControl: false,
 attributionControl: false,
 dragging: true,
 scrollWheelZoom: false,
 })
 mapRef.current = map

 // Baskarta: OpenFreeMap, se src/lib/baskarta.ts
 laggTillBaskarta(L, map)

 // Sjökort-overlay (OpenSeaMap)
 L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png', {
 maxZoom: 18, opacity: 0.85, crossOrigin: '',
 }).addTo(map)

 // ── Sjövägen ─────────────────────────────────────────────────────────
 // Bara den linje servern har räknat fram och kontrollerat mot land.
 // Förut ritades raka streck mellan turens handsatta punkter: MÄTT
 // 2026-12-26 gick Stockholm till Sandhamn 34 av 49 km över land.
 //
 // Smal linje med vit kant: på en karta som visar hela turen är en
 // bildpunkt ett par hundra meter, och en bred linje täcker då sunden
 // och ser ut att gå över land fast den ligger i vattnet.
 let kant: Polyline | null = null, sjovag: Polyline | null = null
 if (nu && nu.length >= 2) {
 // Färgerna sätts i stilmallen längst ner (temats variabler), så att
 // linjen följer ljust och mörkt läge precis som kartan under.
 kant = L.polyline(nu, {
 className: 'turkarta-kant',
 weight: 6,
 opacity: 0.9,
 lineJoin: 'round',
 lineCap: 'round',
 interactive: false,
 }).addTo(map)
 sjovag = L.polyline(nu, {
 className: 'turkarta-linje',
 weight: 3,
 opacity: 1,
 lineJoin: 'round',
 lineCap: 'round',
 interactive: false,
 }).addTo(map)
 }

 const latlngs = waypoints.map(w => [w.lat, w.lng] as [number, number])

 // ── Start marker (grön) ───────────────────────────────────────────────
 const startIcon = L.divIcon({
 className: '',
 html: `<div style="
 width:14px;height:14px;border-radius:50%;
 background:#22c55e;border:2.5px solid white;
 box-shadow:0 2px 8px rgba(0,0,0,0.25);
 "></div>`,
 iconSize: [14, 14], iconAnchor: [7, 7],
 })

 // ── End marker (orange) ───────────────────────────────────────────────
 const endIcon = L.divIcon({
 className: '',
 html: `<div style="
 width:16px;height:16px;border-radius:50%;
 background:#c96e2a;border:2.5px solid white;
 box-shadow:0 2px 10px rgba(201,110,42,0.45);
 "></div>`,
 iconSize: [16, 16], iconAnchor: [8, 8],
 })

 const start = L.marker(nu && nu.length >= 2 ? nu[0]! : latlngs[0]!, { icon: startIcon })
 .addTo(map)
 start.bindTooltip(waypoints[0]!.name ?? 'Start', {
 permanent: false, direction: 'top', className: 'svalla-tooltip',
 })

 const mal = L.marker(nu && nu.length >= 2 ? nu[nu.length - 1]! : latlngs[latlngs.length - 1]!, { icon: endIcon })
 .addTo(map)
 mal.bindTooltip(waypoints[waypoints.length - 1]!.name ?? 'Mål', {
 permanent: false, direction: 'top', className: 'svalla-tooltip',
 })

 // ── Named intermediate stops ──────────────────────────────────────────
 waypoints.forEach((w, i) => {
 if (i === 0 || i === waypoints.length - 1) return
 if (!w.name) return

 const stopIcon = L.divIcon({
 className: '',
 html: `<div style="
 width:11px;height:11px;border-radius:50%;
 background:#fff;border:2.5px solid #1e5c82;
 box-shadow:0 2px 6px rgba(30,92,130,0.3);
 cursor:pointer;
 "></div>`,
 iconSize: [11, 11], iconAnchor: [5.5, 5.5],
 })

 const marker = L.marker([w.lat, w.lng], { icon: stopIcon }).addTo(map)

 // Popup med info
 const popupHtml = `
 <div style="font-family:system-ui,sans-serif;min-width:160px;max-width:220px">
 <div style="font-weight:800;font-size:14px;color:#162d3a;margin-bottom:4px">${w.name}</div>
 ${w.description ? `<div style="font-size:12px;color:var(--txt2);margin-bottom:6px;line-height:1.4">${w.description}</div>` : ''}
 ${w.restaurant ? `
 <div style="
 display:flex;align-items:center;gap:5px;
 padding:4px 8px;background:rgba(201,110,42,0.08);
 border-radius:8px;margin-top:4px;
 ">
 <span style="font-size:12px"> </span>
 <span style="font-size:11px;font-weight:700;color:#c96e2a">${w.restaurant}</span>
 </div>
 ` : ''}
 </div>
 `

 marker.bindPopup(popupHtml, {
 maxWidth: 240,
 closeButton: false,
 className: 'svalla-popup',
 })

 marker.on('click', () => {
 marker.openPopup()
 if (kartanSitterKvar(map) && giltigtCentrum(w.lng, w.lat)) map.panTo([w.lat, w.lng], { animate: true, duration: 0.4 })
 })

 marker.on('mouseover', () => {
 marker.getElement()?.style.setProperty('transform', 'scale(1.4)')
 })
 marker.on('mouseout', () => {
 marker.getElement()?.style.setProperty('transform', 'scale(1)')
 })
 })

 if (kartanSitterKvar(map)) map.fitBounds(bounds, { padding: [28, 28] })

 if (kant && sjovag) {
 lagerRef.current = { kant, linje: sjovag, start, mal, ritad: nu ?? [] }
 }

 // Zoom controls
 L.control.zoom({ position: 'bottomright', ...ZOOM_SV }).addTo(map)
 }

 init().catch(console.error)

 return () => {
 lagerRef.current = null
 if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; initializedRef.current = false }
 }
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [])

 const namedStops = waypoints.filter((w, i) => w.name && i > 0 && i < waypoints.length - 1)

 return (
 <div style={{ position: 'relative' }}>

 {/* Karta */}
 <div
 ref={containerRef}
 style={{
 width: '100%', height, borderRadius: 18, overflow: 'hidden',
 border: '1px solid rgba(10,123,140,0.15)',
 background: 'var(--sea-l)',
 }}
 />

 {/* Samma ord som ruttsidan i Planera använder om en beräknad linje. */}
 {linje && linje.length >= 2 && (
 <p style={{ margin: '8px 2px 0', fontSize: 12, lineHeight: 1.45, color: 'var(--txt3)' }}>
 Beräknad sjöled. Linjen visar vägen i stora drag. I trånga sund och nära land kan den ligga fel. Navigera efter sjökort.
 </p>
 )}

 {/* Stop-lista (klickbar legend) */}
 {namedStops.length > 0 && (
 <div style={{
 marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap',
 }}>
 {[waypoints[0]!, ...namedStops, waypoints[waypoints.length - 1]!].filter(w => w?.name).map((w, i, arr) => {
 const isFirst = i === 0
 const isLast = i === arr.length - 1
 return (
 <button
 key={`${w.lat}-${w.lng}`}
 onClick={() => {
 if (!mapRef.current || !kartanSitterKvar(mapRef.current) || !giltigtCentrum(w.lng, w.lat)) return
 mapRef.current.flyTo([w.lat, w.lng], 13, { animate: true, duration: 0.6 })
 }}
 style={{
 display: 'flex', alignItems: 'center', gap: 5,
 padding: '5px 10px', borderRadius: 20, border: 'none', cursor: 'pointer',
 background: isFirst ? 'rgba(34,197,94,0.1)' : isLast ? 'rgba(201,110,42,0.1)' : 'rgba(30,92,130,0.07)',
 color: isFirst ? '#16a34a' : isLast ? '#c96e2a' : 'var(--sea)',
 fontSize: 11, fontWeight: 700,
 transition: 'background 0.15s',
 }}
 >
 <span style={{
 width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
 background: isFirst ? '#22c55e' : isLast ? '#c96e2a' : 'var(--sea)',
 display: 'inline-block',
 }} />
 {w.name}
 {w.restaurant && <span style={{ fontSize: 10 }}> </span>}
 </button>
 )
 })}
 </div>
 )}

 {/* Global popup-styling */}
 <style>{`
 .svalla-popup .leaflet-popup-content-wrapper {
 border-radius: 14px;
 box-shadow: 0 4px 20px rgba(0,45,60,0.18);
 border: 1px solid rgba(10,123,140,0.12);
 padding: 0;
 }
 .svalla-popup .leaflet-popup-content { margin: 12px 14px; }
 .svalla-popup .leaflet-popup-tip-container { display: none; }
 .svalla-tooltip {
 background: rgba(22,45,58,0.88);
 border: none;
 color: white;
 font-size: 11px;
 font-weight: 700;
 padding: 3px 8px;
 border-radius: 8px;
 box-shadow: 0 2px 8px rgba(0,0,0,0.2);
 }
 .svalla-tooltip::before { display: none; }
 .turkarta-kant { stroke: var(--white); }
 .turkarta-linje { stroke: var(--sea); }
 `}</style>
 </div>
 )
}
