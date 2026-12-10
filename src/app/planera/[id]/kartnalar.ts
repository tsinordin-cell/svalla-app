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
 * med antalet på (två badplatser = badnålen med en 2:a), annars en vit bricka
 * med en liten nål per slag. Tryck zoomar in. Nålar som ligger på start eller mål visas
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

// ── FÖRSLAG 2026-12-10 (endast förhandsvisning, ?sm=a|b|c) ──────────────────
// Tom: "Start och stopp ser fortfarande förjävligt ut ... PREMIUM". Tre
// riktningar att jämföra. Tas bort när Tom valt; utan ?sm syns dagens nålar.
type Sida = 'h' | 'v'
const NAVY = '#14303f'
const HALO = 'text-shadow:0 0 1px #fff,0 0 2px #fff,1px 1px 2px #fff,-1px -1px 2px #fff,1px -1px 2px #fff,-1px 1px 2px #fff'
const FLAGGA_VIT = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 21V3.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M5 4h14v9H5Z" fill="#fff"/><g fill="${NAVY}"><rect x="8.5" y="4" width="3.5" height="3"/><rect x="15.5" y="4" width="3.5" height="3"/><rect x="5" y="7" width="3.5" height="3"/><rect x="12" y="7" width="3.5" height="3"/><rect x="8.5" y="10" width="3.5" height="3"/><rect x="15.5" y="10" width="3.5" height="3"/></g></svg>`

// Små nålar inne i en etikett (samma innehåll som brickan).
function inlineNalar(antal: Antal, mork = false) {
  if (antal.length === 0) return ''
  const farg = mork ? '#fff' : NAVY
  const delar = antal.map(a =>
    `<span style="display:inline-flex;align-items:center;gap:1px">${pinMiniSvg(a.kat, 16)}${a.n > 1 ? `<span style="font:800 11px/1 system-ui,-apple-system,sans-serif;color:${farg}">${a.n}</span>` : ''}</span>`,
  ).join('')
  return `<span style="display:inline-flex;align-items:center;gap:3px;margin-left:7px;padding-left:7px;border-left:1px solid ${mork ? 'rgba(255,255,255,0.28)' : 'rgba(20,48,63,0.16)'}">${delar}</span>`
}

// A: som Apple Kartor. Start är en vit puck, mål en mörk rund nål med
// målflagga, och namnen står bredvid i kartans egen stil.
function etikettA(namn: string, sida: Sida, antal: Antal) {
  const pos = sida === 'h' ? 'left:calc(100% + 7px)' : 'right:calc(100% + 7px)'
  const tagg = antal.length ? `<span style="display:inline-flex;align-items:center;height:22px;padding:0 6px 0 0;margin-left:6px;border-radius:11px;background:#fff;box-shadow:0 1px 2px rgba(0,30,50,0.18),0 2px 6px rgba(0,30,50,0.2)">${inlineNalar(antal).replace('margin-left:7px;padding-left:7px;border-left:1px solid rgba(20,48,63,0.16)', 'margin-left:5px')}</span>` : ''
  return `<span style="position:absolute;${pos};top:50%;transform:translateY(-50%);display:flex;align-items:center;white-space:nowrap;font:700 13.5px/1 -apple-system,BlinkMacSystemFont,'SF Pro Text',system-ui,sans-serif;letter-spacing:-0.01em;color:${NAVY};${HALO}">${namn}${tagg}</span>`
}
function startA(namn: string, sida: Sida, antal: Antal) {
  return `<div style="position:relative;width:22px;height:22px">
    <div style="width:22px;height:22px;box-sizing:border-box;border-radius:50%;background:#fff;border:5.5px solid ${NAVY};box-shadow:0 0 0 2px #fff,0 2px 4px rgba(0,30,50,0.25),0 4px 12px rgba(0,30,50,0.25)"></div>
    ${etikettA(namn, sida, antal)}
  </div>`
}
function malA(namn: string, sida: Sida, antal: Antal) {
  return `<div style="position:relative;width:36px;height:48px">
    <div style="position:absolute;left:16.5px;top:30px;width:3px;height:16px;border-radius:2px;background:linear-gradient(${NAVY},#0a1c26)"></div>
    <div style="position:absolute;left:13px;top:44px;width:10px;height:4px;border-radius:50%;background:rgba(0,20,35,0.35);filter:blur(1px)"></div>
    <div style="position:absolute;left:0;top:0;width:36px;height:36px;box-sizing:border-box;border-radius:50%;background:radial-gradient(circle at 35% 30%,#23506a,${NAVY} 70%);border:3px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 4px rgba(0,30,50,0.25),0 6px 16px rgba(0,30,50,0.3)">${FLAGGA_VIT}</div>
    <div style="position:absolute;top:0;height:36px;${sida === 'h' ? 'left:0' : 'right:0'};width:36px">${etikettA(namn, sida, antal)}</div>
  </div>`
}

