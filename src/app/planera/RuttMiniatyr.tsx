'use client'

/**
 * Kartbild av rutten på ruttkortet (2026-12-10, Tom: "Bygg förhandsvisning", punkt 1).
 *
 * Ren bild: bara vatten och land, i samma färger som Svallas kartstil
 * (public/kartstil/svalla.json: vatten #aad3df, land #f4efe6; mörk variant i
 * svalla-mork.json). Inga vägar, ingen text. Rutten och prickarna är samma som
 * på ruttsidan: blå linje med vit kant, vit start och orange mål.
 *
 * Bakgrunden byggs av OpenStreetMaps rutor (samma som ruttsidans reserv, redan
 * tillåtna i CSP): varje pixel blir antingen vatten eller land, och kanterna
 * mjukas till. Det kräver ingen WebGL, så alla ser samma bild. Bilden sparas i
 * webbläsaren och visas direkt nästa gång. Tills den är klar, och om rutorna
 * inte går att hämta, syns den ritade formen (reserv) som förut.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CARTO_TILE_LIGHT } from '@/lib/map-tiles'

const STORLEK = 60
const VERSION = 'v3'
const MAX_VANTAN_MS = 9000
const RUTA = 256
const MAX_ZOOM = 13

type Punkt = [number, number] // [lat, lng]
type Tema = 'ljus' | 'mork'
type Jobb = { punkter: Punkt[]; tema: Tema; storlek: number; klar: (url: string | null) => void }

/** Samma färger som kartstilen (vatten, land). */
const FARGER: Record<Tema, { vatten: [number, number, number]; land: [number, number, number] }> = {
  ljus: { vatten: [0xaa, 0xd3, 0xdf], land: [0xf4, 0xef, 0xe6] },
  mork: { vatten: [0x0c, 0x1f, 0x2c], land: [0x2a, 0x33, 0x3b] },
}

const ko: Jobb[] = []
let arbetar = false

function aktuelltTema(): Tema {
  if (typeof document === 'undefined') return 'ljus'
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'mork' : 'ljus'
}

function forhoje(): number {
  if (typeof window === 'undefined') return 2
  return Math.min(Math.max(window.devicePixelRatio || 1, 2), 3)
}

/**
 * Kort kontrollsumma av vägen. Förut ingick bara antalet punkter i nyckeln, så
 * en rutt som räknats om med samma antal punkter hade visat sin gamla bild för
 * alltid (2026-12-26).
 */
function fingeravtryck(punkter: Punkt[]): string {
  let h = 2166136261
  for (const [lat, lng] of punkter) {
    h = Math.imul(h ^ Math.round(lat * 1e5), 16777619)
    h = Math.imul(h ^ Math.round(lng * 1e5), 16777619)
  }
  return (h >>> 0).toString(36)
}

/** Allt som är sparat för en rutt i ett tema börjar så här. */
function ruttPrefix(id: string, tema: Tema): string {
  return `svalla:ruttbild:${VERSION}:${tema}:${id}:`
}

/** Nyckeln för just den här vägen. Storleken läggs till bara när den inte är standard. */
function nyckel(vagPrefix: string, storlek: number): string {
  return storlek === STORLEK ? vagPrefix : `${vagPrefix}:${storlek}`
}

function lasSparad(k: string): string | null {
  try { return window.localStorage.getItem(k) } catch { return null }
}

/**
 * Sparar bilden och tar bort det som inte längre gäller: ruttens bilder av en
 * äldre väg (rutten har räknats om) och bilder från äldre versioner av filen.
 * Samma väg i en annan storlek får ligga kvar.
 */
