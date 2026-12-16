/**
 * Provkarta: testläge för förhandsvisningar utan WebGL (2026-12-16).
 *
 * Testwebbläsaren som tar skärmbilderna av förhandsvisningarna saknar WebGL,
 * så MapLibre kan inte rita där och Utforska visar "Kartan kan inte visas här".
 * Med ?provkarta i adressen, och bara utanför svalla.se, byts MapLibre här mot
 * en enkel ersättare: baskartan ritas på en vanlig canvas av samma
 * OpenFreeMap-rutor (src/app/designforslag/utforska-lyft/karta.ts), och nålar,
 * grupper, platskort och knappar är sidans egna. Allt utom själva kartbilden är
 * alltså det riktiga.
 *
 * Bara för skärmbilder. Laddas aldrig på svalla.se (se provkartaBegard i
 * maplibre.ts) och tas bort innan ändringen går live.
 */
import type * as MapLibre from 'maplibre-gl'
import { ritaKarta, varldPx, PALETT_IDAG, type Palett, type Vy } from '@/app/designforslag/utforska-lyft/karta'

/** Glas (Toms val A): samma lugnare färger som lugnaKartfarger i UpptackExplorer. */
export const PALETT_GLAS: Palett = {
  land: '#f6f3ed', vatten: '#bcdde8', kust: '#94bfd0', kustBredd: 0.7, park: '#e3ecd8', skog: '#dbe8cf',
  bebyggelse: 'rgba(238,233,224,0.7)', vag: 'rgba(255,255,255,0.95)', batled: 'rgba(74,127,168,0.55)', reservat: 'rgba(95,143,76,0.45)',
  vattenText: '#4a7d93', ortText: '#3a4f5c', halo: 'rgba(246,243,237,0.95)', font: '"Noto Sans", Inter, system-ui, sans-serif',
  vattenFontStil: 'italic', ortVersaler: false, ortKursiv: false,
}

/** Mörkt läge: värdena ur public/kartstil/svalla-mork.json. */
const PALETT_MORK: Palett = {
  land: '#2a333b', vatten: '#0c1f2c', kust: '#3f6f88', kustBredd: 0.8, park: '#2a3a2f', skog: '#28382d',
  bebyggelse: 'rgba(46,54,62,0.8)', vag: 'rgba(80,90,98,0.9)', batled: 'rgba(111,163,201,0.75)', reservat: 'rgba(95,143,76,0.8)',
  vattenText: '#8cbcd4', ortText: '#d5dde2', halo: 'rgba(20,28,34,0.9)', font: '"Noto Sans", Inter, system-ui, sans-serif',
  vattenFontStil: 'italic', ortVersaler: true, ortKursiv: true,
}

type LngLat = { lng: number; lat: number }
type Hanterare = (h: Record<string, unknown>) => void

function tillLngLat(v: [number, number] | LngLat): LngLat {
  return Array.isArray(v) ? { lng: v[0], lat: v[1] } : { lng: v.lng, lat: v.lat }
}

function franVarld(x: number, y: number, zoom: number): LngLat {
  const W = 512 * Math.pow(2, zoom)
  const lng = (x / W) * 360 - 180
  const n = Math.PI - (2 * Math.PI * y) / W
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))
  return { lng, lat }
}

class ProvBounds {
  w = 180; s = 90; e = -180; n = -90
  constructor(sw?: [number, number], ne?: [number, number]) {
    if (sw) this.extend(sw)
    if (ne) this.extend(ne)
  }
  extend(p: [number, number] | LngLat) {
    const { lng, lat } = tillLngLat(p)
    this.w = Math.min(this.w, lng); this.e = Math.max(this.e, lng)
    this.s = Math.min(this.s, lat); this.n = Math.max(this.n, lat)
    return this
  }
  getWest() { return this.w }
  getEast() { return this.e }
  getSouth() { return this.s }
  getNorth() { return this.n }
}

class ProvMap {
  lat: number
  lng: number
  zoom: number
  private maxZoom: number
  private behallare: HTMLElement
  private canvas: HTMLCanvasElement
  lager: HTMLDivElement
  private horn: HTMLDivElement
  private hanterare = new Map<string, Set<Hanterare>>()
  markorer = new Set<ProvMarker>()
  popuper = new Set<ProvPopup>()
  private ritning = 0
  private ljus: Palett
  private borta = false
  private vidStorlek = () => this.resize()
  touchZoomRotate = { disableRotation() { /* ingen rotation */ } }
  keyboard = { disableRotation() { /* ingen rotation */ } }