// B: runda märken som i träningsappar. Grön start, rutig målflagga.
function startB(antal: Antal) {
  return `<div style="position:relative;width:28px;height:28px">
    <div style="width:28px;height:28px;box-sizing:border-box;border-radius:50%;background:radial-gradient(circle at 35% 30%,#1fa06f,#0d7a50 70%);border:3px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 4px rgba(0,30,50,0.25),0 5px 14px rgba(0,30,50,0.28)"><div style="width:8px;height:8px;border-radius:50%;background:#fff"></div></div>${bricka(antal)}
  </div>`
}
function malB(antal: Antal) {
  return `<div style="position:relative;width:32px;height:32px">
    <div style="width:32px;height:32px;box-sizing:border-box;border-radius:50%;border:3px solid #fff;background-color:#fff;background-image:conic-gradient(${NAVY} 25%,#fff 0 50%,${NAVY} 0 75%,#fff 0);background-size:8.5px 8.5px;background-position:center;box-shadow:0 2px 4px rgba(0,30,50,0.25),0 5px 14px rgba(0,30,50,0.3)"></div>${bricka(antal)}
  </div>`
}

// C: namnskyltar. Namnet står i en skylt med en spets ner mot platsen.
function skyltC(namn: string, antal: Antal, mal: boolean, skjut: number) {
  const bg = mal ? `linear-gradient(180deg,#1d4258,${NAVY})` : '#fff'
  const farg = mal ? '#fff' : NAVY
  const ikon = mal
    ? `<span style="display:flex;width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,0.14);align-items:center;justify-content:center">${FLAGGA_VIT.replace('width="16" height="16"', 'width="14" height="14"')}</span>`
    : `<span style="display:flex;width:22px;height:22px;border-radius:50%;background:#e6f4ee;align-items:center;justify-content:center"><span style="width:10px;height:10px;border-radius:50%;background:#0d7a50;box-shadow:0 0 0 2px #fff"></span></span>`
  return `<div style="position:relative;width:12px;height:12px">
    <div style="position:absolute;left:50%;bottom:17px;transform:translateX(calc(-50% + ${skjut}px));display:flex;align-items:center;gap:7px;height:32px;padding:0 13px 0 5px;box-sizing:border-box;border-radius:16px;background:${bg};color:${farg};white-space:nowrap;font:700 13.5px/1 -apple-system,BlinkMacSystemFont,'SF Pro Text',system-ui,sans-serif;letter-spacing:-0.01em;box-shadow:0 1px 2px rgba(0,30,50,0.2),0 6px 16px rgba(0,30,50,0.28)">${ikon}${namn}${inlineNalar(antal, mal)}</div>
    <div style="position:absolute;left:50%;bottom:11px;width:0;height:0;transform:translateX(-50%);border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid ${mal ? NAVY : '#fff'};filter:drop-shadow(0 2px 1px rgba(0,30,50,0.18))"></div>
    <div style="position:absolute;left:0;top:0;width:12px;height:12px;box-sizing:border-box;border-radius:50%;background:${mal ? NAVY : '#0d7a50'};border:2.5px solid #fff;box-shadow:0 1px 4px rgba(0,30,50,0.4)"></div>
  </div>`
}