function spara(k: string, url: string, ruttensPrefix: string, vagPrefix: string): void {
  try {
    const bort: string[] = []
    for (let i = 0; i < window.localStorage.length; i++) {
      const n = window.localStorage.key(i)
      if (!n || !n.startsWith('svalla:ruttbild:')) continue
      const gammalVersion = !n.startsWith(`svalla:ruttbild:${VERSION}:`)
      const gammalVag = n.startsWith(ruttensPrefix) && n !== vagPrefix && !n.startsWith(`${vagPrefix}:`)
      if (gammalVersion || gammalVag) bort.push(n)
    }
    bort.forEach(n => window.localStorage.removeItem(n))
    window.localStorage.setItem(k, url)
  } catch { /* fullt eller avstängt: bilden ritas igen nästa gång */ }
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

/** Webbmercator i pixlar vid zoom 0 (256 px världen). */
function tillVarld(lat: number, lng: number): [number, number] {
  const s = Math.sin((lat * Math.PI) / 180)
  return [((lng + 180) / 360) * RUTA, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * RUTA]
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

/**
 * Gör om kartrutornas pixlar till bara vatten och land. OpenStreetMaps vatten
 * (och dess blå text och färjelinjer) är tydligt blått; allt annat (land, vägar,
 * text, skog) blir land. Andelen vatten jämnas ut över 3×3 pixlar, så att kusten
 * blir mjuk och lösa prickar av text försvinner.
 */
function tvaFarger(ctx: CanvasRenderingContext2D, sida: number, tema: Tema): void {
  const bild = ctx.getImageData(0, 0, sida, sida)
  const d = bild.data
  const n = sida * sida
  const vatten = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const r = d[i * 4]!, g = d[i * 4 + 1]!, b = d[i * 4 + 2]!
    // Vatten: blått mer än rött och inte grönare än blått (då är det en
    // idrottsplan), och ljust nog. Mjuk övergång vid kanten.
    const bla = (b - r - 18) / 24
    const ejGron = (b - g + 8) / 10
    const v = Math.min(bla, ejGron)
    vatten[i] = b < 120 ? 0 : v <= 0 ? 0 : v >= 1 ? 1 : v
  }
  const { vatten: V, land: L } = FARGER[tema]
  for (let y = 0; y < sida; y++) {
    for (let x = 0; x < sida; x++) {
      let sum = 0, antal = 0
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy
        if (yy < 0 || yy >= sida) continue
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx
          if (xx < 0 || xx >= sida) continue
          sum += vatten[yy * sida + xx]!
          antal++
        }
      }
      const a = sum / antal
      const i = (y * sida + x) * 4
      d[i] = L[0] + (V[0] - L[0]) * a
      d[i + 1] = L[1] + (V[1] - L[1]) * a
      d[i + 2] = L[2] + (V[2] - L[2]) * a
      d[i + 3] = 255
    }
  }
  ctx.putImageData(bild, 0, 0)
}

