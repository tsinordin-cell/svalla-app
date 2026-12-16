'use client'
/**
 * Delade delar för förslagen på ett nytt utseende för Utforska (2026-12-16).
 * Riktiga platser (/api/discovery?type=poi, samma som Utforska), samma klustring
 * som Utforska (supercluster, radie 42, släpps från zoom 13), riktiga nålar
 * (src/lib/kartnal.ts) och samma väder och ortnamn som rutan på kartan i dag.
 * Finns bara i förhandsversioner.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import Supercluster from 'supercluster'
import { platsKategori, platsKategorier, type PlatsKategori } from '@/lib/platskategori'
import { PIN_META, pinHtml } from '@/lib/kartnal'
import { fetchWeatherAt, fetchPlaceName, weatherDesc, windDirLabel, type WeatherPoint } from '@/lib/weatherGrid'
import { emojiToIcon } from '@/lib/iconMap'
import { decimal } from '@/lib/gps'
import Icon from '@/components/Icon'
import { ritaKarta, tillSkarm, type Palett, type Vy } from './karta'

export type Poi = {
  id: string
  name: string
  latitude: number
  longitude: number
  type: string | null
  categories: string[] | null
  description: string | null
  image_url: string | null
  slug: string | null
  island: string | null
}
export type Kat = PlatsKategori

/** Samma ordning och namn som filterlistan i Utforska i dag. */
export const KATEGORIER: Array<{ id: Kat; label: string }> = [
  { id: 'krog', label: 'Krogar' },
  { id: 'butik', label: 'Butiker' },
  { id: 'hamn', label: 'Hamnar' },
  { id: 'naturhamn', label: 'Naturhamnar' },
  { id: 'brygga', label: 'Bryggor' },
  { id: 'boende', label: 'Boende' },
  { id: 'bad', label: 'Bad' },
  { id: 'bastu', label: 'Bastu' },
  { id: 'bensin', label: 'Bensin' },
  { id: 'sevardhet', label: 'Sevärdheter' },
]
export const KAT_NAMN: Record<Kat, string> = {
  krog: 'Krogar', butik: 'Butiker', hamn: 'Gästhamnar', naturhamn: 'Naturhamnar', brygga: 'Bryggor', bastu: 'Bastu',
  bensin: 'Bensin', boende: 'Boende', bad: 'Bad', sevardhet: 'Sevärdheter', annat: 'Annat',
}

/** Samma regioner och vyer som Utforska i dag (REGION_CONFIG). Zoom i MapLibre-skala. */
export const REGIONER: Array<{ id: string; label: string; lat: number; lng: number; zoom: number }> = [
  { id: 'all', label: 'Alla', lat: 59.35, lng: 18.95, zoom: 9 },
  { id: 'stockholm', label: 'Stockholm', lat: 59.40, lng: 18.70, zoom: 8 },
  { id: 'goteborg', label: 'Göteborg', lat: 57.66, lng: 11.72, zoom: 9 },
  { id: 'bohuslan', label: 'Bohuslän', lat: 58.30, lng: 11.40, zoom: 8 },
  { id: 'halland', label: 'Halland och Bjäre', lat: 56.57, lng: 12.78, zoom: 8 },
  { id: 'aland', label: 'Åland', lat: 60.10, lng: 19.93, zoom: 8 },
  { id: 'oland', label: 'Öland', lat: 56.85, lng: 16.65, zoom: 8 },
  { id: 'gotland', label: 'Gotland', lat: 57.64, lng: 18.30, zoom: 8 },
]

export const katFarg = (k: Kat): string => PIN_META[k].color

/** Kategorins ikon i nålarnas stil, som SVG-sträng. */
export function katIkon(k: Kat, storlek: number, farg = '#fff', streck = 2.3): string {
  return `<svg width="${storlek}" height="${storlek}" viewBox="0 0 24 24" fill="none" stroke="${farg}" stroke-width="${streck}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PIN_META[k].icon}</svg>`
}

export function Svg({ html, className, style }: { html: string; className?: string; style?: React.CSSProperties }) {
  return <span className={className} style={{ display: 'inline-flex', lineHeight: 0, ...style }} dangerouslySetInnerHTML={{ __html: html }} />
}