  constructor(o: { container: HTMLElement; center: [number, number]; zoom: number; maxZoom?: number }, ljus: Palett) {
    this.behallare = o.container
    this.lng = o.center[0]
    this.lat = o.center[1]
    this.zoom = o.zoom
    this.maxZoom = o.maxZoom ?? 19
    this.ljus = ljus
    const b = this.behallare
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative'
    b.style.overflow = 'hidden'
    b.classList.add('maplibregl-map')
    this.canvas = document.createElement('canvas')
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab'
    this.lager = document.createElement('div')
    this.lager.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:1'
    const kontroller = document.createElement('div')
    kontroller.className = 'maplibregl-control-container'
    this.horn = document.createElement('div')
    this.horn.className = 'maplibregl-ctrl-top-right'
    kontroller.appendChild(this.horn)
    b.append(this.canvas, this.lager, kontroller)
    this.dra()
    window.addEventListener('resize', this.vidStorlek)
    setTimeout(() => {
      if (this.borta) return
      this.rita()
      this.skicka('style.load')
      this.skicka('load')
    }, 0)
  }

  private palett(): Palett {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? PALETT_MORK : this.ljus
  }

  private dra() {
    let start: { x: number; y: number; lat: number; lng: number; flyttat: boolean; id: number } | null = null
    this.canvas.addEventListener('pointerdown', (e) => {
      start = { x: e.clientX, y: e.clientY, lat: this.lat, lng: this.lng, flyttat: false, id: e.pointerId }
    })
    this.canvas.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return
      const dx = e.clientX - start.x
      const dy = e.clientY - start.y
      if (!start.flyttat && Math.abs(dx) + Math.abs(dy) < 4) return
      if (!start.flyttat) { start.flyttat = true; this.skicka('movestart'); try { this.canvas.setPointerCapture(e.pointerId) } catch { /* ok */ } }
      const [cx, cy] = varldPx(start.lat, start.lng, this.zoom)
      const ny = franVarld(cx - dx, cy - dy, this.zoom)
      this.lat = ny.lat; this.lng = ny.lng
      this.placera()
    })
    const slut = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      const flyttat = start.flyttat
      start = null
      if (flyttat) { this.rita(); this.skicka('moveend') } else this.skicka('click', { originalEvent: e })
    }
    this.canvas.addEventListener('pointerup', slut)
    this.canvas.addEventListener('pointercancel', slut)
  }

  on(typ: string, fn: Hanterare) {
    if (!this.hanterare.has(typ)) this.hanterare.set(typ, new Set())
    this.hanterare.get(typ)?.add(fn)
    return this
  }
  once(typ: string, fn: Hanterare) {
    const en: Hanterare = (h) => { this.off(typ, en); fn(h) }
    return this.on(typ, en)
  }
  off(typ: string, fn: Hanterare) { this.hanterare.get(typ)?.delete(fn); return this }
  private skicka(typ: string, h: Record<string, unknown> = {}) {
    for (const fn of Array.from(this.hanterare.get(typ) ?? [])) { try { fn({ type: typ, target: this, ...h }) } catch (e) { console.warn('[provkarta]', e) } }
  }

  getContainer() { return this.behallare }
  getCanvasContainer() { return this.lager }
  getZoom() { return this.zoom }
  getCenter() { return { lat: this.lat, lng: this.lng } }
  private storlek() { return { w: this.behallare.clientWidth, h: this.behallare.clientHeight } }
  project(p: [number, number] | LngLat) {
    const { lng, lat } = tillLngLat(p)
    const { w, h } = this.storlek()
    const [cx, cy] = varldPx(this.lat, this.lng, this.zoom)
    const [x, y] = varldPx(lat, lng, this.zoom)
    return { x: x - cx + w / 2, y: y - cy + h / 2 }
  }
  unproject(p: [number, number] | { x: number; y: number }) {
    const px = Array.isArray(p) ? p[0] : p.x
    const py = Array.isArray(p) ? p[1] : p.y
    const { w, h } = this.storlek()
    const [cx, cy] = varldPx(this.lat, this.lng, this.zoom)
    return franVarld(cx + px - w / 2, cy + py - h / 2, this.zoom)
  }
  getBounds() {
    const { w, h } = this.storlek()
    const nv = this.unproject([0, 0])
    const so = this.unproject([w, h])
    return new ProvBounds([nv.lng, so.lat], [so.lng, nv.lat])
  }

  private flytta(o: { center?: [number, number] | LngLat; zoom?: number; offset?: [number, number] }) {
    this.skicka('movestart')
    if (o.zoom !== undefined) this.zoom = Math.min(this.maxZoom, Math.max(0, o.zoom))
    if (o.center) {
      const c = tillLngLat(o.center)
      const [x, y] = varldPx(c.lat, c.lng, this.zoom)
      const [ox, oy] = o.offset ?? [0, 0]
      const ny = franVarld(x - ox, y - oy, this.zoom)
      this.lat = ny.lat; this.lng = ny.lng
    }
    this.rita()
    setTimeout(() => { if (!this.borta) this.skicka('moveend') }, 0)
    return this
  }
  jumpTo(o: { center?: [number, number]; zoom?: number }) { return this.flytta(o) }
  flyTo(o: { center?: [number, number]; zoom?: number; offset?: [number, number] }) { return this.flytta(o) }
  easeTo(o: { center?: [number, number]; zoom?: number; offset?: [number, number] }) { return this.flytta(o) }
  panBy(d: [number, number]) {
    const [cx, cy] = varldPx(this.lat, this.lng, this.zoom)
    const c = franVarld(cx + d[0], cy + d[1], this.zoom)
    return this.flytta({ center: c })
  }
  fitBounds(b: ProvBounds, o: { padding?: { top: number; bottom: number; left: number; right: number }; maxZoom?: number } = {}) {
    const p = o.padding ?? { top: 0, bottom: 0, left: 0, right: 0 }
    const { w, h } = this.storlek()
    let z = o.maxZoom ?? this.maxZoom
    for (; z > 0; z -= 0.25) {
      const [x0, y0] = varldPx(b.getNorth(), b.getWest(), z)
      const [x1, y1] = varldPx(b.getSouth(), b.getEast(), z)
      if (x1 - x0 <= w - p.left - p.right && y1 - y0 <= h - p.top - p.bottom) break
    }
    const [x0, y0] = varldPx(b.getNorth(), b.getWest(), z)
    const [x1, y1] = varldPx(b.getSouth(), b.getEast(), z)
    const mitt = franVarld((x0 + x1) / 2 + (p.right - p.left) / 2, (y0 + y1) / 2 + (p.bottom - p.top) / 2, z)
    return this.flytta({ center: mitt, zoom: z })
  }
  resize() { this.rita(); this.skicka('resize'); return this }
  private luft = { top: 0, bottom: 0, left: 0, right: 0 }
  setPadding(p: Partial<{ top: number; bottom: number; left: number; right: number }>) { this.luft = { ...this.luft, ...p }; return this }
  getPadding() { return this.luft }
  remove() {
    this.borta = true
    window.removeEventListener('resize', this.vidStorlek)
    this.skicka('remove')
    this.canvas.remove(); this.lager.remove(); this.horn.parentElement?.remove()
  }
  addControl(ktrl: { onAdd: (m: ProvMap) => HTMLElement }) { this.horn.appendChild(ktrl.onAdd(this)); return this }
  getSource() { return undefined }
  addSource() { return this }
  getLayer() { return undefined }
  addLayer() { return this }
  setPaintProperty() { return this }
  setLayoutProperty() { return this }
  getStyle() { return { layers: [] } }
  isStyleLoaded() { return true }
  setStyle() {
    setTimeout(() => { if (this.borta) return; this.rita(); this.skicka('style.load') }, 0)
    return this
  }

  placera() {
    for (const m of this.markorer) m.placera()
    for (const p of this.popuper) p.placera()
    this.canvas.style.transform = ''
  }
  rita() {
    this.placera()
    const { w, h } = this.storlek()
    if (!w || !h) return
    const nr = ++this.ritning
    const vy: Vy = { lat: this.lat, lng: this.lng, zoom: this.zoom, w, h }
    const duk = document.createElement('canvas')
    void ritaKarta(duk, vy, this.palett()).then(() => {
      if (nr !== this.ritning || this.borta) return
      this.canvas.width = duk.width
      this.canvas.height = duk.height
      this.canvas.getContext('2d')?.drawImage(duk, 0, 0)
    }).catch(() => { /* rutorna svarade inte */ })
  }
}

