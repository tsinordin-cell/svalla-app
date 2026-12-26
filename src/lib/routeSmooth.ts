/**
 * Route smoothing and anomaly removal for GPS tracks.
 *
 * Pipeline for saved route_points:
 *  0. filterByAccuracy     — drop points with poor GPS fix (accuracy > threshold)
 *  1. removeSpeedOutliers  — drop points implying impossible vessel speed
 *  2. forenklaLatLng       — förenkla med behållen form: spåret flyttas högst
 *                            SPARTOLERANS_M meter, och taket på antalet punkter
 *                            nås genom att stryka de punkter som betyder minst
 *                            (lib/forenklaLinje.ts). Aldrig var n:te punkt.
 *
 * Used in /spara/page.tsx before persisting route_points to the DB.
 * Used in RouteMapSVG for display-time segment break detection.
 */
import { SPEED_CEILING_KNOTS } from './tracking'
import { behallIndex, forenklaLatLng } from './forenklaLinje'

// ── Haversine distance in nautical miles ──────────────────────────────────────
function distNM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R    = 3440.065
  const dLat = (b.lat - a.lat) * Math.PI / 180
  const dLng = (b.lng - a.lng) * Math.PI / 180
  const la1  = a.lat * Math.PI / 180
  const la2  = b.lat * Math.PI / 180
  const h    = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

// ── 0. Accuracy filter ───────────────────────────────────────────────────────
/**
 * Drop GPS points where the device reports poor fix quality.
 * accuracy is the radius of uncertainty in metres (95% confidence).
 * Points above maxAccuracy are noise — keep them only if they're the
 * only data we have (i.e. don't discard to fewer than 2 points).
 */
export function filterByAccuracy<T extends { accuracy?: number }>(
  points: T[],
  maxAccuracy = 40,
): T[] {
  const filtered = points.filter(p => p.accuracy == null || p.accuracy <= maxAccuracy)
  return filtered.length >= 2 ? filtered : points
}

// ── 1. Speed-outlier removal ──────────────────────────────────────────────────
/**
 * Remove GPS points that would imply an impossible vessel speed between
 * consecutive accepted points.  Uses recordedAt timestamps.
 *
 * maxKnots: standard = SPEED_CEILING_KNOTS (samma gräns som anomaligrinden i
 * /spara). Tidigare 30 kn hårdkodat här — en TREDJE sanning vid sidan av
 * grindens 45/60. Fälttest 2026-09-10 (tur 15b47ab2, bil, snitt 49 kn):
 * varje punkt "för snabb" → route_points = null → ingen karta i flödet,
 * trots att spåret i databasen var komplett (887 punkter).
 */
export function removeSpeedOutliers<T extends { lat: number; lng: number; recordedAt: string }>(
  points: T[],
  maxKnots: number = SPEED_CEILING_KNOTS,
): T[] {
  if (points.length < 2) return points
  const result: T[] = [points[0]!]
  for (let i = 1; i < points.length; i++) {
    const prev = result[result.length - 1]!
    const curr = points[i]!
    const dtH  = (new Date(curr.recordedAt).getTime() - new Date(prev.recordedAt).getTime()) / 3_600_000
    if (dtH <= 0) continue
    const implied = distNM(prev, curr) / dtH
    if (implied <= maxKnots) result.push(curr)
    // else: GPS ghost — discard
  }
  return result
}

// ── 2. Douglas-Peucker simplification ────────────────────────────────────────
/**
 * Reduces point count while preserving route shape.
 * epsilon: max perpendicular deviation tolerated, in degrees (~22 m at lat 60°)
 *
 * Räknar i grader och är kvar för den som behöver just det. Sparade spår
 * förenklas i meter med forenklaLatLng (se buildRoutePoints).
 */
export function douglasPeucker<T extends { lat: number; lng: number }>(
  points: T[],
  epsilon = 0.0002,
): T[] {
  if (points.length <= 2) return points
  return behallIndex(points.map(p => p.lng), points.map(p => p.lat), epsilon).map(i => points[i]!)
}

// ── Dynamic point cap ─────────────────────────────────────────────────────────
/**
 * Scale maxPoints based on raw input size so short trips stay detailed
 * and long trips don't get over-compressed.
 *
 *  < 300 raw pts  → 150 (kort tur, behåll detaljerna)
 *  300–999        → 250
 *  1000–2999      → 350
 *  ≥ 3000         → 450 (10h+ tur, ~1 pt per 80 s)
 */
