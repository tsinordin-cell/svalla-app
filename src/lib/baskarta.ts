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
export function laggTillBaskarta(L: LeafletNS, map: LeafletMap): void {
  if (!map.getPane(PANEL)) {
    const panel = map.createPane(PANEL)
    panel.style.zIndex = '150'
    panel.style.pointerEvents = 'none'
  }

  let borta = false
  map.once('unload', () => { borta = true })

  const reserv = () => {
    if (borta) return
    L.tileLayer(CARTO_TILE_LIGHT, { attribution: CARTO_ATTR, maxZoom: 18, pane: PANEL }).addTo(map)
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
      const lager = skapa({
        style: stil,
        pane: PANEL,
        interactive: false,
        attributionControl: { customAttribution: BASKARTA_ATTR },
      } as Parameters<typeof skapa>[0])
      lager.addTo(map)

      // Följ temat, som Utforska gör.
      const obs = new MutationObserver(() => {
        const ny = kartstil()
        if (ny === stil) return
        stil = ny
        try { lager.getMaplibreMap().setStyle(ny, { diff: false }) } catch { /* kartan borta */ }
      })
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
      map.once('unload', () => obs.disconnect())
    })
    .catch((fel) => {
      console.warn('[baskarta] OpenFreeMap kunde inte ritas, visar OSM i stället', fel)
      reserv()
    })
}
