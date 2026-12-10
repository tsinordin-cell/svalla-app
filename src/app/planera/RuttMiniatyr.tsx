'use client'

/**
 * Riktig kartbild av rutten på ruttkortet (2026-12-10, Tom: "Bygg förhandsvisning", punkt 1).
 *
 * Samma kartstil som ruttsidan (OpenFreeMap med Svallas stil, ljus eller mörk
 * efter temat) och samma färger på linjen och prickarna. En enda dold
 * MapLibre-karta ritar korten ett i taget, och bilden sparas i webbläsaren,
 * så att nästa besök visar den direkt utan att hämta kartan igen.
 *
 * Utan WebGL ritas OpenStreetMaps rutor i stället, som ruttsidans egen reserv.
 * Tills bilden är klar, och om kartan inte går att hämta, syns den ritade
 * formen (reserv) som förut.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Map as MLMap } from 'maplibre-gl'
import { webglFinns } from '@/lib/kartskydd'
import { hamtaMaplibre, aktuellKartstil } from '@/app/upptack/maplibre'
import { CARTO_TILE_LIGHT } from '@/lib/map-tiles'

const STORLEK = 60
const VERSION = 'v1'
const MAX_VANTAN_MS = 9000

type Punkt = [number, number] // [lat, lng]
type Jobb = { id: string; punkter: Punkt[]; stil: string; raster: boolean; klar: (url: string | null) => void }

const ko: Jobb[] = []
let arbetar = false
let karta: MLMap | null = null
let kartansStil = ''
let stangTimer: ReturnType<typeof setTimeout> | null = null
let harWebgl: boolean | null = null

function webgl(): boolean {
  if (harWebgl === null) harWebgl = webglFinns()
  return harWebgl
}

function forhoje(): number {
  if (typeof window === 'undefined') return 2
  return Math.min(Math.max(window.devicePixelRatio || 1, 2), 3)
}

function nyckel(id: string, stil: string, n: number): string {
  return `svalla:ruttbild:${VERSION}:${stil === 'osm' ? 'osm' : stil.includes('mork') ? 'mork' : 'ljus'}:${id}:${n}`
}

function lasSparad(k: string): string | null {
  try { return window.localStorage.getItem(k) } catch { return null }
}

function spara(k: string, url: string): void {
  try { window.localStorage.setItem(k, url) } catch { /* fullt eller avstängt: bilden ritas igen nästa gång */ }
}

/** Mätning till den tillfälliga diagnosen (?konsol=1). Gör ingenting annars. */
function matt(text: string): void {
  try {
    const l = (window as unknown as { __konsol?: string[] }).__konsol
    if (Array.isArray(l)) l.push('matt: ' + text)
  } catch { /* ingen diagnos */ }
}

function vantaPaIdle(m: MLMap): Promise<boolean> {
  return new Promise(res => {
    let klar = false
    const t = setTimeout(() => { if (!klar) { klar = true; res(false) } }, MAX_VANTAN_MS)
    m.once('idle', () => { if (!klar) { klar = true; clearTimeout(t); res(true) } })
    m.triggerRepaint()
  })
}

async function hamtaKarta(stil: string): Promise<MLMap> {
  if (karta && kartansStil === stil) return karta
  if (karta) { try { karta.remove() } catch { /* redan borta */ } karta = null }
  const maplibregl = await hamtaMaplibre()
  const el = document.createElement('div')
  el.setAttribute('aria-hidden', 'true')
  el.style.cssText = `position:fixed;left:-10000px;top:0;width:${STORLEK}px;height:${STORLEK}px;pointer-events:none;overflow:hidden`
  document.body.appendChild(el)
  const m = new maplibregl.Map({
    container: el,
    style: stil,
    interactive: false,
    attributionControl: false,
    pixelRatio: forhoje(),
    fadeDuration: 0,
    canvasContextAttributes: { preserveDrawingBuffer: true },
  })
  m.once('remove', () => el.remove())
  await new Promise<void>((res, rej) => {
    const t = setTimeout(() => rej(new Error('kartstilen laddades inte')), MAX_VANTAN_MS)
    m.once('load', () => { clearTimeout(t); res() })
    m.once('error', (e) => { clearTimeout(t); rej(e?.error ?? new Error('kartfel')) })
  })
  karta = m
  kartansStil = stil
  return m
}

