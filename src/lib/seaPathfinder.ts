/**
 * seaPathfinder.ts — sjöleds-navigering med garanterad land-avoidance
 *
 * Hybrid-strategi:
 * 1. Pre-computed klassiska rutter för kända sträckor
 * 2. A* på 50 m-rastret (findRasterPath) för nya sträckor inom täckning
 * 3. Waypoint-graf som fallback, validerad mot landmasken
 *
 * Landkontroll: raster i landMask.ts. Ingen path returneras om den korsar land.
 */

import { buildSeaGraph, buildWaypointMap, getAllWaypoints, SeaWaypoint } from './seaWaypoints'
// Kartfunktionerna hämtas genom kuststrackor.ts, som väljer karta efter var rutten går.
import { andeIVatten, validatePathLand, findRasterPath, vidAvskiltVatten, vagIRastervatten, iStracka, strackaFor, lastStracka, ruttensAndpunkt, type Kuststracka } from './kuststrackor'
import { fortata, overgangFor, sokOverSkarv, type Overgang } from './skarv'
import { fardigtBen, uppskattaBen } from './skarvben'
import { logger } from './logger'
import { DEPARTURES } from './planner-client'
import precomputedRoutesData from './data/precomputed-routes.json'

// ─── Pre-computed routes lookup ────────────────────────────────────────────
// Färdigräknade rutter ur src/lib/data/precomputed-routes.json: vägsökningens egna
// vägar, räknade i förväg (se scripts/lagg-till-precompute.ts). Slås upp på
// koordinat med toleransen COORD_TOLERANCE, och första träffen i filen vinner.

type PrecomputedRoute = {
  id: string
  from: { name: string; lat: number; lng: number }
  to: { name: string; lat: number; lng: number }
  validated: boolean
  distanceKm?: number
  /** waypoints kommer från JSON som number[][] — castas till tuples för polyline */
  waypoints?: number[][]
}

const PRECOMPUTED_ROUTES = (precomputedRoutesData as unknown as { routes: PrecomputedRoute[] }).routes
  .filter(r => r.validated && r.waypoints && r.waypoints.length > 0)

const COORD_TOLERANCE = 0.0008  // ~80 m

function coordsMatch(a: { lat: number; lng: number }, lat: number, lng: number): boolean {
  return Math.abs(a.lat - lat) < COORD_TOLERANCE && Math.abs(a.lng - lng) < COORD_TOLERANCE
}

/**
 * Slå upp en pre-computed rutt om start/end-koordinater matchar.
 * Returnerar null om ingen exakt matchning finns.
 *
 * 2026-12-26: en färdigräknad rutt lämnas bara ut om den klarar samma
 * kontroll som vägsökningens egna vägar: varje ruta den går genom är vatten i
 * rastret, och den går inte genom en delruta som kartan har land i
 * (vagIRastervatten i landMask.ts). Samma dag byttes alla rutter i filen mot
 * vägsökningens vägar. Testet src/lib/precomputedRoutes.test.ts håller dem mot
 * kravet i varje bygge, så i drift ska det här aldrig slå till: det är en
 * sista spärr.
 */
function lookupPrecomputed(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
): Array<[number, number]> | null {
  for (const r of PRECOMPUTED_ROUTES) {
    if (!r.waypoints) continue
    const fram = coordsMatch(r.from, startLat, startLng) && coordsMatch(r.to, endLat, endLng)
    // Reverse-direction (om någon planerar tillbaka)
    const bak = !fram && coordsMatch(r.from, endLat, endLng) && coordsMatch(r.to, startLat, startLng)
    if (!fram && !bak) continue
    const vag = r.waypoints.map(p => [p[0]!, p[1]!] as [number, number])
    if (!vagIRastervatten(vag).ok) return null
    return bak ? vag.reverse() : vag
  }
  return null
}

const DEG_TO_RAD = Math.PI / 180
const EARTH_R_KM = 6371

export type ValidatedSeaPath = {
  path: Array<[number, number]>
  distanceKm: number
  travelTimeHours: { sailboat: number; motorboat: number; kayak: number }
  validated: boolean // Garanterat: true = ingen land-överlap, false = ERROR
  validatedAt: string
}

/**
 * Haversine-distans mellan två lat/lng, i km
 */
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => deg * DEG_TO_RAD
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_R_KM * Math.asin(Math.sqrt(a))
}

/**
 * Försök generera väg med A* på 50 m-rastret.
 * Returnerar path eller null om ingen väg hittas.
 */
function findPathViaGrid(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
  marginal?: number,
): Array<[number, number]> | null {
  // 2026-08-04: det gamla 550 m-gridet (generateWaterGrid/buildGridEdges/aStar)
  // ersattes av A* direkt på 50 m-rastret. Gridet byggde aldrig en enda kant
  // (parseFloat-nycklar matchade aldrig toFixed-nycklar) och var för grovt
  // för skärgårdens sund (~300 m).
  const raster = findRasterPath(startLat, startLng, endLat, endLng, marginal, { exaktaAndar: true })
  if (!raster || raster.length < 2) return null

  // Anroparens punkter läggs till som ändpunkter BARA om de ligger i vatten.
  // Med den konservativa masken hamnar många kajer och hamnlägen innanför
  // landkanten (Möja i planner-client ligger 1 050 m in på ön). Att då dra
  // linjen ända in till koordinaten ger ett landsegment som valideringen
  // underkänner — hela rutten blir "unavailable" fast en farbar väg finns.
  // Ligger punkten på land är den snappade vattenpunkten den ärliga starten.
  //
  // 2026-12-26: sträckan mellan anroparens punkt och rutnätets väg ska också
  // gå i vatten. En punkt i en damm eller vik som rutnätet inte når snappar
  // till farbart vatten på andra sidan land, och förut drogs linjen rakt dit.
  // validatePathLand såg det bara om landremsan var bredare än cirka 175 m.
  //
  // Ligger punkten i vägens första eller sista ruta börjar respektive slutar
  // rutnätets väg redan i den (exaktaAndar). Då finns inget att lägga till.
  const result: Array<[number, number]> = []
  const forst = raster[0]!, sist = raster[raster.length - 1]!
  const borjarDar = forst[0] === startLat && forst[1] === startLng
  const slutarDar = sist[0] === endLat && sist[1] === endLng
  if (!borjarDar && andeIVatten(startLat, startLng, forst[0], forst[1])) {
    result.push([startLat, startLng])
  }
  result.push(...raster)
  if (!slutarDar && andeIVatten(endLat, endLng, sist[0], sist[1])) {
    result.push([endLat, endLng])
  }
  return result.length >= 2 ? result : null
}

