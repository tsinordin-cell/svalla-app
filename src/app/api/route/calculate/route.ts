/**
 * POST /api/route/calculate
 *
 * Beräknar en fullkvalitets sjöledsrutt (precomputed → grid-A* → waypoint-Dijkstra).
 * Kallas från klienten asynkront — aldrig från SSR.
 *
 * Timeout: 150 s. Grid-A* kan ta 30-120 s för stora
 * bounding boxes (80 000 noder × 500 polygon-checks via turf.js).
 *
 * Caching — två nivåer:
 *   1. Precomputed JSON (täcker 90%+ par efter cache-expansion) → <1 ms
 *   2. Modul-nivå in-memory Map (Vercel warm Lambda) → <1 ms vid cache-träff
 *   Grid-A* körs bara vid cold start för par som inte finns i precomputed.
 */

export const dynamic = 'force-dynamic'
export const maxDuration = 150 // sekunder. Sänkt från 300 2026-08-12:
// uppmätt värsta fall för grid-A* är 120 s, och varje sekund en funktion
// kör räknas mot Fluid-minnesposten på fakturan ($41 av $94 i juli–aug).
// 150 täcker det uppmätta med marginal men halverar taket för skenande anrop.

import { NextRequest, NextResponse, after } from 'next/server'
import { DEPARTURES, requiresLock, isLandlocked, slussMellanHamnar, hamnensLagen } from '@/lib/planner-client'
import { findSeaPathWithQuality, qualityToConfidence, type RouteQuality } from '@/lib/seaPathfinder'
// Kartfunktionerna hämtas ur registret över kuststräckor, inte ur landMask:
// de svarar då ur den sträckas karta som rutten söks i (kuststrackor.ts).
import { validatePathLand, inMaskCoverage, hasNavigableWaterNear, vidAvskiltVatten, ruttensAndpunkt, sparadVagHaller, sparadForeVagsokningen, vagIRastervatten } from '@/lib/kuststrackor'
import { vidRuttensAndar } from '@/lib/skarv'
import { checkRateLimit } from '@/lib/rateLimit'
import { logger } from '@/lib/logger'
import { passagerLangsRutt, tillKlient } from '@/lib/farbaraPassager'
import { hojdstegFor } from '@/lib/hojdvarianter'
import { skyddsomradenLangsRutt } from '@/lib/skyddsomraden'
import { getAdminClient } from '@/lib/supabase-admin'
import { ruttCacheNyckel, dbCacheGaller, UUID_RE } from '@/lib/ruttCache'

/**
 * Logga rutt-beräkning till route_metrics. Best-effort, blockerar aldrig svaret.
 * Används av admin-vyn för att hitta vilka start/slut-par som ofta faller på
 * grid/waypoint/straight (= kandidater för precomputed-expansion).
 */
function logMetric(payload: {
  startLat: number; startLng: number; endLat: number; endLng: number
  quality: RouteQuality; ms: number; waypointsCount: number
}) {
  try {
    const admin = getAdminClient()
    admin.from('route_metrics').insert({
      start_lat: payload.startLat,
      start_lng: payload.startLng,
      end_lat:   payload.endLat,
      end_lng:   payload.endLng,
      quality:   payload.quality,
      ms:        payload.ms,
      waypoints_count: payload.waypointsCount,
    }).then(({ error }) => {
      if (error) logger.error('route-calculate', 'metric-insert failed', { e: error.message })
    })
  } catch (e) {
    logger.error('route-calculate', 'metric-log threw', { error: String(e) })
  }
}

// ── In-memory route cache (warm Lambda) ────────────────────────────────────
// Nyckel: "lat,lng→lat,lng" (4 decimaler ≈ 11 m precision)
// Värde: beräknad rutt + kvalitet (för att kunna visa rätt disclaimer i UI:n)
// path kan vara null när 'unavailable' returneras — vi cachar även det
// så vi inte kör om grid-A* för par som vi vet inte går.
type CachedRoute = {
  path: Array<[number, number]> | null
  quality: RouteQuality
  validated: boolean
  crossesAt: string | null
}
const _routeCache = new Map<string, CachedRoute>()

