/**
 * Scenen för Thorkel ombord: Svallas kartstil, avskalad och i tre dimensioner,
 * med färjan från startsidans hero, svallvågor, glitter och en kamera som följer med.
 *
 * Egen kopia med flit. Kartstilen läses från /kartstil/ och ändras bara i minnet
 * här, så att inga andra kartor på sajten påverkas.
 */
import type * as MapLibre from 'maplibre-gl'
import type { Bat } from './typer'
import type { Linje } from './linjetyp'
import { LINJER } from './linjer'
import { mjukKurs, mjukPlats, oversikt, ryms, tillPunkt } from './linje'
import { ljusUte, sol, valtLjus, type Ljus } from './ljus'
import { krockar, sarade, stangTill, type Huvud } from './figurer'

export type Lage = 'vantar' | 'nasta' | 'nu' | 'klar'
export type Nal = { id: string; namn: string; lat: number; lng: number; lage: Lage; liten?: boolean }
export type Vy =
  /** Hela turen eller alla nålar. Med `bara` ryms just de nålarna. */
  | { typ: 'allt'; bara?: string[] }
  | { typ: 'bat'; sida: 'h' | 'v' }
  /** Framme: ett lugnt varv runt färjan. */
  | { typ: 'runt' }
  | { typ: 'plats'; lat: number; lng: number; sida?: 'h' | 'v'; zoom?: number; /** Kartan vrids så att båten åker uppåt. */ fram?: boolean }

type Stil = MapLibre.StyleSpecification
type Lager = MapLibre.LayerSpecification
type Punkt = [number, number]

const BORT = /^(ne2|batleder|tunnel_|aeroway|railway|boundary|waterway|highway-|road_|airport|building|highway_path|highway_minor|highway_major_casing|highway_major_subtle|label_state|label_country|landcover_ice|landcover_glac|reservat|water_name)/
/** Så här många pixlar bred är färjan, mot en bild på 905 x 446. */
const BAT_PX = 122
/** Så långt från ett huvud räknas trycket, i pixlar. */
const TRYCK_PX = 40


const RUTOR = 'https://tiles.openfreemap.org/backup_planet'
const hamtat = new Map<string, Promise<string>>()
/** Hämtar en gång. Texten sparas och inte objektet, för stilen ändras i minnet efteråt. */
function lasIn(url: string): Promise<string> {
  let p = hamtat.get(url)
  if (!p) {
    p = fetch(url).then(r => { if (!r.ok) throw new Error(`${url} ${r.status}`); return r.text() })
    p.catch(() => hamtat.delete(url))
    hamtat.set(url, p)
  }
  return p
}
const stilUrl = (mork: boolean) => (mork ? '/kartstil/svalla-mork.json' : '/kartstil/svalla.json')
/** Hämtar stilen medan kartmotorn laddas, så att den inte behöver vänta sedan. */
export function varmUpp() {
  // Innan linjen är känd räcker Stockholm: ljuset skiljer några minuter till Vrångö.
  lasIn(stilUrl((valtLjus(window.location.search) ?? ljusUte(new Date(), 59.33, 18.07)) === 'kvall')).catch(() => {})
  lasIn(RUTOR).catch(() => {})
}

