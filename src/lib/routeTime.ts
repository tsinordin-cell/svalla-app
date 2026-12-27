/**
 * routeTime.ts — uppskatta tid för en rutt baserat på distans och båttyp.
 *
 * Realistiska genomsnitt för Svenskt skärgårdsbåtfolk:
 * - Segelbåt 30 fot: 5–6 knop kryss, 6–8 knop slör. Vi räknar 5.5 knop snitt.
 * - Motorbåt mellanstor: 18–25 knop marschfart i skyddat vatten. Vi räknar 18 knop.
 * - Kajak/SUP: 3–4 knop. Vi räknar 3.5 knop.
 *
 * 1 knop = 1.852 km/h.
 *
 * RESTIDEN ÄR REN GÅNGTID (2026-12-27). Förut låg 15 % påslag dolt i siffran:
 * Saltsjöqvarn till Kapellskär, 74 km, visades som "8 h 21 min" under
 * etiketten "~5,5 kn", men 74 km i 5,5 knop tar 7 h 16 min. Den som räknade
 * efter fick inte ihop det, och den som inte gjorde det visste inte att en
 * timme var marginal. Nu är estimateTravelTime sträckan delad med farten, och
 * påslaget finns kvar där det gör nytta: i "Avgå senast"
 * (restidMedMarginal), där det också skrivs ut som en egen rad.
 */

export type BoatProfile = 'segel' | 'motor' | 'kajak'

const SPEED_KNOTS: Record<BoatProfile, number> = {
  segel: 5.5,
  motor: 18,
  kajak: 3.5,
}

const KM_PER_KNOT = 1.852
/**
 * Påslaget på gångtiden när senaste avgång räknas ut: väder, trafik och
 * paus. UPPSKATTNING, samma 15 % som låg dolt i restiden fram till 2026-12-27.
 */
export const MARGINAL = 0.15

export type TimeEstimate = {
  /** Hela timmar (avrundat) */
  hours: number
  /** Hela minuter, 0–59 */
  minutes: number
  /** Mänskligt format: "5 h 20 min" eller "45 min" */
  label: string
}

function tid(totalMinutes: number): TimeEstimate {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  const label = hours === 0
    ? `${minutes} min`
    : minutes === 0
      ? `${hours} h`
      : `${hours} h ${minutes} min`

  return { hours, minutes, label }
}

const gangMinuter = (distanceKm: number, profile: BoatProfile): number =>
  (distanceKm / (SPEED_KNOTS[profile] * KM_PER_KNOT)) * 60

/** Ren gångtid: sträckan delad med farten, utan påslag. */
export function estimateTravelTime(distanceKm: number, profile: BoatProfile): TimeEstimate {
  return tid(Math.round(gangMinuter(distanceKm, profile)))
}

/** Gångtiden med MARGINAL på. Används för "Avgå senast", inte för restiden. */
export function restidMedMarginal(distanceKm: number, profile: BoatProfile): TimeEstimate {
  return tid(Math.round(gangMinuter(distanceKm, profile) * (1 + MARGINAL)))
}

/** Hur mycket marginalen är för just den här sträckan, som "1 h 5 min". */
export function marginalFor(distanceKm: number, profile: BoatProfile): TimeEstimate {
  const med = restidMedMarginal(distanceKm, profile), utan = estimateTravelTime(distanceKm, profile)
  return tid(med.hours * 60 + med.minutes - (utan.hours * 60 + utan.minutes))
}

export type RouteEstimates = {
  segelbat: string
  motorbat: string
  kajak: string
}

/** Genvägs-funktion som ger samma rutt i tre profiler. */
export function estimateAllProfiles(distanceKm: number): RouteEstimates {
  return {
    segelbat: estimateTravelTime(distanceKm, 'segel').label,
    motorbat: estimateTravelTime(distanceKm, 'motor').label,
    kajak: estimateTravelTime(distanceKm, 'kajak').label,
  }
}
