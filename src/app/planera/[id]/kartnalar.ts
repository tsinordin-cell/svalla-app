import type { Map as LeafletMap, LayerGroup } from 'leaflet'
import { pinHtml, pinMiniSvg, PIN_SIZE, PIN_ANCHOR, type KartnalKategori } from '@/lib/kartnal'

/**
 * Kartnålarna på ruttsidan (2026-12-10, Tom: "ÅTMINSTONE KAN DU FÖRESLÅ SAMMA
 * PRICKAR SOM UTFORSKA ... HUR SKA MAN DÅ VETA OM DET ÄR EN BENSINMACK ELLER
 * RESTAURANG"). Platserna längs vägen ritas med samma nålar som på Utforska
 * (src/lib/kartnal.ts): form, färg och ikon visar vad platsen är. Start- och
 * målnålen är oförändrade.
 *
 * Nålar som hamnar på varandra slås ihop. Är de av samma slag visas den nålen
 * med antalet på (två badplatser = badnålen med en 2:a), annars Utforskas blå
 * klusterbubbla. Tryck zoomar in. Nålar som ligger på start eller mål visas
 * som små nålar i en bricka på den nålen, så att man ser vad som finns där.
 * Ritas om vid varje zoom.
 */

export type RuttNal = { lat: number; lng: number; name: string; kat: KartnalKategori }
type Indata = {
  startLat: number; startLng: number; startName: string
  endLat: number; endLng: number; endName: string
  stops: RuttNal[]
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LeafletNS = any

/** Nålarnas avstånd i pixlar innan de slås ihop (nålen är 32 px bred). */
const AVSTAND = 30

type Antal = Array<{ kat: KartnalKategori; n: number }>

function rakna(kat: KartnalKategori[]): Antal {
  const m = new Map<KartnalKategori, number>()
  for (const k of kat) m.set(k, (m.get(k) ?? 0) + 1)
  return [...m].map(([kat, n]) => ({ kat, n }))
}

// Vit bricka på start- eller målnålen med en liten nål per slag och antalet.
function bricka(antal: Antal) {
  if (antal.length === 0) return ''
  const delar = antal.map(a =>
    `<span style="display:inline-flex;align-items:center;gap:1px">${pinMiniSvg(a.kat, 17)}${a.n > 1 ? `<span style="font:800 11px/1 system-ui,-apple-system,sans-serif;color:#14303f">${a.n}</span>` : ''}</span>`,
  ).join('')
  return `<span style="position:absolute;top:-12px;left:20px;display:flex;align-items:center;gap:3px;height:24px;padding:0 6px 0 5px;box-sizing:border-box;border-radius:12px;background:#fff;white-space:nowrap;box-shadow:0 1px 2px rgba(0,30,50,0.18),0 3px 8px rgba(0,30,50,0.22)">${delar}</span>`
}

// Antal på en nål av ett slag (samma bricka som Utforskas aktiva nål saknar).
function antalPaNal(n: number) {
  return `<span style="position:absolute;top:-6px;right:-8px;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;background:#fff;color:#14303f;font:800 11px/18px system-ui,-apple-system,sans-serif;text-align:center;box-shadow:0 1px 2px rgba(0,30,50,0.18),0 3px 8px rgba(0,30,50,0.22)">${n}</span>`
}

// Start- och målnålen som de var före 2026-12-10, med plats för "+n".
function startHtml(extra: Antal) {
  return `<div style="position:relative;width:28px;height:36px;filter:drop-shadow(0 3px 6px rgba(0,45,60,0.35));">
    <svg viewBox="0 0 28 36" width="28" height="36" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="svalla-pin-start" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2bb673"/><stop offset="100%" stop-color="#0e8a52"/></linearGradient></defs>
      <path d="M14 0C6.27 0 0 6.27 0 14c0 9.5 14 22 14 22s14-12.5 14-22C28 6.27 21.73 0 14 0z" fill="url(#svalla-pin-start)" stroke="#fff" stroke-width="2.2"/>
      <circle cx="14" cy="14" r="4.6" fill="#fff"/>
      <polygon points="12.5,11 17,14 12.5,17" fill="#0e8a52"/>
    </svg>${bricka(extra)}
  </div>`
}

function malHtml(extra: Antal) {
  return `<div style="position:relative;width:28px;height:36px;filter:drop-shadow(0 3px 6px rgba(0,45,60,0.35));">
    <svg viewBox="0 0 28 36" width="28" height="36" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="svalla-pin-end" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#d9602a"/><stop offset="100%" stop-color="#a14515"/></linearGradient></defs>
      <path d="M14 0C6.27 0 0 6.27 0 14c0 9.5 14 22 14 22s14-12.5 14-22C28 6.27 21.73 0 14 0z" fill="url(#svalla-pin-end)" stroke="#fff" stroke-width="2.2"/>
      <circle cx="14" cy="14" r="4.6" fill="#fff"/>
      <rect x="12" y="11" width="2" height="6" fill="#a14515"/>
      <rect x="14" y="11" width="2" height="2" fill="#a14515"/>
      <rect x="16" y="13" width="2" height="2" fill="#a14515"/>
      <rect x="14" y="15" width="2" height="2" fill="#a14515"/>
    </svg>${bricka(extra)}
  </div>`
}

// Samma klusterbubbla som Utforska.
function klungaHtml(n: number) {
  return `<span style="background:#1e5c82;color:#fff;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;font-family:'Inter',system-ui,sans-serif;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3)">${n}</span>`
}

export function ritaRuttNalar(L: LeafletNS, map: LeafletMap, d: Indata) {
  let lager: LayerGroup | null = null

  const rita = () => {
    if (lager) lager.remove()
    lager = L.layerGroup().addTo(map) as LayerGroup

    const pS = map.latLngToContainerPoint([d.startLat, d.startLng])
    const pM = map.latLngToContainerPoint([d.endLat, d.endLng])
    const punkter = d.stops.map(s => ({ s, p: map.latLngToContainerPoint([s.lat, s.lng]) }))

    // Girig sammanslagning: varje nål går med i första gruppen som ligger nära.
    const grupper: Array<{ medl: typeof punkter; x: number; y: number }> = []
    for (const pt of punkter) {
      const g = grupper.find(g => Math.hypot(g.x - pt.p.x, g.y - pt.p.y) < AVSTAND)
      if (g) {
        g.medl.push(pt)
        g.x = g.medl.reduce((a, m) => a + m.p.x, 0) / g.medl.length
        g.y = g.medl.reduce((a, m) => a + m.p.y, 0) / g.medl.length
      } else grupper.push({ medl: [pt], x: pt.p.x, y: pt.p.y })
    }

    const paStart: KartnalKategori[] = [], paMal: KartnalKategori[] = []
    for (const g of grupper) {
      if (Math.hypot(g.x - pM.x, g.y - pM.y) < AVSTAND) { paMal.push(...g.medl.map(m => m.s.kat)); continue }
      if (Math.hypot(g.x - pS.x, g.y - pS.y) < AVSTAND) { paStart.push(...g.medl.map(m => m.s.kat)); continue }
      const grans = L.latLngBounds(g.medl.map(m => [m.s.lat, m.s.lng]))
      const zooma = () => map.fitBounds(grans.pad(0.6), { maxZoom: map.getZoom() + 3 })
      const namn = g.medl.map(m => m.s.name).join(', ')
      const ettSlag = g.medl.every(m => m.s.kat === g.medl[0]!.s.kat)
      if (g.medl.length > 1 && ettSlag) {
        const ll = map.containerPointToLatLng([g.x, g.y])
        L.marker(ll, {
          icon: L.divIcon({ html: `<div style="position:relative">${pinHtml(g.medl[0]!.s.kat)}${antalPaNal(g.medl.length)}</div>`, iconSize: PIN_SIZE, iconAnchor: PIN_ANCHOR, className: '' }),
        }).addTo(lager).bindTooltip(namn, { direction: 'top', offset: [0, -38] }).on('click', zooma)
      } else if (g.medl.length === 1) {
        const m = g.medl[0]!
        L.marker([m.s.lat, m.s.lng], {
          icon: L.divIcon({ html: pinHtml(m.s.kat), iconSize: PIN_SIZE, iconAnchor: PIN_ANCHOR, className: '' }),
        }).addTo(lager).bindTooltip(m.s.name, { direction: 'top', offset: [0, -38] })
      } else {
        const ll = map.containerPointToLatLng([g.x, g.y])
        L.marker(ll, { icon: L.divIcon({ html: klungaHtml(g.medl.length), iconSize: [34, 34], iconAnchor: [17, 17], className: '' }) })
          .addTo(lager)
          .bindTooltip(namn, { direction: 'top', offset: [0, -16] })
          .on('click', zooma)
      }
    }

    L.marker([d.startLat, d.startLng], {
      zIndexOffset: 900,
      icon: L.divIcon({ html: startHtml(rakna(paStart)), iconSize: [28, 36], iconAnchor: [14, 36], className: '' }),
    }).addTo(lager).bindTooltip(`Start · ${d.startName}`, { direction: 'top', offset: [0, -32] })
    L.marker([d.endLat, d.endLng], {
      zIndexOffset: 1000,
      icon: L.divIcon({ html: malHtml(rakna(paMal)), iconSize: [28, 36], iconAnchor: [14, 36], className: '' }),
    }).addTo(lager).bindTooltip(`Mål · ${d.endName}`, { direction: 'top', offset: [0, -32] })
  }

  map.whenReady(rita)
  map.on('zoomend', rita)
}
