/**
 * solTider.ts — soluppgång och solnedgång för en plats och ett datum.
 *
 * Solekvationen (samma som NOAA:s förenklade modell): solens deklination och
 * tidsekvationen räknas ur dagnumret, och -0,833° tar med ljusbrytningen och
 * solskivans radie. Felet är någon minut på våra breddgrader, vilket räcker för
 * att säga "avgå senast". Ingen extern källa: det är astronomi, inte en uppgift
 * som kan bli inaktuell. Lagt till 2026-12-10 (ruttsidan, Tom valde punkt 9).
 */

const RAD = Math.PI / 180
const J2000 = 2451545

export type SolTider = { upp: Date; ner: Date }

/** Datum i svensk tid som { y, m (1–12), d }. */
export function svensktDatum(nu: Date): { y: number; m: number; d: number } {
  const delar = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(nu)
  const v = (t: string) => Number(delar.find(p => p.type === t)?.value)
  return { y: v('year'), m: v('month'), d: v('day') }
}

/**
 * Sol upp och ner för kalenderdagen y-m-d på platsen. null när solen inte går
 * upp eller ner den dagen (polarnatt eller midnattssol).
 */
export function solTider(y: number, m: number, d: number, lat: number, lng: number): SolTider | null {
  const jdMiddag = Date.UTC(y, m - 1, d, 12) / 86400000 + 2440587.5
  const n = Math.round(jdMiddag - J2000 + 0.0008)
  const jStjarna = n - lng / 360
  const M = (357.5291 + 0.98560028 * jStjarna) % 360
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD)
  const lambda = (M + C + 180 + 102.9372) % 360
  const jTransit = J2000 + jStjarna + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * lambda * RAD)
  const sinDekl = Math.sin(lambda * RAD) * Math.sin(23.4397 * RAD)
  const cosDekl = Math.cos(Math.asin(sinDekl))
  const cosOmega = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * sinDekl) / (Math.cos(lat * RAD) * cosDekl)
  if (cosOmega > 1 || cosOmega < -1) return null
  const omega = Math.acos(cosOmega) / RAD
  const tillDatum = (j: number) => new Date((j - 2440587.5) * 86400000)
  return { upp: tillDatum(jTransit - omega / 360), ner: tillDatum(jTransit + omega / 360) }
}

/** "14:48" i svensk tid. */
export function klockslag(t: Date): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit',
  }).format(t)
}