/** Kartbilden med rutten ovanpå, som JPEG. null om något gick fel. */
async function rita(jobb: Jobb): Promise<string | null> {
  const r = forhoje()
  const sida = Math.round(jobb.storlek * r)
  const luft = 9 * r

  // Rutten ska fylla bilden: räkna fram exakt zoom, hämta rutor på närmaste
  // högre hela nivå och skala ner dem.
  const v0 = jobb.punkter.map(([lat, lng]) => tillVarld(lat, lng))
  const minX = Math.min(...v0.map(q => q[0])), maxX = Math.max(...v0.map(q => q[0]))
  const minY = Math.min(...v0.map(q => q[1])), maxY = Math.max(...v0.map(q => q[1]))
  const plats = sida - 2 * luft
  const skala0 = Math.min(plats / Math.max(maxX - minX, 1e-9), plats / Math.max(maxY - minY, 1e-9))
  const zf = Math.min(Math.log2(skala0), MAX_ZOOM)
  const z = Math.min(Math.max(Math.ceil(zf), 2), MAX_ZOOM)
  const k = 2 ** (zf - z) // ≤ 1: hur mycket rutorna skalas ner
  const skalaZ = 2 ** z

  const mx = ((minX + maxX) / 2) * skalaZ
  const my = ((minY + maxY) / 2) * skalaZ
  const fonster = sida / k // synligt område i rutpixlar på nivå z
  const x0 = mx - fonster / 2
  const y0 = my - fonster / 2

  const duk = document.createElement('canvas')
  duk.width = sida
  duk.height = sida
  const ctx = duk.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.imageSmoothingQuality = 'high'

  const rutor: Promise<boolean>[] = []
  const max = 2 ** z
  for (let tx = Math.floor(x0 / RUTA); tx <= Math.floor((x0 + fonster) / RUTA); tx++) {
    for (let ty = Math.floor(y0 / RUTA); ty <= Math.floor((y0 + fonster) / RUTA); ty++) {
      if (ty < 0 || ty >= max) continue
      const url = CARTO_TILE_LIGHT.replace('{z}', String(z)).replace('{x}', String(((tx % max) + max) % max)).replace('{y}', String(ty))
      rutor.push(laddaRuta(url).then(img => {
        if (img) ctx.drawImage(img, (tx * RUTA - x0) * k, (ty * RUTA - y0) * k, RUTA * k + 0.5, RUTA * k + 0.5)
        return !!img
      }))
    }
  }
  // Alla rutor behövs, annars blir bilden fläckig; den ritade formen står kvar.
  if (!(await Promise.all(rutor)).every(Boolean)) return null

  try { tvaFarger(ctx, sida, jobb.tema) } catch { return null }

  ritaRutt(ctx, v0.map(([x, y]) => [(x * skalaZ - x0) * k, (y * skalaZ - y0) * k] as const), r)
  try { return duk.toDataURL('image/jpeg', 0.88) } catch { return null }
}

async function korKo(): Promise<void> {
  if (arbetar) return
  arbetar = true
  while (ko.length > 0) {
    const jobb = ko.shift()!
    let url: string | null = null
    try { url = await rita(jobb) } catch { url = null }
    jobb.klar(url)
  }
  arbetar = false
}

export default function RuttMiniatyr({ id, punkter, reserv, storlek = STORLEK, radie = 14 }: {
  id: string
  punkter: Punkt[]
  reserv: ReactNode
  /** Bildens sida i px (2026-12-15, förslagen till nytt utseende). Standard 60, som på ruttkorten i dag. */
  storlek?: number
  /** Hörnens rundning i px. Standard 14. */
  radie?: number
}) {
  const [url, setUrl] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (punkter.length < 2) return
    const tema = aktuelltTema()
    const ruttensPrefix = ruttPrefix(id, tema)
    const vagPrefix = ruttensPrefix + fingeravtryck(punkter)
    const k = nyckel(vagPrefix, storlek)
    const sparad = lasSparad(k)
    if (sparad) { setUrl(sparad); return }
    if (!ref.current) return

    let avbruten = false
    const io = new IntersectionObserver((poster) => {
      if (!poster.some(p => p.isIntersecting)) return
      io.disconnect()
      ko.push({
        punkter, tema, storlek,
        klar: (u) => {
          if (!u) return
          spara(k, u, ruttensPrefix, vagPrefix)
          if (!avbruten) setUrl(u)
        },
      })
      void korKo()
    }, { rootMargin: '200px' })
    io.observe(ref.current)
    return () => { avbruten = true; io.disconnect() }
  }, [id, punkter, storlek])

  return (
    <div ref={ref} aria-hidden style={{
      position: 'relative', width: storlek, height: storlek, borderRadius: radie, flexShrink: 0,
      overflow: 'hidden',
    }}>
      {reserv}
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          width={storlek}
          height={storlek}
          style={{
            position: 'absolute', inset: 0, width: storlek, height: storlek,
            borderRadius: radie, display: 'block',
            animation: 'svalla-ruttbild-in 220ms ease-out',
          }}
        />
      )}
      {url && (
        <span style={{
          position: 'absolute', inset: 0, borderRadius: radie, pointerEvents: 'none',
          boxShadow: 'inset 0 0 0 1px rgba(10,40,60,0.12)',
        }} />
      )}
      <style>{'@keyframes svalla-ruttbild-in{from{opacity:0}to{opacity:1}}'}</style>
    </div>
  )
}