/**
 * Fallback: använd befintliga waypoints med Dijkstra
 * (gamla systemet för kompatibilitet)
 *
 * 2026-05-23: Validerar nu output mot land-mask innan den returneras.
 * Tidigare släpptes waypoint-rutter igenom helt utan land-check, vilket
 * kunde ge polylines som korsade öar. Om validering fail:ar → null.
 */
function findPathViaWaypoints(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
): Array<[number, number]> | null {
  try {
    const fullGraph = buildSeaGraph()
    const waypointMap = buildWaypointMap()

    // 2026-05-27: bbox-paddingen ökad från 0.5° till 3° för att täcka
    // långa korsregion-rutter (Stockholm → Bohuslän = 6° lng, Stockholm →
    // Gotland = 2° lng). Vi tar performance-hit:en. Hellre långsam än
    // unavailable.
    const minLat = Math.min(startLat, endLat) - 3
    const maxLat = Math.max(startLat, endLat) + 3
    const minLng = Math.min(startLng, endLng) - 3
    const maxLng = Math.max(startLng, endLng) + 3

    const allWps = getAllWaypoints()
    const candidateWps = allWps.filter(wp =>
      wp.lat >= minLat && wp.lat <= maxLat &&
      wp.lng >= minLng && wp.lng <= maxLng
    )

    if (candidateWps.length === 0) {
      logger.info('seaPathfinder', `no waypoints in bbox ${minLat},${minLng}→${maxLat},${maxLng}`)
      return null
    }

    // Hitta närmaste start/end-waypoints inom subset
    let nearestStart: SeaWaypoint | null = null
    let nearestEnd: SeaWaypoint | null = null
    let minStartDist = Infinity
    let minEndDist = Infinity

    for (const wp of candidateWps) {
      const d1 = haversineKm(startLat, startLng, wp.lat, wp.lng)
      const d2 = haversineKm(endLat, endLng, wp.lat, wp.lng)

      if (d1 < minStartDist) {
        minStartDist = d1
        nearestStart = wp
      }
      if (d2 < minEndDist) {
        minEndDist = d2
        nearestEnd = wp
      }
    }

    if (!nearestStart || !nearestEnd) {
      return null
    }

    // Bygg subset-graph: bara edges där BÅDA endpoints är i candidateWps
    const candidateIds = new Set(candidateWps.map(w => w.id))
    const graph = new Map<string, string[]>()
    for (const id of candidateIds) graph.set(id, [])
    for (const [id, neighbors] of fullGraph) {
      if (!candidateIds.has(id)) continue
      const filtered = neighbors.filter(n => candidateIds.has(n))
      graph.set(id, filtered)
    }

    // Dijkstra över subset (typiskt 200-2000 noder = O(n²) ~ 4M operations max)
    const distances = new Map<string, number>()
    const previous = new Map<string, string | null>()
    const unvisited = new Set<string>()

    for (const wp of candidateWps) {
      distances.set(wp.id, Infinity)
      previous.set(wp.id, null)
      unvisited.add(wp.id)
    }

    distances.set(nearestStart.id, 0)

    while (unvisited.size > 0) {
      let currentId: string | null = null
      let minDist = Infinity

      for (const id of unvisited) {
        const d = distances.get(id) || Infinity
        if (d < minDist) {
          minDist = d
          currentId = id
        }
      }

      if (currentId === null || minDist === Infinity) break
      if (currentId === nearestEnd.id) break

      unvisited.delete(currentId)

      const neighbors = graph.get(currentId) || []
      const currentDist = distances.get(currentId) || Infinity

      for (const neighborId of neighbors) {
        if (!unvisited.has(neighborId)) continue

        const neighbor = waypointMap.get(neighborId)
        const current = waypointMap.get(currentId)

        if (!neighbor || !current) continue

        const edgeDist = haversineKm(current.lat, current.lng, neighbor.lat, neighbor.lng)
        const newDist = currentDist + edgeDist

        const neighborDist = distances.get(neighborId) || Infinity
        if (newDist < neighborDist) {
          distances.set(neighborId, newDist)
          previous.set(neighborId, currentId)
        }
      }
    }

    // Rekonstruera vägen
    const path: string[] = []
    let current: string | null = nearestEnd.id

    while (current !== null) {
      path.unshift(current)
      current = previous.get(current) || null
    }

    if (path.length === 0 || path[0] !== nearestStart.id) {
      return null
    }

    // Konvertera till lat/lng
    const result: Array<[number, number]> = [[startLat, startLng]]

    for (const wpId of path) {
      const wp = waypointMap.get(wpId)
      if (wp) {
        result.push([wp.lat, wp.lng])
      }
    }

    result.push([endLat, endLng])

    // SÄKERHETSLAGER 2026-05-23: validera mot land-mask innan vi returnerar.
    // Waypoint-Dijkstra kan annars producera rutter som korsar öar — t.ex.
    // när start eller end ligger nära en kust och Dijkstra väljer en
    // "rak" edge mellan två waypoints som genvägar över en ö.
    const validation = validatePathLand(result)
    if (!validation.ok) {
      logger.info(
        'seaPathfinder',
        `waypoint-tier rutt rejected, korsar land vid ${validation.crossesAt}`,
      )
      return null
    }

    return result
  } catch (err) {
    return null
  }
}

