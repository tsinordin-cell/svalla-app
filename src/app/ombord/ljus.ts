/**
 * Kartan i samma ljus som ute (Max 2026-12-30). Solens höjd räknas ut här i telefonen, ur klockan och platsen.
 * Ingen väderdata och inget nät. Samma astronomi som src/lib/solTider.ts, men för ett ögonblick i stället för en dag.
 */
export type Ljus = 'dag' | 'solnedgang' | 'kvall'

const RAD = Math.PI / 180

/** Solens höjd över horisonten och väderstreck, i grader. */
export function sol(nu: Date, lat: number, lng: number): { hojd: number; riktning: number } {
  const d = nu.getTime() / 86_400_000 + 2440587.5 - 2451545
  const M = (357.5291 + 0.98560028 * d) * RAD
  const l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(M) + 0.02 * Math.sin(2 * M)) * RAD
  const e = 23.4397 * RAD
  const dekl = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l))
  const h = (280.46062 + 360.98564737 * d + lng) * RAD - ra, f = lat * RAD
  const hojd = Math.asin(Math.sin(f) * Math.sin(dekl) + Math.cos(f) * Math.cos(dekl) * Math.cos(h))
  const riktning = Math.atan2(-Math.sin(h), Math.tan(dekl) * Math.cos(f) - Math.sin(f) * Math.cos(h))
  return { hojd: hojd / RAD, riktning: (riktning / RAD + 360) % 360 }
}

/** Solnedgång räknas från att solen står lågt tills det har skymt. Samma ljus på morgonen. */
export function ljusUte(nu: Date, lat: number, lng: number): Ljus {
  const { hojd } = sol(nu, lat, lng)
  return hojd > 3 ? 'dag' : hojd > -5 ? 'solnedgang' : 'kvall'
}

/** Med ?ljus=dag, solnedgang eller kvall i länken går det att titta på lägena när som helst. */
export function valtLjus(sok: string): Ljus | null {
  const v = new URLSearchParams(sok).get('ljus')
  return v === 'dag' || v === 'solnedgang' || v === 'kvall' ? v : null
}
