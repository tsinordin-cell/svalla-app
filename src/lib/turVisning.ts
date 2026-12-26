import type { Tour, TourWaypoint } from '@/lib/supabase'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { turTitel } from '@/lib/turTitel'
import { MAX_STOPP_KM } from '@/lib/stoppNara'

/**
 * Vad som visas av en tur i tabellen tours (2026-12-25).
 *
 * MÄTT 2026-12-25: de 13 turernas fritext saknar källor och en del är fel. Dalarö till Ornö
 * sade "en öde ö" och att man kan "köra dit landvägen". Ön har 235 folkbokförda
 * (src/app/o/scb-oar.generated.ts) och nås med bilfärja (källraderna för orno i
 * src/app/o/island-data.ts). Sju av matstoppen finns inte i vår egen platsdatabas.
 *
 * Därför visas inte usp, insider_tip, highlights, food_stops, hamn_profil, bad_profil och
 * log_suggestions. I stället visas ösidans egen rad om målet, som är källbelagd, och en länk
 * dit. Kolumnerna står kvar i databasen: den som belägger en text kan släppa fram den här.
 */

/** Turens mål som ösida. Turer utan ö-mål (Björkviken, Nacka strand) saknas med flit. */
export const TUR_MALO: Record<string, string> = {
  'dalarö-ornö': 'orno',
  'furusund-singö-weekend': 'singo',
  'ingarö-kajak-rundtur': 'runmaro',
  'norrtälje-arholma': 'arholma',
  'nynäshamn-utö': 'uto',
  'stavsnäs-bullerö': 'bullero',
  'stavsnäs-grinda': 'grinda',
  'stavsnäs-möja-rundtur': 'moja',
  'stockholm-fjaderholmarna': 'fjaderholmarna',
  'stockholm-sandhamn': 'sandhamn',
  'stockholm-vaxholm': 'vaxholm',
}

/**
 * En ände eller ett stopp på turens linje: en hamn i ruttplaneraren (id i
 * src/lib/planner-client.ts), eller ett eget läge [lat, lng] med källa.
 */
export type TurAnde = string | readonly [number, number]

/**
 * Turens väg, i turordning. Linjen på turens karta och delningsbild räknas
 * mellan lägena av samma ruttmotor som Planera (src/lib/turLinje.ts). En tur
 * som saknas här får ingen linje, bara sina stopp.
 *
 * 2026-12-26: förut ritades raka streck mellan handsatta punkter i tabellen
 * tours. MÄTT samma dag mot kartans vattenytor, prov var femte meter:
 * Stockholm till Sandhamn gick 34 av 49 km över land, Vaxholm 12 av 18 km och
 * Fjäderholmarna 3,8 av 5,8 km. Linjerna nedan är provade på samma sätt,
 * ändarna inräknade: 0 m över land. Talen är låsta i turLinje.test.ts.
 *
 * Vaxholm går till gästhamnen med eget läge, inte till planerarens hamn
 * Vaxholm. Den ligger mitt på Vaxön, 280 m från vattnet, och rutten dit slutar
 * vid öns sydvästra strand 1,5 km från staden (MÄTT 2026-12-26). Byt till
 * hamnens id när planerarens läge är rättat.
 */
export const TUR_HAMNAR: Record<string, readonly TurAnde[]> = {
  'stockholm-fjaderholmarna': ['stromkajen', 'fjaderholmarna'],
  'stockholm-sandhamn': ['stromkajen', 'sandhamn'],
  // KÄLLA: OpenStreetMap n282186126, "Waxholms Gästhamn Café", Västerhamnsplan
  // i Vaxholm, läst 2026-12-26. Kaféet ligger vid gästhamnen i Västerhamnen;
  // ruttmotorn går till närmaste vatten, 81 m därifrån.
  'stockholm-vaxholm': ['stromkajen', [59.40059, 18.35032]],
}

/** Avståndet i km från en punkt till en sträcka, och hur långt in på sträckan (0 till 1) den närmaste punkten ligger. */
function tillStracka(lat: number, lng: number, a: readonly [number, number], b: readonly [number, number]): { km: number; t: number } {
  const k = Math.cos((lat * Math.PI) / 180) * 111.32
  const ax = (a[1] - lng) * k, ay = (a[0] - lat) * 111.32
  const dx = (b[1] - a[1]) * k, dy = (b[0] - a[0]) * 111.32
  const l2 = dx * dx + dy * dy
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2))
  return { km: Math.hypot(ax + t * dx, ay + t * dy), t }
}

/**
 * Platserna längs turen, högst `max`, i den ordning man möter dem.
 *
 * En plats räknas som längs turen när den ligger högst MAX_STOPP_KM från den
 * ritade linjen: samma gräns som Planera använder (src/lib/stoppNara.ts, Tom
 * 2026-12-13). Utan linje gäller avståndet till turens stopp.
 *
 * Urvalet sprids över hela turen: linjen delas i `max` lika långa delar och
 * den plats som ligger närmast linjen i varje del väljs först. Blir det
 * platser över fylls listan med dem som ligger närmast målet, för det är där
 * man går i land.
 *
 * 2026-12-26: förut räknades fem sjömil från turens handsatta punkter, och de
 * fem första i databasens ordning visades. MÄTT samma dag: Stockholm till
 * Sandhamn visade Dyviken på Ingarö, 12 km från sjövägen.
 */
