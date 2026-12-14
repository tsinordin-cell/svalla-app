/**
 * Adressen till MapLibres egen fil (scripts/kopiera-maplibre.mjs).
 * Versionen står i namnet, så att en ny version får en ny adress.
 */
import paket from 'maplibre-gl/package.json'

export const MAPLIBRE_FIL = `/vendor/maplibre-gl-${paket.version}.js`
