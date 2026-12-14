#!/usr/bin/env node
/**
 * Kopierar MapLibres färdiga fil till public/vendor (2026-12-14).
 *
 * MÄTT 2026-12-14 (mellanklassmobil, långsamt 4G): Utforskas kartkod (272 kB)
 * började hämtas först efter 3,6 s, när sidan var färdig att köra, och kartan
 * syntes efter 5,4 till 7,0 s. Som egen fil med versionsnummer i namnet kan
 * den förladdas från HTML:en och hämtas parallellt med resten av sidan.
 * Filen skapas vid bygget och ligger inte i git.
 */
import { copyFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs'

const version = JSON.parse(readFileSync('node_modules/maplibre-gl/package.json', 'utf8')).version
mkdirSync('public/vendor', { recursive: true })
const mal = `public/vendor/maplibre-gl-${version}.js`
copyFileSync('node_modules/maplibre-gl/dist/maplibre-gl.js', mal)
if (!existsSync(mal)) { console.error('kopiera-maplibre: filen saknas efter kopiering'); process.exit(1) }
console.log(`kopiera-maplibre: ${mal}`)
