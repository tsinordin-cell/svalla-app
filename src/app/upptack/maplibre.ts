/**
 * MapLibre som en egen chunk, startad tidigt (ersätter leaflet.ts 2026-11-28).
 *
 * UpptackLoader anropar hamtaMaplibre() vid hydreringen, så att kartmotorn
 * laddas parallellt med explorern. Explorern får samma löfte.
 */
import type * as MapLibre from 'maplibre-gl'

let pagaende: Promise<typeof MapLibre> | null = null

type MedGlobal = { maplibregl?: typeof MapLibre }

/**
 * Utforska förladdar MapLibre som egen fil från HTML:en (page.tsx, 2026-12-14).
 * Finns skriptet används det. Annars, eller om skriptet inte blir klart inom
 * 10 sekunder eller fallerar, hämtas samma kod som vanligt via import().
 */
function franSkript(): Promise<typeof MapLibre> | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as MedGlobal
  if (w.maplibregl) return Promise.resolve(w.maplibregl)
  const skript = document.querySelector<HTMLScriptElement>('script[data-maplibre]')
  if (!skript) return null
  return new Promise((klar, fel) => {
    const tid = window.setTimeout(() => fel(new Error('maplibre-skriptet tog för lång tid')), 10_000)
    skript.addEventListener('load', () => {
      window.clearTimeout(tid)
      if (w.maplibregl) klar(w.maplibregl)
      else fel(new Error('maplibregl saknas efter skriptet'))
    }, { once: true })
    skript.addEventListener('error', () => { window.clearTimeout(tid); fel(new Error('maplibre-skriptet laddades inte')) }, { once: true })
  })
}

function viaImport(): Promise<typeof MapLibre> {
  return import('maplibre-gl').then((m) => (m.default ?? m) as typeof MapLibre)
}

export function hamtaMaplibre(): Promise<typeof MapLibre> {
  if (!pagaende) {
    const skript = franSkript()
    pagaende = (skript ? skript.catch(() => viaImport()) : viaImport())
      .catch((e) => { pagaende = null; throw e })
  }
  return pagaende
}

/**
 * Utforska räknade zoom som Leaflet (256 px rutor). MapLibre räknar med 512 px
 * rutor och visar samma skala en nivå lägre. Regionernas zoomnivåer står kvar i
 * Leaflet-skala och översätts här.
 */
export const ZOOM_DIFF = 1
export const tillMaplibreZoom = (leafletZoom: number) => leafletZoom - ZOOM_DIFF
export const tillLeafletZoom = (maplibreZoom: number) => maplibreZoom + ZOOM_DIFF

/** Polygon (GeoJSON-ring) för en cirkel med radie i meter, för GPS-noggrannheten. */
export function cirkelRing(lat: number, lng: number, radieM: number, steg = 48): [number, number][] {
  const ring: [number, number][] = []
  const dLat = radieM / 111_320
  const dLng = radieM / (111_320 * Math.cos((lat * Math.PI) / 180))
  for (let i = 0; i <= steg; i++) {
    const v = (i / steg) * 2 * Math.PI
    ring.push([lng + dLng * Math.cos(v), lat + dLat * Math.sin(v)])
  }
  return ring
}

/**
 * Kartstil efter sajtens tema (2026-11-28). Mörkt läge får en mörk variant av
 * skärgårdsstilen (public/kartstil/svalla-mork.json), annars den ljusa.
 */
export const KARTSTIL_LJUS = '/kartstil/svalla.json'
export const KARTSTIL_MORK = '/kartstil/svalla-mork.json'
export function aktuellKartstil(): string {
  if (typeof document === 'undefined') return KARTSTIL_LJUS
  return document.documentElement.getAttribute('data-theme') === 'dark' ? KARTSTIL_MORK : KARTSTIL_LJUS
}

/**
 * Byter kartstil när besökaren byter tema. Egna lager (sjömärken m.m.) läggs i
 * 'style.load', som körs både första gången och efter varje byte.
 */
export function foljTema(map: import('maplibre-gl').Map): void {
  // Alla fyra MapLibre-kartor anropar foljTema, så reserven kopplas in här.
  reservOmOpenFreeMapFaller(map as unknown as ReservKarta)
  let nu = aktuellKartstil()
  const obs = new MutationObserver(() => {
    const ny = aktuellKartstil()
    if (ny === nu) return
    nu = ny
    try { map.setStyle(ny, { diff: false }) } catch { /* kartan borta */ }
  })
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  map.once('remove', () => obs.disconnect())
}

/**
 * Reserv när OpenFreeMap inte svarar (2026-12-14).
 *
 * MÄTT 2026-12-14: med OpenFreeMaps rutor spärrade (svar 503) blev Utforska och
 * minikartan helt beige, utan vatten och namn, eftersom bara bakgrundslagret
 * gick att rita. OpenFreeMap har ingen avtalad drift (openfreemap.org).
 *
 * Får källan 'openmaptiles' fel innan någon ruta har laddats, läggs OSM:s
 * rasterrutor in direkt ovanför bakgrunden, samma reserv som Leaflet-kartorna
 * redan har (src/lib/baskarta.ts). Det är en nödlösning: OSM:s regler tillåter
 * inte tung användning, så den används bara när huvudkällan inte svarar.
 * Efter ett temabyte läggs reserven in igen om felet kvarstår.
 */
export const RESERV_KALLA = 'svalla-reserv-osm'
const RESERV_LAGER = 'svalla-reserv-osm'
const HUVUDKALLA = 'openmaptiles'

type ReservKarta = {
  on: (typ: string, fn: (h: { sourceId?: string; dataType?: string; tile?: unknown; isSourceLoaded?: boolean }) => void) => unknown
  getSource: (id: string) => unknown
  addSource: (id: string, kalla: object) => unknown
  addLayer: (lager: object, fore?: string) => unknown
  getLayer: (id: string) => unknown
  getStyle: () => { layers?: Array<{ id: string; type: string }> } | undefined
}

export function reservOmOpenFreeMapFaller(map: ReservKarta): void {
  let harLaddat = false
  let reservPa = false
  const laggIn = () => {
    try {
      if (!map.getSource(RESERV_KALLA)) {
        map.addSource(RESERV_KALLA, {
          type: 'raster',
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          tileSize: 256,
          maxzoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bidragsgivare',
        })
      }
      if (!map.getLayer(RESERV_LAGER)) {
        const lager = map.getStyle()?.layers ?? []
        const bakgrund = lager.findIndex((l) => l.type === 'background')
        const nasta = lager[bakgrund + 1]?.id
        map.addLayer({ id: RESERV_LAGER, type: 'raster', source: RESERV_KALLA }, nasta)
      }
      reservPa = true
    } catch { /* stilen är inte klar än; försöker igen vid nästa fel eller style.load */ }
  }
  map.on('data', (h) => {
    if (h.sourceId === HUVUDKALLA && h.dataType === 'source' && h.tile) harLaddat = true
  })
  map.on('error', (h) => {
    if (h.sourceId !== HUVUDKALLA || harLaddat) return
    laggIn()
  })
  map.on('style.load', () => { if (reservPa) laggIn() })
}