function dynamicMaxPoints(rawCount: number): number {
  if (rawCount < 300)  return 150
  if (rawCount < 1000) return 250
  if (rawCount < 3000) return 350
  return 450
}

// ── 3. Full build pipeline ────────────────────────────────────────────────────
/**
 * Så långt får det sparade spåret ligga från GPS-spåret, i meter. Ungefär vad
 * en telefons GPS själv klarar till sjöss.
 *
 * Förut 0,0002 grader, alltså upp till 22 m i nord–syd, och över taket ströks
 * dessutom var n:te punkt. I ett sund som är 40 m brett kunde linjen då hamna
 * på stranden fast båten gick mitt i (2026-12-26).
 */
export const SPARTOLERANS_M = 5

/**
 * Converts a raw GpsPoint array (full tracking data) into a clean,
 * compact route_points array ready for DB storage.
 *
 * Steps: accuracy filter → speed-outlier removal → förenkling med behållen form
 */
export function buildRoutePoints(
  raw: Array<{ lat: number; lng: number; recordedAt: string; accuracy?: number }>,
  maxPoints?: number,
): { lat: number; lng: number }[] | null {
  if (raw.length < 2) return null

  // 0. Drop poor-accuracy fixes (>40 m)
  const accurate = filterByAccuracy(raw, 40)
  if (accurate.length < 2) return null

  // 1. Remove speed outliers — samma tak som anomaligrinden, inte 30
  const cleaned = removeSpeedOutliers(accurate, SPEED_CEILING_KNOTS)
  if (cleaned.length < 2) return null

  // 2. Förenkla. Räcker inte taket höjs toleransen till det minsta värde som
  //    ryms: de punkter som betyder minst för formen stryks först.
  const cap = maxPoints ?? dynamicMaxPoints(raw.length)
  const simplified = forenklaLatLng(cleaned, SPARTOLERANS_M, cap)
  if (simplified.length < 2) return null

  return simplified.map(p => ({
    lat: parseFloat(p.lat.toFixed(6)),
    lng: parseFloat(p.lng.toFixed(6)),
  }))
}

// ── Display: split polyline at anomalous segments ─────────────────────────────
/**
 * Splits a route into continuous sub-segments, inserting breaks wherever a
 * single step is more than `factor` times the median step length.
 *
 * This prevents rendered polylines from cutting across land/islands when a
 * stored route_points array contains occasional outlier jumps.
 *
 * Uses degree distance (cheap) — accurate enough for visual comparison.
 */
export function splitAtAnomalies(
  pts: { lat: number; lng: number }[],
  factor = 8,
): { lat: number; lng: number }[][] {
  if (pts.length < 2) return pts.length === 1 ? [[pts[0]!]] : []

  // Segment lengths in degrees
  const lens: number[] = []
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i]!.lng - pts[i - 1]!.lng
    const dy = pts[i]!.lat - pts[i - 1]!.lat
    lens.push(Math.sqrt(dx * dx + dy * dy))
  }

  // Median segment length
  const sorted = [...lens].sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]!
  const threshold = median * factor

  // Split
  const segments: { lat: number; lng: number }[][] = []
  let current: { lat: number; lng: number }[] = [pts[0]!]

  for (let i = 1; i < pts.length; i++) {
    if (lens[i - 1]! > threshold && median > 0) {
      if (current.length >= 2) segments.push(current)
      current = [pts[i]!]
    } else {
      current.push(pts[i]!)
    }
  }
  if (current.length >= 2) segments.push(current)
  else if (current.length === 1 && segments.length > 0) {
    segments[segments.length - 1]!.push(current[0]!)
  }

  return segments.length > 0 ? segments : [pts]
}

/**
 * Build an SVG path `d` attribute from a point array, inserting M/L breaks
 * at anomalous jumps so the rendered line never teleports across land.
 */
export function buildSvgPath(
  pts: { lat: number; lng: number }[],
  toX: (lng: number) => number,
  toY: (lat: number) => number,
  factor = 8,
): string {
  const segs = splitAtAnomalies(pts, factor)
  return segs
    .filter(s => s.length >= 2)
    .map(seg =>
      seg
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${toX(p.lng).toFixed(1)},${toY(p.lat).toFixed(1)}`)
        .join(' '),
    )
    .join(' ')
}
