/**
 * Var två linjer går olika väg (2026-12-30).
 *
 * Tursidan byter linje när besökaren byter båt (src/app/rutter/[id]/
 * TurKarta.tsx). På en karta över hela turen är skillnaden några bildpunkter,
 * så kartan flyttar sig till rutan där linjerna skiljer sig åt
 * (src/components/RouteMap.tsx).
 *
 * Egen modul utan data, så att kartan kan använda den i webbläsaren.
 */

type Punkt = [number, number]

/** Avståndet i meter från en punkt till närmaste ställe på en linje. Räknat plant: det räcker över några mil. */
function meterTillLinje(p: Punkt, linje: Punkt[]): number {
  const k = Math.cos((p[0] * Math.PI) / 180) * 111_320
  const x = (q: Punkt): number => (q[1] - p[1]) * k, y = (q: Punkt): number => (q[0] - p[0]) * 111_320
  let minst = Infinity
  for (let i = 0; i + 1 < linje.length; i++) {
    const ax = x(linje[i]!), ay = y(linje[i]!), bx = x(linje[i + 1]!), by = y(linje[i + 1]!)
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2))
    minst = Math.min(minst, Math.hypot(ax + t * dx, ay + t * dy))
  }
  return minst
}

/** Så långt från den andra linjen ska en punkt ligga för att räknas som en annan väg, i meter. */
const ANNAN_VAG_M = 100

/**
 * Rutan kring det som skiljer två linjer åt, som [[sydväst], [nordost]]:
 * punkterna på den ena som ligger mer än 100 m från den andra. null när
 * linjerna går samma väg.
 */
export function skillnadsruta(a: Punkt[], b: Punkt[]): [Punkt, Punkt] | null {
  if (a === b || a.length < 2 || b.length < 2) return null
  const egna = [...a.filter(p => meterTillLinje(p, b) > ANNAN_VAG_M), ...b.filter(p => meterTillLinje(p, a) > ANNAN_VAG_M)]
  if (egna.length === 0) return null
  const lat = egna.map(p => p[0]), lng = egna.map(p => p[1])
  return [[Math.min(...lat), Math.min(...lng)], [Math.max(...lat), Math.max(...lng)]]
}