/** Linjen och prickarna, samma lager som ruttsidan (PlaneraMap.tsx). */
function ritaRutt(ctx: CanvasRenderingContext2D, xy: ReadonlyArray<readonly [number, number]>, r: number): void {
  const linje = (farg: string, bredd: number) => {
    ctx.beginPath()
    xy.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
    ctx.strokeStyle = farg
    ctx.lineWidth = bredd * r
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.stroke()
  }
  // Samma lager som ruttsidan (PlaneraMap.tsx): skugga, vit kant, blå linje.
  linje('rgba(10,40,60,0.18)', 6)
  linje('#ffffff', 4)
  linje('#1e5c82', 2.2)

  const prick = (x: number, y: number, radie: number, fyll: string, kant: string, kantBredd: number) => {
    ctx.beginPath()
    ctx.arc(x, y, radie * r, 0, Math.PI * 2)
    ctx.fillStyle = fyll
    ctx.fill()
    ctx.lineWidth = kantBredd * r
    ctx.strokeStyle = kant
    ctx.stroke()
  }
  const [sx, sy] = xy[0]!
  const [ex, ey] = xy[xy.length - 1]!
  // Vit start och orange mål, som på ruttsidan.
  prick(sx, sy, 3.3, '#ffffff', 'rgba(20,48,63,0.45)', 1)
  prick(ex, ey, 3.6, '#b5591a', '#ffffff', 1.4)
}