/**
 * Beräkna total distans längs en path
 */
export function calculatePathDistance(path: Array<[number, number]>): number {
  let totalKm = 0
  for (let i = 0; i < path.length - 1; i++) {
    const [lat1, lng1] = path[i]!
    const [lat2, lng2] = path[i + 1]!
    totalKm += haversineKm(lat1, lng1, lat2, lng2)
  }
  return totalKm
}

/**
 * Alias för backwards compatibility
 */
export function calculatePathDistanceKm(path: Array<[number, number]>): number {
  return calculatePathDistance(path)
}

/**
 * Beräkna restid baserat på distans och båttyp
 * @param distanceKm Totalt avstånd i km
 * @param vesselType 'sailboat' (5 knop), 'motorboat' (18 knop), 'kayak' (4 knop)
 * @returns Restid i timmar (avrundat till 0.5h)
 */
export function estimateTravelTime(
  distanceKm: number,
  vesselType: 'sailboat' | 'motorboat' | 'kayak',
): number {
  const knots: Record<string, number> = {
    sailboat: 5,
    motorboat: 18,
    kayak: 4,
  }

  const kmPerHour = (knots[vesselType] || 5) * 1.852 // 1 knop ≈ 1.852 km/h

  const hours = distanceKm / kmPerHour
  return Math.round(hours * 2) / 2 // Avrunda till 0.5h
}

/**
 * HUVUDFUNKTION: Hitta en garanterad sjöleds-väg
 *
 * Hybrid-strategi:
 * 1. Pre-computed validerad rutt (instant)
 * 2. Försök A*-sökning på dynamisk grid (snabbt för nya sträckor)
 * 3. Fallback: klassiska waypoints med Dijkstra (validerad mot land sedan 2026-05-23)
 * 4. VALIDERA: Kasta error om path korsar land (INGA HALVMESYRER)
 *
 * Returnerar: {path, distanceKm, travelTimeHours, validated: true}
 * Kastar error om ingen säker väg kan hittas
 */
export async function findValidatedSeaPath(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
): Promise<ValidatedSeaPath> {
  // 1. Pre-computed validerad rutt först (instant lookup)
  let path = lookupPrecomputed(startLat, startLng, endLat, endLng)

  // 2. Försök A*-grid
  if (!path) {
    path = findPathViaGrid(startLat, startLng, endLat, endLng)
  }

  // 3. Fallback till waypoints (validerar nu internt)
  if (!path) {
    path = findPathViaWaypoints(startLat, startLng, endLat, endLng)
  }

  // 4. Om ingen väg hittes
  if (!path) {
    throw new Error(
      `Kunde inte hitta väg mellan [${startLat.toFixed(4)},${startLng.toFixed(4)}] och [${endLat.toFixed(4)},${endLng.toFixed(4)}]`,
    )
  }

  // 5. VALIDERA att vägen inte korsar land (defense in depth)
  const validation = validatePathLand(path)
  if (!validation.ok) {
    throw new Error(
      `Vägen korsar land (${validation.crossesAt}). Denna väg kan inte användas. Kontakta support.`,
    )
  }

  // 5. Beräkna distans och restid
  const distanceKm = calculatePathDistance(path)
  const travelTimeHours = {
    sailboat: estimateTravelTime(distanceKm, 'sailboat'),
    motorboat: estimateTravelTime(distanceKm, 'motorboat'),
    kayak: estimateTravelTime(distanceKm, 'kayak'),
  }

  logger.info(
    'seaPathfinder',
    `Väg validerad: ${Math.round(distanceKm)} km, ${path.length} waypoints`,
  )

  return {
    path,
    distanceKm: Math.round(distanceKm * 10) / 10,
    travelTimeHours,
    validated: true,
    validatedAt: new Date().toISOString(),
  }
}

/**
 * Fullkvalitets sjöleds-sökning.
 *
 * Ordning:
 * 1. Pre-computed validerad rutt (instant)
 * 2. Grid-A* med turf.js land-mask (bäst kvalitet, kan ta 30-120 s för stora bbox)
 * 3. Waypoint-Dijkstra fallback (validerad mot land sedan 2026-05-23)
 * 4. Om allt misslyckas: returnera null + 'unavailable' (TIDIGARE: rak linje)
 *
 * 2026-05-23 SÄKERHETSLAGER: Rak-linje-fallback är borttagen.
 * Hellre "ingen rutt" än en falsk linje över land. UI ska rendera EmptyState
 * istället för polyline när quality === 'unavailable'.
 *
 * VIKTIGT: Anropa ALDRIG den här funktionen från SSR-rendern.
 * Den lever i /api/route/calculate som kör asynkront med maxDuration=300s.
 * SSR rendrar skeleton; klienten hämtar rutten separat.
 *
 * LEGACY: Returnerar fortfarande Array<[number, number]> för bakåtkompatibilitet
 * mot planner.ts (korridor-beräkning behöver en path, även en grov sådan).
 * För nya konsumenter — använd findSeaPathWithQuality och respektera 'unavailable'.
 */
