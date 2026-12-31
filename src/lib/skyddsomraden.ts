/**
 * SKYDDSOMRÅDEN LÄNGS EN RUTT: de områden med tillträdesförbud som rutten går
 * förbi, så att planeraren kan rita dem och säga varför linjen svänger.
 *
 * 2026-12-28. Ruttsökningen går sedan samma dag utanför områdena (TILLTRÄDES-
 * FÖRBUD i landMask.ts), men det syntes inte. En rutt som rundar Nåttarö i en
 * båge ser ut som en miss, och den som genar hamnar i ett fågelskyddsområde.
 *
 * Bara servern läser den här filen: områdesfilen är 700 kB. Klienten får de
 * områden som rör just den rutten, i svaret från /api/route/calculate och
 * /api/route/via. Texten byggs i skyddsomradeText.ts, som inte läser filen.
 *
 * KÄLLA: Naturvårdsverket, Naturvårdsregistret, lagret Tillträdesförbud
 * (CC0). Se src/lib/data/tilltradesforbud.json och scripts/bygg-tilltradesforbud.mjs.
 *
 * EN FIL PER KUSTSTRÄCKA (2026-12-31). Varje sträcka har sin egen områdesfil
 * (skyddsomraden i kuststrackor.ts), byggd med samma skript och samma urval:
 * de områden som rör sträckans ruttunderlag. En rutt får områdena ur varje
 * sträcka den går i eller intill. Ett område i överlappet mellan två sträckor
 * står i båda filerna och tas med en gång (samma id i registret).
 */
import { kuststrackor } from './kuststrackor'
import type { SkyddsomradeForKlient } from './skyddsomradeText'

export type Omrade = {
  id: string; namn: string; skydd: string; fran: string; till: string
  ram: number[]; ringar: number[][][]
}

/** En sträckas områdesfil, som scripts/bygg-tilltradesforbud.mjs skriver den. */
export type Omradesfil = { _meta: { hamtad: string }; omraden: Omrade[] }

/**
 * Datum då registret hämtades, ÅÅÅÅ-MM-DD, för den första sträckan. Texten i
 * planeraren visar ett datum (REGISTRET_HAMTAT), så varje sträckas fil ska
 * vara hämtad samma dag: testerna håller dem mot varandra.
 */
export const SKYDDSOMRADEN_HAMTADE = kuststrackor()[0]!.skyddsomraden()._meta.hamtad

/**
 * Så långt utanför en sträckas yta söks dess områden för en rutt, i grader
 * latitud (dubbelt i longitud): cirka 28 km. Ett område står i sträckans fil
 * när det rör ruttunderlaget, och kan nå utanför ytan. Marginalen gör att en
 * sträckas fil bara läses för rutter som går i eller intill sträckan.
 * MÄTT 2026-12-31: inget område når längre än 0,10 grader utanför sin
 * sträckas yta (0,06 i Stockholm, 0,10 söderut). Testet i
 * strackaLandsortVastervik.test.ts håller varje sträckas fil mot marginalen.
 */
export const STRACKANS_MARGINAL = 0.25

/**
 * Så nära ska rutten gå för att området ska visas: en kilometer. Den som
 * seglar följer inte linjen på metern, och den som kryssar går flera hundra
 * meter åt sidan. Området ska synas innan man är framme vid det.
 *
 * MÄTT 2026-12-28 på de 2 988 färdigräknade rutterna:
 *   250 m:  1 015 rutter har minst ett område, som mest 5
 *   500 m:  1 263, som mest 6
 *   1 000 m: 1 948, som mest 9 (dubbletter sammanslagna), medianen 1 och nio av tio har högst 3
 *   2 000 m: 2 363, som mest 11
 * Med 250 m visades inget område för Nåttarö till Häringe, fast rutten lades
 * om 700 m österut för Nåttaröfladens skull.
 */
export const SKYDDSOMRADE_NARA_M = 1000

/**
 * Gränserna förenklas för kartan: en punkt tas bort när den ligger närmare än
 * så här från linjen mellan sina grannar. Registrets gränser är ofta bågar med
 * en punkt per meter. Förenklingen gäller bara det som ritas. Ruttsökningen
 * och kontrollerna använder de fulla gränserna.
 */
export const KARTFORENKLING_M = 3

const M_PER_GRAD = 111_320

/** Kortaste avståndet i meter från punkten p till sträckan a–b, i ett plan kring p. */
function tillStracka(pLat: number, pLng: number, aLat: number, aLng: number, bLat: number, bLng: number, k: number): number {
  const ax = (aLng - pLng) * k, ay = (aLat - pLat) * M_PER_GRAD
  const bx = (bLng - pLng) * k, by = (bLat - pLat) * M_PER_GRAD
  const dx = bx - ax, dy = by - ay
  const l2 = dx * dx + dy * dy
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2))
  return Math.hypot(ax + t * dx, ay + t * dy)
}

