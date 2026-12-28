/**
 * ruttunderlag.ts — fingeravtryck av de datafiler som vägsökningen räknar på.
 *
 * VARFÖR (2026-12-27): nästan varje hamnpar ligger färdigräknat i
 * src/lib/data/precomputed-routes.json och lämnas ut utan sökning. Ändras
 * rastret, strandkanterna, hamnarnas närområde, passagerna, zonerna eller tillträdesförbuden utan att filen räknas om
 * ligger de gamla vägarna kvar: ett sund som öppnas syns då inte i en enda
 * hamnrutt. Det har hänt förut (2026-09-13: Strömkajen till Dalarö låg kvar på
 * 77 km i en månad efter att Baggensstäket öppnats).
 *
 * Skripten som skriver filen sparar därför fingeravtrycket i _meta.underlag,
 * och src/lib/precomputedRoutes.test.ts jämför det mot filerna i varje bygge.
 * Skiljer det: kör scripts/regenerera-precompute-mot-raster.ts.
 *
 * Koden i vägsökningen ingår inte här. Den hålls av ett annat test i samma
 * fil, som räknar om ett urval rutter och kräver samma väg som filens.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'lib', 'data')

/** De sju filer landMask.ts läser. Läggs en till där ska den in här. */
export const UNDERLAGSFILER = ['land-raster.json', 'land-finmask.json', 'land-strandmask.json', 'farbara-passager.json', 'passagezoner.json', 'tilltradesforbud-rutor.json', 'kanda-grund.json'] as const

export function ruttunderlag(): Record<string, string> {
  const ut: Record<string, string> = {}
  for (const fil of UNDERLAGSFILER) ut[fil] = createHash('sha256').update(readFileSync(join(DATA, fil))).digest('hex')
  return ut
}

/** _meta för precomputed-routes.json, skrivs av skripten som fyller filen. */
export function ruttmeta(): { regenerated: string; method: string; underlag: Record<string, string> } {
  return {
    regenerated: new Date().toISOString().slice(0, 10),
    method: 'Vägsökningens egna vägar (findRasterPath i src/lib/landMask.ts), skrivna av scripts/regenerera-precompute-mot-raster.ts och scripts/lagg-till-precompute.ts. Varje rutt klarar validatePathLand och vagIRastervatten.',
    underlag: ruttunderlag(),
  }
}

/**
 * Delfiler för körning i flera processer (--del och --samla i skripten).
 * De ligger i systemets tillfälliga mapp, inte bredvid datafilen: där hade en
 * kvarglömd delfil kunnat följa med i en commit. En delfil äldre än tre
 * timmar räknas som kvarglömd från en tidigare körning och godtas inte.
 */
export const delfil = (slag: 'ny' | 'omr', k: number): string => join(tmpdir(), `svalla-fardiga-rutter-${slag}${k}.json`)
export const DELFIL_HALLER_MS = 3 * 60 * 60 * 1000
export function forGammal(skapad: unknown): boolean {
  return typeof skapad !== 'number' || Date.now() - skapad > DELFIL_HALLER_MS
}