class ProvMarker {
  el: HTMLElement
  private ll: LngLat = { lng: 0, lat: 0 }
  private ankare: string
  private forskjutning: [number, number]
  private karta: ProvMap | null = null
  private popup: ProvPopup | null = null
  constructor(o: { element?: HTMLElement; anchor?: string; offset?: [number, number] } = {}) {
    this.el = o.element ?? document.createElement('div')
    this.ankare = o.anchor ?? 'center'
    this.forskjutning = o.offset ?? [0, 0]
    this.el.classList.add('maplibregl-marker')
    this.el.style.position = 'absolute'
    this.el.style.left = '0'
    this.el.style.top = '0'
    this.el.style.pointerEvents = 'auto'
    this.el.addEventListener('click', () => { if (this.popup) this.togglePopup() })
  }
  setLngLat(v: [number, number] | LngLat) { this.ll = tillLngLat(v); this.placera(); return this }
  getLngLat() { return this.ll }
  addTo(m: ProvMap) { this.karta = m; m.lager.appendChild(this.el); m.markorer.add(this); this.placera(); return this }
  remove() { this.popup?.remove(); this.el.remove(); this.karta?.markorer.delete(this); this.karta = null; return this }
  setPopup(p: ProvPopup) { this.popup = p; return this }
  getPopup() { return this.popup }
  togglePopup() {
    if (!this.popup || !this.karta) return this
    if (this.popup.isOpen()) this.popup.remove()
    else this.popup.visa(this.karta, this)
    return this
  }
  punkt() {
    if (!this.karta) return { x: 0, y: 0 }
    const p = this.karta.project(this.ll)
    return { x: p.x + this.forskjutning[0], y: p.y + this.forskjutning[1] }
  }
  placera() {
    if (!this.karta) return
    const { x, y } = this.punkt()
    const ty = this.ankare === 'bottom' ? '-100%' : '-50%'
    this.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, ${ty})`
  }
}

class ProvPopup {
  private html = ''
  private klass: string
  private el: HTMLDivElement | null = null
  private karta: ProvMap | null = null
  private markor: ProvMarker | null = null
  private hanterare = new Map<string, Set<() => void>>()
  constructor(o: { className?: string } = {}) { this.klass = o.className ?? '' }
  setHTML(h: string) { this.html = h; return this }
  on(typ: string, fn: () => void) {
    if (!this.hanterare.has(typ)) this.hanterare.set(typ, new Set())
    this.hanterare.get(typ)?.add(fn)
    return this
  }
  isOpen() { return !!this.el }
  getElement() { return this.el }
  visa(m: ProvMap, markor: ProvMarker) {
    for (const annan of Array.from(m.popuper)) annan.remove()
    this.karta = m
    this.markor = markor
    const el = document.createElement('div')
    el.className = `maplibregl-popup maplibregl-popup-anchor-bottom ${this.klass}`
    el.style.pointerEvents = 'none'
    el.innerHTML = `<div class="maplibregl-popup-tip"></div><div class="maplibregl-popup-content" style="max-width:264px">${this.html}<button class="maplibregl-popup-close-button" type="button" aria-label="Stäng">×</button></div>`
    el.querySelector('.maplibregl-popup-close-button')?.addEventListener('click', () => this.remove())
    m.lager.appendChild(el)
    m.popuper.add(this)
    this.el = el
    this.placera()
    for (const fn of Array.from(this.hanterare.get('open') ?? [])) fn()
    return this
  }
  placera() {
    if (!this.el || !this.markor) return
    const { x, y } = this.markor.punkt()
    this.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y - 40)}px) translate(-50%, -100%)`
  }
  remove() {
    this.el?.remove()
    this.el = null
    this.karta?.popuper.delete(this)
    for (const fn of Array.from(this.hanterare.get('close') ?? [])) fn()
    return this
  }
}

