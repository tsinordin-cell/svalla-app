/**
 * Båtens höjd över vattnet, och frågan om den går under en bro.
 *
 * VARFÖR (2026-12-30): planeraren visade brons segelfria höjd men valde väg
 * utan att bry sig om båten. MÄTT samma dag: 245 färdigräknade rutter gick
 * under bron mellan Rindö och Skarpö (3,5 m), 42 under Lidingöbroarna (4,3 m),
 * 28 under Drottningholmsbron (1,3 m) och 18 under Lullehovsbron (1,6 m), och
 * alla ritades likadant för en segelbåt som för en kajak.
 *
 * Egen modul utan data, så att ruttsidan kan använda den i webbläsaren.
 *
 * Höjderna nedan är UPPSKATTNINGAR, inte lästa tal. De är ett förval som
 * användaren ändrar till sin egen båt, och ruttsidan skriver ut vilken höjd
 * rutten är räknad för:
 *   - segel 14 m: masttoppen på en segelbåt kring 30 fot,
 *   - motor 3 m: en motorbåt med targabåge eller kapell,
 *   - kajak 0,8 m: en sittande paddlare.
 */
import type { BoatProfile } from './routeTime'

/** Höjden vi räknar med tills användaren har ställt in sin egen. UPPSKATTNING, se filhuvudet. */
export const FORVALD_HOJD_M: Record<BoatProfile, number> = { segel: 14, motor: 3, kajak: 0.8 }

/** Vilka höjder som går att välja per båttyp, i meter. */
export const HOJDSTEG: Record<BoatProfile, { min: number; max: number; steg: number }> = {
  segel: { min: 6, max: 28, steg: 0.5 },
  motor: { min: 1, max: 12, steg: 0.5 },
  kajak: { min: 0.5, max: 2, steg: 0.1 },
}

/**
 * Luften vi kräver mellan båtens högsta punkt och bron. Vårt eget val, inte
 * en läst uppgift: sjökortets höjd gäller vid ett visst vattenstånd, och det
 * verkliga vattenståndet varierar. Ruttsidan skriver ut marginalen.
 */
export const HOJDMARGINAL_M = 0.5

// Räknat i hela decimeter: 0,8 + 0,5 ska vara precis 1,3.
const dm = (m: number): number => Math.round(m * 10)

/** Lägsta segelfria höjd som båten går under med marginalen inräknad, i meter. */
export const kravdHojdM = (batHojdM: number): number => (dm(batHojdM) + dm(HOJDMARGINAL_M)) / 10

/** Går båten under en fast bro med den segelfria höjden, med marginalen kvar? */
export function gaarUnder(broHojdM: number, batHojdM: number): boolean {
  // Brons höjd avrundas nedåt: 4,25 m räknas som 4,2, aldrig som 4,3.
  return Math.floor(broHojdM * 10 + 1e-6) >= dm(batHojdM) + dm(HOJDMARGINAL_M)
}

/** Det som behövs av en rad om en bro eller passage (PassageRad i passageText.ts). */
type Brorad = { segelfriHojdM: number | null; oppningsbarBro?: unknown }

/**
 * Raderna med en fast bro som är för låg för båten. En bro som öppnas räknas
 * aldrig hit, och inte heller en bro vars höjd vi inte känner: den har sin
 * egen varning på raden.
 */
export function forLagaBroar<T extends Brorad>(rader: T[], batHojdM: number): T[] {
  return rader.filter(r => r.segelfriHojdM != null && !r.oppningsbarBro && !gaarUnder(r.segelfriHojdM, batHojdM))
}

/**
 * Vilket steg i en rutts höjdvarianter som gäller för båten: det sista vars
 * bro (höjden `over`) båten inte går under. -1 betyder ruttens vanliga väg.
 * Stegen ska ligga i stigande ordning, så som src/lib/hojdvarianter.ts ger dem.
 */
export function valjHojdsteg(steg: Array<{ over: number }>, batHojdM: number): number {
  let val = -1
  steg.forEach((s, i) => { if (!gaarUnder(s.over, batHojdM)) val = i })
  return val
}

/**
 * Vägen ruttsidan visar för båten: stegets väg om det har en, annars ruttens
 * vanliga väg (visas är null). ingenVag säger att ett steg gäller för båten
 * men saknar väg: vi har letat efter en väg båten går under och inte hittat
 * någon.
 */
export function valjVag<S extends { over: number; path: unknown[] | null }>(steg: S[], batHojdM: number): { visas: S | null; ingenVag: boolean } {
  const s = steg[valjHojdsteg(steg, batHojdM)]
  const visas = s && s.path && s.path.length > 1 ? s : null
  return { visas, ingenVag: s !== undefined && !visas }
}

/** Håller höjden inom det som går att välja, på närmaste steg. */
export function giltigHojd(profil: BoatProfile, m: unknown): number | null {
  if (typeof m !== 'number' || !Number.isFinite(m)) return null
  const { min, max, steg } = HOJDSTEG[profil]
  const v = Math.round(m / steg) * steg
  return Math.min(max, Math.max(min, Math.round(v * 10) / 10))
}