export function findSeaPath(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
): Array<[number, number]> {
  const result = findSeaPathWithQuality(startLat, startLng, endLat, endLng)
  // Legacy fallback: när ingen validerad rutt finns, returnera straight för
  // korridor-beräkning i planner.ts (suggestStops). Detta path RITAS aldrig
  // för användaren — det är bara underlag för cross-track-stop-matchning.
  if (result.path === null) {
    return [[startLat, startLng], [endLat, endLng]]
  }
  // Bevara exakta andpunkter: tiers snappar till narmaste nod/waypoint,
  // men korridor-berakningen i planner.ts utgar fran exakt start och mal.
  const path = [...result.path]
  const first = path[0]!, last = path[path.length - 1]!
  if (first[0] !== startLat || first[1] !== startLng) path.unshift([startLat, startLng])
  if (last[0] !== endLat || last[1] !== endLng) path.push([endLat, endLng])
  return path
}

/**
 * Sjölednings-kvalitet — vilken tier som faktiskt levererade rutten.
 *
 * - precomputed: färdigräknad rutt ur filen (samma väg som grid ger, räknad i förväg), confidence 5
 * - grid: A* över land-validerat grid, confidence 4
 * - waypoint: Dijkstra över farledsgraf med land-check, confidence 3
 * - unavailable: ingen säker rutt kunde beräknas — RITA INGEN LINJE, confidence 0
 */
export type RouteQuality = 'precomputed' | 'grid' | 'waypoint' | 'unavailable'

/** Mappa RouteQuality → confidence 0-5 enligt routing safety layer-spec */
export function qualityToConfidence(q: RouteQuality): number {
  switch (q) {
    case 'precomputed': return 5
    case 'grid':        return 4
    case 'waypoint':    return 3
    case 'unavailable': return 0
  }
}

/**
 * utanFardiga: gå förbi de färdigräknade rutterna och räkna vägen på nytt.
 *
 * Sedan 2026-12-27 ligger nästan varje hamnpar i precomputed-routes.json. Ett
 * test som frågar efter vägen mellan två hamnar får då filens svar och prövar
 * inte längre räkningen. Tester av vägsökningen och skripten som fyller filen
 * sätter därför utanFardiga. Produktionen gör det aldrig.
 */
export type SokVal = {
  utanFardiga?: boolean
  /**
   * Sökrutans marginal (marginMultiplier i findRasterPath). Bara för
   * scripts/bygg-hojdvarianter.ts: med en bro stängd kan vägen mellan två
   * hamnar nära varandra gå långt utanför den vanliga rutan. Produktionen
   * sätter den aldrig.
   */
  marginal?: number
  /**
   * Bara rastersökningen: hittar den ingen väg är svaret "ingen väg", utan
   * försök med ledgrafen, hamnskarvning eller rak linje. De känner inte
   * rastret, och därmed inte en bro som är stängd för sökningen
   * (src/lib/hojdsokning.ts). Produktionens vanliga sökning sätter den aldrig.
   */
  baraRaster?: boolean
  /**
   * Bara för en rutt mellan två kuststräckor: klockslaget (Date.now()) då
   * inga fler portar prövas om en väg redan finns. Utan värde gäller
   * SKARV_TID_MS från sökningens början, och SKARV_SISTA_MS efter det som
   * sista gräns. Skript som räknar färdiga rutter sätter Infinity, så att
   * varje port prövas.
   */
  skarvSlutMs?: number
}

/**
 * Så länge prövar en levande sökning mellan två kuststräckor nya portar när
 * en väg redan finns. Den port som uppskattas ge kortast väg prövas först.
 * MÄTT 2026-12-31 utan färdiga ben: Sandhamn till Västervik (222 km) tar 31 s
 * med alla 17 portar prövade, Grisslehamn till Västervik (315 km) 107 s.
 * Hamn till hamn svarar därför ur färdigräknade ben (skarvben.ts) och når
 * aldrig gränsen.
 */
const SKARV_TID_MS = 8000
/**
 * Så länge till prövas portar när ingen väg har hittats. Sedan är svaret
 * ingen rutt, hellre än att frågan tar funktionens hela tid.
 */
const SKARV_SISTA_MS = 12_000

/**
 * Som findSeaPath men returnerar även vilken algoritm-tier som producerade rutten.
 * Används av /api/route/calculate för att kunna kommunicera till UI:n om rutten
 * är validerad (precomputed/grid/waypoint) eller helt saknas (unavailable).
 *
 * 2026-05-23: path är nu Array<[number, number]> | null.
 * null betyder att ingen validerad rutt kunde produceras — UI MÅSTE rendera
 * EmptyState/"ingen rutt"-meddelande istället för att rita en linje.
 */
/**
 * Endpoint-shore-check: är denna lat/lng nära nog till saltvatten för att
 * vara båt-rimlig? Mätat som avstånd till närmaste SEA_WAYPOINT.
 *
 * Bakgrund: OSM coastline-data definierar Sverige som "kontur runt land",
 * vilket betyder att en punkt MITT I FASTLANDET (t.ex. Tullinge, som ligger
 * vid en insjö) inte fångas av pointOnLand — den ligger inte INNANFÖR någon
 * land-polygon eftersom polygonerna bara är ÖAR och MAINLAND-PERIFERI.
 *
 * Denna check är vår sista fångare: om end-punkten är >5 km från närmsta
 * saltvatten-waypoint så är det inland och båtrutt är fysiskt omöjlig.
 *
 * EXEMPEL: Tullinge Båtsällskap (insjö-klubb, 15+ km från Slussen) → false.
 */
