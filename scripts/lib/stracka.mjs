/**
 * stracka.mjs: vilken kuststräckas filer ett byggskript arbetar med (2026-12-31).
 *
 * Utan --stracka gäller Stockholms filer direkt under src/lib/data, som förut.
 * Med --stracka=<id> gäller filerna med samma namn under
 * src/lib/data/strackor/<id>/. Se scripts/bygg-stracka-raster.mjs.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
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
    /**
     * Hamnarna inom ytan, ur varje sträckas hamnlagen.json: { id: { lage, … } }.
     * En hamn i överlappet mellan två sträckor ligger i bådas kartor och ska
     * ha vatten vid bryggan i båda, vilken sträckas fil den än står i.
     * Samma id i två filer är ett fel.
     *
     * En sträcka som inte är i drift ("iDrift": false i filens _meta) ändrar
     * inte en annan sträckas underlag: dess hamnar räknas bara när det är
     * sträckans egna filer som byggs. När sträckan tas i drift sätts iDrift
     * till true, och då ska grannsträckans strandmask byggas om
     * (src/lib/strackaHamnar.test.ts håller i det).
     */
    hamnarInom(bbox) {
      const filer = [join(rot, 'src/lib/data/hamnlagen.json')]
      const strackor = join(rot, 'src/lib/data/strackor')
      if (existsSync(strackor)) {
        for (const d of readdirSync(strackor).sort()) {
          const f = join(strackor, d, 'hamnlagen.json')
          if (!existsSync(f)) continue
          if (d !== id && JSON.parse(readFileSync(f, 'utf8'))._meta?.iDrift !== true) continue
          filer.push(f)
        }
      }
      const ut = {}
      for (const f of filer) {
        const hamnar = JSON.parse(readFileSync(f, 'utf8')).hamnar
        for (const hid of Object.keys(hamnar)) {
          const [lat, lng] = hamnar[hid].lage
          if (lat < bbox.s || lat >= bbox.n || lng < bbox.w || lng >= bbox.e) continue
          if (ut[hid]) throw new Error(`hamnen ${hid} står i två hamnlagen.json`)
          ut[hid] = hamnar[hid]
        }
      }
      return ut
    },
  }
}
