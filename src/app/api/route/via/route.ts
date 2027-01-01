/**
 * POST /api/route/via — sjöväg från start till mål via valda stopp
 * (2026-12-12, Max punkt 3). Se lib/viaRutt.ts för hur sträckorna sätts ihop.
 *
 * Varje sträcka räknas med samma funktion och samma landkontroll som
 * /api/route/calculate. Alla sträckor räknas i ett anrop: en sträcka tog i
 * snitt 23 ms och som mest 0,4 s (uppmätt lokalt 2026-12-12, 153 sträckor),
 * och ett anrop per sträcka hade slagit i gränsen på 30 anrop i minuten.
 *
 * Ingen databascache: vägen beror på vilka stopp besökaren valt, och den
 * sparade vägen på rutten är den direkta. Bara minnescache per sträcka.
 *
 * Båtens höjd (2026-12-30): skickar klienten batHojdM och vägen går under en
 * fast bro som är för låg för båten, räknas vägen om med de broarna stängda
 * (src/lib/hojdsokning.ts). Svaret säger i fältet hojd vilka broar som
 * undveks, eller att ingen väg hittades som båten går under. Med batHojdM får
 * listan med stopp vara tom: så får också en direkt väg som inte är ett
 * färdigräknat hamnpar sin väg för båtens höjd.
 */

import { NextRequest, NextResponse } from 'next/server'
import { findSeaPathWithQuality } from '@/lib/seaPathfinder'
import { validatePathLand } from '@/lib/kuststrackor'
import { checkRateLimit } from '@/lib/rateLimit'
import { logger } from '@/lib/logger'
import { passagerLangsRutt, tillKlient } from '@/lib/farbaraPassager'
import { skyddsomradenLangsRutt } from '@/lib/skyddsomraden'
import { ruttCacheNyckel } from '@/lib/ruttCache'
import { beraknaViaRutt, MAX_STOPP, type Punkt, type Sjovag } from '@/lib/viaRutt'
import { strackbok, tolkaBatHojd, vagEfterHojd, type HojdSvar } from '@/lib/hojdsokning'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const _strackor = new Map<string, Sjovag>()

/**
 * Så länge efter anropets början får räkningen för båtens höjd börja på en ny
 * sökning. Funktionen bryts efter 60 s (maxDuration). MÄTT 2026-12-30: en
 * enskild sökning tar som mest 7 s här, så en påbörjad hinner klart. När
 * tiden är slut säger svaret att vägen inte är räknad för höjden. Sträckor
 * som hann räknas ligger kvar i minnet till nästa försök.
 */
const HOJD_BUDGET_MS = 25_000

function strackaMedCache(a: Punkt, b: Punkt): Sjovag {
  const nyckel = ruttCacheNyckel(a[0], a[1], b[0], b[1])
  const finns = _strackor.get(nyckel)
  if (finns) return finns
  const r = findSeaPathWithQuality(a[0], a[1], b[0], b[1]) as Sjovag
  if (_strackor.size > 2000) _strackor.clear()
  _strackor.set(nyckel, r)
  return r
}

const arKoordinat = (lat: unknown, lng: unknown) =>
  typeof lat === 'number' && typeof lng === 'number' &&
  Number.isFinite(lat) && Number.isFinite(lng) &&
  lat >= 54 && lat <= 70 && lng >= 4 && lng <= 32

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      ?? req.headers.get('x-real-ip')
      ?? 'unknown'
    if (!(await checkRateLimit(`route-via:${ip}`, 30, 60_000))) {
      return NextResponse.json({ error: 'För många förfrågningar' }, { status: 429 })
    }

    const body = await req.json() as {
      startLat?: unknown; startLng?: unknown; endLat?: unknown; endLng?: unknown
      via?: Array<{ lat?: unknown; lng?: unknown }>
      batHojdM?: unknown
    }
    const via = Array.isArray(body.via) ? body.via : []
    // Båtens höjd över vattnet i meter. Utanför det rimliga räknas den som inte angiven.
    const batHojdM = tolkaBatHojd(body.batHojdM)
    if (
      !arKoordinat(body.startLat, body.startLng) || !arKoordinat(body.endLat, body.endLng) ||
      (via.length === 0 && batHojdM === null) || via.length > MAX_STOPP ||
      !via.every(v => arKoordinat(v?.lat, v?.lng))
    ) {
      return NextResponse.json({ error: 'Ogiltiga punkter' }, { status: 400 })
    }

    const punkter: Punkt[] = [
      [body.startLat as number, body.startLng as number],
      ...via.map(v => [v.lat as number, v.lng as number] as Punkt),
      [body.endLat as number, body.endLng as number],
    ]

    const t0 = Date.now()
    // Boken minns den vanliga vägens sträckor: räkningen för båtens höjd behåller dem som inte går under en stängd bro.
    const bok = strackbok(strackaMedCache)
    const r = beraknaViaRutt(punkter, bok.berakna, p => !validatePathLand(p).ok)
    const ms = Date.now() - t0
    logger.info('route-via', `${via.length} stopp, ${ms} ms, ${r.ok ? r.quality : 'ej nådd ' + r.ejNadd}`)

    if (!r.ok) {
      // ejNadd räknas i punktlistan (0 = start). Klienten vill ha stoppets index.
      return NextResponse.json({ ok: false, ejNaddStopp: r.ejNadd - 1, ms })
    }
    // Går vägen under en fast bro som är för låg för båten? Då räknas den om
    // med de broarna stängda. Hittas ingen sådan väg visas den vanliga, och
    // svaret säger att båten inte går under.
    let path = r.path, quality = r.quality
    let hojd: HojdSvar = null
    if (batHojdM !== null) {
      const t1 = Date.now()
      const svar = vagEfterHojd(punkter, r, batHojdM, { oppen: bok.oppen, slutMs: t0 + HOJD_BUDGET_MS })
      hojd = svar.hojd
      path = svar.path; quality = svar.quality
      if (hojd) logger.info('route-via', `höjd ${batHojdM} m, ${Date.now() - t1} ms, ${svar.lagdOm ? 'lagd om' : 'ejRaknad' in hojd ? 'hann inte' : 'ingen väg'}`)
    }
    return NextResponse.json({
      ok: true,
      path,
      quality,
      passager: passagerLangsRutt(path).map(tillKlient),
      skyddsomraden: skyddsomradenLangsRutt(path),
      hojd,
      ms: Date.now() - t0,
    })
  } catch (err) {
    logger.error('route-via', 'unhandled exception', { error: String(err) })
    return NextResponse.json({ error: 'Serverfel vid ruttberäkning' }, { status: 500 })
  }
}
