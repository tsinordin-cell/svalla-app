import type { Map as LeafletMap, LayerGroup } from 'leaflet'
import { pinHtml, pinMiniSvg, PIN_SIZE, PIN_ANCHOR, type KartnalKategori } from '@/lib/kartnal'

/**
 * Kartnålarna på ruttsidan (2026-12-10, Tom: "ÅTMINSTONE KAN DU FÖRESLÅ SAMMA
 * PRICKAR SOM UTFORSKA ... HUR SKA MAN DÅ VETA OM DET ÄR EN BENSINMACK ELLER
 * RESTAURANG"). Platserna längs vägen ritas med samma nålar som på Utforska
 * (src/lib/kartnal.ts): form, färg och ikon visar vad platsen är.
 *
 * Nålar som hamnar på varandra slås ihop. Är de av samma slag visas den nålen
 * med antalet på (två badplatser = badnålen med en 2:a), annars en vit bricka
 * med en liten nål per slag. Tryck zoomar in. Start är en vit prick och mål en
 * orange prick. Ritas om vid varje zoom.
 */

export type RuttNal = { lat: number; lng: number; name: string; kat: KartnalKategori }
type Indata = {
  startLat: number; startLng: number; startName: string
  endLat: number; endLng: number; endName: string
  stops: RuttNal[]
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LeafletNS = any

/** Nålar slås ihop när de skulle överlappa: nålen är 32 px bred och 40 px hög. */
const KROCK_X = 34
const KROCK_Y = 42

type Antal = Array<{ kat: KartnalKategori; n: number }>

function rakna(kat: KartnalKategori[]): Antal {
  const m = new Map<KartnalKategori, number>()
  for (const k of kat) m.set(k, (m.get(k) ?? 0) + 1)
  return [...m].map(([kat, n]) => ({ kat, n }))
}

// Start och mål (Tom 2026-12-10 06:10Z: "vit prick i början och orange i
// slutet"). Enkla prickar utan namn; namnet visas vid tryck. Orange är samma
// färg som knappen Starta turen.
const ORANGE = '#b5591a'
function startHtml() {
  return `<div style="width:16px;height:16px;box-sizing:border-box;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(20,48,63,0.28),0 1px 2px rgba(0,30,50,0.3),0 2px 6px rgba(0,30,50,0.28)"></div>`
}
function malHtml() {
  return `<div style="width:16px;height:16px;box-sizing:border-box;border-radius:50%;background:${ORANGE};border:3px solid #fff;box-shadow:0 1px 2px rgba(0,30,50,0.3),0 2px 6px rgba(0,30,50,0.28)"></div>`
}

// Antal på en nål av ett slag.
function antalPaNal(n: number) {
  return `<span style="position:absolute;top:-6px;right:-8px;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;background:#fff;color:#14303f;font:800 11px/18px system-ui,-apple-system,sans-serif;text-align:center;box-shadow:0 1px 2px rgba(0,30,50,0.18),0 3px 8px rgba(0,30,50,0.22)">${n}</span>`
}

// Olika slags platser på samma ställe: en vit bricka med en liten nål per slag
// (Tom 2026-12-10: en siffra säger inte vad som finns där).
function gruppHtml(antal: Antal) {
  const delar = antal.map(a =>
    `<span style="display:inline-flex;align-items:center;gap:1px">${pinMiniSvg(a.kat, 20)}${a.n > 1 ? `<span style="font:800 11px/1 system-ui,-apple-system,sans-serif;color:#14303f">${a.n}</span>` : ''}</span>`,
  ).join('')
  return `<div style="position:absolute;left:0;top:0;transform:translate(-50%,-50%);display:flex;align-items:center;gap:4px;height:30px;padding:0 7px;box-sizing:border-box;border-radius:15px;background:#fff;white-space:nowrap;box-shadow:0 1px 2px rgba(0,30,50,0.18),0 4px 12px rgba(0,30,50,0.25);cursor:pointer">${delar}</div>`
}

export function ritaRuttNalar(L: LeafletNS, map: LeafletMap, d: Indata) {
  let lager: LayerGroup | null = null

  const rita = () => {
    if (lager) lager.remove()
    lager = L.layerGroup().addTo(map) as LayerGroup

    const punkter = d.stops.map(s => ({ s, p: map.latLngToContainerPoint([s.lat, s.lng]) }))

    // Girig sammanslagning: varje nål går med i första gruppen som ligger nära.
    const grupper: Array<{ medl: typeof punkter; x: number; y: number }> = []
    for (const pt of punkter) {
      const g = grupper.find(g => Math.abs(g.x - pt.p.x) < KROCK_X && Math.abs(g.y - pt.p.y) < KROCK_Y)
      if (g) {
        g.medl.push(pt)
        g.x = g.medl.reduce((a, m) => a + m.p.x, 0) / g.medl.length
        g.y = g.medl.reduce((a, m) => a + m.p.y, 0) / g.medl.length
      } else grupper.push({ medl: [pt], x: pt.p.x, y: pt.p.y })
    }

    for (const g of grupper) {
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
        L.marker(ll, { icon: L.divIcon({ html: gruppHtml(rakna(g.medl.map(m => m.s.kat))), iconSize: [0, 0], iconAnchor: [0, 0], className: '' }) })
          .addTo(lager)
          .bindTooltip(namn, { direction: 'top', offset: [0, -18] })
          .on('click', zooma)
      }
    }

    L.marker([d.startLat, d.startLng], {
      zIndexOffset: 900,
      icon: L.divIcon({ html: startHtml(), iconSize: [16, 16], iconAnchor: [8, 8], className: '' }),
    }).addTo(lager).bindTooltip(`Start · ${d.startName}`, { direction: 'top', offset: [0, -10] })
    L.marker([d.endLat, d.endLng], {
      zIndexOffset: 1000,
      icon: L.divIcon({ html: malHtml(), iconSize: [16, 16], iconAnchor: [8, 8], className: '' }),
    }).addTo(lager).bindTooltip(`Mål · ${d.endName}`, { direction: 'top', offset: [0, -10] })
  }

  map.whenReady(rita)
  map.on('zoomend', rita)

  // Prickarna flyttas till sjöledens ändar när den kommit, så att linjen
  // börjar i den vita pricken och slutar i den orange (platsens punkt ligger
  // ofta en bit upp på land).
  return {
    flyttaPrickar(start: [number, number], mal: [number, number]) {
      d.startLat = start[0]; d.startLng = start[1]
      d.endLat = mal[0]; d.endLng = mal[1]
      rita()
    },
  }
}