const MAX_SHORE_DISTANCE_KM = 5

/**
 * En punkt inom 80 m (samma tolerans som lookupPrecomputed) från en hamn i
 * vår egen lista som ligger i Mälaren eller Saltsjön. Sådana hamnar är per
 * definition i farbart vatten och ska inte stoppas av inlandsspärren bara
 * för att waypoint-grafen är gles där (Färentuna, Stallarholmen).
 */
function isKnownSeaHarbour(lat: number, lng: number): boolean {
  for (const d of DEPARTURES) {
    if (d.water === 'insjo') continue
    if (coordsMatch(d, lat, lng)) return true
  }
  return false
}

/**
 * 2026-05-23: scanar ALLA waypoints (manuell + OSM från 3 391 hamnar +
 * 225 anchorages + 30 083 färjelinje-noder). Med så tät täckning betyder
 * "ingen waypoint inom 5 km" att punkten är genuint inland (insjö, fastland).
 */
function isNearShore(lat: number, lng: number): boolean {
  // Snabb bbox-filter först — undvik 30K haversine-anrop på varje request
  const LAT_DEG_KM = 111.32
  const LNG_DEG_KM = LAT_DEG_KM * Math.cos(lat * DEG_TO_RAD)
  const dLat = MAX_SHORE_DISTANCE_KM / LAT_DEG_KM
  const dLng = MAX_SHORE_DISTANCE_KM / LNG_DEG_KM

  const all = getAllWaypoints()
  for (const wp of all) {
    if (Math.abs(wp.lat - lat) > dLat) continue
    if (Math.abs(wp.lng - lng) > dLng) continue
    if (haversineKm(lat, lng, wp.lat, wp.lng) <= MAX_SHORE_DISTANCE_KM) {
      return true
    }
  }
  return false
}

/**
 * Så långt från punkten får en rutt börja i en sträcka där kartan bara har
 * hav, i meter. Samma gräns som AVSKILT_MIN_SNAP_M i landMask.ts: en linje
 * som slutar längre bort än så från nålen är värre än ingen linje.
 */
const MAX_TILL_HAVET_M = 500

/**
 * Inlandsspärren för en av ruttens ändar, i den låsta sträckan (2026-12-31).
 *
 * Stockholm: som förut. Punkten ligger inom 5 km från en nod i ledgrafen,
 * eller är en hamn i vår lista som inte ligger i en insjö. Kartan kan inte
 * svara där, för Mälaren och andra sjöar är vatten i den.
 *
 * En sträcka där kartan bara har hav (baraHav): kartan svarar. Rutten ska
 * börja inom 500 m från punkten. MÄTT 2026-12-31 söder om Landsort: ledgrafen
 * är gles där, och en punkt i öppet hav utanför Arkösund stoppades av
 * 5 km-regeln fast den ligger i vatten. Med kartan går den igenom, och
 * Söderköping, Glan och Norrköpings centrum stoppas.
 */
function andenVidHavet(lat: number, lng: number): boolean {
  if (lastStracka()?.baraHav) {
    const p = ruttensAndpunkt(lat, lng)
    return p !== null && haversineKm(lat, lng, p[0], p[1]) * 1000 <= MAX_TILL_HAVET_M
  }
  return isNearShore(lat, lng) || isKnownSeaHarbour(lat, lng)
}

export function findSeaPathWithQuality(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
  val: SokVal = {},
): { path: Array<[number, number]> | null; quality: RouteQuality } {
  // 2026-12-31: en rutt mellan två kuststräckor läggs ihop i skarven (skarv.ts).
  // Annars söks och kontrolleras hela rutten i en och samma sträckas karta.
  const o = overgangFor(startLat, startLng, endLat, endLng)
  if (o) return sokMellanStrackor(o, startLat, startLng, endLat, endLng, val)
  return iStracka(
    strackaFor(startLat, startLng, endLat, endLng),
    () => sokInomStracka(startLat, startLng, endLat, endLng, val),
  )
}

/**
 * En rutt mellan två kuststräckor: två ben som möts i en port i överlappet
 * (skarv.ts). Varje ben söks i rutnätet i sin sträckas karta och kontrolleras
 * mot land där. Ledgrafen, hamnskarvningen och den raka linjen används inte:
 * de känner inte rastret, och en port ligger i öppet vatten långt från
 * närmaste nod.
 */
