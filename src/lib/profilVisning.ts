/** Ren logik för den egna profilen. Prövas i profilVisning.test.ts. */
import { antalPlatser as raknaPlatser } from './platsnamn'
import { ACHIEVEMENTS, markenAttVisa, type Achievement, type TripForAch } from './achievements'

/** Turens sträcka och tid, bara det som är mätt. Många turer loggas i efterhand och har 0 NM. */
export function turFakta(t: { distance?: number | null; duration?: number | null }): string[] {
  const ut: string[] = []
  if ((t.distance ?? 0) >= 0.1) ut.push(`${t.distance!.toFixed(1).replace('.', ',')} NM`)
  const min = Math.round(t.duration ?? 0)
  if (min > 0) ut.push(min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`)
  return ut
}

const SVENSK_TID = 'Europe/Stockholm'
const MANADER = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']
const MANADER_LANGA = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']
type Dag = { started_at?: string | null; created_at: string }

/** Dagar med minst en tur. Två turer samma dag är en dag på sjön. */
export const antalDagar = (trips: Dag[]): number => new Set(trips.map(t => svenskDag(t).join('-'))).size

/** Så många turer syns från början: en på kartan och åtta i sidled. */
export const FORSTA_TURER = 9

/** Turens dag i Sverige: [år, månad 1 till 12, dag]. */
function svenskDag(t: Dag): [number, number, number] {
  const delar = new Intl.DateTimeFormat('en-CA', { timeZone: SVENSK_TID, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t.started_at ?? t.created_at)).split('-').map(Number)
  return [delar[0]!, delar[1]!, delar[2]!]
}

/** "3 juli 2026" eller "3 jul 2026". Egna månadsnamn, så att servern och webbläsaren skriver likadant. */
export function turDatum(t: Dag, lang = false): string {
  const [ar, manad, dag] = svenskDag(t)
  return `${dag} ${(lang ? MANADER_LANGA : MANADER)[manad - 1]} ${ar}`
}

const tid = (t: Dag) => Date.parse(t.started_at ?? t.created_at)
/** Turerna efter när de gjordes, inte när de lades in: en importerad gammal tur hamnar på sin plats. */
export const senasteForst = <T extends Dag>(trips: T[]): T[] => [...trips].sort((a, b) => tid(b) - tid(a))

/** Turerna månad för månad: "Oktober 2026". Behåller ordningen. */
export function perManad<T extends Dag>(trips: T[]): { namn: string; turer: { tur: T; dag: number }[] }[] {
  const ut = new Map<string, { tur: T; dag: number }[]>()
  for (const tur of trips) {
    const [ar, m, dag] = svenskDag(tur)
    const manad = MANADER_LANGA[m - 1]!, namn = `${manad[0]!.toUpperCase()}${manad.slice(1)} ${ar}`
    ut.set(namn, [...(ut.get(namn) ?? []), { tur, dag }])
  }
  return [...ut].map(([namn, turer]) => ({ namn, turer }))
}

export function arstid(t: Dag): 'vinter' | 'var' | 'sommar' | 'host' {
  const m = svenskDag(t)[1]
  return m === 12 || m <= 2 ? 'vinter' : m <= 5 ? 'var' : m <= 8 ? 'sommar' : 'host'
}

/** Sex månader i följd fram till den senaste turens månad, även de utan turer. */
export function senasteManader(trips: Dag[], antal = 6): { nyckel: string; namn: string; antal: number }[] {
  if (trips.length === 0) return []
  const nr = trips.map(t => { const [ar, m] = svenskDag(t); return ar * 12 + m - 1 })
  const sist = Math.max(...nr)
  return Array.from({ length: antal }, (_, i) => {
    const n = sist - antal + 1 + i
    return { nyckel: `${Math.floor(n / 12)}-${(n % 12) + 1}`, namn: MANADER[n % 12]!, antal: nr.filter(x => x === n).length }
  })
}

/** "🇸🇪 Sverige" sparas med flagga i databasen. Den visas utan (inga emojis, CLAUDE.md p32). */
export const nationalitet = (varde: string): string => varde.replace(/^[^\p{L}]+/u, '')

/** Upplåsta märken, det senaste först. Ordningen räknas fram ur turerna: vilken tur som låste upp vad. */
export function upplastaSenastForst(trips: TripForAch[], streak: number): Achievement[] {
  const iOrdning = [...trips].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const kvar = new Set(ACHIEVEMENTS)
  const ut: Achievement[] = []
  let dist = 0
  iOrdning.forEach((t, i) => {
    dist += t.distance ?? 0
    const hittills = iOrdning.slice(0, i + 1)
    for (const a of kvar) if (a.check(hittills, dist, 0)) { ut.push(a); kvar.delete(a) }
  })
  // Veckor i rad räknas fram till i dag, så de är alltid färska.
  for (const a of kvar) if (a.check(iOrdning, dist, streak)) ut.push(a)
  return ut.reverse()
}

/** GPS-spåret är stort. Det skickas bara med för turer som syns först och saknar bild. */
export const medLagomSpar = <T extends { image: string | null; route_points: unknown }>(trips: T[]): T[] =>
  trips.map((t, i) => (i < FORSTA_TURER && !t.image ? t : { ...t, route_points: null }))

type Underlag = { trips: TripForAch[]; dist: number; streak: number }
const antalTurer = (u: Underlag) => u.trips.length
const antalPlatser = (u: Underlag) => raknaPlatser(u.trips)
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
