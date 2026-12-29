/**
 * Delat mellan scripts/bygg-tilltradesforbud.mjs, kontrollskriptet och testet:
 * hur ett område med tillträdesförbud blir rutor i ruttunderlaget, och om en
 * punkt ligger i ett område.
 *
 * REGELN: en ruta är spärrad så fort någon del av ett område ligger i den.
 * Rutan är 25 m och vägen dras mellan rutornas mittpunkter, så en väg som bara
 * går i fria rutor kommer aldrig in i ett område.
 *
 * MARGINALEN (2026-12-28): rutorna intill en sådan ruta spärras också, åt alla
 * åtta håll (medMarginal). En fri ruta har då ingen ruta med ett område i sig
 * som granne, så varje punkt i en fri ruta ligger minst en hel ruta från
 * närmaste gräns: 25 m i nord och syd, 24,3 till 25,7 m i öst och väst
 * beroende på breddgrad (rastrets rutor är lika breda i grader).
 */

/** Marginalen kring varje område, i rutor. */
export const MARGINAL_RUTOR = 1

/** Minsta avstånd i meter som marginalen ger mellan en väg i fria rutor och en gräns (rutans bredd längst i norr, avrundad nedåt). */
export const MARGINAL_GOLV_M = 24

/** Ligger punkten i ringen? Ringen är [[lat, lng], ...] och sluten. */
export function iRing(lat, lng, ring) {
  let inne = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [y1, x1] = ring[i], [y2, x2] = ring[j]
    if ((y1 > lat) !== (y2 > lat) && lng < x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1)) inne = !inne
  }
  return inne
}

/** Ligger punkten i området? En ring inne i en annan är ett hål (jämn och udda). */
export function iOmrade(lat, lng, omrade) {
  const [s, w, n, e] = omrade.ram
  if (lat < s || lat > n || lng < w || lng > e) return false
  let inne = false
  for (const ring of omrade.ringar) if (iRing(lat, lng, ring)) inne = !inne
  return inne
}

/** Områdets ram [s, w, n, e] ur ringarna. */
export function ramFor(ringar) {
  let s = 90, w = 180, n = -90, e = -180
  for (const ring of ringar) for (const [la, ln] of ring) {
    if (la < s) s = la
    if (la > n) n = la
    if (ln < w) w = ln
    if (ln > e) e = ln
  }
  return [s, w, n, e]
}

/**
 * Rutorna som ett område rör, som en mängd rutnummer (rad * kolumner + kolumn).
 * R är rastrets huvud: bbox, cellLat, cellLng, rows, cols.
 *
 * Två steg. Först rutorna som områdets kant går genom: varje kantsträcka gås
 * med steg på en tiondels ruta. Sedan rutorna vars mittpunkt ligger i området.
 * En ruta som området täcker helt har mittpunkten i det, och en ruta som det
 * bara nuddar har kanten i sig.
 */
export function rutorFor(omrade, R) {
  const ut = new Set()
  const rad = la => Math.floor((la - R.bbox.s) / R.cellLat)
  const kol = ln => Math.floor((ln - R.bbox.w) / R.cellLng)
  const satt = (r, c) => { if (r >= 0 && r < R.rows && c >= 0 && c < R.cols) ut.add(r * R.cols + c) }
  for (const ring of omrade.ringar) {
    for (let i = 0; i + 1 < ring.length; i++) {
      const [la1, ln1] = ring[i], [la2, ln2] = ring[i + 1]
      const steg = Math.max(1, Math.ceil(Math.max(Math.abs(la2 - la1) / R.cellLat, Math.abs(ln2 - ln1) / R.cellLng) * 10))
      for (let k = 0; k <= steg; k++) {
        const t = k / steg
        satt(rad(la1 + (la2 - la1) * t), kol(ln1 + (ln2 - ln1) * t))
      }
    }
  }
  const [s, w, n, e] = omrade.ram
  const r0 = Math.max(0, rad(s)), r1 = Math.min(R.rows - 1, rad(n))
  const c0 = Math.max(0, kol(w)), c1 = Math.min(R.cols - 1, kol(e))
  // Rad för rad: var korsar radens mittlinje områdets kanter? En ruta ligger i
  // området när ett udda antal korsningar ligger öster om dess mittpunkt. Det
  // är samma fråga och samma räkning som iOmrade, men kanterna gås igenom en
  // gång per rad i stället för en gång per ruta (2026-12-28: testet som bygger
  // om alla rutor tog 3 s och föll på tidsgränsen i ett bygge).
  const kors = []
  for (let r = r0; r <= r1; r++) {
    const la = R.bbox.s + (r + 0.5) * R.cellLat
    if (la < s || la > n) continue
    kors.length = 0
    for (const ring of omrade.ringar) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [y1, x1] = ring[i], [y2, x2] = ring[j]
        if ((y1 > la) !== (y2 > la)) kors.push(x1 + ((la - y1) * (x2 - x1)) / (y2 - y1))
      }
    }
    if (kors.length === 0) continue
    for (let c = c0; c <= c1; c++) {
      const ln = R.bbox.w + (c + 0.5) * R.cellLng
      if (ln < w || ln > e) continue
      let oster = 0
      for (let k = 0; k < kors.length; k++) if (ln < kors[k]) oster++
      if (oster & 1) ut.add(r * R.cols + c)
    }
  }
  return ut
}