/** Ligger punkten i området? En ring inne i en annan är ett hål (jämn och udda). */
function iOmrade(lat: number, lng: number, o: Omrade): boolean {
  if (lat < o.ram[0]! || lat > o.ram[2]! || lng < o.ram[1]! || lng > o.ram[3]!) return false
  let inne = false
  for (const ring of o.ringar) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const y1 = ring[i]![0]!, x1 = ring[i]![1]!, y2 = ring[j]![0]!, x2 = ring[j]![1]!
      if ((y1 > lat) !== (y2 > lat) && lng < x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1)) inne = !inne
    }
  }
  return inne
}

/** Korsar sträckan a–b sträckan c–d? Punkterna som [lat, lng]-tal, i grader. */
function korsar(ay: number, ax: number, by: number, bx: number, cy: number, cx: number, dy: number, dx: number): boolean {
  const sida = (py: number, px: number, qy: number, qx: number, ry: number, rx: number) => (qx - px) * (ry - py) - (qy - py) * (rx - px)
  const d1 = sida(cy, cx, dy, dx, ay, ax), d2 = sida(cy, cx, dy, dx, by, bx)
  const d3 = sida(ay, ax, by, bx, cy, cx), d4 = sida(ay, ax, by, bx, dy, dx)
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
}

/**
 * Kortaste avståndet i meter mellan vägen och områdets gräns. 0 om vägen går
 * in i området: en punkt på vägen ligger i det, eller ett ben korsar gränsen.
 */
function avstandTillOmrade(path: ReadonlyArray<readonly [number, number]>, o: Omrade, gransM: number): number {
  const dLat = gransM / M_PER_GRAD
  const k = M_PER_GRAD * Math.cos(((o.ram[0]! + o.ram[2]!) / 2) * Math.PI / 180)
  const dLng = gransM / k
  const s = o.ram[0]! - dLat, w = o.ram[1]! - dLng, n = o.ram[2]! + dLat, e = o.ram[3]! + dLng
  let minst = Infinity
  for (let i = 0; i + 1 < path.length; i++) {
    const [la1, ln1] = path[i]!, [la2, ln2] = path[i + 1]!
    if (Math.max(la1, la2) < s || Math.min(la1, la2) > n || Math.max(ln1, ln2) < w || Math.min(ln1, ln2) > e) continue
    if (iOmrade(la1, ln1, o) || iOmrade(la2, ln2, o)) return 0
    for (const ring of o.ringar) {
      for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
        const y1 = ring[a]![0]!, x1 = ring[a]![1]!, y2 = ring[b]![0]!, x2 = ring[b]![1]!
        if (korsar(la1, ln1, la2, ln2, y1, x1, y2, x2)) return 0
        // Två sträckor som inte korsar varandra är närmast vid en ände av någon av dem.
        const d = Math.min(
          tillStracka(y1, x1, la1, ln1, la2, ln2, k),
          tillStracka(y2, x2, la1, ln1, la2, ln2, k),
          tillStracka(la1, ln1, y1, x1, y2, x2, k),
          tillStracka(la2, ln2, y1, x1, y2, x2, k),
        )
        if (d < minst) minst = d
      }
    }
  }
  return minst
}

/** Douglas och Peucker på en sluten ring, med avstånd i meter. */
function forenklaRing(ring: number[][], tolM: number): [number, number][] {
  const n = ring.length
  if (n <= 4) return ring.map(p => [p[0]!, p[1]!])
  const k = M_PER_GRAD * Math.cos((ring[0]![0]! * Math.PI) / 180)
  const behall = new Uint8Array(n)
  // Två fasta punkter: den första och den som ligger längst från den.
  let langst = 0, lm = -1
  for (let i = 1; i < n; i++) {
    const d = Math.hypot((ring[i]![0]! - ring[0]![0]!) * M_PER_GRAD, (ring[i]![1]! - ring[0]![1]!) * k)
    if (d > lm) { lm = d; langst = i }
  }
  behall[0] = 1; behall[langst] = 1; behall[n - 1] = 1
  const stack: Array<[number, number]> = [[0, langst], [langst, n - 1]]
  while (stack.length > 0) {
    const [a, b] = stack.pop()!
    let varst = -1, vm = tolM
    for (let i = a + 1; i < b; i++) {
      const d = tillStracka(ring[i]![0]!, ring[i]![1]!, ring[a]![0]!, ring[a]![1]!, ring[b]![0]!, ring[b]![1]!, k)
      if (d > vm) { vm = d; varst = i }
    }
    if (varst !== -1) { behall[varst] = 1; stack.push([a, varst], [varst, b]) }
  }
  const ut: [number, number][] = []
  for (let i = 0; i < n; i++) if (behall[i] === 1) ut.push([ring[i]![0]!, ring[i]![1]!])
  return ut
}

/**
 * Områdena i de sträckor som ligger i eller intill rutan (s, w, n, e), i
 * sträckornas ordning. Ett område i överlappet mellan två sträckor står i
 * bådas filer och tas med en gång.
 */
