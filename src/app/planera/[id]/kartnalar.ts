import type { Map as LeafletMap, LayerGroup } from 'leaflet'
import type { PinStil } from './PlaneraMap'

/**
 * Förslag på nya kartnålar för ruttsidan (2026-12-10, Tom: "pinnarna kan bli
 * bättre, känns inte så premium"). Tre utseenden att välja mellan:
 *   a  Små numrerade cirklar i ordning längs rutten.
 *   b  Samma nålform för start, stopp och mål.
 *   c  Små prickar med platsens namn bredvid.
 * Gemensamt: start och mål är större än stoppen, och stopp som hamnar på
 * varandra slås ihop till en siffra (tryck zoomar in). Stopp som ligger på
 * start eller mål blir en liten siffra på den nålen. Ritas om vid varje zoom.
 */

type Stopp = { lat: number; lng: number; name: string; color: string; emoji: string }
type Indata = {
  startLat: number; startLng: number; startName: string
  endLat: number; endLng: number; endName: string
  stops: Stopp[]
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LeafletNS = any

const NAVY = '#14303f'
const GRON = '#1f9d5c'
const SKUGGA = 'box-shadow:0 1px 2px rgba(0,30,50,0.18),0 4px 12px rgba(0,30,50,0.22);'
const FLAGGA = (f: string, s: number) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="${f}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5" fill="${f}"/></svg>`
const START = (f: string, s: number) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}"><path d="M9 6.5v11l9-5.5z" fill="${f}"/></svg>`

const AVSTAND: Record<Exclude<PinStil, 'nu'>, number> = { a: 26, b: 30, c: 34 }

function esc(t: string) {
  return t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
}

function bricka(n: number) {
  return `<span style="position:absolute;top:-6px;right:-8px;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;background:#fff;color:${NAVY};font:800 11px/18px system-ui,-apple-system,sans-serif;text-align:center;${SKUGGA}">+${n}</span>`
}

function endpunkt(stil: Exclude<PinStil, 'nu'>, typ: 'start' | 'mal', namn: string, extra: number) {
  const farg = typ === 'start' ? GRON : NAVY
  const ikon = typ === 'start' ? START('#fff', 16) : FLAGGA('#fff', 15)
  const br = extra > 0 ? bricka(extra) : ''
  if (stil === 'b') {
    return {
      html: `<div style="position:relative;width:32px;height:40px;filter:drop-shadow(0 3px 6px rgba(0,30,50,0.3))">
        <svg viewBox="0 0 32 40" width="32" height="40"><path d="M16 1C7.7 1 1 7.6 1 15.8 1 26.4 16 39 16 39s15-12.6 15-23.2C31 7.6 24.3 1 16 1z" fill="${farg}" stroke="#fff" stroke-width="2"/></svg>
        <span style="position:absolute;left:0;top:0;width:32px;height:31px;display:flex;align-items:center;justify-content:center">${ikon}</span>${br}</div>`,
      size: [32, 40] as [number, number], anchor: [16, 39] as [number, number],
    }
  }
  const s = stil === 'a' ? 30 : 26
  const etikett = stil === 'c'
    ? `<span style="position:absolute;left:${s + 6}px;top:50%;transform:translateY(-50%);white-space:nowrap;padding:3px 8px;border-radius:999px;background:${farg};color:#fff;font:700 12px/16px system-ui,-apple-system,sans-serif;${SKUGGA}">${typ === 'start' ? 'Start' : 'Mål'}</span>`
    : ''
  return {
    html: `<div style="position:relative;width:${s}px;height:${s}px;border-radius:50%;background:${farg};border:2.5px solid #fff;box-sizing:border-box;display:flex;align-items:center;justify-content:center;${SKUGGA}" title="${esc(namn)}">${ikon}${br}${etikett}</div>`,
    size: [s, s] as [number, number], anchor: [s / 2, s / 2] as [number, number],
  }
}

function stoppNal(stil: Exclude<PinStil, 'nu'>, st: Stopp, nr: number) {
  if (stil === 'a') {
    return {
      html: `<div style="width:24px;height:24px;border-radius:50%;background:${st.color};border:2px solid #fff;box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:#fff;font:800 12px/1 system-ui,-apple-system,sans-serif;${SKUGGA}">${nr}</div>`,
      size: [24, 24] as [number, number], anchor: [12, 12] as [number, number],
    }
  }
  if (stil === 'b') {
    const ikon = st.emoji.replace('width="16" height="16"', 'width="14" height="14"')
    return {
      html: `<div style="position:relative;width:26px;height:33px;filter:drop-shadow(0 2px 5px rgba(0,30,50,0.28))">
        <svg viewBox="0 0 32 40" width="26" height="33"><path d="M16 1C7.7 1 1 7.6 1 15.8 1 26.4 16 39 16 39s15-12.6 15-23.2C31 7.6 24.3 1 16 1z" fill="${st.color}" stroke="#fff" stroke-width="2.4"/></svg>
        <span style="position:absolute;left:0;top:0;width:26px;height:25px;display:flex;align-items:center;justify-content:center">${ikon}</span></div>`,
      size: [26, 33] as [number, number], anchor: [13, 32] as [number, number],
    }
  }
  const namn = st.name.length > 18 ? st.name.slice(0, 17) + '…' : st.name
  return {
    html: `<div style="position:relative;width:14px;height:14px;border-radius:50%;background:${st.color};border:2.5px solid #fff;box-sizing:border-box;${SKUGGA}">
      <span style="position:absolute;left:19px;top:50%;transform:translateY(-50%);white-space:nowrap;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,0.94);color:${NAVY};font:600 11.5px/15px system-ui,-apple-system,sans-serif;${SKUGGA}">${esc(namn)}</span></div>`,
    size: [14, 14] as [number, number], anchor: [7, 7] as [number, number],
  }
}

function klunga(antal: number) {
  return {
    html: `<div style="width:30px;height:30px;border-radius:50%;background:#fff;border:2px solid ${NAVY};box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:${NAVY};font:800 13px/1 system-ui,-apple-system,sans-serif;${SKUGGA}">${antal}</div>`,
    size: [30, 30] as [number, number], anchor: [15, 15] as [number, number],
  }
}

export function ritaNyaNalar(L: LeafletNS, map: LeafletMap, stil: Exclude<PinStil, 'nu'>, d: Indata) {
  let lager: LayerGroup | null = null
  const thr = AVSTAND[stil]

  const rita = () => {
    if (lager) lager.remove()
    lager = L.layerGroup().addTo(map) as LayerGroup

    const pS = map.latLngToContainerPoint([d.startLat, d.startLng])
    const pM = map.latLngToContainerPoint([d.endLat, d.endLng])
    const punkter = d.stops.map((s, i) => ({ s, nr: i + 1, p: map.latLngToContainerPoint([s.lat, s.lng]) }))

    // Girig sammanslagning: varje stopp går med i första gruppen som ligger nära.
    const grupper: Array<{ medl: typeof punkter; x: number; y: number }> = []
    for (const pt of punkter) {
      const g = grupper.find(g => Math.hypot(g.x - pt.p.x, g.y - pt.p.y) < thr)
      if (g) {
        g.medl.push(pt)
        g.x = g.medl.reduce((a, m) => a + m.p.x, 0) / g.medl.length
        g.y = g.medl.reduce((a, m) => a + m.p.y, 0) / g.medl.length
      } else grupper.push({ medl: [pt], x: pt.p.x, y: pt.p.y })
    }

    let paStart = 0, paMal = 0
    for (const g of grupper) {
      if (Math.hypot(g.x - pM.x, g.y - pM.y) < thr) { paMal += g.medl.length; continue }
      if (Math.hypot(g.x - pS.x, g.y - pS.y) < thr) { paStart += g.medl.length; continue }
      if (g.medl.length === 1) {
        const m = g.medl[0]!
        const n = stoppNal(stil, m.s, m.nr)
        L.marker([m.s.lat, m.s.lng], { icon: L.divIcon({ html: n.html, iconSize: n.size, iconAnchor: n.anchor, className: '' }) })
          .addTo(lager).bindTooltip(m.s.name, { direction: 'top', offset: [0, -14] })
      } else {
        const k = klunga(g.medl.length)
        const ll = map.containerPointToLatLng([g.x, g.y])
        const grans = L.latLngBounds(g.medl.map(m => [m.s.lat, m.s.lng]))
        L.marker(ll, { icon: L.divIcon({ html: k.html, iconSize: k.size, iconAnchor: k.anchor, className: '' }) })
          .addTo(lager)
          .bindTooltip(g.medl.map(m => m.s.name).join(', '), { direction: 'top', offset: [0, -14] })
          .on('click', () => map.fitBounds(grans.pad(0.6), { maxZoom: map.getZoom() + 3 }))
      }
    }

    const s = endpunkt(stil, 'start', d.startName, paStart)
    L.marker([d.startLat, d.startLng], { zIndexOffset: 900, icon: L.divIcon({ html: s.html, iconSize: s.size, iconAnchor: s.anchor, className: '' }) })
      .addTo(lager).bindTooltip(`Start · ${d.startName}`, { direction: 'top', offset: [0, -16] })
    const m = endpunkt(stil, 'mal', d.endName, paMal)
    L.marker([d.endLat, d.endLng], { zIndexOffset: 1000, icon: L.divIcon({ html: m.html, iconSize: m.size, iconAnchor: m.anchor, className: '' }) })
      .addTo(lager).bindTooltip(`Mål · ${d.endName}`, { direction: 'top', offset: [0, -16] })
  }

  map.whenReady(rita)
  map.on('zoomend', rita)
}