// D: enkelt och diskret (Tom 06:03Z: "vill bara ha något enkelt, diskret. Men
// tydligt"). Start är en vit ring i linjens färg, mål en fylld prick med vit
// kant. Inga namn eller brickor; namnet visas vid tryck.
const LINJE = '#1e5c82'
function startD() {
  return `<div style="width:16px;height:16px;box-sizing:border-box;border-radius:50%;background:#fff;border:4px solid ${LINJE};box-shadow:0 0 0 1.5px #fff,0 1px 4px rgba(0,30,50,0.35)"></div>`
}
function malD() {
  return `<div style="width:18px;height:18px;box-sizing:border-box;border-radius:50%;background:${NAVY};border:3px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,30,50,0.4)"><div style="width:4px;height:4px;border-radius:50%;background:#fff"></div></div>`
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

    const sm = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('sm') : null
    const paStart: KartnalKategori[] = [], paMal: KartnalKategori[] = []
    for (const g of grupper) {
      if (sm === 'd') { /* platser vid start och mål ritas som vanliga nålar */ }
      else if (Math.hypot(g.x - pM.x, g.y - pM.y) < AVSTAND) { paMal.push(...g.medl.map(m => m.s.kat)); continue }
      else if (Math.hypot(g.x - pS.x, g.y - pS.y) < AVSTAND) { paStart.push(...g.medl.map(m => m.s.kat)); continue }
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

    const bredd = map.getSize().x
    const sida = (x: number): Sida => (x > bredd * 0.58 ? 'v' : 'h')
    if (sm === 'd') {
      L.marker([d.startLat, d.startLng], { zIndexOffset: 900, icon: L.divIcon({ html: startD(), iconSize: [16, 16], iconAnchor: [8, 8], className: '' }) }).addTo(lager).bindTooltip(`Start · ${d.startName}`, { direction: 'top', offset: [0, -10] })
      L.marker([d.endLat, d.endLng], { zIndexOffset: 1000, icon: L.divIcon({ html: malD(), iconSize: [18, 18], iconAnchor: [9, 9], className: '' }) }).addTo(lager).bindTooltip(`Mål · ${d.endName}`, { direction: 'top', offset: [0, -11] })
      return
    }
    if (sm === 'a') {
      L.marker([d.startLat, d.startLng], { zIndexOffset: 900, icon: L.divIcon({ html: startA(d.startName, sida(pS.x), rakna(paStart)), iconSize: [22, 22], iconAnchor: [11, 11], className: '' }) }).addTo(lager)
      L.marker([d.endLat, d.endLng], { zIndexOffset: 1000, icon: L.divIcon({ html: malA(d.endName, sida(pM.x), rakna(paMal)), iconSize: [36, 48], iconAnchor: [18, 47], className: '' }) }).addTo(lager)
      return
    }
    if (sm === 'b') {
      L.marker([d.startLat, d.startLng], { zIndexOffset: 900, icon: L.divIcon({ html: startB(rakna(paStart)), iconSize: [28, 28], iconAnchor: [14, 14], className: '' }) }).addTo(lager).bindTooltip(`Start · ${d.startName}`, { direction: 'top', offset: [0, -16] })
      L.marker([d.endLat, d.endLng], { zIndexOffset: 1000, icon: L.divIcon({ html: malB(rakna(paMal)), iconSize: [32, 32], iconAnchor: [16, 16], className: '' }) }).addTo(lager).bindTooltip(`Mål · ${d.endName}`, { direction: 'top', offset: [0, -18] })
      return
    }
    if (sm === 'c') {
      // Skylten centreras över platsen men skjuts in om den skulle gå utanför kartan.
      const skjut = (x: number, namn: string, antal: Antal) => {
        const halv = (namn.length * 7.6 + 46 + antal.length * 24) / 2
        if (x - halv < 8) return 8 - (x - halv)
        if (x + halv > bredd - 8) return bredd - 8 - (x + halv)
        return 0
      }
      const aS = rakna(paStart), aM = rakna(paMal)
      L.marker([d.startLat, d.startLng], { zIndexOffset: 900, icon: L.divIcon({ html: skyltC(d.startName, aS, false, skjut(pS.x, d.startName, aS)), iconSize: [12, 12], iconAnchor: [6, 6], className: '' }) }).addTo(lager)
      L.marker([d.endLat, d.endLng], { zIndexOffset: 1000, icon: L.divIcon({ html: skyltC(d.endName, aM, true, skjut(pM.x, d.endName, aM)), iconSize: [12, 12], iconAnchor: [6, 6], className: '' }) }).addTo(lager)
      return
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
