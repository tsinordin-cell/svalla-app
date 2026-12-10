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

/** Luft i px mellan två nålar, och runt start- och målpricken. */
const LUFT = 3
const PRICK_RADIE = 8

type Ruta = { l: number; r: number; t: number; b: number }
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
    const prickar = [
      map.latLngToContainerPoint([d.startLat, d.startLng]),
      map.latLngToContainerPoint([d.endLat, d.endLng]),
    ]

    // Varje grupp får sin verkliga ruta: nålen är 32×40 med spetsen i punkten,
    // brickan är 30 hög och så bred som sina små nålar. Grupper vars rutor
    // skulle gå in i varandra slås ihop tills ingen överlappar. En grupp som
    // skulle täcka start- eller målpricken lyfts upp ovanför pricken, så att
    // prickarna alltid syns (2026-12-10, granskning: målpricken låg mitt på en
    // bricka vid Sandhamn).
    type Grupp = { medl: typeof punkter; x: number; y: number; dy: number }
    const arBricka = (g: Grupp) => g.medl.length > 1 && !g.medl.every(m => m.s.kat === g.medl[0]!.s.kat)
    const form = (g: Grupp): Ruta => {
      if (!arBricka(g)) {
        // Siffran på en nål sticker ut 8 px åt höger och 6 px uppåt.
        const siffra = g.medl.length > 1
        return { l: -PIN_ANCHOR[0], r: PIN_SIZE[0] - PIN_ANCHOR[0] + (siffra ? 8 : 0), t: -PIN_ANCHOR[1] - (siffra ? 6 : 0), b: PIN_SIZE[1] - PIN_ANCHOR[1] }
      }
      const antal = rakna(g.medl.map(m => m.s.kat))
      const w = 14 + antal.reduce((a, x) => a + 16 + (x.n > 1 ? 8 : 0), 0) + 4 * (antal.length - 1)
      return { l: -w / 2, r: w / 2, t: -15, b: 15 }
    }
    const placera = (g: Grupp) => {
      g.x = g.medl.reduce((a, m) => a + m.p.x, 0) / g.medl.length
      g.y = g.medl.reduce((a, m) => a + m.p.y, 0) / g.medl.length
      g.dy = 0
      const f = form(g)
      for (let varv = 0; varv < 2; varv++) {
        for (const p of prickar) {
          const k = PRICK_RADIE + LUFT
          const y = g.y + g.dy
          if (g.x + f.r > p.x - k && g.x + f.l < p.x + k && y + f.b > p.y - k && y + f.t < p.y + k) {
            g.dy = p.y - k - f.b - g.y
          }
        }
      }
    }
    const ruta = (g: Grupp): Ruta => {
      const f = form(g)
      return { l: g.x + f.l, r: g.x + f.r, t: g.y + g.dy + f.t, b: g.y + g.dy + f.b }
    }
    const krockar = (a: Ruta, b: Ruta) => a.l < b.r + LUFT && b.l < a.r + LUFT && a.t < b.b + LUFT && b.t < a.b + LUFT

    const grupper: Grupp[] = punkter.map(pt => { const g = { medl: [pt], x: 0, y: 0, dy: 0 }; placera(g); return g })
    for (let slagit = true; slagit;) {
      slagit = false
      for (let i = 0; i < grupper.length && !slagit; i++) {
        for (let j = i + 1; j < grupper.length && !slagit; j++) {
          if (krockar(ruta(grupper[i]!), ruta(grupper[j]!))) {
            grupper[i]!.medl.push(...grupper[j]!.medl)
            grupper.splice(j, 1)
            placera(grupper[i]!)
            slagit = true
          }
        }
      }
    }

    for (const g of grupper) {
      const grans = L.latLngBounds(g.medl.map(m => [m.s.lat, m.s.lng]))
      const zooma = () => map.fitBounds(grans.pad(0.6), { maxZoom: map.getZoom() + 3 })
      const namn = g.medl.map(m => m.s.name).join(', ')
      const ettSlag = g.medl.every(m => m.s.kat === g.medl[0]!.s.kat)
      const ll = map.containerPointToLatLng([g.x, g.y + g.dy])
      if (g.medl.length > 1 && ettSlag) {
        L.marker(ll, {
          icon: L.divIcon({ html: `<div style="position:relative">${pinHtml(g.medl[0]!.s.kat)}${antalPaNal(g.medl.length)}</div>`, iconSize: PIN_SIZE, iconAnchor: PIN_ANCHOR, className: '' }),
        }).addTo(lager).bindTooltip(namn, { direction: 'top', offset: [0, -38] }).on('click', zooma)
      } else if (g.medl.length === 1) {
        const m = g.medl[0]!
        L.marker(g.dy ? ll : [m.s.lat, m.s.lng], {
          icon: L.divIcon({ html: pinHtml(m.s.kat), iconSize: PIN_SIZE, iconAnchor: PIN_ANCHOR, className: '' }),
        }).addTo(lager).bindTooltip(m.s.name, { direction: 'top', offset: [0, -38] })
      } else {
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