/**
 * Rutorna plus marginalen: varje ruta som har någon av rutorna som granne, åt
 * alla åtta håll, i `varv` varv. Ger en ny mängd, den givna ändras inte.
 */
export function medMarginal(rutor, R, varv = MARGINAL_RUTOR) {
  let alla = new Set(rutor)
  for (let v = 0; v < varv; v++) {
    const nasta = new Set(alla)
    for (const i of alla) {
      const r = Math.floor(i / R.cols), c = i % R.cols
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr, cc = c + dc
          if (rr >= 0 && rr < R.rows && cc >= 0 && cc < R.cols) nasta.add(rr * R.cols + cc)
        }
      }
    }
    alla = nasta
  }
  return alla
}

/** Rutnummer i stigande ordning till följder: [start, längd, start, längd, ...]. */
export function tillFoljder(sorterade) {
  const ut = []
  for (let i = 0; i < sorterade.length;) {
    let j = i
    while (j + 1 < sorterade.length && sorterade[j + 1] === sorterade[j] + 1) j++
    ut.push(sorterade[i], j - i + 1)
    i = j + 1
  }
  return ut
}

/**
 * SWEREF 99 TM till latitud och longitud (Gauss-Krügers formler, Lantmäteriet).
 * Kontrollpunkter i testet: N 6 548 757,206 E 758 410,519 är 59 N, 19,5 O.
 */
const A = 6378137, F = 1 / 298.257222101, K0 = 0.9996, LON0 = (15 * Math.PI) / 180, FALSKT_O = 500000
const E2 = F * (2 - F), N1 = F / (2 - F), AH = (A / (1 + N1)) * (1 + N1 ** 2 / 4 + N1 ** 4 / 64)
const D1 = N1 / 2 - (2 * N1 ** 2) / 3 + (37 * N1 ** 3) / 96 - N1 ** 4 / 360
const D2 = N1 ** 2 / 48 + N1 ** 3 / 15 - (437 * N1 ** 4) / 1440
const D3 = (17 * N1 ** 3) / 480 - (37 * N1 ** 4) / 840
const D4 = (4397 * N1 ** 4) / 161280
const AS = E2 + E2 ** 2 + E2 ** 3 + E2 ** 4
const BS = -(7 * E2 ** 2 + 17 * E2 ** 3 + 30 * E2 ** 4) / 6
const CS = (224 * E2 ** 3 + 889 * E2 ** 4) / 120
const DS = -(4279 * E2 ** 4) / 1260
export function swerefTillLatLng(nord, ost) {
  const xi = nord / (K0 * AH), eta = (ost - FALSKT_O) / (K0 * AH)
  const xp = xi - D1 * Math.sin(2 * xi) * Math.cosh(2 * eta) - D2 * Math.sin(4 * xi) * Math.cosh(4 * eta)
    - D3 * Math.sin(6 * xi) * Math.cosh(6 * eta) - D4 * Math.sin(8 * xi) * Math.cosh(8 * eta)
  const ep = eta - D1 * Math.cos(2 * xi) * Math.sinh(2 * eta) - D2 * Math.cos(4 * xi) * Math.sinh(4 * eta)
    - D3 * Math.cos(6 * xi) * Math.sinh(6 * eta) - D4 * Math.cos(8 * xi) * Math.sinh(8 * eta)
  const ps = Math.asin(Math.sin(xp) / Math.cosh(ep)), dl = Math.atan(Math.sinh(ep) / Math.cos(xp))
  const sn = Math.sin(ps)
  const lat = ps + sn * Math.cos(ps) * (AS + BS * sn ** 2 + CS * sn ** 4 + DS * sn ** 6)
  return [(lat * 180) / Math.PI, ((LON0 + dl) * 180) / Math.PI]
}