function sokMellanStrackor(
  o: Overgang,
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
  val: SokVal,
): { path: Array<[number, number]> | null; quality: RouteQuality } {
  const INGEN = { path: null, quality: 'unavailable' as const }
  const fardig = val.utanFardiga ? null : lookupPrecomputed(startLat, startLng, endLat, endLng)
  if (fardig) return { path: fardig, quality: 'precomputed' }
  // Samma spärrar för ruttens två ändar som i en sträcka (steg 0 och 0b i sokSjovag).
  const [sStart, sMal] = o.borjarI === 'a' ? [o.a, o.b] : [o.b, o.a]
  if (iStracka(sStart, () => vidAvskiltVatten(startLat, startLng)) || iStracka(sMal, () => vidAvskiltVatten(endLat, endLng))) return INGEN
  if (!iStracka(sStart, () => andenVidHavet(startLat, startLng)) || !iStracka(sMal, () => andenVidHavet(endLat, endLng))) return INGEN
  // Sökningens ruta: `marginal` är rutans marginal delad med hela ruttens
  // avstånd i rutor (sokIStorreRuta i hojdsokning.ts). Ett ben är kortare än
  // rutten, så talet räknas om per ben. Marginalen i rutor blir densamma.
  const rutor = (p: [number, number], q: [number, number]): number =>
    Math.max(1, Math.abs(p[0] - q[0]) * 111_320 / 25, Math.abs(p[1] - q[1]) * 111_320 * Math.cos((p[0] * Math.PI) / 180) / 25)
  const marginalRutor = val.marginal === undefined ? undefined : val.marginal * rutor([startLat, startLng], [endLat, endLng])
  const ben = (s: Kuststracka, a: [number, number], b: [number, number]): Array<[number, number]> | null => {
    // Ett färdigräknat ben mellan en hamn och en port, om det finns (skarvben.ts).
    if (!val.utanFardiga && marginalRutor === undefined) {
      const fardigt = fardigtBen(o, s, a, b)
      if (fardigt) return fardigt
    }
    return sokSkarvben(s, a, b, marginalRutor === undefined ? undefined : marginalRutor / rutor(a, b))
  }
  const slutMs = val.skarvSlutMs ?? Date.now() + SKARV_TID_MS
  const fogad = sokOverSkarv(o, [startLat, startLng], [endLat, endLng], ben, {
    slutMs,
    sistaMs: slutMs + SKARV_SISTA_MS,
    uppskatta: (sida, punkt, port) => uppskattaBen(o, sida, punkt, port),
  })
  if (!fogad) return INGEN
  // Långa ben delas, så att strecket kartan ritar följer linjen som är
  // kontrollerad (DET SOM RITAS ÄR DET SOM KONTROLLERATS i skarv.ts).
  const path = fortata(fogad)
  // Hela vägen mot land, som den lämnas ut, delsträcka för delsträcka i en
  // karta som täcker den (validatePathLand i kuststrackor.ts). Varje bit är
  // redan kontrollerad i kartan den söktes i, så det här ska aldrig slå
  // till: det är en sista spärr, som för de färdigräknade rutterna.
  const hel = validatePathLand(path)
  if (!hel.ok) {
    logger.warn('seaPathfinder', `väg över skarven ${o.id} underkänd av landkontrollen (${hel.crossesAt ?? ''}), ingen rutt lämnas ut`)
    return INGEN
  }
  return { path, quality: 'grid' }
}

/**
 * Ett ben av en rutt mellan två kuststräckor: rutnätets väg mellan två
 * punkter i sträckans karta, kontrollerad mot land där. Null när ingen väg
 * finns. Också för scripts/bygg-skarvben.ts, som räknar de färdiga benen.
 */
export function sokSkarvben(s: Kuststracka, a: [number, number], b: [number, number], marginal?: number): Array<[number, number]> | null {
  return iStracka(s, () => {
    const vag = findPathViaGrid(a[0], a[1], b[0], b[1], marginal)
    if (!vag) return null
    if (!validatePathLand(vag).ok) {
      logger.info('seaPathfinder', `ben i ${s.id} underkänt av landkontrollen, porten ger ingen väg`)
      return null
    }
    return vag
  })
}

/** Sökningen i en sträcka, med sträckan låst (iStracka): varje kartanrop går i samma karta. */
function sokInomStracka(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
  val: SokVal,
): { path: Array<[number, number]> | null; quality: RouteQuality } {
  // 2026-12-24 (kort de47716f): landkontrollen sitter HÄR, i biblioteket, och
  // gäller varje steg. Förut validerade bara waypoint-steget sin egen väg.
  // Hamnskarvningen (steg 4) lämnade ut sin väg okontrollerad, och det var
  // /api/route/calculate och /api/route/via som fångade den i efterhand.
  // Uppmätt samma dag från Strömkajen: Flaten, Tullingesjön, Magelungen,
  // Drevviken, Ältasjön, Albysjön, Ekerö, Sigtuna och Uppsala gav alla
  // quality 'waypoint' med en fyrpunktslinje rakt över land. En ny anropare
  // som glömde kontrollen hade ritat den. Nu lämnar ingen väg den här
  // funktionen utan att ha klarat validatePathLand. Utfallet för de två
  // API:erna är oförändrat: de underkände samma vägar med samma kontroll.
  const funnen = sokSjovag(startLat, startLng, endLat, endLng, val)
  if (funnen.path === null) return { path: null, quality: funnen.quality }
  const kontroll = validatePathLand(funnen.path)
  if (!kontroll.ok) {
    logger.info(
      'seaPathfinder',
      `${funnen.quality}-väg underkänd av landkontrollen vid ${kontroll.crossesAt}, ingen rutt lämnas ut`,
    )
    return { path: null, quality: 'unavailable' }
  }
  // En skarvad väg (steg 4 och 5) är räta linjer mellan närmaste noder. Det
  // enda som skiljer den från en gissning är landkontrollen, och utanför
  // rastrets täckning kontrollerar den ingenting: "ok" är då tomt. Uppmätt
  // 2026-12-24 på svalla.se: Göteborg → Marstrand gav en fyrpunktslinje rakt
  // över Hisingen med quality 'waypoint', som ruttsidan ritar streckad och
  // kallar "Grov sjöled via huvudleder". Samma sak för Marstrand → Smögen,
  // Saltholmen → Styrsö, Strömstad → Sydkoster, Lysekil → Fiskebäckskil och
  // Karlskrona → Aspö. Sidans egen text för läget säger det motsatta:
  // "Utanför den ritar vi hellre ingen rutt än en vi inte kan stå för."
  // Därför lämnas en skarvad väg bara ut när hela vägen är kontrollerad.
  // Lyfts genom att bygga landraster för området (scripts/build-land-mask.mjs
  // och scripts/build-land-raster.mjs): då blir täckningen full även där.
  if (funnen.skarvad && kontroll.coverage !== 'full') {
    logger.info('seaPathfinder', `skarvad väg utanför rastrets täckning (${kontroll.coverage}), ingen rutt lämnas ut`)
    return { path: null, quality: 'unavailable' }
  }
  // En väg som rutnätet inte har byggt (farledsgrafen, hamnskarvningen, rak
  // linje) har bara klarat grovkontrollen ovan, och den släpper igenom land
  // som är smalare än cirka 175 m. Uppmätt 2026-12-24 över alla hamnpar i
  // ruttplaneraren: Riddarholmen → Saltsjöqvarn gav en fyrpunktslinje förbi
  // Slussen, 212 m land i rad, med quality 'waypoint'. Den direkta rutten
  // stoppas av slusskontrollen i /api/route/calculate, men /api/route/via har
  // ingen sådan och lämnade ut linjen. Därför ska en väg som inte kommer från
  // rutnätet eller de förberäknade rutterna ligga i rastervatten cell för
  // cell, samma mått som rutnätets egna vägar håller. Slussar är stängda i
  // rastret, så ingen linje förbi en sluss klarar det. Punkter utanför
  // rastrets täckning kan inte bedömas och berörs inte.
  if (funnen.quality === 'waypoint') {
    const vatten = vagIRastervatten(funnen.path)
    if (!vatten.ok) {
      logger.info('seaPathfinder', `waypoint-väg går över land på cellnivå vid ${vatten.landVid}, ingen rutt lämnas ut`)
      return { path: null, quality: 'unavailable' }
    }
  }
  return { path: funnen.path, quality: funnen.quality }
}

