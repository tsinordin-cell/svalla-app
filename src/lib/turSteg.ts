/**
 * Stegen i en turs vägar: en väg per fast bro som stoppar någon båt
 * (2026-12-30). Används av src/lib/turLinje.ts.
 *
 * Egen modul utan data och utan vägsökning, så att ordningen mellan stegen
 * går att pröva för sig (turSteg.test.ts): vilka broar som ligger på en väg
 * och vilken väg en båt får skickas in som funktioner.
 */

/** Fler steg än så har ingen tur: varje steg är en ny bro på en ny väg. */
export const FLEST_STEG = 8

/**
 * Den lägsta båt som inte går under en fast bro med höjden, i meter: brons
 * höjd i hela decimeter, minus marginalen på 0,5 m, plus en decimeter. Samma
 * räkning som gaarUnder i batHojd.ts, och turSteg.test.ts håller dem lika.
 */
export const lagstaBatSomStoppas = (broHojdM: number): number => Math.max(0.1, (Math.floor(broHojdM * 10 + 1e-6) - 4) / 10)

/**
 * Stegen för en väg, i stigande ordning.
 *
 * Den lägsta fasta bron på den vanliga vägen ger första steget, med vägen
 * för en båt som precis inte går under den. Den vägen kan gå under en högre
 * bro, som ger nästa steg, och så vidare tills vägen inte går under någon
 * bro som stoppar en båt, eller ingen väg finns (vag är då null, och inga
 * fler steg följer: en högre båt har inte fler vägar att välja på).
 *
 *   fastaBroar  höjderna på de fasta broar en väg går under, de som kan
 *               stoppa en båt
 *   vagFor      vägen för en båt med höjden, eller null när ingen finns
 */
export function byggSteg<V>(vanlig: V, fastaBroar: (vag: V) => number[], vagFor: (batHojdM: number) => V | null): Array<{ over: number; vag: V | null }> {
  const steg: Array<{ over: number; vag: V | null }> = []
  let vag = vanlig
  while (steg.length < FLEST_STEG) {
    const hojder = fastaBroar(vag)
    if (hojder.length === 0) break
    const over = Math.min(...hojder)
    const forra = steg[steg.length - 1]
    if (forra && over <= forra.over) {
      // Vägen runt en bro får inte gå under en bro som är lika låg eller
      // lägre. Gör den det ändå finns ingen väg för de båtarna.
      forra.vag = null
      break
    }
    const ny = vagFor(lagstaBatSomStoppas(over))
    steg.push({ over, vag: ny })
    if (ny === null) break
    vag = ny
  }
  return steg
}