const cacheKey = ruttCacheNyckel

// ── Handler ────────────────────────────────────────────────────────────────


/**
 * Varför gick det inte att rita en rutt? Svaret måste vara exakt — en gissning
 * här är värre än tystnad, eftersom användaren tror på det som står.
 *
 *   outside_coverage      punkten ligger utanför den verifierade kustlinjen
 *   harbour_not_in_water  ingen farbar vattenyta vid bryggan (koordinatfel)
 *   lock_required         hamnarna ligger i skilda vattensystem — Mälaren och
 *                         Saltsjön möts bara genom en sluss, och en slussning
 *                         är ingen sjöled som kan ritas
 *   disconnected_water    hamnen ligger vid vatten som masken inte förbinder
 *                         med havet, och närmaste farbara vatten ligger mer än
 *                         500 m bort (2026-12-16, Hammarby Sjöstad). En linje
 *                         hade slutat i fel vik. Se vidAvskiltVatten.
 *   no_sea_route          allt annat: ingen sammanhängande vattenväg hittad
 *
 * lock_required avgörs mot den verifierade hamnlistan i planner-client.ts
 * (region-fältet), inte mot en gissad bounding box.
 */
export type UnavailableReason =
  | 'outside_coverage' | 'harbour_not_in_water' | 'lock_required' | 'no_sea_route'
  | 'landlocked' | 'same_harbour' | 'disconnected_water'

/**
 * Närmaste hamn inom ~600 m — används BARA för att klassificera VARFÖR en
 * rutt är unavailable, aldrig för själva ruttberäkningen.
 *
 * Varför inte 80 m, som slussMellanHamnar i planner-client.ts: sparade rutter fryser sina koordinater vid
 * skapandet, och hamnlistan har korrigerats efteråt (bc1103e4 flyttade 52
 * hamnar). En rutt sparad före korrigeringen missar då 80 m-matchningen och
 * ett slussfall klassas som no_sea_route — den röda rutan "ingen vattenväg
 * hittad" i stället för den lugna slussförklaringen. Uppmätt 2026-08-11:
 * medvetet skeva koordinater (~1 km) gav no_sea_route där exakta gav
 * lock_required. 600 m fångar driften utan att para ihop grannhamnar.
 *
 * 2026-12-27: 71 hamnar flyttades till sina bryggor, 23 av dem mer än 600 m.
 * Avståndet mäts därför till hamnens läge i dag och till de lägen den har
 * haft (hamnensLagen), och det närmaste vinner. Utan det tas en rutt sparad
 * vid gamla Tjockö för Söderarm, och gamla Vaxholm känns inte igen alls.
 */
function hamnNara(lat: number, lng: number) {
  let bast: (typeof DEPARTURES)[number] | null = null
  let bastKm = 0.6
  for (const d of DEPARTURES) {
    for (const [hLat, hLng] of hamnensLagen(d)) {
      const km = haversineKmLokal(lat, lng, hLat, hLng)
      if (km < bastKm) { bast = d; bastKm = km }
    }
  }
  return bast
}
function haversineKmLokal(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371, rad = Math.PI / 180
  const dLat = (bLat - aLat) * rad, dLng = (bLng - aLng) * rad
  const s = Math.sin(dLat/2)**2 + Math.cos(aLat*rad) * Math.cos(bLat*rad) * Math.sin(dLng/2)**2
  return 2 * R * Math.asin(Math.sqrt(s))
}

/**
 * Sant när de två hamnarna ligger i skilda vattensystem — Mälaren respektive
 * Saltsjön. Mellan dem finns bara Slussen och Hammarbyslussen, och en
 * slussning är ingen sjöled. Avgörs mot region-fältet i den verifierade
 * hamnlistan, inte mot en gissad bounding box.
 */
