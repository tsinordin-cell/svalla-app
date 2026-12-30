/**
 * Var figurerna på kartan ska stå (Max 2026-12-30). Foten står alltid kvar på sin ö. Krockar huvudena
 * blir de mindre, och räcker inte det flyttas bara huvudet. Då går ett streck ner till ön.
 */
export type Huvud = { x: number; y: number; storlek: number; fast?: boolean }

const LUFT = 4

/** Hur långt varje huvud behöver flytta sig, i pixlar, för att inget ska ligga på ett annat. */
export function sarade(huvuden: Huvud[]): Array<{ dx: number; dy: number }> {
  const p = huvuden.map(h => ({ x: h.x, y: h.y }))
  for (let varv = 0; varv < 60; varv++) {
    let ror = false
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
      const a = huvuden[i]!, b = huvuden[j]!
      if (a.fast && b.fast) continue
      const behov = (a.storlek + b.storlek) / 2 + LUFT
      let x = p[j]!.x - p[i]!.x, y = p[j]!.y - p[i]!.y, d = Math.hypot(x, y)
      if (d >= behov - 0.1) continue
      if (d < 0.5) { x = 1; y = 0; d = 1 }
      const knuff = (behov - Math.hypot(p[j]!.x - p[i]!.x, p[j]!.y - p[i]!.y)) / d
      const del = a.fast ? 0 : b.fast ? 1 : 0.5
      p[i]!.x -= x * knuff * del; p[i]!.y -= y * knuff * del
      p[j]!.x += x * knuff * (1 - del); p[j]!.y += y * knuff * (1 - del)
      ror = true
    }
    if (!ror) break
  }
  return p.map((q, i) => ({ dx: q.x - huvuden[i]!.x, dy: q.y - huvuden[i]!.y }))
}

/** Krockar något av huvudena om de har sin vanliga storlek? */
export const krockar = (huvuden: Huvud[], marginal = 0): boolean =>
  huvuden.some((a, i) => huvuden.some((b, j) => j > i && Math.hypot(a.x - b.x, a.y - b.y) < (a.storlek + b.storlek) / 2 + LUFT + marginal))

/** Strecket från foten till ett huvud som har flyttats: längd mot den vanliga stången, och lutning i grader. */
export function stangTill(stang: number, dx: number, dy: number): { langd: number; grader: number } {
  const upp = stang - dy
  return { langd: Math.hypot(dx, upp) / stang, grader: (Math.atan2(dx, upp) * 180) / Math.PI }
}
