/**
 * stracka.mjs: vilken kuststräckas filer ett byggskript arbetar med (2026-12-31).
 *
 * Utan --stracka gäller Stockholms filer direkt under src/lib/data, som förut.
 * Med --stracka=<id> gäller filerna med samma namn under
 * src/lib/data/strackor/<id>/. Se scripts/bygg-stracka-raster.mjs.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export function strackansFiler(rot, argv = process.argv) {
  const id = argv.find(a => a.startsWith('--stracka='))?.slice('--stracka='.length) ?? null
  if (id !== null && !/^[a-z0-9-]+$/.test(id)) throw new Error(`ogiltigt namn på sträcka: ${id}`)
  const mapp = id ? join(rot, 'src/lib/data/strackor', id) : join(rot, 'src/lib/data')
  if (id && !existsSync(join(mapp, 'land-raster.json'))) {
    throw new Error(`sträckan ${id} har inget raster: kör scripts/bygg-stracka-raster.mjs först`)
  }
  const fil = namn => join(mapp, namn)
  return {
    /** Sträckans namn, eller null för Stockholm. */
    id,
    /** Flaggan att skicka vidare till en barnprocess, eller ingenting. */
    flagga: id ? [`--stracka=${id}`] : [],
    fil,
    /** Läser en JSON-fil. Saknas den i en ny sträcka gäller `annars`. Stockholms filer ska alltid finnas. */
    las(namn, annars) {
      if (id && annars !== undefined && !existsSync(fil(namn))) return annars
      return JSON.parse(readFileSync(fil(namn), 'utf8'))
    },
  }
}