/**
 * Själva sökningen, steg för steg. Anropas bara av sokInomStracka, som
 * kontrollerar svaret mot land. skarvad = vägen är räta linjer mellan närmaste
 * noder (steg 4 och 5), inte en väg längs farledsgrafen eller rutnätet.
 */
function sokSjovag(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
  val: SokVal,
): { path: Array<[number, number]> | null; quality: RouteQuality; skarvad?: boolean } {
  // 0. Inlandsspärr (återinförd 2026-08-19): en punkt >5 km från närmsta
  //    saltvattens-waypoint är genuint inland (insjö/fastland) — båtrutt är
  //    fysiskt omöjlig. isNearShore skrevs för detta 2026-05-23 men blev
  //    föräldralös när sista-utvägssteget lades till 2026-05-27; safety-
  //    testerna (Tullinge → unavailable) har varit röda sedan dess.
  //    Kustnära mål (<5 km) berörs INTE — de tas fortsatt av harbor-snap.
  //
  //    2026-09-29 (kort d986cb85): spärren mäter avstånd till närmsta
  //    WAYPOINT, inte till vatten. I västra Mälaren är waypoint-grafen gles:
  //    Färentuna (Skarven) ligger 6,8 km och Stallarholmen 9,2 km från
  //    närmsta waypoint fast båda är hamnar i vatten. Följd, uppmätt i
  //    produktion: varenda rutt till eller från de två svarade
  //    "no_sea_route" sedan de lades till, trots att rastret hittar väg
  //    (Stadshuskajen → Stallarholmen 74 km). Därför (a) kontrolleras
  //    precompute FÖRE spärren — en färdigräknad rutt i filen är i sig
  //    bevis på vatten — och (b) undantas hamnar ur vår egen lista som är
  //    märkta malaren/saltsjon. Insjöhamnar (water: 'insjo', Tullinge) är
  //    inte undantagna: spärren är skriven för dem.
  const precompFirst = val.utanFardiga ? null : lookupPrecomputed(startLat, startLng, endLat, endLng)
  if (precompFirst) return { path: precompFirst, quality: 'precomputed' }

  // 0b. Hamn vid vatten som masken inte förbinder med havet (2026-12-16,
  //     Nacka Strand → Hammarby Sjöstad slutade i Svindersviken, 1,0 km från
  //     målet). Varje steg nedan snappar då till vatten i en annan vik och
  //     ritar en linje som slutar på fel ställe. Se vidAvskiltVatten.
  if (vidAvskiltVatten(startLat, startLng) || vidAvskiltVatten(endLat, endLng)) {
    return { path: null, quality: 'unavailable' }
  }

  if (!andenVidHavet(startLat, startLng) || !andenVidHavet(endLat, endLng)) {
    return { path: null, quality: 'unavailable' }
  }

  // 2. Grid-A* med land-mask
  let path = findPathViaGrid(startLat, startLng, endLat, endLng, val.marginal)
  if (path) return { path, quality: 'grid' }
  if (val.baraRaster) return { path: null, quality: 'unavailable' }

  // 3. Waypoint-Dijkstra över hela OSM-grafen (30K noder + 41K edges)
  path = findPathViaWaypoints(startLat, startLng, endLat, endLng)
  if (path) return { path, quality: 'waypoint' }

  // 4. Harbor-skarvning: hitta närmsta harbor till start och end, kör Dijkstra
  // mellan dem på OSM-grafen. Användaren får ALLTID en rutt.
  // 2026-05-27: vi accepterar att rutter inåt fastland kommer att gå via
  // närmsta hamn + interpolerat segment till slutpunkten. Det är bättre att
  // visa NÅGOT än "kan inte beräkna" för 90 % av Sveriges destinationer.
  // Skarven är inte kontrollerad mot land här: det gör findSeaPathWithQuality
  // innan något lämnas ut (2026-12-24).
  const harborPath = findPathViaHarborSnap(startLat, startLng, endLat, endLng)
  if (harborPath) return { path: harborPath, quality: 'waypoint', skarvad: true }

  // 5. Sista utväg — rak linje, men BARA om den inte korsar land
  //    (2026-08-19: tidigare returnerades linjen även när mittpunkter låg
  //    på land, med kommentaren "unavailable returneras ALDRIG" — det bröt
  //    säkerhetskontraktet från 2026-05-23. Hellre "ingen rutt" än en
  //    linje över en ö.)
  const straight: Array<[number, number]> = [[startLat, startLng], [endLat, endLng]]
  if (validatePathLand(straight).ok) {
    return { path: straight, quality: 'waypoint', skarvad: true }
  }
  return { path: null, quality: 'unavailable' }
}

