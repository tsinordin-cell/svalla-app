/**
 * Förenkling av en linje som behåller linjens form (2026-12-26).
 *
 * VARFÖR: miniatyrer, delningsbilder och sparade spår tunnades förut ut genom
 * att behålla var n:te punkt. En sjöväg har sina punkter just där den svänger
 * runt en udde eller in i ett sund. Stryker man varannan sådan punkt går linjen
 * rakt över udden. UPPMÄTT 2026-12-26 mot rastret: alla 60 färdigräknade rutter
 * med fler än 80 punkter fick mer än 50 m land av uttunningen på ruttkortet, som
 * värst 12 km (Gustavsberg till Svartsö), fast rutten själv låg i vattnet.
 *
 * SÅ HÄR I STÄLLET: Douglas-Peucker. En punkt får bara strykas om den ligger
 * närmare än toleransen från linjen som blir kvar. Det ger ett löfte som går
 * att kontrollera: den förenklade linjen ligger aldrig längre än toleransen
 * från den ursprungliga, och tvärtom. Anroparen väljer toleransen efter vad som
 * ritas: en bråkdel av en bildpunkt i en bild, några meter i ett sparat spår.
 *
 * Behövs ett tak på antalet punkter höjs toleransen till det minsta värde som
 * ryms under taket. Då stryks de punkter som betyder minst för formen, aldrig
 * var n:te.
 *
 * Använd den här filen för all förenkling av rutter och spår. Testet
 * forenklaLinje.test.ts fäller bygget om någon tunnar ut en linje med
 * "i % steg === 0" igen.
 */