function harbourLockConflict(
  startLat: number, startLng: number, endLat: number, endLng: number,
): boolean {
  const a = hamnNara(startLat, startLng)
  const b = hamnNara(endLat, endLng)
  if (!a || !b) return false
  // 2026-08-05: jämför vattensystem, inte region-strängen. Tullinge-hamnarna
  // stod som region 'Mälaren' men ligger i Tullingesjön — med den gamla
  // jämförelsen hade de räknats som slussfall i stället för som det de är:
  // hamnar utan farbar förbindelse alls.
  if (isLandlocked(a) || isLandlocked(b)) return false
  return requiresLock(a, b)
}

function avgorSkal(
  startLat: number, startLng: number, endLat: number, endLng: number,
): UnavailableReason {
  if (!inMaskCoverage(startLat, startLng) || !inMaskCoverage(endLat, endLng)) {
    return 'outside_coverage'
  }
  // Insjöhamn FÖRE vatten-nära-kollen: en hamn i t.ex. Tullingesjön ligger
  // helt riktigt utanför den farbara masken, men det är inget koordinatfel —
  // sjön saknar förbindelse med havet. Utan den här ordningen fick riktiga
  // insjörutter etiketten "troligen ett fel i vår hamnkoordinat, rapportera
  // gärna", vilket ber användaren felanmäla något som är avsiktligt.
  {
    const a = hamnNara(startLat, startLng)
    const b = hamnNara(endLat, endLng)
    if ((a && isLandlocked(a)) || (b && isLandlocked(b))) {
      return 'landlocked'
    }
  }
  if (vidRuttensAndar(startLat, startLng, endLat, endLng, hasNavigableWaterNear).includes(false)) {
    return 'harbour_not_in_water'
  }
  if (harbourLockConflict(startLat, startLng, endLat, endLng)) {
    return 'lock_required'
  }
  if (avskiltVidNagonAnde(startLat, startLng, endLat, endLng)) {
    return 'disconnected_water'
  }
  return 'no_sea_route'
}

/**
 * Sparade vägar (minnescache och planned_routes.cached_path) räknades före
 * spärren i findSeaPathWithQuality. En sådan väg till eller från en hamn vid
 * avskilt vatten slutar i fel vik och får inte visas, oavsett när den räknades.
 * Cachen ändras inte här: svaret filtreras, raden står kvar som den var.
 * Färdigräknade rutter (precomputed) berörs inte.
 */
function avskildCacheVag(
  quality: RouteQuality, startLat: number, startLng: number, endLat: number, endLng: number,
): boolean {
  if (quality === 'precomputed' || quality === 'unavailable') return false
  return avskiltVidNagonAnde(startLat, startLng, endLat, endLng)
}

/**
 * Ligger ruttens start eller mål vid avskilt vatten? Varje ände frågas i den
 * sträckas karta där den söks (vidRuttensAndar i skarv.ts), som i sökningen.
 */
function avskiltVidNagonAnde(startLat: number, startLng: number, endLat: number, endLng: number): boolean {
  return vidRuttensAndar(startLat, startLng, endLat, endLng, vidAvskiltVatten).includes(true)
}