/** Rutan i kartans rutnät där en punkt ligger. */
const rutan = (lng: number, lat: number, z: number): [number, number] => {
  const n = 2 ** z, s = Math.sin((lat * Math.PI) / 180)
  return [((lng + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]
}

/**
 * Hämtar kartans rutor i förväg, en i taget och sist i kön: översikten för alla turer och vägen för den valda.
 * Då är kartan färdig direkt när man byter tur eller åker iväg. Webbläsaren sparar rutorna.
 */
export async function hamtaRutor(vald: Linje, w: number, h: number, topp: number, botten: number, avbryt: AbortSignal) {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
  const mall = (JSON.parse(await lasIn(RUTOR)) as { tiles: string[] }).tiles[0]!
  const lista = new Set<string>()
  const lagg = (z: number, x: number, y: number) => lista.add(mall.replace('{z}', `${z}`).replace('{x}', `${Math.floor(x)}`).replace('{y}', `${Math.floor(y)}`))
  for (const l of [vald, ...LINJER.filter(x => x.id !== vald.id)]) {
    const { c, z } = oversikt(l, w, h, topp, botten), rz = Math.floor(z), [x, y] = rutan(c[0], c[1], rz), px = 512 * 2 ** (z - rz)
    // Kartan lutar, så det syns längre bort uppåt än nedåt.
    for (let i = Math.floor(x - (w * 0.6) / px); i <= x + (w * 0.6) / px; i++) for (let j = Math.floor(y - (h * 0.6) / px); j <= y + (h * 0.5) / px; j++) lagg(rz, i, j)
  }
  for (const z of [11, 12]) for (const [lat, lng] of vald.rutt) {
    const [x, y] = rutan(lng, lat, z)
    for (const dx of [-0.4, 0.4]) for (const dy of [-0.4, 0.4]) lagg(z, x + dx, y + dy)
  }
  for (const url of lista) {
    if (avbryt.aborted) return
    await fetch(url, { signal: avbryt, priority: 'low' }).then(r => r.arrayBuffer())
  }
}

/** Kartans ytor när solen står lågt: varmt land och dovt vatten. Namnen är kvar i mörkt på ljust. */
const VARMT: Record<string, string> = {
  background: '#f3dfc6', park: '#d6d3aa', water: '#a3b9cc', kustlinje: '#8790ab', landuse_residential: '#efd9bf', landcover_wood: '#d2d0a6',
}

/** Pynten försvinner och kommer tillbaka mjukt. */
const TONA = { duration: 260, delay: 0 }
/** Det som pausas när någon rör kartan. Varje lager ritar hela kusten en gång till, och det är det som kostar mest. */
const PYNT: Array<[id: string, vad: 'line-opacity' | 'fill-opacity']> = [['ob-grund-1', 'line-opacity'], ['ob-grund-2', 'line-opacity'], ['ob-grund-3', 'line-opacity'], ['ob-glitter', 'fill-opacity']]
/** Så länge efter den sista rörelsen kommer pynten tillbaka. */
const LUGN_MS = 320

async function hamtaStil(ljus: Ljus, solen: number): Promise<Stil> {
  const mork = ljus === 'kvall', varm = ljus === 'solnedgang'
  const [stil, rutor] = await Promise.all([lasIn(stilUrl(mork)), lasIn(RUTOR).catch(() => null)])
  const s = JSON.parse(stil) as Stil
  const kalla = s.sources.openmaptiles
  if (rutor && kalla?.type === 'vector' && kalla.url === RUTOR) {
    const { tiles, minzoom, maxzoom, bounds } = JSON.parse(rutor) as MapLibre.VectorSourceSpecification
    if (tiles?.length) s.sources.openmaptiles = { type: 'vector', tiles, minzoom, maxzoom, bounds }
  }
  // Ikonbilden (117 kB) användes bara till en prick på ett par pixlar vid orternas namn.
  delete s.sprite
  const lager = s.layers.filter(l => !BORT.test(l.id))
  const vatten = lager.find(l => l.id === 'water') as Extract<Lager, { type: 'fill' }>
  const text: Lager[] = []
  const mark: Lager[] = []
  for (const l of lager) {
    if (l.type === 'symbol') {
      if (l.id === 'label_other') l.filter = ['==', ['get', 'class'], 'island']
      l.paint = { ...l.paint, 'text-opacity': varm ? 1 : 0.8, ...(varm && { 'text-color': '#14262f' }) }
      if (l.layout) delete l.layout['icon-image']
      text.push(l)
    } else {
      if (l.type === 'line' && l.id.startsWith('highway')) l.paint = { ...l.paint, 'line-opacity': 0.5 }
      // Ytornas egen kantutjämning ritar varje strand en gång till. Kustlinjen ligger redan där.
      if (l.type === 'fill') l.paint = { ...l.paint, 'fill-antialias': false }
      const farg = varm ? VARMT[l.id] : undefined
      if (farg) l.paint = { ...l.paint, [`${l.type}-color`]: farg }
      mark.push(l)
    }
  }
  const bredd = (w: number): MapLibre.ExpressionSpecification =>
    ['interpolate', ['exponential', 1.6], ['zoom'], 9, w * 0.18, 12, w * 0.6, 14, w * 1.7]
  const grund = (id: string, w: number, b: number, o: number, farg: string): Lager => ({
    // Långt ute är de smala kanterna tunnare än en pixel men kostar lika mycket.
    id, type: 'line', source: 'openmaptiles', 'source-layer': 'water', filter: vatten.filter!, minzoom: w > 20 ? 0 : 10,
    paint: { 'line-color': farg, 'line-width': bredd(w), 'line-blur': bredd(b), 'line-opacity': o, 'line-opacity-transition': TONA },
  })
  const kust = mark.findIndex(l => l.id === 'kustlinje')
  mark.splice(kust < 0 ? mark.indexOf(vatten) + 1 : kust, 0,
    grund('ob-grund-3', 30, 26, 0.4, mork ? '#1d4a5e' : varm ? '#c6c4d0' : '#d4edf0'),
    grund('ob-grund-2', 16, 12, 0.5, mork ? '#2a6076' : varm ? '#e8cfc2' : '#e6f5f2'),
    grund('ob-grund-1', 6, 3.5, 0.8, mork ? '#3f7c90' : varm ? '#ffe4c4' : '#fbfdf6'),
    {
      id: 'ob-glitter', type: 'fill', source: 'openmaptiles', 'source-layer': 'water', filter: vatten.filter!,
      paint: { 'fill-pattern': 'ob-glitter', 'fill-antialias': false, 'fill-opacity': mork ? 0.32 : 0.8, 'fill-opacity-transition': TONA },
    })
  const tredje: Lager[] = [
    {
      id: 'ob-skog', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'landcover', minzoom: 10,
      filter: ['==', ['get', 'class'], 'wood'],
      paint: { 'fill-extrusion-color': mork ? '#33503c' : varm ? '#c4cfa4' : '#c3d8b0', 'fill-extrusion-height': 16 },
    },
    {
      id: 'ob-hus', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 12.5,
      paint: {
        'fill-extrusion-color': mork ? '#4b5660' : varm ? '#fbe3c3' : '#f7efe0',
        'fill-extrusion-height': ['*', 1.3, ['coalesce', ['get', 'render_height'], 8]],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      },
    },
  ]
  return {
    ...s,
    layers: [...mark, ...tredje, ...text],
    // Vid solnedgången kommer ljuset från rätt väderstreck, lågt över vattnet.
    light: varm ? { anchor: 'map', color: '#ffdcb0', intensity: 0.34, position: [1.4, solen, 42] }
      : { anchor: 'viewport', color: mork ? '#b9d4e6' : '#fff4df', intensity: mork ? 0.3 : 0.38, position: [1.4, 210, 35] },
    sky: {
      'sky-color': mork ? '#0b1a26' : varm ? '#d9a7a4' : '#bfe0ee', 'horizon-color': mork ? '#16303f' : varm ? '#ffd6a1' : '#fdf3e2', 'fog-color': mork ? '#10222e' : varm ? '#f5d6b6' : '#f3efe4',
      'sky-horizon-blend': 0.7, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75,
    },
  }
}

/** Solglitter: små streck som tänds och släcks. Mönstret går runt utan skarv. */
function glitter(varm: boolean, vila: () => boolean) {
  const N = 256, F = 24
  let fro = 7
  const slump = () => (fro = (fro * 16807) % 2147483647) / 2147483647
  const blank = Array.from({ length: 110 }, () => ({
    x: slump() * N, y: slump() * N, l: 3 + slump() * 7, h: 0.8 + slump() * 0.7, fas: slump() * 6.28, takt: 1 + Math.floor(slump() * 2),
  }))
  const rutor = Array.from({ length: F }, (_, f) => {
    const d = new Uint8Array(N * N * 4)
    for (const g of blank) {
      const s = Math.sin(g.fas + (g.takt * f * Math.PI * 2) / F)
      if (s <= 0) continue
      for (let y = -3; y <= 3; y++) for (let x = -12; x <= 12; x++) {
        const a = Math.exp(-(x * x) / (g.l * g.l) - (y * y) / (g.h * g.h)) * s * s * 235
        const i = ((Math.floor(g.y + y + N) % N) * N + (Math.floor(g.x + x + N) % N)) * 4
        if (a > d[i + 3]!) { d[i] = 255; d[i + 1] = varm ? 232 : 255; d[i + 2] = varm ? 190 : 255; d[i + 3] = a }
      }
    }
    return d
  })
  let nr = 0, sen = 0
  return {
    width: N, height: N, data: rutor[0]!,
    render() {
      const t = performance.now()
      if (t - sen < 85 || vila()) return false
      sen = t
      nr = (nr + 1) % F
      this.data = rutor[nr]!
      return true
    },
  }
}

/** Ett gammalt örlogsskepp från sidan, avtacklat inför sänkningen. */
const SKROV = '<svg viewBox="0 0 64 46"><path d="M20 29V6M35 29V3M48 29V11M13 12h14M28 9h14M42 16h12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4 27q3 14 14 16h30q9-2 12-20l-8 5H12z" fill="currentColor"/><path d="M12 34h42" stroke="white" stroke-opacity=".45" stroke-width="1.6" stroke-dasharray="2.4 4"/></svg>'
/** Läge i procent, storlek i pixlar och när den faller, i sekunder. */
const STENAR = [[18, 58, 30, 0], [44, 72, 36, 0.7], [70, 56, 28, 1.3], [32, 40, 24, 2], [58, 38, 26, 2.6], [84, 74, 24, 3.2], [8, 78, 22, 3.8]] as const

const samling = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({ type: 'FeatureCollection', features })
const streck = (coordinates: Punkt[], s = 0): GeoJSON.Feature => ({ type: 'Feature', properties: { s }, geometry: { type: 'LineString', coordinates } })
const cirkel = (lat: number, lng: number, r: number): GeoJSON.Feature => ({
  type: 'Feature', properties: {},
  geometry: { type: 'Polygon', coordinates: [Array.from({ length: 49 }, (_, i) => tillPunkt(lat, lng, (i / 48) * Math.PI * 2, 0, r))] },
})

/** Svallvågorna: skum rakt akterut och två armar som breder ut sig längs vägen båten har gått. */
function svall(km: number, r: 1 | -1, skala: number, t: number, l: Linje): GeoJSON.FeatureCollection {
  const mitt: Punkt[] = [], h: Punkt[] = [], v: Punkt[] = []
  for (let i = 0; i <= 16; i++) {
    const s = i / 16
    const k = Math.min(l.langdKm, Math.max(0, km - r * skala * (0.0003 + s * 0.0036)))
    const [la, lo] = mjukPlats(k, l), a = mjukKurs(k, l) + (r < 0 ? Math.PI : 0)
    const b = skala * (0.08 + s * 0.5) + Math.sin(s * 14 - t * 3) * skala * 0.014
    mitt.push(tillPunkt(la, lo, a, 0, 0))
    h.push(tillPunkt(la, lo, a, b, 0))
    v.push(tillPunkt(la, lo, a, -b, 0))
  }
  return samling([streck(mitt, 1), streck(h, 2), streck(v, 2)])
}

/** Mjuk fjäder utan översläng. Ger kameran både mjuk start och mjukt stopp. */
class Fjader {
  v = 0
  constructor(public x: number, public w = 1.7) {}
  mot(mal: number, dt: number) {
    const a = this.w * this.w * (mal - this.x) - 2 * this.w * this.v
    this.v += a * dt
    this.x += this.v * dt
  }
}
const kortaste = (fran: number, till: number) => fran + ((((till - fran) % 360) + 540) % 360) - 180

/** Fler pixlar än så gör inte kartan vackrare, bara långsammare. */
const MEST_PIXLAR = 2_400_000

/** Så länge väntar kartan som mest på att bli helt ritad, i millisekunder. */
const VANTAR_MS = 10_000

export type Sankt = { lat: number; lng: number; skepp: boolean }

export type Scen = {
  nalar(lista: Nal[]): void
  /** behallFri: den som har dragit i kartan får stå kvar där. */
  vy(v: Vy, behallFri?: boolean): void
  /** Allt som syns just nu är hämtat och ritat. */
  laddad(): boolean
  luft(topp: number, botten: number, hoger: number): void
  folj(): void
  /** Egen båt, utan linje: färjan ligger där telefonen är. */
  egen(lat: number, lng: number, kurs: number): void
  /** En ny karta är på väg. Den här står still och visas tills den är färdig. */
  frys(): void
  /** Sten och gamla skepp sjunker i vattnet där svaret säger att de ligger. null plockar bort dem. */
  sank(v: Sankt | null): void
  bort(): void
}

export async function skapaScen(ML: typeof MapLibre, ruta: HTMLElement, o: {
  bat: { current: Bat } | null
  linje: Linje
  vy: Vy
  topp: number
  botten: number
  ljus: Ljus
  vidNal: (id: string) => void
  vidFri: (fri: boolean) => void
  /** Kartan är helt ritad, med alla rutor. */
  vidKlar: () => void
}): Promise<Scen> {
  const lugn = window.matchMedia('(prefers-reduced-motion:reduce)').matches
  const L = o.linje, LANGD_KM = L.langdKm
  const RAK = L.rutt.map(p => [p[1], p[0]] as Punkt)
  let nal: Nal[] = [], vy = o.vy, topp = o.topp, botten = o.botten, hoger = 0, fri = false, haller = false, slut = false, raf = 0

  const start = o.bat ? { center: (L.id === 'vaxholm' ? [18.22, 59.362] : [L.rutt[L.rutt.length >> 1]![1], L.lat0]) as Punkt, zoom: 9 } : vy.typ === 'plats' ? { center: [vy.lng, vy.lat] as Punkt, zoom: 10.8 } : { center: [18.7, 59.35] as Punkt, zoom: 7.6 }
  const ljus = o.ljus, mork = ljus === 'kvall'
  const solen = () => sol(new Date(), start.center[1], start.center[0]).riktning
  const forsta = await hamtaStil(ljus, solen())
  const map = new ML.Map({
    container: ruta, style: forsta, ...start, pitch: 0, bearing: 0, maxPitch: 72, minZoom: o.bat ? 9 : 4, maxZoom: 16,
    attributionControl: false, canvasContextAttributes: { antialias: (window.devicePixelRatio || 1) < 2 }, fadeDuration: 200,
    // Tre gånger skärpa syns inte på en karta, men kostar telefonen mer än dubbelt så mycket att rita. På en stor skärm räcker det med mindre.
    pixelRatio: Math.min(2, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(MEST_PIXLAR / Math.max(1, ruta.clientWidth * ruta.clientHeight)))),
  })
  // MapLibre hoppar över sitt första mätvärde. Växer rutan just då, när båten lägger ut, blir det en tom remsa längst ner.
  const matt = new ResizeObserver(() => { const c = map.getCanvas(); if (Math.abs(c.clientHeight - ruta.clientHeight) > 1 || Math.abs(c.clientWidth - ruta.clientWidth) > 1) map.resize() })
  matt.observe(ruta)
  // Färre rutor borta vid horisonten. Där syns ingen skillnad, men varje ruta är full av strand.
  map.on('style.load', () => map.setSourceTileLodParams(5, 1.6, 'openmaptiles'))
  map.on('styleimagemissing', e => { if (e.id === 'ob-glitter' && !map.hasImage('ob-glitter')) map.addImage('ob-glitter', glitter(ljus === 'solnedgang', () => ror), { pixelRatio: 2 }) })

  const egnaLager = () => {
    const tona = (a: number): MapLibre.ExpressionSpecification =>
      ['interpolate', ['linear'], ['line-progress'], 0, `rgba(255,255,255,${a})`, 1, 'rgba(255,255,255,0)']
    if (!map.hasImage('ob-glitter')) map.addImage('ob-glitter', glitter(ljus === 'solnedgang', () => ror), { pixelRatio: 2 })
    map.addSource('ob-ljus', { type: 'geojson', data: samling([]) })
    // Under vattnet: bara land innanför cirkeln färgas, så ön tänds längs sin egen strand.
    map.addLayer({ id: 'ob-ljus', type: 'fill', source: 'ob-ljus', paint: { 'fill-color': mork ? '#c98a3f' : '#ffc977', 'fill-opacity': 0.9 } }, 'water')
    if (!o.bat) return
    const linje: Punkt[] = []
    for (let k = 0; k <= LANGD_KM; k += 0.05) { const [la, lo] = mjukPlats(k, L); linje.push([lo, la]) }
    map.addSource('ob-linje', { type: 'geojson', lineMetrics: true, data: streck(linje) })
    map.addSource('ob-svall', { type: 'geojson', lineMetrics: true, data: samling([]) })
    const rund = { 'line-cap': 'round', 'line-join': 'round' } as const
    map.addLayer({ id: 'ob-linje-sken', type: 'line', source: 'ob-linje', layout: rund, paint: { 'line-color': '#ffffff', 'line-width': 13, 'line-blur': 11, 'line-opacity': mork ? 0.25 : 0.6 } }, 'ob-skog')
    map.addLayer({ id: 'ob-linje', type: 'line', source: 'ob-linje', layout: rund, paint: { 'line-width': 4, 'line-gradient': framsteg(0) } }, 'ob-skog')
    map.addLayer({ id: 'ob-skum', type: 'line', source: 'ob-svall', filter: ['==', ['get', 's'], 1], paint: { 'line-width': 20, 'line-blur': 12, 'line-gradient': tona(1) } }, 'ob-skog')
    map.addLayer({ id: 'ob-arm', type: 'line', source: 'ob-svall', filter: ['==', ['get', 's'], 2], layout: rund, paint: { 'line-width': 4.5, 'line-blur': 1.8, 'line-gradient': tona(0.95) } }, 'ob-skog')
  }
  const framsteg = (km: number): MapLibre.ExpressionSpecification => {
    const f = Math.min(0.9999, Math.max(0.0001, km / LANGD_KM))
    const akt = mork ? '#e8924a' : '#c96e2a', kvar = mork ? '#dbeaf2' : '#ffffff'
    return o.bat?.current.riktning === 'hem' ? ['step', ['line-progress'], kvar, f, akt] : ['step', ['line-progress'], akt, f, kvar]
  }
  /** Öns namn står redan på Thorkels skylt när han berättar. Då tonas kartans egna önamn ned. */
  const namnen = () => { if (map.getLayer('label_other')) map.setPaintProperty('label_other', 'text-opacity', vy.typ === 'plats' ? 0 : ljus === 'solnedgang' ? 1 : 0.7) }
  map.on('style.load', () => { egnaLager(); namnen() })
  // Kameran står på sin plats från början, och kartan visas först när alla rutor där är ritade.
  let visad = false, pa = false, harNalar = false
  const visa = () => {
    if (visad || slut) return
    visad = true
    // Namnen tonar in på 200 millisekunder.
    window.setTimeout(() => { if (!slut) o.vidKlar() }, 240)
  }
  const kolla = () => { if (visad || slut || (pa && map.getSource('openmaptiles') && map.isSourceLoaded('openmaptiles') && map.areTilesLoaded())) { map.off('render', kolla); visa() } }
  map.on('render', kolla)
  window.setTimeout(visa, VANTAR_MS)
  // Färjan från heron.
  let skepp: MapLibre.Marker | null = null, vand: HTMLElement | null = null
  let egen: { lat: number; lng: number; kurs: number } | null = null
  const byggSkepp = () => {
    const e = document.createElement('div')
    e.className = 'ob-farja'
    e.style.width = `${BAT_PX}px`
    e.style.height = `${Math.round((BAT_PX * 446) / 905)}px`
    e.innerHTML = '<div class="ob-vand"><div class="ob-spegel"><img src="/kreativ/scen-angbat.webp" alt=""/></div><div class="ob-gung"><b></b><b></b><b></b><img src="/kreativ/scen-angbat.webp" alt=""/></div></div>'
    vand = e.firstElementChild as HTMLElement
    skepp = new ML.Marker({ element: e, anchor: 'bottom', offset: [0, 9] }).setLngLat(RAK[0]!).addTo(map)
    e.style.zIndex = '5'
  }
  if (o.bat) byggSkepp()

  let sankt: MapLibre.Marker | null = null
  const markorer = new Map<string, { m: MapLibre.Marker; e: HTMLElement }>()
  /** Huvudet närmast fingret, om det är inom räckhåll. */
  const narmast = (x: number, y: number): string | undefined => {
    let basta: string | undefined, bast = TRYCK_PX
    for (const [id, p] of markorer) {
      const r = p.e.children[0]!.getBoundingClientRect(), d = Math.hypot(r.x + r.width / 2 - x, r.y + r.height / 2 - y)
      if (d < bast) { bast = d; basta = id }
    }
    return basta
  }
  const ritaNalar = () => {
    for (const [id, p] of markorer) if (!nal.some(n => n.id === id)) { p.m.remove(); markorer.delete(id); skjutna.delete(id) }
    for (const n of nal) {
      let p = markorer.get(n.id)
      if (!p) {
        const e = document.createElement('button')
        e.type = 'button'
        e.innerHTML = '<span class="ob-pin"><u></u><i></i></span><span class="ob-stang"></span><span class="ob-fot"></span>'
        // Ligger de tätt gäller den som är närmast fingret, inte den som råkar ligga överst. Tangentbordet saknar läge.
        e.addEventListener('click', h => { h.stopPropagation(); o.vidNal((h.detail > 0 && narmast(h.clientX, h.clientY)) || n.id) })
        p = { e, m: new ML.Marker({ element: e, anchor: 'bottom' }).setLngLat([n.lng, n.lat]).addTo(map) }
        markorer.set(n.id, p)
      }
      // MapLibre lägger egna klasser på elementet. Rör bara våra.
      p.e.classList.add('ob-nal')
      p.e.classList.toggle('ob-nal-nu', n.lage === 'nu')
      p.e.classList.toggle('ob-nal-klar', n.lage === 'klar')
      p.e.classList.toggle('ob-nal-nasta', n.lage === 'nasta')
      p.e.classList.toggle('ob-nal-liten', !!n.liten)
      p.e.style.zIndex = n.lage === 'nu' ? '6' : '3'
      p.e.setAttribute('aria-label', n.namn)
      p.e.querySelector('i')!.textContent = n.namn
    }
  }
  const skjutna = new Map<string, { x: number; y: number }>()
  let tatt = false
  const spridUt = () => {
    if (nal.length < 2) return
    const langt = map.getZoom() < 11.6
    ruta.classList.toggle('ob-langt', langt)
    // Långt ute är de små bara prickar och behöver inte flytta på sig.
    const stora = nal.filter(n => !langt || !n.liten || n.lage === 'nu')
    // Måtten är desamma som i stil.ts.
    const stang = (n: Nal) => (langt ? 9 : n.lage === 'nu' ? 30 : 18)
    const huvuden = (sma: boolean): Huvud[] => stora.map(n => {
      const storlek = langt ? (sma && n.lage !== 'nu' ? 28 : 34) : n.lage === 'nu' ? 62 : sma ? 30 : n.lage === 'klar' ? 32 : 44
      const p = map.project([n.lng, n.lat])
      return { x: p.x, y: p.y - stang(n) - storlek / 2, storlek, fast: n.lage === 'nu' }
    })
    // Marginalen gör att storleken inte växlar fram och tillbaka när kartan rör sig.
    tatt = krockar(huvuden(false), tatt ? 8 : 0)
    ruta.classList.toggle('ob-tatt', tatt)
    const flytt = sarade(huvuden(tatt).map(h => ({ ...h, storlek: Math.max(h.storlek, 40) })))
    for (const n of nal) {
      const i = stora.indexOf(n), till = i < 0 ? { dx: 0, dy: 0 } : flytt[i]!, f = skjutna.get(n.id) ?? { x: till.dx, y: till.dy }
      // Mjukt mot sin plats, så att figurerna inte hoppar när kameran rör sig.
      const mot = (fran: number, mal: number) => (Math.abs(mal - fran) < 0.6 ? mal : fran + (mal - fran) * 0.3)
      const nytt = { x: mot(f.x, till.dx), y: mot(f.y, till.dy) }
      skjutna.set(n.id, nytt)
      const e = markorer.get(n.id)?.e
      if (!e) continue
      const s = stangTill(stang(n), nytt.x, nytt.y), flyttad = Math.hypot(nytt.x, nytt.y) > 3
      e.classList.toggle('ob-nal-flyttad', flyttad)
      ;(e.children[0] as HTMLElement).style.translate = flyttad ? `${nytt.x.toFixed(1)}px ${nytt.y.toFixed(1)}px` : ''
      ;(e.children[1] as HTMLElement).style.transform = flyttad ? `rotate(${s.grader.toFixed(1)}deg) scaleY(${s.langd.toFixed(3)})` : ''
    }
  }

  // ── Kameran ────────────────────────────────────────────────────────────
  const cam = {
    lng: new Fjader(start.center[0]), lat: new Fjader(start.center[1]), zoom: new Fjader(start.zoom, 1.5),
    pitch: new Fjader(0, 1.4), kurs: new Fjader(0, 1.25), topp: new Fjader(topp, 4), botten: new Fjader(botten, 4), hoger: new Fjader(0, 2.4),
  }
  let foregaende: Punkt | null = null, snurr = 0

  const mal = (): { c: Punkt; z: number; p: number; b: number } => {
    const b = o.bat ? mjukPlats(o.bat.current.km, L) : null
    if (vy.typ === 'allt') {
      const s = map.getContainer()
      if (o.bat) return { ...oversikt(L, s.clientWidth, s.clientHeight, topp, botten), p: 34, b: 0 }
      const bara = vy.bara, pts = nal.filter(n => !bara || bara.includes(n.id)).map(n => [n.lng, n.lat] as Punkt)
      if (pts.length === 0) return { c: start.center, z: start.zoom, p: 0, b: 0 }
      return { ...ryms(pts, s.clientWidth, s.clientHeight, topp, botten), p: 34, b: 0 }
    }
    const kurs = o.bat ? (mjukKurs(o.bat.current.km, L) * 180) / Math.PI + (o.bat.current.riktning === 'hem' ? 180 : 0) : 0
    // Kameran står på andra sidan båten än ön, så att ön alltid ligger bakom färjan.
    // Medan Thorkel pekar åker båten uppåt på kartan, så att höger är höger. Några grader snett, annars syns färjan bara bakifrån.
    const pekar = vy.typ === 'plats' && vy.fram
    const sida = ('sida' in vy && vy.sida === 'h' ? 1 : -1) * (pekar ? 24 : 76)
    if (vy.typ === 'runt') return { c: b ? [b[1], b[0]] : start.center, z: 13.3, p: 62, b: kurs - 76 + snurr * 5 }
    if (vy.typ === 'plats') {
      // I egen båt står kameran på andra sidan båten än ön, precis som på turen.
      if (!b && egen) return { c: [vy.lng, vy.lat], z: vy.zoom ?? 13, p: 58, b: (egen.kurs * 180) / Math.PI + sida }
      if (!b) return { c: [vy.lng, vy.lat], z: vy.zoom ?? 13.4, p: 58, b: 20 + snurr * 3.2 }
      // Så nära som möjligt, men både färjan och ön ska få plats bredvid vykortet.
      const cos = Math.cos((b[0] * Math.PI) / 180)
      const meter = Math.hypot((vy.lng - b[1]) * cos, vy.lat - b[0]) * 111_320
      // En missad historia ligger långt bakom båten. Då går kameran ett varv runt ön i stället.
      if (meter > 2600 && !pekar) return { c: [vy.lng, vy.lat], z: vy.zoom ?? 13.3, p: 58, b: 20 + snurr * 3.2 }
      const plats = (map.getContainer().clientWidth - hoger) * 0.4
      const z = Math.log2((plats * 40_075_016 * cos) / (512 * Math.max(200, meter)))
      const f = z < 13.5 ? 0.5 : 0.42
      return { c: [b[1] + (vy.lng - b[1]) * f, b[0] + (vy.lat - b[0]) * f], z: Math.min(13.5, Math.max(pekar ? 10.8 : 12, z)), p: 60, b: kurs + sida }
    }
    return { c: b ? [b[1], b[0]] : start.center, z: 12.9, p: 58, b: kurs + sida }
  }

  let sen = performance.now(), senData = 0, senSpread = 0, senKm = -1
  const steg = (nu: number) => {
    if (slut) return
    raf = requestAnimationFrame(steg)
    const dt = Math.min(0.5, Math.max(0, (nu - sen) / 1000))
    sen = nu
    if (!lugn) snurr += dt
    if (o.bat && skepp && vand) {
      const { km, riktning } = o.bat.current, r = riktning === 'ut' ? 1 : -1
      const [la, lo] = mjukPlats(km, L)
      skepp.setLngLat([lo, la])
      // Kameran bärs med av båten, så att fjädern bara jämnar ut det som skiljer.
      if (foregaende && vy.typ !== 'allt') { cam.lng.x += lo - foregaende[0]; cam.lat.x += la - foregaende[1] }
      foregaende = [lo, la]
      // Sedd bakifrån smalnar färjan av och vänder, som en riktig båt gör.
      const kurs = (mjukKurs(km, L) * 180) / Math.PI + (r < 0 ? 180 : 0)
      const rel = ((kurs - map.getBearing()) * Math.PI) / 180
      const bredd = Math.max(-1, Math.min(1, Math.sin(rel) * 1.5))
      const uppfor = Math.max(-6, Math.min(6, -Math.cos(rel) * 7)) * Math.sign(bredd || 1)
      // Långt ut krymper färjan, så att den inte täcker öarna.
      const storlek = Math.min(1, Math.max(0.56, 0.56 + (map.getZoom() - 10) * 0.17))
      vand.style.transform = `scale(${storlek.toFixed(3)}) scaleX(${Math.abs(bredd) < 0.28 ? 0.28 * (Math.sign(bredd) || 1) : bredd}) rotate(${uppfor.toFixed(2)}deg)`
      if (!ror && nu - senData > 45 && map.getSource('ob-svall')) {
        senData = nu
        const skala = 360 * Math.pow(2, 13.5 - Math.max(11.5, map.getZoom()))
        ;(map.getSource('ob-svall') as MapLibre.GeoJSONSource).setData(svall(km, r, skala, nu / 1000, L))
        if (Math.abs(km - senKm) > 0.004) { senKm = km; map.setPaintProperty('ob-linje', 'line-gradient', framsteg(km)) }
      }
    }
    if (!o.bat && egen && skepp && vand) {
      skepp.setLngLat([egen.lng, egen.lat])
      const rel = egen.kurs - (map.getBearing() * Math.PI) / 180
      const b = Math.max(-1, Math.min(1, Math.sin(rel) * 1.5))
      vand.style.transform = `scale(.8) scaleX(${Math.abs(b) < 0.28 ? 0.28 * (Math.sign(b) || 1) : b})`
    }
    if (nu - senSpread > 120) { senSpread = nu; spridUt() }
    if (fri || haller || fryst) return
    const m = mal()
    m.b = kortaste(cam.kurs.x, m.b)
    // Mot en ö han pekar på vrids kartan lite raskare, så att den hinner fram även när man hoppar.
    cam.kurs.w = vy.typ === 'plats' && vy.fram ? 2 : 1.25
    if (lugn || !visad) {
      if (!visad && harNalar) pa = true
      cam.lng.x = m.c[0]; cam.lat.x = m.c[1]; cam.zoom.x = m.z; cam.pitch.x = m.p; cam.kurs.x = m.b; cam.topp.x = topp; cam.botten.x = botten; cam.hoger.x = hoger
    } else {
      // Från kust till kust klipper vi. En lång flygning visar bara tom karta och tar längre tid än historiens början.
      if (!o.bat && Math.hypot(m.c[0] - cam.lng.x, (m.c[1] - cam.lat.x) * 2) > 1.5) {
        cam.lng.x = m.c[0]; cam.lat.x = m.c[1]; cam.zoom.x = m.z + (vy.typ === 'allt' ? 0.8 : -1.2)
        for (const f of [cam.lng, cam.lat, cam.zoom]) f.v = 0
      }
      // Små steg, så att fjädern är lika lugn och lika snabb på en långsam telefon.
      const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n
      for (let i = 0; i < n; i++) {
        cam.lng.mot(m.c[0], h); cam.lat.mot(m.c[1], h); cam.zoom.mot(m.z, h); cam.pitch.mot(m.p, h)
        cam.kurs.mot(m.b, h); cam.topp.mot(topp, h); cam.botten.mot(botten, h); cam.hoger.mot(hoger, h)
      }
    }
    map.jumpTo({
      center: [cam.lng.x, cam.lat.x], zoom: cam.zoom.x, pitch: Math.min(70, Math.max(0, cam.pitch.x)), bearing: cam.kurs.x,
      padding: { top: Math.max(0, cam.topp.x), bottom: Math.max(0, cam.botten.x), left: 0, right: Math.max(0, cam.hoger.x) },
    })
  }
  // När någon rör kartan pausas all pynt, så att bara kartan ritas. Den kommer tillbaka när kartan står still.
  let ror = false, lugnt = 0, fryst = false
  const pynt = (pa: boolean) => {
    for (const [id, vad] of PYNT) {
      const l = map.getLayer(id) ? forsta.layers.find(x => x.id === id) : undefined
      if (l) map.setPaintProperty(id, vad, pa ? (id === 'ob-glitter' ? (mork ? 0.32 : 0.8) : (l.paint as Record<string, number>)[vad]) : 0)
    }
    ruta.closest('.ob-scen')?.classList.toggle('ob-ror', !pa)
  }
  const rort = () => {
    window.clearTimeout(lugnt)
    lugnt = window.setTimeout(() => { if (haller) rort(); else if (!slut) { ror = false; pynt(true) } }, LUGN_MS)
    if (!ror) { ror = true; pynt(false) }
  }
  map.on('move', () => { if (fri || haller) rort() })
  const slapp = (e: { originalEvent?: unknown }) => { if (e.originalEvent && !fri && visad) { fri = true; o.vidFri(true) } }
  // Kameran flyttar kartan varje bildruta, och det avbryter ett drag innan det har börjat.
  // Därför står den still så länge ett finger eller en mus är nere, och släpper helt vid drag.
  const yta = map.getCanvasContainer()
  const ner = () => { haller = true }
  const upp = () => { haller = false }
  const hjul = () => { rort(); if (!fri && visad) { fri = true; o.vidFri(true) } }
  yta.addEventListener('pointerdown', ner)
  yta.addEventListener('wheel', hjul, { passive: true, capture: true })
  window.addEventListener('pointerup', upp)
  window.addEventListener('pointercancel', upp)
  map.on('dragstart', slapp)
  map.on('zoomstart', slapp)
  map.on('rotatestart', slapp)
  raf = requestAnimationFrame(steg)

  const taTillbaka = () => {
    if (!fri) return
    fri = false
    const c = map.getCenter()
    cam.lng.x = c.lng; cam.lat.x = c.lat; cam.zoom.x = map.getZoom(); cam.pitch.x = map.getPitch(); cam.kurs.x = map.getBearing()
    for (const f of [cam.lng, cam.lat, cam.zoom, cam.pitch, cam.kurs]) f.v = 0
    o.vidFri(false)
  }
  let vantarTand = false
  const tand = () => {
    if (slut) return
    const k = map.getSource('ob-ljus') as MapLibre.GeoJSONSource | undefined
    if (!k) {
      // Kartan kan hinna tas bort innan stilen är framme, och då ska ingenting ligga kvar och vänta.
      if (!vantarTand) { vantarTand = true; map.once('style.load', () => setTimeout(() => { vantarTand = false; tand() }, 0)) }
      return
    }
    const n = nal.find(x => x.lage === 'nu')
    k.setData(samling(n ? [cirkel(n.lat, n.lng, o.bat ? 560 : 560 * Math.pow(2, 13.5 - ((vy.typ === 'plats' && vy.zoom) || 13.5)))] : []))
  }
  return {
    nalar(lista) { harNalar = true; nal = lista; ritaNalar(); spridUt(); tand() },
    vy(v, behallFri = false) {
      if (v.typ !== vy.typ) snurr = 0
      vy = v
      namnen()
      tand()
      if (!behallFri) taTillbaka()
    },
    luft(t, b, h) { topp = t; botten = b; hoger = h },
    folj: taTillbaka,
    egen(lat, lng, kurs) { egen = { lat, lng, kurs }; if (!skepp) byggSkepp() },
    frys() { fryst = true; ruta.inert = true },
    laddad: () => visad && !slut && map.areTilesLoaded(),
    sank(v) {
      if (!v) {
        const b = sankt
        sankt = null
        b?.getElement().firstElementChild?.classList.remove('ob-sankt-pa')
        if (b) window.setTimeout(() => b.remove(), 900)
        return
      }
      if (!sankt) {
        const e = document.createElement('div')
        e.className = 'ob-sankt'
        e.setAttribute('aria-hidden', 'true')
        e.innerHTML = `<div>${STENAR.map(([x, y, b, d]) => `<img src="/kreativ/scen-sten.webp" alt="" style="left:${x}%;top:${y}%;width:${b}px;animation-delay:${d}s"/>`).join('')}<span>${SKROV}</span><span>${SKROV}</span></div>`
        sankt = new ML.Marker({ element: e, anchor: 'center' }).setLngLat([v.lng, v.lat]).addTo(map)
        e.style.zIndex = '4'
        requestAnimationFrame(() => e.firstElementChild!.classList.add('ob-sankt-pa'))
      }
      sankt.getElement().firstElementChild!.classList.toggle('ob-sankt-skepp', v.skepp)
    },
    bort() {
      slut = true
      window.clearTimeout(lugnt)
      window.removeEventListener('pointerup', upp)
      window.removeEventListener('pointercancel', upp)
      cancelAnimationFrame(raf); matt.disconnect(); map.remove()
    },
  }
}