/** Avståndet från punkten (px, py) till sträckan (ax, ay)–(bx, by). */
function avstandTillStracka(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay
  const l2 = dx * dx + dy * dy
  if (l2 === 0) return Math.hypot(px - ax, py - ay)
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

/**
 * Hur mycket varje punkt betyder för formen: punkten finns kvar i förenklingen
 * för varje tolerans under dess vikt. Ändpunkterna väger oändligt.
 *
 * En punkt kan aldrig väga mer än den punkt som delade sträckan före den. Då
 * blir "alla punkter med vikt över t" exakt samma urval som Douglas-Peucker
 * med toleransen t, och ett tak på antalet går att lösa med en sortering.
 *
 * @param golv vikter upp till golvet räknas inte ut (de blir 0). En sträcka där
 *             ingen punkt ligger längre bort än golvet delas inte vidare, så
 *             arbetet blir detsamma som för vanlig Douglas-Peucker.
 */
export function formvikter(x: ArrayLike<number>, y: ArrayLike<number>, golv = 0): Float64Array {
  const n = Math.min(x.length, y.length)
  const vikt = new Float64Array(n)
  if (n === 0) return vikt
  vikt[0] = Infinity
  vikt[n - 1] = Infinity
  // Egen stack i stället för rekursion: ett spår kan ha tiotusentals punkter.
  const stack: number[] = [0, n - 1, Infinity]
  while (stack.length) {
    const tak = stack.pop()!, b = stack.pop()!, a = stack.pop()!
    if (b - a < 2) continue
    let storst = -1, vid = -1
    const ax = x[a]!, ay = y[a]!, bx = x[b]!, by = y[b]!
    for (let i = a + 1; i < b; i++) {
      const d = avstandTillStracka(x[i]!, y[i]!, ax, ay, bx, by)
      if (d > storst) { storst = d; vid = i }
    }
    // vid < 0: bara ogiltiga tal på sträckan. Då finns inget att väga.
    if (vid < 0) continue
    const v = Math.min(storst, tak)
    if (v <= golv) continue
    vikt[vid] = v
    stack.push(a, vid, v, vid, b, v)
  }
  return vikt
}

/**
 * Vilka punkter som blir kvar, som index i stigande ordning.
 *
 * @param tolerans linjen får flyttas högst så här långt, i samma enhet som x och y
 * @param max      högst så många punkter (minst 2). Utelämnat: inget tak.
 */
export function behallIndex(
  x: ArrayLike<number>, y: ArrayLike<number>, tolerans: number, max?: number,
): number[] {
  const n = Math.min(x.length, y.length)
  if (n <= 2) return Array.from({ length: n }, (_, i) => i)
  let grans = Number.isFinite(tolerans) ? Math.max(0, tolerans) : 0
  const vikt = formvikter(x, y, grans)
  if (max !== undefined) {
    const tak = Math.max(2, Math.floor(max))
    let kvar = 0
    for (let i = 0; i < n; i++) if (vikt[i]! > grans) kvar++
    if (kvar > tak) {
      // Den (tak - 2):a tyngsta inre punkten sätter gränsen: allt som väger
      // mer blir kvar, alltså högst tak - 2 inre punkter plus ändarna.
      const inre = Array.from(vikt.subarray(1, n - 1)).sort((p, q) => q - p)
      grans = Math.max(grans, inre[tak - 2] ?? 0)
    }
  }
  const ut: number[] = []
  for (let i = 0; i < n; i++) if (vikt[i]! > grans || i === 0 || i === n - 1) ut.push(i)
  return ut
}

const M_PER_GRAD = 111_320

/** Plan projektion i meter kring linjens egen mittlatitud. Räcker gott för sträckor upp till några tiotal mil. */
function tillMeter(lat: ArrayLike<number>, lng: ArrayLike<number>): { x: Float64Array; y: Float64Array } {
  const n = lat.length
  const x = new Float64Array(n), y = new Float64Array(n)
  let sum = 0
  for (let i = 0; i < n; i++) sum += lat[i]!
  const k = Math.cos(((n ? sum / n : 0) * Math.PI) / 180)
  for (let i = 0; i < n; i++) { x[i] = lng[i]! * k * M_PER_GRAD; y[i] = lat[i]! * M_PER_GRAD }
  return { x, y }
}

/** Förenklar punkter med lat och lng. Linjen flyttas högst toleransM meter. */
export function forenklaLatLng<T extends { lat: number; lng: number }>(pts: T[], toleransM: number, max?: number): T[] {
  if (pts.length <= 2) return pts
  const { x, y } = tillMeter(pts.map(p => p.lat), pts.map(p => p.lng))
  return behallIndex(x, y, toleransM, max).map(i => pts[i]!)
}

/** Förenklar en väg av [lat, lng]. Linjen flyttas högst toleransM meter. */
export function forenklaVag(vag: [number, number][], toleransM: number, max?: number): [number, number][] {
  if (vag.length <= 2) return vag
  const { x, y } = tillMeter(vag.map(p => p[0]), vag.map(p => p[1]))
  return behallIndex(x, y, toleransM, max).map(i => vag[i]!)
}

/** Vägens största utsträckning i meter, i nord–syd eller öst–väst. */
export function vagensUtstrackningM(vag: [number, number][]): number {
  if (vag.length < 2) return 0
  const { x, y } = tillMeter(vag.map(p => p[0]), vag.map(p => p[1]))
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (let i = 0; i < x.length; i++) {
    if (x[i]! < x0) x0 = x[i]!
    if (x[i]! > x1) x1 = x[i]!
    if (y[i]! < y0) y0 = y[i]!
    if (y[i]! > y1) y1 = y[i]!
  }
  return Math.max(x1 - x0, y1 - y0)
}

/**
 * En fjärdedels bildpunkt: så långt får linjen flyttas i en bild. Det syns inte
 * ens på en skärm med tre bildpunkter per enhet, och linjen ritas flera
 * enheter bred.
 */
export const BILDTOLERANS = 0.25

/**
 * SVG-bana ("M x y L x y …") genom punkter som redan står i bildens egna
 * koordinater. Linjen flyttas högst `tolerans` enheter, och banan får högst
 * `max` punkter.
 */
export function svgBana(x: ArrayLike<number>, y: ArrayLike<number>, max = 300, tolerans = BILDTOLERANS): string {
  const n = Math.min(x.length, y.length)
  if (n < 2) return ''
  return behallIndex(x, y, tolerans, max)
    .map((i, k) => `${k === 0 ? 'M' : 'L'} ${x[i]!.toFixed(1)} ${y[i]!.toFixed(1)}`)
    .join(' ')
}
