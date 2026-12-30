/**
 * En färdigräknad rutts andra vägar, för båtar som inte går under en bro på
 * den vanliga vägen.
 *
 * VARFÖR (2026-12-30): se src/lib/batHojd.ts. Vägarna räknas i förväg av
 * scripts/bygg-hojdvarianter.ts, med produktionens egen vägsökning och de för
 * låga fasta broarna stängda. Här slås de bara upp. Produktionen räknar
 * aldrig en väg med stängda broar, så svaret kommer direkt.
 *
 * Ett steg gäller en brohöjd (`over`): en båt som inte går under en fast bro
 * med den höjden får stegets väg. `path` är null när skriptet inte hittade
 * någon väg som båten går under, inte heller i en sökruta på 60 km åt varje
 * håll. Vilket steg som gäller för en viss båt avgörs av
 * valjHojdsteg i batHojd.ts, i webbläsaren, så att ett byte mellan segel,
 * motor och kajak inte kräver ett nytt anrop.
 *
 * Hör hemma på servern: läser ruttfilen och variantfilen.
 */
import varianter from './data/hojdvarianter.json'
import fardiga from './data/precomputed-routes.json'
import { passagerLangsRutt, tillKlient, type PassageForKlient } from './farbaraPassager'
import { skyddsomradenLangsRutt } from './skyddsomraden'

type Vag = Array<[number, number]>
type Steg = { over: number; vag: number[][] | null }

export type HojdstegForKlient = {
  /** Brohöjden steget gäller: båtar som inte går under den får den här vägen. */
  over: number
  path: Vag | null
  passager: PassageForKlient[]
  skyddsomraden: ReturnType<typeof skyddsomradenLangsRutt>
}

const STEG = (varianter as unknown as { rutter: Record<string, Steg[]> }).rutter
const RUTTER = (fardiga as unknown as { routes: Array<{ id: string; waypoints?: number[][] }> }).routes

const ande = (p: number[]): string => `${p[0]},${p[1]}`
let uppslag: Map<string, { id: string; vag: number[][]; omvand: boolean }> | null = null

function bygg(): Map<string, { id: string; vag: number[][]; omvand: boolean }> {
  if (uppslag) return uppslag
  const m = new Map<string, { id: string; vag: number[][]; omvand: boolean }>()
  for (const r of RUTTER) {
    if (!r.waypoints || r.waypoints.length < 2 || !STEG[r.id]) continue
    const a = r.waypoints[0]!, b = r.waypoints[r.waypoints.length - 1]!
    m.set(`${ande(a)}|${ande(b)}`, { id: r.id, vag: r.waypoints, omvand: false })
    m.set(`${ande(b)}|${ande(a)}`, { id: r.id, vag: r.waypoints, omvand: true })
  }
  uppslag = m
  return m
}

/**
 * Stegen för en väg, om vägen är en färdigräknad rutts egen väg, åt något av
 * hållen. Annars en tom lista: stegen är räknade för just den vägen, så en
 * väg som räknades vid anropet eller ligger sparad sedan förr får inga:
 * den räknas för båtens höjd vid anropet i stället (hojdsokning.ts).
 */
export function hojdstegFor(path: Vag | null): HojdstegForKlient[] {
  if (!path || path.length < 2) return []
  const post = bygg().get(`${ande(path[0]!)}|${ande(path[path.length - 1]!)}`)
  if (!post || post.vag.length !== path.length) return []
  const n = path.length
  for (let i = 0; i < n; i++) {
    const q = post.vag[post.omvand ? n - 1 - i : i]!
    if (q[0] !== path[i]![0] || q[1] !== path[i]![1]) return []
  }
  return STEG[post.id]!.map(s => {
    if (!s.vag) return { over: s.over, path: null, passager: [], skyddsomraden: [] }
    const vag = s.vag.map(q => [q[0]!, q[1]!] as [number, number])
    if (post.omvand) vag.reverse()
    return { over: s.over, path: vag, passager: passagerLangsRutt(vag).map(tillKlient), skyddsomraden: skyddsomradenLangsRutt(vag) }
  })
}
