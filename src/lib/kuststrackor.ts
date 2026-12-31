/**
 * Kuststräckorna Svalla har ruttunderlag för, och valet av karta för en rutt
 * (2026-12-31).
 *
 * VARFÖR. Målet är varje rutt längs hela Sveriges kust. Varje sträcka har sin
 * egen landkarta (skapaLandmask i landMask.ts), med rutor som är 25 m på
 * sträckans egen breddgrad. Här står vilka sträckor som finns, och här väljs
 * kartan för en rutt efter var den börjar och slutar. Vägsökningen
 * (seaPathfinder.ts) hämtar sina fem kartfunktioner härifrån i stället för
 * direkt ur Stockholms karta.
 *
 * I DAG finns bara Stockholm. Valet ger då alltid Stockholms karta, också för
 * punkter utanför den, och allt beter sig som förut.
 *
 * ATT TÄNKA PÅ NÄR STRÄCKA TVÅ KOMMER (den oberoende granskningen 2026-12-31)
 *  - Sökningen väljer karta efter anroparens punkter, kontrollerna efter
 *    vägens första och sista punkt. Vägens ändar kan vara flyttade till
 *    närmaste vatten, så i ett överlapp kan de två valen bli olika kartor.
 *  - hojdsokning.ts stänger broar i Stockholms karta och söker sedan härigenom.
 *    Går sökningen i en annan karta är bron inte stängd där.
 *  - Ett test som byter ut ./landMask når inte vägsökningen längre: den går
 *    genom kartobjektet STOCKHOLM.
 *
 * INTE BYGGT ÄN
 *  - En rutt som börjar i en sträcka och slutar i en annan. Den söks i kartan
 *    som täcker starten och får ingen väg. Sträckorna ska överlappa, och
 *    sökningen ska lämna över i överlappet.
 *  - Färdigräknade rutter, farledspunkter och broregister per sträcka. De är
 *    Stockholms.
 */
import { STOCKHOLM, type Landmask } from './landMask'

export type Kuststracka = {
  /** Kort namn utan mellanslag, för loggar och filnamn. */
  id: string
  namn: string
  karta: Landmask
}

const STOCKHOLMS_STRACKA: Kuststracka = { id: 'stockholm', namn: 'Stockholms skärgård och Mälaren', karta: STOCKHOLM }

/** Sträckorna i den ordning de prövas. Den första är den som gäller när ingen karta täcker rutten. */
let STRACKOR: readonly Kuststracka[] = [STOCKHOLMS_STRACKA]

export function kuststrackor(): readonly Kuststracka[] {
  return STRACKOR
}

/**
 * Sträckan för en rutt mellan två punkter: den första som täcker båda, annars
 * den första som täcker starten, annars den första som täcker målet, annars
 * den första i listan.
 */
export function strackaFor(lat1: number, lng1: number, lat2: number, lng2: number): Kuststracka {
  let start: Kuststracka | null = null, mal: Kuststracka | null = null
  for (const s of STRACKOR) {
    const a = s.karta.inMaskCoverage(lat1, lng1), b = s.karta.inMaskCoverage(lat2, lng2)
    if (a && b) return s
    if (a && !start) start = s
    if (b && !mal) mal = s
  }
  return start ?? mal ?? STRACKOR[0]!
}

/** Sträckan för en färdig väg: den som täcker dess första och sista punkt. */
function strackaForVag(path: ReadonlyArray<readonly [number, number]>): Kuststracka {
  const a = path[0], b = path[path.length - 1]
  if (!a || !b) return STRACKOR[0]!
  return strackaFor(a[0], a[1], b[0], b[1])
}

// ─── Kartfunktionerna vägsökningen använder, på rätt sträckas karta ──────────
// Samma namn och samma anrop som i landMask.ts.

export function findRasterPath(
  startLat: number, startLng: number,
  endLat: number, endLng: number,
  ...resten: Landmask['findRasterPath'] extends (a: number, b: number, c: number, d: number, ...r: infer R) => unknown ? R : never
): Array<[number, number]> | null {
  const vald = strackaFor(startLat, startLng, endLat, endLng)
  // En karta håller flera hundra MB sökminne efter en lång sökning. Det får
  // bara finnas i en karta i taget, annars räcker inte minnet när sträckorna
  // blir fler.
  for (const s of STRACKOR) if (s !== vald) s.karta.slappSokminne(0)
  return vald.karta.findRasterPath(startLat, startLng, endLat, endLng, ...resten)
}

export function validatePathLand(path: Array<[number, number]>): ReturnType<Landmask['validatePathLand']> {
  return strackaForVag(path).karta.validatePathLand(path)
}

export function vagIRastervatten(
  path: Array<[number, number]>,
  val?: Parameters<Landmask['vagIRastervatten']>[1],
): ReturnType<Landmask['vagIRastervatten']> {
  return strackaForVag(path).karta.vagIRastervatten(path, val)
}

export function vidAvskiltVatten(lat: number, lng: number): boolean {
  return strackaFor(lat, lng, lat, lng).karta.vidAvskiltVatten(lat, lng)
}

export function andeIVatten(lat: number, lng: number, tillLat: number, tillLng: number): boolean {
  return strackaFor(lat, lng, tillLat, tillLng).karta.andeIVatten(lat, lng, tillLat, tillLng)
}

/**
 * Kör `gor` med en annan lista sträckor. Bara för tester och mätningar: i
 * drift finns en lista, den här filens. Anropet ska vara synkront: ett `gor`
 * som svarar med ett löfte ger ett fel. Listan är återställd till den som gällde
 * före anropet också om `gor` kastar.
 */
export function medStrackor<T>(strackor: readonly Kuststracka[], gor: () => T): T {
  if (strackor.length === 0) throw new Error('kuststrackor: minst en sträcka krävs')
  const fore = STRACKOR
  STRACKOR = strackor
  try {
    const svar = gor()
    // Listan byts tillbaka när gor har svarat. Ett löfte svarar direkt och arbetar sedan med fel lista.
    if (svar && typeof (svar as { then?: unknown }).then === 'function') throw new Error('kuststrackor: medStrackor tar bara synkrona anrop')
    return svar
  } finally {
    STRACKOR = fore
  }
}