/**
 * Är en sparad rutnätsväg räknad mot ett äldre raster? Då börjar eller slutar
 * den någon annanstans än en ny beräkning skulle göra, och den räknas om.
 *
 * 2026-12-16: när Danvikskanalen öppnades fick Hammarby Sjöstad en ny
 * slutpunkt i Hammarby sjö, men fyra sparade rutter låg kvar med vägen in i
 * Svindersviken. Utan den här kontrollen hade de visats tills någon tömde
 * cachen för hand. Ändpunkterna kontrolleras bara för 'grid': det är den enda
 * kvaliteten vars ändpunkter följer rastret.
 *
 * 2026-12-26: en sparad väg som går över land i ett av de trånga sunden är
 * också inaktuell, vilken kvalitet den än har (sparadVagHaller i landMask.ts).
 * Den räknas om, och den nya vägen skrivs över den gamla i steg 3. En väg som
 * räknas nu klarar den kontrollen: de färdigräknade rutterna prövas mot den
 * i lookupPrecomputed, farledsgrafens vägar prövas ruta för ruta i hela
 * rastret, och rutnätets vägar dras med en genvägskontroll som är strängare
 * (fri i landMask.ts). Ändpunkterna jämförs med ruttensAndpunkt, som följer
 * samma regel som findPathViaGrid. Därför räknas en väg inte om varje gång.
 * Skulle en nyräknad väg ändå falla, säger spärren efter beräkningen att
 * ingen rutt finns och loggar det.
 *
 * En väg från rutnätet ('grid') prövas dessutom ruta för ruta i hela rastret,
 * inte bara i sunden. Fram till 2026-12-26 provades genvägarna var halva
 * ruta, och en sparad väg kan därför skära hörnet av en landruta var som
 * helst. MÄTT samma dag: alla 1 396 hamnpar som rutnätet räknar klarar
 * kontrollen med dagens kod, så en omräknad väg döms inte ut igen.
 *
 * En färdigräknad väg ('precomputed') prövas likadant sedan 2026-12-26. Då
 * byttes alla 724 färdigräknade rutter mot vägsökningens egna vägar, och
 * testet i src/lib/precomputedRoutes.test.ts håller dem mot samma kontroll.
 * Före dess klarade 82 av 724 den: de var dragna längs stränder, och en väg
 * som sparats då räknas om nästa gång rutten öppnas. Ändpunkterna jämförs
 * inte för dem: en färdigräknad rutt börjar och slutar där filens linje gör
 * det, och det är i vattnet utanför hamnen, inte i hamnens koordinat.
 *
 * 2026-12-26: en väg från rutnätet eller de färdigräknade rutterna som
 * sparades på en rutt före dagens vägsökning räknas också om
 * (sparadForeVagsokningen i landMask.ts). Den håller mot land, men samma
 * sträcka räknad i dag kan vara kortare och gå en annan väg, och rutten ska
 * inte visa en annan linje än planeraren gör. MÄTT samma dag: 33 rutter har
 * en sparad väg, 16 från rutnätet och 17 färdigräknade.
 */
const INAKTUELL_M = 150
function inaktuellCacheVag(
  path: Array<[number, number]> | null, quality: RouteQuality,
  startLat: number, startLng: number, endLat: number, endLng: number,
  sparadVid: string | null = null,
): boolean {
  if (!path || path.length < 2) return false
  if (!sparadVagHaller(path)) return true
  if (quality !== 'grid' && quality !== 'precomputed') return false
  if (sparadForeVagsokningen(sparadVid)) return true
  if (!vagIRastervatten(path).ok) return true
  if (quality !== 'grid') return false
  const ar = (a: [number, number], b: [number, number]) => {
    const dLat = (b[0] - a[0]) * 111_320
    const dLng = (b[1] - a[1]) * 111_320 * Math.cos(a[0] * Math.PI / 180)
    return Math.hypot(dLat, dLng)
  }
  const [s, e] = vidRuttensAndar(startLat, startLng, endLat, endLng, ruttensAndpunkt)
  if (!s || !e) return false
  return ar(path[0]!, s) > INAKTUELL_M || ar(path[path.length - 1]!, e) > INAKTUELL_M
}

/**
 * Förhandsvisningar delar databas med svalla.se. En väg som räknats i en
 * förhandsvisning, med kod som inte är live, får inte sparas på rutten, för
 * då visar svalla.se den innan den godkänts (2026-12-16).
 */
const FAR_SPARA_I_DB = process.env.VERCEL_ENV !== 'preview'