const ui = (d: string, s = 20, w = 2) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
export const IKON = {
  sok: (s = 20, w = 2) => ui('<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5"/>', s, w),
  filter: (s = 20, w = 2) => ui('<path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2"/><path d="M4 17h4"/><path d="M12 17h8"/><circle cx="10" cy="17" r="2"/>', s, w),
  plus: (s = 20, w = 2) => ui('<path d="M12 5v14"/><path d="M5 12h14"/>', s, w),
  minus: (s = 20, w = 2) => ui('<path d="M5 12h14"/>', s, w),
  plats: (s = 20, w = 2) => ui('<path d="M12 2v3"/><path d="M12 19v3"/><path d="M2 12h3"/><path d="M19 12h3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>', s, w),
  pil: (s = 20, w = 2) => ui('<path d="m6 9 6 6 6-6"/>', s, w),
  upp: (s = 20, w = 2) => ui('<path d="m6 15 6-6 6 6"/>', s, w),
  nal: (s = 20, w = 2) => ui('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>', s, w),
  allt: (s = 20, w = 2) => ui('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>', s, w),
  vind: (s = 20, w = 2) => ui('<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>', s, w),
  kompass: (s = 20, w = 2) => ui('<path d="M12 3 15 12 12 21 9 12Z"/><path d="M12 3 9 12h6Z" fill="currentColor"/>', s, w),
}

export type Markor =
  | { typ: 'kluster'; id: number; x: number; y: number; antal: number; kat: Array<[Kat, number]> }
  | { typ: 'nal'; id: string; x: number; y: number; p: Poi; kat: Kat }

export type Vader = { punkt: WeatherPoint; ort: string | null } | null

function vyFranUrl(): { lat: number; lng: number; zoom: number } {
  if (typeof window === 'undefined') return { lat: 59.37, lng: 18.66, zoom: 10.3 }
  const sp = new URLSearchParams(window.location.search)
  const tal = (k: string, std: number) => { const n = Number(sp.get(k)); return Number.isFinite(n) && sp.get(k) ? n : std }
  return { lat: tal('lat', 59.37), lng: tal('lng', 18.66), zoom: tal('z', 10.3) }
}