function omradenFor(s: number, w: number, n: number, e: number): Omrade[] {
  const ut: Omrade[] = []
  const tagna = new Set<string>()
  for (const stracka of kuststrackor()) {
    const y = stracka.omfang
    if (n < y.s - STRACKANS_MARGINAL || s > y.n + STRACKANS_MARGINAL) continue
    if (e < y.w - 2 * STRACKANS_MARGINAL || w > y.e + 2 * STRACKANS_MARGINAL) continue
    for (const o of stracka.skyddsomraden().omraden) {
      if (tagna.has(o.id)) continue
      tagna.add(o.id)
      ut.push(o)
    }
  }
  return ut
}

/**
 * Områdena som vägen går förbi, närmare än SKYDDSOMRADE_NARA_M, i den ordning
 * vägen når dem. Flera ytor med samma namn, skydd och tid (Nämdöskärgårdens
 * nationalpark har tretton) blir en post med alla ytornas ringar.
 *
 * Samma vatten kan stå två gånger i registret. MÄTT 2026-12-28: Nåttarö
 * (naturreservatet) och Nåttaröfladen har samma ram, skydd och tid, och
 * Garnsviken står två gånger med samma gräns. De blir en post, med båda
 * namnen när de skiljer sig. Gränserna är INTE alltid desamma: Nåttaröfladens
 * största yta är 97 hektar, naturreservatets 75, och hörnen skiljer upp till
 * 306 m. Därför ritas båda posternas ringar, och bara en ring som är punkt för
 * punkt lik en redan ritad hoppas över. Kartan fyller ytorna med regeln
 * "nonzero", så att två ringar över samma vatten blir en yta och inte ett hål.
 *
 * `genom` sätts när vägen går in i området. Det ska aldrig hända för en väg
 * från ruttsökningen (testat mot alla färdigräknade rutter), men planeraren
 * får inte lova "rutten går utanför" utan att just den vägen är mätt.
 */
export function skyddsomradenLangsRutt(
  path: ReadonlyArray<readonly [number, number]> | null,
  gransM: number = SKYDDSOMRADE_NARA_M,
): SkyddsomradeForKlient[] {
  if (!path || path.length < 2) return []
  let s = Infinity, w = Infinity, n = -Infinity, e = -Infinity
  for (const [la, ln] of path) { if (la < s) s = la; if (la > n) n = la; if (ln < w) w = ln; if (ln > e) e = ln }
  const marg = 0.01
  const poster = new Map<string, SkyddsomradeForKlient & { forst: number; namnen: string[]; sedda: Set<string> }>()
  const ritade = new Map<string, string>()
  const ringnyckel = (r: number[][]) => r.map(p => `${p[0]},${p[1]}`).join(';')
  for (const o of omradenFor(s, w, n, e)) {
    if (o.ram[2]! < s - marg || o.ram[0]! > n + marg || o.ram[3]! < w - 2 * marg || o.ram[1]! > e + 2 * marg) continue
    const d = avstandTillOmrade(path, o, gransM)
    if (d >= gransM) continue
    // Var längs vägen ligger området? Närmaste vägpunkt till ramens mitt räcker för ordningen.
    const mLat = (o.ram[0]! + o.ram[2]!) / 2, mLng = (o.ram[1]! + o.ram[3]!) / 2
    let forst = 0, bast = Infinity
    for (let i = 0; i < path.length; i++) {
      const dd = Math.hypot(path[i]![0] - mLat, (path[i]![1] - mLng) * 0.5)
      if (dd < bast) { bast = dd; forst = i }
    }
    const tid = `${o.skydd}|${o.fran}|${o.till}`
    // Samma ram, skydd och tid som en post som redan finns: samma vatten, en rad.
    const yta = `${o.ram.join(',')}|${tid}`
    const nyckel = ritade.get(yta) ?? `${o.namn}|${tid}`
    ritade.set(yta, nyckel)
    let post = poster.get(nyckel)
    if (!post) {
      post = { namn: o.namn, skydd: o.skydd, fran: o.fran, till: o.till, ringar: [], forst, namnen: [], sedda: new Set() }
      poster.set(nyckel, post)
    }
    if (!post.namnen.includes(o.namn)) post.namnen.push(o.namn)
    post.forst = Math.min(post.forst, forst)
    if (d === 0) post.genom = true
    for (const r of o.ringar) {
      const rn = ringnyckel(r)
      if (post.sedda.has(rn)) continue
      post.sedda.add(rn)
      post.ringar.push(forenklaRing(r, KARTFORENKLING_M))
    }
  }
  return [...poster.values()]
    .sort((a, b) => a.forst - b.forst || a.namn.localeCompare(b.namn, 'sv'))
    .map(({ forst: _forst, sedda: _sedda, namnen, ...p }) => ({ ...p, namn: namnen.join(' och ') }))
}
