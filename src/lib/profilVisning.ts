/** Ren logik för den egna profilen. Prövas i profilVisning.test.ts. */
import { ACHIEVEMENTS, markenAttVisa, type Achievement, type TripForAch } from './achievements'

/** "Sandhamn, Stockholms län, Sverige" → "Sandhamn". Andra namn lämnas som de är. */
export function kortPlats(namn: string | null | undefined): string {
  return (namn ?? '').replace(/(, [^,]+ län)?, Sverige$/, '').trim()
}

/** Turens sträcka och tid, bara det som är mätt. Många turer loggas i efterhand och har 0 NM. */
export function turFakta(t: { distance?: number | null; duration?: number | null }): string[] {
  const ut: string[] = []
  if ((t.distance ?? 0) >= 0.1) ut.push(`${t.distance!.toFixed(1).replace('.', ',')} NM`)
  const min = Math.round(t.duration ?? 0)
  if (min > 0) ut.push(min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`)
  return ut
}

type Underlag = { trips: TripForAch[]; dist: number; streak: number }
const antalTurer = (u: Underlag) => u.trips.length
const antalPlatser = (u: Underlag) => new Set(u.trips.map(t => t.location_name).filter(Boolean)).size
const antalMagiska = (u: Underlag) => u.trips.filter(t => t.pinnar_rating === 3).length

/** Märken som går att räkna sig fram till. Samma gränser som i ACHIEVEMENTS (prövas i testet). */
const RAKNAS: Record<string, { mal: number; enhet: string; varde: (u: Underlag) => number }> = {
  first: { mal: 1, enhet: 'tur', varde: antalTurer },
  five: { mal: 5, enhet: 'turer', varde: antalTurer },
  ten: { mal: 10, enhet: 'turer', varde: antalTurer },
  twenty: { mal: 20, enhet: 'turer', varde: antalTurer },
  fifty_trips: { mal: 50, enhet: 'turer', varde: antalTurer },
  dist50: { mal: 50, enhet: 'NM', varde: u => u.dist },
  dist100: { mal: 100, enhet: 'NM', varde: u => u.dist },
  dist250: { mal: 250, enhet: 'NM', varde: u => u.dist },
  dist500: { mal: 500, enhet: 'NM', varde: u => u.dist },
  explorer: { mal: 5, enhet: 'platser', varde: antalPlatser },
  locs10: { mal: 10, enhet: 'platser', varde: antalPlatser },
  locs25: { mal: 25, enhet: 'platser', varde: antalPlatser },
  magic3: { mal: 3, enhet: 'turer', varde: antalMagiska },
  boats: { mal: 3, enhet: 'båttyper', varde: u => new Set(u.trips.map(t => t.boat_type).filter(Boolean)).size },
  streak3: { mal: 3, enhet: 'veckor', varde: u => u.streak },
  streak8: { mal: 8, enhet: 'veckor', varde: u => u.streak },
}

export interface NastaMarke { marke: Achievement; andel: number; text: string }

/** Det märke man är närmast, mätt i andel av vägen dit. Lika nära: det som står först i listan. */
export function narmasteMarke(trips: TripForAch[], streak: number, nu = new Date()): NastaMarke | null {
  const dist = trips.reduce((s, t) => s + (t.distance ?? 0), 0)
  const upplasta = ACHIEVEMENTS.filter(a => a.check(trips, dist, streak)).map(a => a.id)
  let bast: NastaMarke | null = null
  for (const marke of markenAttVisa(upplasta, nu)) {
    const r = RAKNAS[marke.id]
    if (!r || upplasta.includes(marke.id)) continue
    const varde = r.varde({ trips, dist, streak })
    const andel = Math.min(1, varde / r.mal)
    // Avrundas nedåt: 49,8 NM ska inte läsas som "50 av 50".
    if (!bast || andel > bast.andel) bast = { marke, andel, text: `${Math.floor(varde)} av ${r.mal} ${r.enhet}` }
  }
  return bast
}

export const RAKNADE_MARKEN = Object.keys(RAKNAS)