/** All logik som förslagen delar: platser, filter, region, klustring, väder. */
export function useUtforska() {
  const kartRef = useRef<HTMLDivElement | null>(null)
  const [storlek, setStorlek] = useState({ w: 0, h: 0 })
  const [mitt, setMitt] = useState({ lat: 59.37, lng: 18.66, zoom: 10.3 })
  const [region, setRegion] = useState('all')
  const [pois, setPois] = useState<Poi[] | null>(null)
  const [valda, setValda] = useState<Set<Kat>>(new Set())
  const [vader, setVader] = useState<Vader>(null)

  useEffect(() => { setMitt(vyFranUrl()) }, [])

  // Bottenmenyn är högre än --nav-h (texterna under ikonerna). Sidan mäter den
  // så att gardinens nederkant inte hamnar bakom menyn.
  useEffect(() => {
    const mat = () => {
      const nav = document.querySelector('.svalla-nav')
      const h = nav && window.innerWidth < 1024 ? Math.round(nav.getBoundingClientRect().height) : 0
      document.documentElement.style.setProperty('--ul-nav', `${h || 64}px`)
    }
    mat()
    const t = window.setTimeout(mat, 600)
    window.addEventListener('resize', mat)
    return () => { window.clearTimeout(t); window.removeEventListener('resize', mat) }
  }, [])

  useEffect(() => {
    const el = kartRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setStorlek({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setStorlek({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    let avbruten = false
    fetch('/api/discovery?type=poi')
      .then(r => (r.ok ? (r.json() as Promise<Poi[]>) : []))
      .then(data => {
        if (avbruten) return
        // Samma filter som Utforska: giltiga koordinater i Norden, egennamn med versal.
        setPois((data ?? []).filter(p =>
          typeof p.latitude === 'number' && typeof p.longitude === 'number' &&
          p.latitude > 54 && p.latitude < 70 && p.longitude > 5 && p.longitude < 25 &&
          /^[^a-zåäö]/.test((p.name ?? '').trim())))
      })
      .catch(() => { if (!avbruten) setPois([]) })
    return () => { avbruten = true }
  }, [])

  useEffect(() => {
    const ctrl = new AbortController()
    Promise.all([
      fetchWeatherAt(mitt.lat, mitt.lng, ctrl.signal).catch(() => null),
      fetchPlaceName(mitt.lat, mitt.lng, ctrl.signal).catch(() => null),
    ]).then(([punkt, ort]) => {
      // Ortnamnet kan komma med versaler (VÄRMDÖ); som rubrik skrivs det Värmdö.
      const snyggt = ort && ort === ort.toLocaleUpperCase('sv') ? ort.charAt(0) + ort.slice(1).toLocaleLowerCase('sv') : ort
      if (!ctrl.signal.aborted && punkt) setVader({ punkt, ort: snyggt })
    })
    return () => ctrl.abort()
  }, [mitt.lat, mitt.lng])

  const vy: Vy = useMemo(() => ({ ...mitt, w: storlek.w, h: storlek.h }), [mitt, storlek])

  const filtrerade = useMemo(() => {
    if (!pois) return []
    if (valda.size === 0) return pois
    return pois.filter(p => platsKategorier(p).some(k => valda.has(k)))
  }, [pois, valda])

  const { markorer, synliga } = useMemo(() => {
    if (!vy.w || !vy.h) return { markorer: [] as Markor[], synliga: [] as Poi[] }
    const inom = (x: number, y: number) => x >= 0 && x <= vy.w && y >= 0 && y <= vy.h
    const synliga = filtrerade.filter(p => { const [x, y] = tillSkarm(vy, p.latitude, p.longitude); return inom(x, y) })
    const index = new Supercluster<{ id: string }>({ radius: 42, extent: 256, maxZoom: 12 })
    index.load(filtrerade.map(p => ({ type: 'Feature' as const, properties: { id: p.id }, geometry: { type: 'Point' as const, coordinates: [p.longitude, p.latitude] } })))
    const perId = new Map(filtrerade.map(p => [p.id, p]))
    const z = Math.round(vy.zoom + 1)
    const ut: Markor[] = []
    for (const d of index.getClusters([-180, -85, 180, 85], Math.min(Math.max(z, 0), 20))) {
      const [lng, lat] = d.geometry.coordinates as [number, number]
      const [x, y] = tillSkarm(vy, lat, lng)
      if (x < -60 || x > vy.w + 60 || y < -60 || y > vy.h + 60) continue
      const props = d.properties as { cluster?: boolean; cluster_id?: number; point_count?: number; id?: string }
      if (props.cluster && props.cluster_id !== undefined) {
        const rakna = new Map<Kat, number>()
        for (const l of index.getLeaves(props.cluster_id, Infinity)) {
          const p = perId.get((l.properties as { id: string }).id)
          if (p) { const k = platsKategori(p); rakna.set(k, (rakna.get(k) ?? 0) + 1) }
        }
        ut.push({ typ: 'kluster', id: props.cluster_id, x, y, antal: props.point_count ?? 0, kat: [...rakna.entries()].sort((a, b) => b[1] - a[1]) })
      } else if (props.id) {
        const p = perId.get(props.id)
        if (p) ut.push({ typ: 'nal', id: p.id, x, y, p, kat: platsKategori(p) })
      }
    }
    ut.sort((a, b) => a.y - b.y)
    return { markorer: ut, synliga }
  }, [filtrerade, vy])

  // Områdets namn: ortnamnet från väderrutan (samma källa som i dag). Saknas det,
  // den ö som flest av de tolv platserna närmast mitten ligger på.
  const omrade = useMemo(() => {
    if (vader?.ort) return vader.ort
    const nara = [...synliga]
      .map(p => { const [x, y] = tillSkarm(vy, p.latitude, p.longitude); return { p, d: (x - vy.w / 2) ** 2 + (y - vy.h / 2) ** 2 } })
      .sort((a, b) => a.d - b.d).slice(0, 12)
    const rakna = new Map<string, number>()
    for (const { p } of nara) if (p.island) rakna.set(p.island, (rakna.get(p.island) ?? 0) + 1)
    return [...rakna.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  }, [vader, synliga, vy])

  const antalPerKat = useMemo(() => {
    const m = new Map<Kat, number>()
    for (const p of pois ?? []) for (const k of platsKategorier(p)) m.set(k, (m.get(k) ?? 0) + 1)
    return m
  }, [pois])

  const valjRegion = (id: string) => {
    const r = REGIONER.find(x => x.id === id)
    setRegion(id)
    if (r) setMitt({ lat: r.lat, lng: r.lng, zoom: r.zoom })
  }
  const zooma = (d: number) => setMitt(m => ({ ...m, zoom: Math.max(6, Math.min(13.5, m.zoom + d)) }))
  const vaxla = (k: Kat | 'allt') => setValda(prev => {
    if (k === 'allt') return new Set()
    const n = new Set(prev)
    if (n.has(k)) n.delete(k)
    else n.add(k)
    return n
  })

  return { kartRef, vy, pois, omrade, laddar: pois === null, filtrerade, synliga, markorer, valda, vaxla, region, valjRegion, zooma, vader, antalPerKat }
}

export function Baskarta({ vy, palett, className }: { vy: Vy; palett: Palett; className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const c = ref.current
    if (!c || !vy.w || !vy.h) return
    // DISPLAY i paletten byts mot sajtens Playfair (next/font ger familjen ett eget namn).
    const display = getComputedStyle(document.body).getPropertyValue('--font-display').trim() || 'Georgia'
    const p = { ...palett, font: palett.font.replace('DISPLAY', display) }
    const laddning = document.fonts
      ? Promise.all([document.fonts.load(`italic 400 13px ${p.font}`), document.fonts.load(`500 13px ${p.font}`)]).catch(() => null)
      : Promise.resolve(null)
    void laddning.then(() => ritaKarta(c, vy, p))
  }, [vy, palett])
  return <canvas ref={ref} className={className} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true" />
}

/** Nålen exakt som på sajten i dag (formfamiljer). */
export function Nal({ m }: { m: Extract<Markor, { typ: 'nal' }> }) {
  return (
    <div style={{ position: 'absolute', left: m.x - 16, top: m.y - 39, width: 32, height: 40, pointerEvents: 'auto' }}
      role="img" aria-label={`${m.p.name}, ${KAT_NAMN[m.kat]}`}
      dangerouslySetInnerHTML={{ __html: pinHtml(m.kat) }} />
  )
}

export function vaderText(v: Vader) {
  if (!v) return null
  const d = weatherDesc(v.punkt.weatherCode, v.punkt.isDay)
  return {
    ikon: <Icon name={emojiToIcon(d.emoji)} size={15} />,
    temp: `${v.punkt.temp}°`,
    vind: `${decimal(v.punkt.windSpeed)} m/s ${windDirLabel(v.punkt.windDir)}`,
    ort: v.ort,
    text: d.text,
  }
}

/** Bild till listan: platsens egen bild, annars en ruta i kategorins färg med ikonen. */
export function PlatsBild({ p, kat, storlek, radie, bred, klass }: { p: Poi; kat: Kat; storlek: number; radie: number; bred?: boolean; klass?: string }) {
  const [fel, setFel] = useState(false)
  const stil: React.CSSProperties = { width: bred ? '100%' : storlek, height: klass ? undefined : storlek, borderRadius: radie, overflow: 'hidden', flex: '0 0 auto', position: 'relative' }
  if (p.image_url && !fel) {
    return (
      <span className={klass} style={{ ...stil, display: 'block' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.image_url} alt="" loading="lazy" onError={() => setFel(true)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      </span>
    )
  }
  return (
    <span className={klass} style={{ ...stil, background: `linear-gradient(140deg, ${katFarg(kat)}, ${katFarg(kat)}cc)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Svg html={katIkon(kat, Math.round(Math.min(storlek, 120) * 0.42))} />
    </span>
  )
}

/** Läser ?gardin=1 (listan uppdragen) från adressen. */
export function useGardin(): [boolean, (v: boolean) => void] {
  const [oppen, setOppen] = useState(false)
  useEffect(() => { setOppen(new URLSearchParams(window.location.search).get('gardin') === '1') }, [])
  return [oppen, setOppen]
}