class ProvZoom {
  onAdd(m: ProvMap) {
    const grupp = document.createElement('div')
    grupp.className = 'maplibregl-ctrl maplibregl-ctrl-group'
    const knapp = (klass: string, titel: string, steg: number) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = klass
      b.title = titel
      b.setAttribute('aria-label', titel)
      b.innerHTML = '<span class="maplibregl-ctrl-icon" aria-hidden="true"></span>'
      b.addEventListener('click', () => m.easeTo({ zoom: m.getZoom() + steg }))
      return b
    }
    grupp.append(knapp('maplibregl-ctrl-zoom-in', 'Zooma in', 1), knapp('maplibregl-ctrl-zoom-out', 'Zooma ut', -1))
    return grupp
  }
}

/** Ersättaren för maplibre-gl, med baskartans färger för ljust läge. */
export function provkartaBibliotek(ljus: 'glas' | 'idag'): typeof MapLibre {
  const palett = ljus === 'glas' ? PALETT_GLAS : PALETT_IDAG
  class KartaMedPalett extends ProvMap {
    constructor(o: { container: HTMLElement; center: [number, number]; zoom: number; maxZoom?: number }) { super(o, palett) }
  }
  return {
    Map: KartaMedPalett,
    Marker: ProvMarker,
    Popup: ProvPopup,
    LngLatBounds: ProvBounds,
    NavigationControl: ProvZoom,
  } as unknown as typeof MapLibre
}
