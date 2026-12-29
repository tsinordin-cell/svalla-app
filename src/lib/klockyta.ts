/**
 * Färgerna bakom telefonens klocka (Statusrad.tsx). Räknar ut hur ljus en yta är ur
 * webbläsarens uträknade stil. Ren kod utan DOM, så att den går att testa.
 */

type Farg = { r: number; g: number; b: number; a: number }

/** rgb(), rgba() och color(srgb …), som är de former webbläsarna svarar med. Allt annat hoppas över. */
export function lasFarger(css: string): Farg[] {
  const ut: Farg[] = []
  for (const m of css.matchAll(/(rgba?|color)\(\s*(srgb\s+)?([^()]+)\)/g)) {
    if (m[1] === 'color' && !m[2]) continue
    const t = m[3]!.split(/[\s,/]+/).filter(Boolean).map(v => (v.endsWith('%') ? parseFloat(v) / 100 : parseFloat(v)))
    if (t.length < 3 || t.some(Number.isNaN)) continue
    const k = m[1] === 'color' ? 255 : 1
    ut.push({ r: t[0]! * k, g: t[1]! * k, b: t[2]! * k, a: t[3] ?? 1 })
  }
  return ut
}

/**
 * Hur ljus ytan är, 0 till 1, eller null om man ser igenom den. En toning räknas som snittet av
 * sina färger. En bild (url) säger inget om ljusheten: då gäller färgen under den.
 */
export function ljushet(bakgrundsfarg: string, bakgrundsbild = 'none'): number | null {
  const lager = [bakgrundsbild.includes('gradient(') ? lasFarger(bakgrundsbild) : [], lasFarger(bakgrundsfarg)]
  for (const farger of lager) {
    // Halvt genomskinligt eller mer räknas inte som en yta.
    if (!farger.length || farger.some(f => f.a < 0.6)) continue
    return farger.reduce((s, f) => s + (0.2126 * f.r + 0.7152 * f.g + 0.0722 * f.b) / 255, 0) / farger.length
  }
  return null
}

/** Under den här ljusheten ska klockan vara vit. Svallas ljusa ytor ligger över 0,85, havet under 0,35. */
export const MORK_GRANS = 0.5