/** Kartbilden med rutten ovanpå, som JPEG. null om något gick fel. */
async function rita(jobb: Jobb): Promise<string | null> {
  const m = await hamtaKarta(jobb.stil)
  const lats = jobb.punkter.map(p => p[0])
  const lngs = jobb.punkter.map(p => p[1])
  m.fitBounds(
    [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
    { padding: 9, animate: false, maxZoom: 12 },
  )
  const fardig = await vantaPaIdle(m)
  if (!fardig) return null

  const r = forhoje()
  const duk = document.createElement('canvas')
  duk.width = STORLEK * r
  duk.height = STORLEK * r
  const ctx = duk.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(m.getCanvas(), 0, 0, duk.width, duk.height)

  const xy = jobb.punkter.map(([lat, lng]) => {
    const p = m.project([lng, lat])
    return [p.x * r, p.y * r] as const
  })
  ritaRutt(ctx, xy, r)
  try { return duk.toDataURL('image/jpeg', 0.86) } catch { return null }
}

/**
 * Utan WebGL: samma reserv som ruttsidan (lib/baskarta.ts), OpenStreetMaps
 * rutor, ritade på en vanlig duk med rutten ovanpå.
 */
const RUTA = 256
function tillVarld(lat: number, lng: number, z: number): [number, number] {
  const n = RUTA * 2 ** z
  const s = Math.sin((lat * Math.PI) / 180)
  return [((lng + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]
}

function laddaRuta(url: string): Promise<HTMLImageElement | null> {
  return new Promise(res => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const t = setTimeout(() => res(null), MAX_VANTAN_MS)
    img.onload = () => { clearTimeout(t); res(img) }
    img.onerror = () => { clearTimeout(t); res(null) }
    img.src = url
  })
}

async function ritaRaster(jobb: Jobb): Promise<string | null> {
  const r = forhoje()
  const sida = STORLEK * r
  const luft = 9 * r
  // Största hela zoomnivå där rutten ryms innanför luften, högst 13 (som maxZoom 12 i MapLibre).
  let z = 13
  for (; z > 2; z--) {
    const p = jobb.punkter.map(([lat, lng]) => tillVarld(lat, lng, z))
    const b = Math.max(...p.map(q => q[0])) - Math.min(...p.map(q => q[0]))
    const h = Math.max(...p.map(q => q[1])) - Math.min(...p.map(q => q[1]))
    if (b <= sida - 2 * luft && h <= sida - 2 * luft) break
  }
  const v = jobb.punkter.map(([lat, lng]) => tillVarld(lat, lng, z))
  const mx = (Math.max(...v.map(q => q[0])) + Math.min(...v.map(q => q[0]))) / 2
  const my = (Math.max(...v.map(q => q[1])) + Math.min(...v.map(q => q[1]))) / 2
  const x0 = mx - sida / 2
  const y0 = my - sida / 2

  const duk = document.createElement('canvas')
  duk.width = sida
  duk.height = sida
  const ctx = duk.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#aad3df'
  ctx.fillRect(0, 0, sida, sida)

  const rutor: Promise<boolean>[] = []
  const max = 2 ** z
  for (let tx = Math.floor(x0 / RUTA); tx <= Math.floor((x0 + sida) / RUTA); tx++) {
    for (let ty = Math.floor(y0 / RUTA); ty <= Math.floor((y0 + sida) / RUTA); ty++) {
      if (ty < 0 || ty >= max) continue
      const url = CARTO_TILE_LIGHT.replace('{z}', String(z)).replace('{x}', String(((tx % max) + max) % max)).replace('{y}', String(ty))
      rutor.push(laddaRuta(url).then(img => { if (img) ctx.drawImage(img, tx * RUTA - x0, ty * RUTA - y0); return !!img }))
    }
  }
  // Kom ingen ruta fram blir det ingen bild; den ritade formen står kvar.
  if (!(await Promise.all(rutor)).some(Boolean)) return null

  ritaRutt(ctx, v.map(([x, y]) => [x - x0, y - y0] as const), r)
  try { return duk.toDataURL('image/jpeg', 0.86) } catch { return null }
}

async function korKo(): Promise<void> {
  if (arbetar) return
  arbetar = true
  if (stangTimer) { clearTimeout(stangTimer); stangTimer = null }
  while (ko.length > 0) {
    const jobb = ko.shift()!
    const t0 = performance.now()
    let url: string | null = null
    try { url = await (jobb.raster ? ritaRaster(jobb) : rita(jobb)) } catch (e) { url = null; matt(`ruttbild fel ${jobb.id.slice(0, 8)}: ${e instanceof Error ? e.message : String(e)}`) }
    matt(`ruttbild ${jobb.id.slice(0, 8)} ${Math.round(performance.now() - t0)} ms ${url ? 'ritad' : 'misslyckad'}${jobb.raster ? ' (osm)' : ''}`)
    jobb.klar(url)
  }
  arbetar = false
  // Kartan behövs inte när alla kort är ritade. Släpp WebGL efter en stund.
  stangTimer = setTimeout(() => {
    if (ko.length === 0 && karta) { try { karta.remove() } catch { /* borta */ } karta = null; kartansStil = '' }
  }, 4000)
}

export default function RuttMiniatyr({ id, punkter, reserv }: {
  id: string
  punkter: Punkt[]
  reserv: ReactNode
}) {
  const [url, setUrl] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    matt(`ruttbild effekt ${id.slice(0, 8)} punkter=${punkter.length}`)
    if (punkter.length < 2) return
    const raster = !webgl()
    const stil = raster ? 'osm' : aktuellKartstil()
    const k = nyckel(id, stil, punkter.length)
    const sparad = lasSparad(k)
    if (sparad) { setUrl(sparad); matt(`ruttbild ${id.slice(0, 8)} 0 ms sparad`); return }
    matt(`ruttbild start ${id.slice(0, 8)} punkter=${punkter.length} webgl=${webgl()}`)
    if (!ref.current) return

    let avbruten = false
    const io = new IntersectionObserver((poster) => {
      if (!poster.some(p => p.isIntersecting)) return
      io.disconnect()
      matt(`ruttbild i kö ${id.slice(0, 8)}`)
      ko.push({
        id, punkter, stil, raster,
        klar: (u) => {
          if (!u) return
          spara(k, u)
          if (!avbruten) setUrl(u)
        },
      })
      void korKo()
    }, { rootMargin: '200px' })
    io.observe(ref.current)
    return () => { avbruten = true; io.disconnect() }
  }, [id, punkter])

  return (
    <div ref={ref} aria-hidden style={{
      position: 'relative', width: STORLEK, height: STORLEK, borderRadius: 14, flexShrink: 0,
      overflow: 'hidden',
    }}>
      {reserv}
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          width={STORLEK}
          height={STORLEK}
          style={{
            position: 'absolute', inset: 0, width: STORLEK, height: STORLEK,
            borderRadius: 14, display: 'block',
            animation: 'svalla-ruttbild-in 220ms ease-out',
          }}
        />
      )}
      {url && (
        <span style={{
          position: 'absolute', inset: 0, borderRadius: 14, pointerEvents: 'none',
          boxShadow: 'inset 0 0 0 1px rgba(10,40,60,0.12)',
        }} />
      )}
      <style>{'@keyframes svalla-ruttbild-in{from{opacity:0}to{opacity:1}}'}</style>
    </div>
  )
}
