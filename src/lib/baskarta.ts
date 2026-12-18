/**
 * Baskartan för Leaflet-kartorna (2026-11-29).
 *
 * Förut hämtades rasterrutor direkt från tile.openstreetmap.org. OSM:s regler
 * för de rutorna tillåter inte tung användning och ger ingen garanti, och
 * alternativet MapTiler kostar pengar. Tom valde 2026-11-29 att flytta
 * kartorna till OpenFreeMap, som är gratis även kommersiellt (openfreemap.org,
 * läst 2026-11-29: "Is commercial usage allowed? Yes").
 *
 * OpenFreeMap har bara vektorrutor. Leaflet ritar dem med MapLibre GL Leaflet,
 * som OpenFreeMaps egen snabbstart pekar på. Stilen är densamma som på
 * Utforska (public/kartstil/svalla.json, Toms val 2026-11-28), ljus eller mörk
 * efter sajtens tema. Sjömärkena från OpenSeaMap ligger kvar ovanpå.
 *
 * MapLibre laddas först när en karta visas. Går det inte att ladda, faller
 * kartan tillbaka på OSM:s rasterrutor som förut, så att kartan aldrig blir tom.
 */
'use client'

import 'maplibre-gl/dist/maplibre-gl.css'
import type { Map as LeafletMap } from 'leaflet'
import { arWebGLFel, webglFinns } from './kartskydd'
import { CARTO_ATTR, CARTO_TILE_LIGHT } from './map-tiles'

type LeafletNS = typeof import('leaflet')

const KARTSTIL_LJUS = '/kartstil/svalla.json'
const KARTSTIL_MORK = '/kartstil/svalla-mork.json'

/** Krävs av OpenFreeMap (openfreemap.org, avsnittet om attribution). */
export const BASKARTA_ATTR =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> ' +
  '&copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> ' +
  CARTO_ATTR

function kartstil(): string {
  if (typeof document === 'undefined') return KARTSTIL_LJUS
  return document.documentElement.getAttribute('data-theme') === 'dark' ? KARTSTIL_MORK : KARTSTIL_LJUS
}

/** Egen panel under rutpanelen, så att sjömärkena alltid ligger ovanpå. */
const PANEL = 'svallaBaskarta'

/**
 * Lägger OpenFreeMaps vektorkarta som baskarta på en Leaflet-karta.
 * Anropas där kartan förut fick L.tileLayer(OSM).
 */
type GlKarta = {
  on(typ: string, fn: (handelse?: { error?: unknown }) => void): void
  setStyle(stil: string, opts: { diff: boolean }): void
  remove?: () => void
}

type GlLager = {
  addTo(map: LeafletMap): void
  getMaplibreMap?: () => GlKarta | null | undefined
  _glMap?: { remove(): void } | null
}

/**
 * maplibre-gl-leaflet kopplar move-lyssnare innan WebGL-kartan finns.
 * Om skapandet kastar är _glMap undefined, och nästa invalidateSize anropar
 * jumpTo på undefined. Lagret tas då bort, med en tom remove så onRemove inte kastar.
 */
function taBortGlLager(map: LeafletMap, lager: GlLager | null): void {
  if (!lager) return
  try {
    const gl = lager.getMaplibreMap?.()
    if (!gl) lager._glMap = { remove() {} }
    map.removeLayer(lager as unknown as Parameters<LeafletMap['removeLayer']>[0])
  } catch { /* kartan eller lagret är redan borta */ }
}

export function laggTillBaskarta(L: LeafletNS, map: LeafletMap): void {
  if (!map.getPane(PANEL)) {
    const panel = map.createPane(PANEL)
    panel.style.zIndex = '150'
    panel.style.pointerEvents = 'none'
  }

  let borta = false
  map.once('unload', () => { borta = true })

  let reservLagts = false
  const reserv = () => {
    if (borta || reservLagts) return
    reservLagts = true
    L.tileLayer(CARTO_TILE_LIGHT, { attribution: CARTO_ATTR, maxZoom: 18, pane: PANEL }).addTo(map)
  }

  // Utan WebGL blir vektorlagret aldrig en karta, och dess kamerasynk kastar.
  if (!webglFinns()) {
    reserv()
    return
  }

  // CJS-bygget med flit: ESM-bygget gör `import * as maplibregl` och får då
  // inte fram maplibregl.Map i vår bundling (maplibre-gl är ett UMD-paket),
  // så kartan föll tillbaka på OSM. CJS-bygget hämtar paketen med require.
  import('@maplibre/maplibre-gl-leaflet/leaflet-maplibre-gl.js')
    .then((mod) => {
      if (borta) return
      const skapa = mod.maplibreGL ?? mod.default
      if (typeof skapa !== 'function') { reserv(); return }

      let stil = kartstil()
      let lager: GlLager | null = null
      try {
        lager = skapa({
          style: stil,
          pane: PANEL,
          interactive: false,
          attributionControl: { customAttribution: BASKARTA_ATTR },
        } as Parameters<typeof skapa>[0]) as GlLager
        lager.addTo(map)
      } catch (fel) {
        taBortGlLager(map, lager)
        console.warn('[baskarta] OpenFreeMap kunde inte ritas, visar OSM i stället', fel)
        reserv()
        return
      }

      const gl = lager.getMaplibreMap?.()
      if (!gl) {
        taBortGlLager(map, lager)
        reserv()
        return
      }

      const obs = new MutationObserver(() => {
        const ny = kartstil()
        if (ny === stil) return
        stil = ny
        try { gl.setStyle(ny, { diff: false }) } catch { /* kartan borta */ }
      })
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

      const fallTillbaka = () => {
        obs.disconnect()
        taBortGlLager(map, lager)
        reserv()
      }
      gl.on('error', (handelse) => {
        if (arWebGLFel(handelse?.error)) fallTillbaka()
      })
      gl.on('webglcontextlost', fallTillbaka)
      map.once('unload', () => obs.disconnect())
    })
    .catch((fel) => {
      console.warn('[baskarta] OpenFreeMap kunde inte ritas, visar OSM i stället', fel)
      reserv()
    })
}