function avskildSvar(source: string) {
  return NextResponse.json({
    path: null, quality: 'unavailable' as RouteQuality, confidence: 0, validated: false,
    crossesAt: null, source, passager: [],
    reason: 'disconnected_water' satisfies UnavailableReason,
  })
}

export async function POST(req: NextRequest) {
  try {
    // Rate limit: max 30 requests/minut per IP
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      ?? req.headers.get('x-real-ip')
      ?? 'unknown'
    if (!(await checkRateLimit(`route-calculate:${ip}`, 30, 60_000))) {
      return NextResponse.json({ error: 'För många förfrågningar' }, { status: 429 })
    }

    const body = await req.json()
    const { startLat, startLng, endLat, endLng, routeId } = body as {
      startLat: number; startLng: number; endLat: number; endLng: number
      routeId?: string  // Optional — om angivet läses/skrivs DB-cache på planned_routes
    }

    if (
      typeof startLat !== 'number' || typeof startLng !== 'number' ||
      typeof endLat   !== 'number' || typeof endLng   !== 'number'
    ) {
      return NextResponse.json({ error: 'Ogiltiga koordinater' }, { status: 400 })
    }

    // Start och mal ar samma hamn. Utan sparren svarade API:t med en
    // "rutt" pa tre waypoint-punkter (uppmatt 2026-08-16: Sigtuna->Sigtuna
    // gav waypoint 3p) - nonsens som dessutom gick att dela via URL.
    // Ett hamnpar ligger narmare an sa (MATT 2026-12-27: Tappstrom och
    // Ekero, 161 m) och far alltsa det har svaret. Narmast darefter ar
    // Tullinges tva hamnar, cirka 470 m. Grov plan approximation racker
    // pa de har avstanden.
    {
      const dLatM = (endLat - startLat) * 111320
      const dLngM = (endLng - startLng) * 111320 * Math.cos(startLat * Math.PI / 180)
      if (Math.sqrt(dLatM * dLatM + dLngM * dLngM) < 200) {
        return NextResponse.json({
          path: null, quality: 'unavailable', confidence: 0, validated: false,
          crossesAt: null, source: 'guard', passager: [],
          reason: 'same_harbour' satisfies UnavailableReason,
        })
      }
    }

    const key = cacheKey(startLat, startLng, endLat, endLng)

    // 1. In-memory cache hit (per Lambda)
    const cachedRad = _routeCache.get(key)
    const cached = cachedRad && !inaktuellCacheVag(cachedRad.path, cachedRad.quality, startLat, startLng, endLat, endLng)
      ? cachedRad : undefined
    if (cached) {
      logger.info('route-calculate', `mem-cache-hit: ${key}`)
      if (avskildCacheVag(cached.quality, startLat, startLng, endLat, endLng)) {
        return avskildSvar('cache')
      }
      // 2026-12-10: en varm lambda svarade ur minnet utan att spara vägen på
      // rutten. Spara den nu om rutten saknar sparad väg och anropets
      // koordinater är ruttens egna (samma villkor som steg 2 och 3).
      //
      // 2026-12-26: också när ruttens sparade väg är inaktuell, till exempel
      // går över land i ett sund. Annars stod rutten kvar utan längd och
      // karta på kortet tills en kall lambda råkade ta anropet.
      if (FAR_SPARA_I_DB && routeId && typeof routeId === 'string' && UUID_RE.test(routeId)) {
        const sparaId = routeId
        after(async () => {
          try {
            const admin = getAdminClient()
            const { data: rad } = await admin.from('planned_routes')
              .select('start_lat, start_lng, end_lat, end_lng, cached_at, cached_path, cached_quality')
              .eq('id', sparaId)
              .maybeSingle()
            if (!rad || !dbCacheGaller(key, rad)) return
            const sparad = (rad.cached_path ?? null) as Array<[number, number]> | null
            const inaktuell = !!rad.cached_at && inaktuellCacheVag(
              sparad, rad.cached_quality as RouteQuality, startLat, startLng, endLat, endLng,
              rad.cached_at as string,
            )
            if (rad.cached_at && !inaktuell) return
            const andring = admin.from('planned_routes')
              .update({
                cached_path: cached.path,
                cached_quality: cached.quality,
                cached_validated: cached.validated,
                cached_at: new Date().toISOString(),
              })
              .eq('id', sparaId)
            // En rutt utan sparad väg skrivs bara om ingen annan hann före.
            const { error } = await (inaktuell ? andring : andring.is('cached_at', null))
            if (error) logger.error('route-calculate', 'db-cache write failed', { routeId: sparaId, error: error.message })
          } catch (e) {
            logger.error('route-calculate', 'db-cache write threw', { error: String(e) })
          }
        })
      }
      return NextResponse.json({
        path: cached.path,
        quality: cached.quality,
        confidence: qualityToConfidence(cached.quality),
        validated: cached.validated,
        crossesAt: cached.crossesAt,
        source: 'cache',
        passager: passagerLangsRutt(cached.path).map(tillKlient),
        // Andra vägar för båtar som inte går under en bro på den här (hojdvarianter.ts).
        hojdsteg: hojdstegFor(cached.path),
        // Områden med tillträdesförbud inom en kilometer från vägen (skyddsomraden.ts).
        skyddsomraden: skyddsomradenLangsRutt(cached.path),
        // Cachen bär inte skälet, men skälet är deterministiskt och billigt.
        // Utan detta visade ett cachat slussfall den röda "ingen vattenväg"-
        // rutan medan samma rutt på kall lambda fick den lugna sluss-texten.
        reason: cached.quality === 'unavailable'
          ? avgorSkal(startLat, startLng, endLat, endLng) : null,
      })
    }

    // 2. DB-cache hit (persistent över cold-starts, 2026-05-23 routing safety layer P2)
    // Bara om routeId angetts — annars vet vi inte vilken planned_routes-rad att läsa.
    // Och bara om anropets koordinater är ruttens egna (granskning 2026-11-22,
    // se lib/ruttCache.ts): annars kunde vem som helst med ruttens id läsa
    // och skriva över dess cachade väg.
    let dbCacheTillaten = false
    if (routeId && typeof routeId === 'string' && UUID_RE.test(routeId)) {
      try {
        const admin = getAdminClient()
        const { data: dbCached } = await admin
          .from('planned_routes')
          .select('start_lat, start_lng, end_lat, end_lng, cached_path, cached_quality, cached_validated, cached_at')
          .eq('id', routeId)
          .maybeSingle()

        dbCacheTillaten = dbCacheGaller(key, dbCached)
        if (!dbCacheTillaten && dbCached) {
          logger.warn('route-calculate', 'routeId med andra koordinater än ruttens: databascachen används inte', { routeId })
        }

        if (dbCacheTillaten && dbCached?.cached_path && dbCached?.cached_quality && dbCached?.cached_at) {
          const dbQuality = dbCached.cached_quality as RouteQuality
          // Validera att DB-quality är aktuell — om legacy 'straight' ligger där,
          // ignorera cache (kommer beräknas om och uppdateras till unavailable).
          const validQualities: RouteQuality[] = ['precomputed', 'grid', 'waypoint', 'unavailable']
          if (validQualities.includes(dbQuality)) {
            const dbPath = dbCached.cached_path as Array<[number, number]> | null
            if (avskildCacheVag(dbQuality, startLat, startLng, endLat, endLng)) {
              return avskildSvar('db-cache')
            }
            if (inaktuellCacheVag(dbPath, dbQuality, startLat, startLng, endLat, endLng, dbCached.cached_at as string)) {
              logger.info('route-calculate', `db-cache inaktuell, räknar om: ${routeId}`)
            } else {
              // Värm in-memory cache också
              _routeCache.set(key, {
                path: dbPath,
                quality: dbQuality,
                validated: !!dbCached.cached_validated,
                crossesAt: null,
              })
              logger.info('route-calculate', `db-cache-hit: ${routeId} (${dbQuality})`)
              return NextResponse.json({
                path: dbPath,
                quality: dbQuality,
                confidence: qualityToConfidence(dbQuality),
                validated: !!dbCached.cached_validated,
                crossesAt: null,
                source: 'db-cache',
                passager: passagerLangsRutt(dbPath).map(tillKlient),
                // Andra vägar för båtar som inte går under en bro på den här (hojdvarianter.ts).
                hojdsteg: hojdstegFor(dbPath),
                // Områden med tillträdesförbud inom en kilometer från vägen (skyddsomraden.ts).
                skyddsomraden: skyddsomradenLangsRutt(dbPath),
                // Samma sak som mem-cachen: skälet räknas om, annars tappas det.
                reason: dbQuality === 'unavailable'
                  ? avgorSkal(startLat, startLng, endLat, endLng) : null,
              })
            }
          }
        }
      } catch (e) {
        logger.error('route-calculate', 'db-cache read failed, falling through to compute', { error: String(e) })
      }
    }

    // 3. Räkna. En färdigräknad rutt slås upp på millisekunder, en sökning tar
    //    från några millisekunder till cirka tio sekunder.
    //
    //    2026-12-26: två hamnar ur listan med en sluss emellan söks inte alls.
    //    Sökningen letade igenom hela skärgården innan den gav upp, upp till
    //    31,7 s uppmätt på svalla.se, och svaret var alltid detsamma. Se
    //    slussMellanHamnar. Skälet (lock_required) avgörs som förut i avgorSkal.
    const t0 = Date.now()
    const { path, quality } = slussMellanHamnar(startLat, startLng, endLat, endLng)
      ? { path: null, quality: 'unavailable' as RouteQuality }
      : findSeaPathWithQuality(startLat, startLng, endLat, endLng)
    const ms = Date.now() - t0

    // Defense in depth: re-validera output mot land-mask innan vi cachar
    // och returnerar. Om en path skulle slippa igenom utan validering, fångar
    // detta steg det. Vi degraderar då quality → unavailable och returnerar null.
    let finalPath = path
    let finalQuality = quality
    let validated = false
    let crossesAt: string | null = null

    if (path !== null) {
      const v = validatePathLand(path)
      if (v.ok) {
        // Verifierad = inga landfel OCH hela vägen inom maskens täckning.
        // Utanför täckning är ett "ok" vakuöst och får inte kallas verifierat.
        validated = v.coverage === 'full'
      } else {
        crossesAt = v.crossesAt ?? null
        finalPath = null
        finalQuality = 'unavailable'
        logger.error('route-calculate', `re-validation failed for ${key}, degraded to unavailable`, {
          quality, crossesAt: v.crossesAt,
        })
      }
    }

    // 2026-12-26: samma krav på en nyräknad väg som på en sparad. Biblioteket
    // prövar redan varje väg mot sunden, så det här ska aldrig slå till. Men
    // en väg som faller här skulle annars sparas, dömas ut som inaktuell vid
    // nästa anrop och räknas om varje gång. Hellre ingen rutt, och en felrad
    // i loggen som säger var.
    if (finalPath !== null && !sparadVagHaller(finalPath)) {
      logger.error('route-calculate', `nyräknad väg går över land i ett sund: ${key}, ingen rutt lämnas ut`, { quality })
      finalPath = null
      finalQuality = 'unavailable'
      validated = false
    }

    // 2026-08-05: sluss-spärren måste gälla ÄVEN när en path producerats.
    //
    // Riddarholmen -> Saltsjöqvarn gav quality='waypoint' med fyra punkter rakt
    // genom Slussen, och validated=true. Valideringen har rätt på sitt eget
    // villkor — segmenten går över vatten — men den känner inte till att
    // Mälaren och Saltsjön ligger på olika nivå och bara möts genom en sluss.
    // En rutt som ser ut som öppet vatten men kräver slussning är en osann
    // rutt, och den är farligare än ingen rutt eftersom den ser verifierad ut.
    //
    // Waypoint-grenen bygger vägen av huvudleder och kringgår därmed rastrets
    // vattenkomponenter, som är det enda som annars stoppar passagen.
    const kraverSluss = harbourLockConflict(startLat, startLng, endLat, endLng)
    if (kraverSluss && finalPath !== null) {
      logger.info('route-calculate', `sluss-spärr: ${key} underkänd trots quality=${finalQuality}`, {
        key, quality: finalQuality, points: finalPath.length,
      })
      finalPath = null
      finalQuality = 'unavailable'
      validated = false
    }

    logger.info('route-calculate', `computed in ${ms} ms, ${finalPath?.length ?? 0} waypoints, quality=${finalQuality}`, {
      key,
      ms,
      points: finalPath?.length ?? 0,
      quality: finalQuality,
      validated,
    })

    // Cacha resultatet i memory (även null-path så vi inte gör om grid-A* på samma par)
    _routeCache.set(key, { path: finalPath, quality: finalQuality, validated, crossesAt })

    // Cacha i DB om routeId angetts (persistent över cold-starts) och
    // koordinaterna är ruttens egna (dbCacheTillaten, se steg 2).
    // Best-effort, icke-blockerande — failar fetch ändå returneras svaret.
    //
    // 2026-12-10: skrivningen kördes som ett löst löfte efter svaret och
    // hann aldrig köras på Vercel. Uppmätt: ingen rutt fick sparad väg efter
    // 2026-11-19, och Frihamnen → Saltsjöbaden räknades (grid, 33 punkter)
    // utan att raden ändrades och utan fellogg. Därför syntes varken längd
    // eller karta på ruttkorten. after() håller funktionen vid liv tills
    // skrivningen är klar, utan att svaret väntar.
    if (FAR_SPARA_I_DB && dbCacheTillaten && routeId && typeof routeId === 'string') {
      const sparaId = routeId
      after(async () => {
        try {
          const { error } = await getAdminClient().from('planned_routes')
            .update({
              cached_path: finalPath,
              cached_quality: finalQuality,
              cached_validated: validated,
              cached_at: new Date().toISOString(),
            })
            .eq('id', sparaId)
          if (error) logger.error('route-calculate', 'db-cache write failed', { routeId: sparaId, error: error.message })
        } catch (e) {
          logger.error('route-calculate', 'db-cache write threw', { error: String(e) })
        }
      })
    }

    // Logga metric (best-effort, icke-blockerande)
    logMetric({
      startLat, startLng, endLat, endLng,
      quality: finalQuality, ms, waypointsCount: finalPath?.length ?? 0,
    })

    const reason = finalQuality === 'unavailable'
      ? avgorSkal(startLat, startLng, endLat, endLng)
      : null

    return NextResponse.json({
      path: finalPath,
      quality: finalQuality,
      reason,
      confidence: qualityToConfidence(finalQuality),
      validated,
      crossesAt,
      source: finalQuality === 'precomputed' ? 'precomputed' : 'computed',
      // Passager med kand djup- eller hojdbegransning som rutten gar igenom.
      // Berakas fran path vid varje svar, aldrig fran cachen - annars saknar
      // gamla cacheposter faltet.
      passager: passagerLangsRutt(finalPath).map(tillKlient),
      // Andra vägar för båtar som inte går under en bro på den här (hojdvarianter.ts).
      hojdsteg: hojdstegFor(finalPath),
      // Områden med tillträdesförbud inom en kilometer från vägen (skyddsomraden.ts).
      skyddsomraden: skyddsomradenLangsRutt(finalPath),
      ms,
    })
  } catch (err) {
    logger.error('route-calculate', 'unhandled exception', { error: String(err) })
    return NextResponse.json({ error: 'Serverfel vid ruttberäkning' }, { status: 500 })
  }
}