export function platserLangsTuren<T extends { id: string; latitude?: number | null; longitude?: number | null }>(
  platser: T[],
  linje: readonly (readonly [number, number])[] | null,
  stopp: readonly { lat: number; lng: number }[],
  max = 5,
): T[] {
  const vag: readonly (readonly [number, number])[] = linje && linje.length >= 2 ? linje : stopp.map(s => [s.lat, s.lng] as const)
  if (vag.length === 0 || max <= 0) return []
  const harLinje = !!linje && linje.length >= 2

  // Varje sträckas början, räknat i km från start. Utan linje är vägen bara
  // stoppen, och läget längs turen är stoppets nummer.
  const fore: number[] = [0]
  for (let i = 1; i < vag.length; i++) {
    fore.push(fore[i - 1]! + (harLinje ? tillStracka(vag[i - 1]![0], vag[i - 1]![1], vag[i]!, vag[i]!).km : 1))
  }
  const langd = fore[fore.length - 1]! || 1

  const mal = vag[vag.length - 1]!
  const nara: { plats: T; km: number; langs: number; kmTillMal: number }[] = []
  for (const plats of platser) {
    const lat = plats.latitude, lng = plats.longitude
    if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) continue
    let km = Infinity, langs = 0
    for (let i = 0; i < vag.length; i++) {
      // Med linje: avståndet till sträckan fram till nästa punkt. Utan: till stoppet.
      const b = harLinje && i + 1 < vag.length ? vag[i + 1]! : vag[i]!
      const d = tillStracka(lat, lng, vag[i]!, b)
      if (d.km < km) { km = d.km; langs = fore[i]! + (harLinje && i + 1 < vag.length ? d.t * (fore[i + 1]! - fore[i]!) : 0) }
    }
    if (km <= MAX_STOPP_KM) nara.push({ plats, km, langs, kmTillMal: tillStracka(lat, lng, mal, mal).km })
  }

  const narmastForst = (a: typeof nara[number], b: typeof nara[number]) => a.km - b.km || (a.plats.id < b.plats.id ? -1 : 1)
  const valda = new Set<typeof nara[number]>()
  for (let del = 0; del < max; del++) {
    const fran = (langd * del) / max, till = (langd * (del + 1)) / max
    const iDelen = nara.filter(n => n.langs >= fran && (n.langs < till || (del === max - 1 && n.langs <= till)))
    const bast = iDelen.sort(narmastForst)[0]
    if (bast) valda.add(bast)
  }
  for (const n of [...nara].sort((a, b) => a.kmTillMal - b.kmTillMal || narmastForst(a, b))) {
    if (valda.size >= max) break
    valda.add(n)
  }
  return [...valda].sort((a, b) => a.langs - b.langs || narmastForst(a, b)).map(n => n.plats)
}

/**
 * Turens stopp på kartan: de namngivna punkterna med giltigt läge. Punkter
 * utan namn var hörnen i den handsatta linjen och ritas inte längre.
 */
export function turStopp(waypoints: unknown): TourWaypoint[] {
  if (!Array.isArray(waypoints)) return []
  return waypoints.filter((w): w is TourWaypoint =>
    !!w && typeof w === 'object' &&
    typeof (w as TourWaypoint).lat === 'number' && Number.isFinite((w as TourWaypoint).lat) &&
    typeof (w as TourWaypoint).lng === 'number' && Number.isFinite((w as TourWaypoint).lng) &&
    typeof (w as TourWaypoint).name === 'string' && (w as TourWaypoint).name!.trim() !== '')
}

export function turMal(slug: string): { slug: string; namn: string; rad: string } | null {
  const o = ALL_ISLANDS.find(i => i.slug === TUR_MALO[slug])
  return o ? { slug: o.slug, namn: o.name, rad: o.tagline } : null
}

export function turIngress(t: Pick<Tour, 'slug' | 'start_location' | 'destination'>): string {
  return turMal(t.slug)?.rad ?? `Tur från ${t.start_location} till ${t.destination}.`
}

/** Beskrivningen i Google och vid delning. Utan ö-mål säger ingressen redan från och till. */
export function turMeta(t: Pick<Tour, 'slug' | 'start_location' | 'destination'>): string {
  const mal = turMal(t.slug)
  return mal ? `${t.start_location} till ${t.destination}. ${mal.rad}` : turIngress(t)
}

/** Turen som besökaren ska se den. Används av både listan och tursidan. */
export function visaTur<T extends Tour>(t: T): T {
  return {
    ...t,
    title: turTitel(t.title),
    usp: turIngress(t),
    insider_tip: null,
    highlights: [],
    food_stops: [],
    hamn_profil: [],
    bad_profil: [],
    log_suggestions: [],
  }
}
