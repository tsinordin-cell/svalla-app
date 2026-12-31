import type { Riktning, Tur } from './data'
import type { Linje } from './linjetyp'
import { kmVid, minutVid, turMin } from './linje'

/**
 * Provturens färdplan. Historierna går i sin egen takt och tystnaden är bara några sekunder. Farten räknas ut
 * i förväg för varje sträcka, så att båten glider hela tiden och är framme vid nästa plats precis när han börjar.
 */
export type Takt = {
  /** Sekunder in på provturen när varje historia börjar, i planens ordning. */
  start: Array<[id: string, sek: number]>
  slut: number
  km: (sek: number) => number
  /** Minuter på den riktiga turen. Räknas ur var båten är, så att klockan och kartan alltid säger samma sak. */
  minut: (sek: number) => number
}

/** Så lång är tystnaden mellan två historier, i sekunder. Längre när det är långt att åka. */
const TYST: [minst: number, mest: number] = [3, 8]
/** Strax före svaret ska man hinna läsa fyra val och gissa. */
const TYST_SVAR = 14
/** Lagom fart på kartan, i kilometer per sekund. */
const LAGOM = 0.075

export function byggTakt(l: Linje, tur: Tur, riktning: Riktning, langd: (id: string) => number, plan: Array<[string, number]> = l.plan[riktning][tur]!): Takt {
  const slutMin = turMin(tur, riktning, l)
  const x = [0], y = [kmVid(0, tur, riktning, l)], start: Takt['start'] = []
  plan.forEach(([id], i) => {
    const w = x.at(-1)!, sek = langd(id), nasta = plan[i + 1]
    start.push([id, w])
    const till = kmVid(nasta ? nasta[1] : slutMin, tur, riktning, l)
    const tyst = nasta?.[0] === l.svar.id ? TYST_SVAR : Math.min(TYST[1], Math.max(TYST[0], Math.abs(till - y.at(-1)!) / LAGOM - sek))
    x.push(w + sek + tyst)
    y.push(till)
  })
  const lut = lutningar(x, y)
  const km = (sek: number) => {
    const s = Math.min(x.at(-1)!, Math.max(0, sek))
    let i = 0
    while (i < x.length - 2 && s > x[i + 1]!) i++
    const h = x[i + 1]! - x[i]!, t = (s - x[i]!) / h, u = 1 - t
    return y[i]! * (1 + 2 * t) * u * u + h * lut[i]! * t * u * u + y[i + 1]! * t * t * (3 - 2 * t) - h * lut[i + 1]! * t * t * u
  }
  return { start, slut: x.at(-1)!, km, minut: sek => minutVid(km(sek), tur, riktning, l) }
}

/** Lutningen i varje punkt, så att farten ändras mjukt och båten aldrig backar (Fritsch och Carlson). */
function lutningar(x: number[], y: number[]): number[] {
  const h = x.slice(1).map((v, i) => v - x[i]!), d = h.map((v, i) => (y[i + 1]! - y[i]!) / v)
  return x.map((_, i) => {
    if (i === 0 || i === x.length - 1) return 0
    const a = d[i - 1]!, b = d[i]!
    if (a * b <= 0) return 0
    const p = 2 * h[i]! + h[i - 1]!, q = h[i]! + 2 * h[i - 1]!
    return (p + q) / (p / a + q / b)
  })
}
