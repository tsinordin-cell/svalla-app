/**
 * Sjöväg via valda stopp (2026-12-12, Max punkt 3, Tom valde "Direkt, lägg
 * till med plus").
 *
 * Ruttsidan ritar först den direkta sjövägen start → mål. När användaren
 * lägger till stopp räknas vägen om sträcka för sträcka: start → stopp 1 →
 * stopp 2 → … → mål. Varje sträcka räknas med samma funktion som den direkta
 * rutten (findSeaPathWithQuality) och kontrolleras mot landmasken innan den
 * används.
 *
 * Två fall när en sträcka inte går att räkna:
 *  - De två punkterna ligger nära varandra (under SAMMA_HAMN_KM). Uppmätt
 *    2026-12-12 på de 20 senaste rutterna med stopp: 8 av 9 misslyckade
 *    sträckor var två platser i samma hamn, t.ex. Rökeriet och bryggeriet på
 *    Fjäderholmarna. Båten flyttar sig inte, man går. Sträckan hoppas över.
 *  - Annars: hela beräkningen misslyckas och svaret säger vilket stopp som
 *    inte gick att nå. Ingen rak linje ritas, hellre ingen väg än en över land.
 *
 * Krogar som ligger en bit upp på land: rutten slutar vid närmaste vatten
 * (uppmätt: 90 % inom 0,5 km, som mest 2,0 km). Kartnålen står kvar vid
 * platsen.
 */

export type Punkt = [number, number]
export type ViaKvalitet = 'precomputed' | 'grid' | 'waypoint'
export type Sjovag = { path: Punkt[] | null; quality: ViaKvalitet | 'unavailable' }

export type ViaResultat =
  /** hoppade: index i punktlistan för stopp i samma hamn som föregående punkt. */
  | { ok: true; path: Punkt[]; quality: ViaKvalitet; hoppade: number[] }
  /** ejNadd: index i punktlistan för punkten som inte gick att nå på vattnet. */
  | { ok: false; ejNadd: number }

/** Under det här avståndet räknas två punkter som samma hamn. */
export const SAMMA_HAMN_KM = 1.5
/** Högst så många stopp i en rutt. */
export const MAX_STOPP = 8

const RANG: Record<ViaKvalitet, number> = { precomputed: 0, grid: 1, waypoint: 2 }

export function haversineKm(a: Punkt, b: Punkt): number {
  const R = 6371, rad = Math.PI / 180
  const dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

/**
 * @param punkter start, stoppen i turordning, mål
 * @param berakna räknar en sträcka (findSeaPathWithQuality i produktion)
 * @param overLand sant när en väg korsar land (validatePathLand i produktion)
 */
export function beraknaViaRutt(
  punkter: Punkt[],
  berakna: (a: Punkt, b: Punkt) => Sjovag,
  overLand: (path: Punkt[]) => boolean,
): ViaResultat {
  const path: Punkt[] = []
  const hoppade: number[] = []
  let samlad: ViaKvalitet = 'precomputed'

  // fran är punkten båten senast nådde. En punkt som hoppas över (samma hamn)
  // blir aldrig ny utgångspunkt, så nästa sträcka räknas från samma ställe och
  // inget rakt hopp över land uppstår i skarven.
  let fran = 0
  for (let i = 1; i < punkter.length; i++) {
    const a = punkter[fran]!, b = punkter[i]!
    const r = berakna(a, b)
    const giltig = !!r.path && r.path.length > 1 && r.quality !== 'unavailable' && !overLand(r.path)
    if (!giltig) {
      if (haversineKm(a, b) < SAMMA_HAMN_KM) { hoppade.push(i); continue }
      return { ok: false, ejNadd: i }
    }
    const q = r.quality as ViaKvalitet
    if (RANG[q] > RANG[samlad]) samlad = q
    const del = r.path!
    // Skarven: hoppa över första punkten om den är samma som förra sträckans sista.
    const forra = path[path.length - 1]
    const forsta = del[0]!
    const borjan = forra && forra[0] === forsta[0] && forra[1] === forsta[1] ? 1 : 0
    for (let k = borjan; k < del.length; k++) path.push(del[k]!)
    fran = i
  }

  if (path.length < 2) return { ok: false, ejNadd: punkter.length - 1 }
  return { ok: true, path, quality: samlad, hoppade }
}