/**
 * 2026-05-27: Skarvning via närmsta hamn. När ingen direkt Dijkstra-path finns
 * mellan start och slut (t.ex. start är inland), så hittar vi närmsta saltvatten-
 * hamn till var och en av punkterna och kör Dijkstra mellan dem på OSM-grafen.
 * Resultatet skarvas: start → harbor_A → (Dijkstra) → harbor_B → end.
 */
function findPathViaHarborSnap(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
): Array<[number, number]> | null {
  const all = getAllWaypoints()

  // Hitta närmsta hamn (inte färry-nod) för start och end
  let nearestStartHarbor: SeaWaypoint | null = null
  let nearestEndHarbor: SeaWaypoint | null = null
  let minStartDist = Infinity
  let minEndDist = Infinity

  for (const wp of all) {
    const d1 = haversineKm(startLat, startLng, wp.lat, wp.lng)
    const d2 = haversineKm(endLat, endLng, wp.lat, wp.lng)
    if (d1 < minStartDist) { minStartDist = d1; nearestStartHarbor = wp }
    if (d2 < minEndDist) { minEndDist = d2; nearestEndHarbor = wp }
  }

  if (!nearestStartHarbor || !nearestEndHarbor) return null

  // Kör Dijkstra mellan de två närmsta hamnarna
  const harborToHarbor = findPathViaWaypoints(
    nearestStartHarbor.lat, nearestStartHarbor.lng,
    nearestEndHarbor.lat, nearestEndHarbor.lng,
  )

  if (!harborToHarbor || harborToHarbor.length < 2) {
    // Sista utväg: skarva start → start_harbor → end_harbor → end (3 segment)
    return [
      [startLat, startLng],
      [nearestStartHarbor.lat, nearestStartHarbor.lng],
      [nearestEndHarbor.lat, nearestEndHarbor.lng],
      [endLat, endLng],
    ]
  }

  // Lägg på interpolation: start → harborToHarbor → end
  return [
    [startLat, startLng],
    ...harborToHarbor,
    [endLat, endLng],
  ]
}

/**
 * Returnerar metadata om en rutt — om den är pre-computed och validerad
 * eller om den genererades live (mindre garanterad).
 */
export function getRouteMetadata(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
): { precomputed: boolean; verified: boolean } {
  const precomp = lookupPrecomputed(startLat, startLng, endLat, endLng)
  return {
    precomputed: precomp !== null,
    verified: precomp !== null,
  }
}

/**
 * Beräkna vinkelrätt avstånd (cross-track) från en punkt till en path
 * Används för planera-stenen positionen längs vägen
 */
export function crossTrackDistanceToPath(
  pointLat: number,
  pointLng: number,
  path: Array<[number, number]>,
): { distKm: number; tAlongPath: number } {
  let minDist = Infinity
  let minT = 0
  let totalLengthBefore = 0
  let totalPathLength = 0

  // Först räkna total väglängd
  for (let i = 0; i < path.length - 1; i++) {
    const [lat1, lng1] = path[i]!
    const [lat2, lng2] = path[i + 1]!
    totalPathLength += haversineKm(lat1, lng1, lat2, lng2)
  }

  // Sedan hitta närmaste punkt på vägen
  for (let i = 0; i < path.length - 1; i++) {
    const [lat1, lng1] = path[i]!
    const [lat2, lng2] = path[i + 1]!

    // Enkel projektion (använd samma ekvidistanta approximation som planner.ts)
    const scale = Math.cos(((lat1 + lat2) / 2) * DEG_TO_RAD)
    const ax = lng1 * scale,
      ay = lat1
    const bx = lng2 * scale,
      by = lat2
    const px = pointLng * scale,
      py = pointLat

    const dx = bx - ax,
      dy = by - ay
    const lenSq = dx * dx + dy * dy

    let t = 0
    if (lenSq > 0) {
      t = ((px - ax) * dx + (py - ay) * dy) / lenSq
      t = Math.max(0, Math.min(1, t))
    }

    const closestX = ax + t * dx
    const closestY = ay + t * dy

    const dLat = (py - closestY) * (Math.PI / 180) * EARTH_R_KM
    const dLng = (px - closestX) * (Math.PI / 180) * EARTH_R_KM
    const segDist = Math.sqrt(dLat * dLat + dLng * dLng)

    if (segDist < minDist) {
      minDist = segDist
      const segmentLength = haversineKm(lat1, lng1, lat2, lng2)
      minT = (totalLengthBefore + t * segmentLength) / totalPathLength
    }

    totalLengthBefore += haversineKm(lat1, lng1, lat2, lng2)
  }

  return { distKm: minDist, tAlongPath: minT }
}
