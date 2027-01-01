/**
 * Kuststräckorna Svalla har ruttunderlag för, och valet av karta för en rutt
 * (2026-12-31).
 *
 * VARFÖR. Målet är varje rutt längs hela Sveriges kust. Varje sträcka har sin
 * egen landkarta (skapaLandmask i landMask.ts), med rutor som är 25 m på
 * sträckans egen breddgrad. Här står vilka sträckor som finns, och här väljs
 * kartan för en rutt efter var den börjar och slutar. Vägsökningen
 * (seaPathfinder.ts) och höjdsökningen (hojdsokning.ts) hämtar sina
 * kartfunktioner härifrån i stället för direkt ur Stockholms karta.
 *
 * EN KARTA BYGGS NÄR DEN BEHÖVS. En byggd karta är cirka 36 MB i minnet.
 * Stockholms karta byggs när landMask.ts läses in, som förut. En ny sträcka
 * (latStracka) byggs första gången en rutt söks i den. Vilken sträcka som
 * täcker en punkt avgörs av sträckans yta (omfang), utan att kartan byggs.
 *
 * EN RUTT, EN KARTA (iStracka). Sökningen väljer karta efter anroparens
 * punkter. Kontrollerna efteråt fick förut välja själva, efter vägens första
 * och sista punkt. De kan vara flyttade till närmaste vatten, och i ett
 * överlapp mellan två sträckor kunde valen då bli olika kartor: vägen söktes
 * i en karta och kontrollerades mot en annan. Vägsökningen låser därför
 * sträckan för hela beräkningen, och varje funktion här under använder den
 * låsta sträckan.
 *
 * BROAR STÄNGS I KARTAN SOM SÖKS (medStangt). En båt som inte går under en
 * bro får en väg som inte går under den genom att rutorna under bron görs
 * till land medan sökningen pågår. Förut stängdes de bara i Stockholms
 * karta. Nu stängs de i varje karta som används medan stängningen gäller,
 * första gången kartan används, och öppnas i alla när den är över. En karta
 * som inte används byggs inte för stängningens skull.
 *
 * API-LAGRET FRÅGAR HÄR, INTE I landMask. Det som svarar på en rutt
 * (/api/route/calculate och /api/route/via, ruttkorten, delningsbilden,
 * turernas linjer) hämtar varje kartfunktion härifrån. Frågor om ruttens
 * ändar ställs i den sträcka där änden söks (vidRuttensAndar i skarv.ts).
 * Varje sträcka bär också sin fil med skyddsområdenas gränser, för det
 * planeraren ritar (skyddsomraden.ts). Ett test fäller bygget om en fil
 * utanför registret läser landMask eller kartans datafiler direkt
 * (strackaLandsortVastervik.test.ts).
 *
 * Varje sträcka bär också kartans brodelar över sitt vatten och sitt
 * broregister (broar.ts slår ihop dem), och sina trånga sund
 * (farbaraPassager.ts slår ihop dem). Samma test håller att ingen fil
 * utanför registret läser någon av de filerna direkt.
 *
 * ATT TÄNKA PÅ
 *  - Ett test som byter ut ./landMask når inte vägsökningen eller API-lagret:
 *    de går genom kartobjekten här. Byt ut ./kuststrackor i stället.
 *  - En rutt mellan två sträckor läggs ihop i skarv.ts, inte här.
 */
import { STOCKHOLM, skapaLandmask, type Landmask, type Omfang } from './landMask'
import * as landsortVastervik from './strackor/landsortVastervik'
import type { Omradesfil } from './skyddsomraden'
import type { Brofil } from './broar'
import type { Passage } from './farbaraPassager'

export type Kuststracka = {
  /** Kort namn utan mellanslag, för loggar och filnamn. */
  readonly id: string
  readonly namn: string
  /** Sträckans yta. Norra och östra kanten hör inte till den. */
  readonly omfang: Omfang
  /** Kartan. En sen sträcka bygger den första gången den läses. */
  readonly karta: Landmask
  /** Är kartan byggd? */
  byggd(): boolean
  /**
   * Områdena med tillträdesförbud i sträckan, med gränser, för det planeraren
   * ritar och skriver ut (skyddsomraden.ts). Kartan spärrar samma områden som
   * rutor. Läses första gången den behövs.
   */
  skyddsomraden(): Omradesfil
  /**
   * Kartans brodelar över sträckans farbara vatten, sträckans broregister och
   * luftledningarna över sträckans vatten, för broarna och ledningarna en
   * rutt går under (broar.ts). Läses första gången den behövs.
   */
  broar(): Brofil
  /**
   * Sträckans trånga sund med kända begränsningar, för raderna en rutt får
   * (farbaraPassager.ts) och för uppgiften om att en bro över ett sund
   * öppnas (arFastBro i broar.ts). Samma rader som sträckans karta är byggd
   * med. Ett namn står bara i en sträcka.
   */
  passager(): Passage[]
  /**
   * Är allt vatten i kartan hav? Då är en punkt med farbart vatten nära också
   * nära havet, och inlandsspärren för ruttens ändar frågar kartan
   * (andenVidHavet i seaPathfinder.ts). Stockholms karta har Mälaren och andra
   * sjöar som vatten: där är svaret nej, och spärren mäter avståndet till
   * ledgrafens noder som förut.
   */
  readonly baraHav: boolean
}

const INGA_OMRADEN: Omradesfil = { _meta: { hamtad: '' }, omraden: [] }
const INGA_BROAR: Brofil = { karta: '', delar: [], register: [], ledningar: [] }

/** Läser filen första gången, sedan samma svar. */
function enGang<T>(las: () => T): () => T {
  let v: { varde: T } | null = null
  return () => (v ??= { varde: las() }).varde
}

/** En sträcka med en karta som redan är byggd. */
export function nyStracka(
  id: string, namn: string, karta: Landmask,
  skyddsomraden: () => Omradesfil = () => INGA_OMRADEN,
  broar: () => Brofil = () => INGA_BROAR,
  passager: () => Passage[] = () => [],
  baraHav = false,
): Kuststracka {
  return { id, namn, omfang: karta.omfang, karta, byggd: () => true, skyddsomraden: enGang(skyddsomraden), broar: enGang(broar), passager: enGang(passager), baraHav }
}

/**
 * En sträcka vars karta byggs första gången den används. `omfang` ska vara
 * kartans yta: stämmer den inte med den byggda kartan kastar första
 * användningen ett fel, hellre än att sträckan väljs för punkter den inte har.
 */
export function latStracka(
  id: string, namn: string, omfang: Omfang, bygg: () => Landmask,
  skyddsomraden: () => Omradesfil = () => INGA_OMRADEN,
  broar: () => Brofil = () => INGA_BROAR,
  passager: () => Passage[] = () => [],
  baraHav = false,
): Kuststracka {
  let k: Landmask | null = null
  return {
    id, namn, omfang, baraHav,
    get karta(): Landmask {
      if (k) return k
      const ny = bygg()
      const o = ny.omfang
      if (o.s !== omfang.s || o.w !== omfang.w || o.n !== omfang.n || o.e !== omfang.e) {
        throw new Error(`kuststrackor: ytan för ${id} stämmer inte med kartan: ${JSON.stringify(omfang)} mot ${JSON.stringify(o)}`)
      }
      k = ny
      return k
    },
    byggd: () => k !== null,
    skyddsomraden: enGang(skyddsomraden),
    broar: enGang(broar),
    passager: enGang(passager),
  }
}

const STOCKHOLMS_STRACKA: Kuststracka = nyStracka(
  'stockholm', 'Stockholms skärgård och Mälaren', STOCKHOLM,
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  () => require('./data/tilltradesforbud.json') as Omradesfil,
  () => {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const karta = require('./data/broar-i-kartan.json') as Pick<Brofil, 'karta' | 'delar'>
    const register = (require('./data/broregister.json') as { broar: Brofil['register'] }).broar
    const ledningar = (require('./data/ledningar.json') as { ledningar: Brofil['ledningar'] }).ledningar
    /* eslint-enable @typescript-eslint/no-require-imports */
    return { karta: karta.karta, delar: karta.delar, register, ledningar }
  },
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  () => (require('./data/farbara-passager.json') as { passager: Passage[] }).passager,
)

/**
 * Landsort till Västervik. Underlaget finns, men sträckan är INTE med i
 * listan här under än: den läggs till när dess hamnar, broar och färdiga
 * rutter är inlagda och Tom har sett förhandsvisningen. Tester och skript når
 * den med medStrackor.
 */
export const LANDSORT_VASTERVIK: Kuststracka = latStracka(
  landsortVastervik.ID, landsortVastervik.NAMN, landsortVastervik.OMFANG,
  () => skapaLandmask(landsortVastervik.underlag()),
  landsortVastervik.skyddsomraden,
  landsortVastervik.broar,
  landsortVastervik.passager,
  landsortVastervik.BARA_HAV,
)

/** Stockholms sträcka, för tester och skript som sätter ihop en egen lista med medStrackor. */
export const STOCKHOLMS_KUST: Kuststracka = STOCKHOLMS_STRACKA

/** Varje sträcka som har underlag, i drift eller inte, i den ordning de ska stå i listan. För byggskript och tester. */
export const KANDA_STRACKOR: readonly Kuststracka[] = [STOCKHOLMS_STRACKA, LANDSORT_VASTERVIK]

/** Sträckorna i den ordning de prövas. Den första är den som gäller när ingen karta täcker rutten. */
let STRACKOR: readonly Kuststracka[] = [STOCKHOLMS_STRACKA]

export function kuststrackor(): readonly Kuststracka[] {
  return STRACKOR
}

/** Ligger punkten inom sträckans yta? Samma svar som kartans inMaskCoverage, utan att kartan byggs. */
export function tacker(s: Kuststracka, lat: number, lng: number): boolean {
  const o = s.omfang
  return lat >= o.s && lat < o.n && lng >= o.w && lng < o.e
}

/**
 * Sträckan för en rutt mellan två punkter: den första som täcker båda, annars
 * den första som täcker starten, annars den första som täcker målet, annars
 * den första i listan.
 */
export function strackaFor(lat1: number, lng1: number, lat2: number, lng2: number): Kuststracka {
  let start: Kuststracka | null = null, mal: Kuststracka | null = null
  for (const s of STRACKOR) {
    const a = tacker(s, lat1, lng1), b = tacker(s, lat2, lng2)
    if (a && b) return s
    if (a && !start) start = s
    if (b && !mal) mal = s
  }
  return start ?? mal ?? STRACKOR[0]!
}

// ─── En rutt, en karta ───────────────────────────────────────────────────────

let _last: Kuststracka | null = null

/**
 * Kör `gor` med sträckan låst: varje kartfunktion här under använder den, vad
 * punkterna än är. Synkront, som medStrackor. Låsningen kan kapslas: den inre
 * gäller tills den är klar, sedan den yttre igen.
 */
export function iStracka<T>(s: Kuststracka, gor: () => T): T {
  const fore = _last
  _last = s
  try {
    const svar = gor()
    if (svar && typeof (svar as { then?: unknown }).then === 'function') throw new Error('kuststrackor: iStracka tar bara synkrona anrop')
    return svar
  } finally {
    _last = fore
  }
}

/** Den låsta sträckan, eller null. */
export function lastStracka(): Kuststracka | null {
  return _last
}

/** Sträckan för en färdig väg: den låsta, annars den som täcker dess första och sista punkt. */
function strackaForVag(path: ReadonlyArray<readonly [number, number]>): Kuststracka {
  if (_last) return _last
  const a = path[0], b = path[path.length - 1]
  if (!a || !b) return STRACKOR[0]!
  return strackaFor(a[0], a[1], b[0], b[1])
}

// ─── En väg som går i två sträckor ───────────────────────────────────────────
// En rutt över en skarv (skarv.ts) börjar i en sträcka och slutar i nästa.
// Ingen enskild karta täcker den. Den kontrolleras därför delsträcka för
// delsträcka: varje delsträcka ska hålla i en karta som täcker båda dess
// punkter. I överlappet finns två sådana kartor, och de skiljer sig i
// strandrutorna, eftersom rutnäten inte ligger kant i kant (MÄTT 2026-12-31:
// 1,2 % av överlappets rutor). Det räcker att en av dem godkänner: båda är
// byggda ur samma karta, och den bit av vägen som söktes i den ena kartan ska
// inte fällas av den andra.

/** Gäller kontrollen delsträcka för delsträcka? Bara utan lås, med flera sträckor, och när ingen sträcka täcker vägens båda ändar. */
function overFleraStrackor(path: ReadonlyArray<readonly [number, number]>): boolean {
  if (_last || STRACKOR.length < 2 || path.length < 2) return false
  const a = path[0]!, b = path[path.length - 1]!
  return !STRACKOR.some(s => tacker(s, a[0], a[1]) && tacker(s, b[0], b[1]))
}

/** Sträckorna som täcker delsträckans båda punkter, i listans ordning. */
function strackorForBit(bit: ReadonlyArray<readonly [number, number]>): Kuststracka[] {
  const [p, q] = [bit[0]!, bit[1]!]
  return STRACKOR.filter(s => tacker(s, p[0], p[1]) && tacker(s, q[0], q[1]))
}

// ─── Broar stängda medan en väg söks ─────────────────────────────────────────

type Punkter = ReadonlyArray<readonly [number, number]>
let _stangning: { punkter: Punkter; oppna: Map<Kuststracka, () => void> } | null = null

/**
 * Kör `gor` med rutorna under punkterna stängda i varje karta som används
 * under tiden. Se BROAR STÄNGS I KARTAN SOM SÖKS i filhuvudet. Kan inte
 * kapslas, precis som kartans egen medStangt.
 */
export function medStangt<T>(punkter: Punkter, gor: () => T): T {
  if (_stangning) throw new Error('kuststrackor: medStangt kan inte kapslas')
  const st = { punkter, oppna: new Map<Kuststracka, () => void>() }
  _stangning = st
  let svar: T
  try {
    svar = gor()
    if (svar && typeof (svar as { then?: unknown }).then === 'function') throw new Error('kuststrackor: medStangt tar bara synkrona anrop')
  } catch (fel) {
    // Kartorna öppnas innan felet kastas vidare. Felet från `gor` går före ett fel från öppningen.
    oppnaAlla(st.oppna)
    throw fel
  }
  const fel = oppnaAlla(st.oppna)
  if (fel) throw fel.fel
  return svar
}

/** Öppnar varje karta, också om en av dem kastar, och släpper stängningen. Svarar med det första felet, om något. */
function oppnaAlla(oppna: Map<Kuststracka, () => void>): { fel: unknown } | null {
  _stangning = null
  let forsta: { fel: unknown } | null = null
  for (const f of oppna.values()) {
    try { f() } catch (e) { forsta ??= { fel: e } }
  }
  return forsta
}

/** Sträckans karta, med broarna stängda i den om en stängning gäller. Varje kartanrop här under går genom den. */
function kartaFor(s: Kuststracka): Landmask {
  const k = s.karta
  if (_stangning && !_stangning.oppna.has(s)) _stangning.oppna.set(s, k.stang(_stangning.punkter))
  return k
}

/** Släpper sökningens arbetsminne i varje byggd karta, se slappSokminne i landMask.ts. */
export function slappSokminne(maxRutor: number): void {
  for (const s of STRACKOR) if (s.byggd()) s.karta.slappSokminne(maxRutor)
}

// ─── Kartfunktionerna vägsökningen använder, på rätt sträckas karta ──────────
// Samma namn och samma anrop som i landMask.ts.

export function findRasterPath(
  startLat: number, startLng: number,
  endLat: number, endLng: number,
  ...resten: Landmask['findRasterPath'] extends (a: number, b: number, c: number, d: number, ...r: infer R) => unknown ? R : never
): Array<[number, number]> | null {
  const vald = _last ?? strackaFor(startLat, startLng, endLat, endLng)
  // En karta håller flera hundra MB sökminne efter en lång sökning. Det får
  // bara finnas i en karta i taget, annars räcker inte minnet när sträckorna
  // blir fler.
  for (const s of STRACKOR) if (s !== vald && s.byggd()) s.karta.slappSokminne(0)
  return kartaFor(vald).findRasterPath(startLat, startLng, endLat, endLng, ...resten)
}

export function validatePathLand(path: Array<[number, number]>): ReturnType<Landmask['validatePathLand']> {
  if (!overFleraStrackor(path)) return kartaFor(strackaForVag(path)).validatePathLand(path)
  let full = true
  for (let i = 0; i + 1 < path.length; i++) {
    const bit: Array<[number, number]> = [path[i]!, path[i + 1]!]
    let svar: ReturnType<Landmask['validatePathLand']> | null = null
    for (const s of strackorForBit(bit)) {
      svar = kartaFor(s).validatePathLand(bit)
      if (svar.ok) break
    }
    if (!svar) return { ok: false, coverage: 'partial', crossesAt: `segment ${i}-${i + 1}: ingen kuststräcka täcker båda punkterna` }
    if (!svar.ok) return { ...svar, crossesAt: `segment ${i}-${i + 1}: ${svar.crossesAt ?? ''}` }
    if (svar.coverage !== 'full') full = false
  }
  return { ok: true, coverage: full ? 'full' : 'partial' }
}

export function vagIRastervatten(
  path: Array<[number, number]>,
  val?: Parameters<Landmask['vagIRastervatten']>[1],
): ReturnType<Landmask['vagIRastervatten']> {
  if (!overFleraStrackor(path)) return kartaFor(strackaForVag(path)).vagIRastervatten(path, val)
  for (let i = 0; i + 1 < path.length; i++) {
    const bit: Array<[number, number]> = [path[i]!, path[i + 1]!]
    let svar: ReturnType<Landmask['vagIRastervatten']> | null = null
    for (const s of strackorForBit(bit)) {
      svar = kartaFor(s).vagIRastervatten(bit, val)
      if (svar.ok) break
    }
    if (!svar) return { ok: false, landVid: `punkt ${i}: ingen kuststräcka täcker sträckan till nästa punkt` }
    if (!svar.ok) return svar
  }
  return { ok: true }
}

export function vidAvskiltVatten(lat: number, lng: number): boolean {
  return kartaFor(_last ?? strackaFor(lat, lng, lat, lng)).vidAvskiltVatten(lat, lng)
}

export function andeIVatten(lat: number, lng: number, tillLat: number, tillLng: number): boolean {
  return kartaFor(_last ?? strackaFor(lat, lng, tillLat, tillLng)).andeIVatten(lat, lng, tillLat, tillLng)
}

// ─── Kartfunktionerna API-lagret använder ────────────────────────────────────
// Frågorna om en punkt (hasNavigableWaterNear, ruttensAndpunkt och
// vidAvskiltVatten här ovanför) besvaras i den låsta sträckan, annars i den
// första som täcker punkten. Den som frågar om en rutts ände ska låsa
// sträckan där änden söks: vidRuttensAndar i skarv.ts gör det.

/** Ligger punkten i någon kuststräckas yta? */
export function inMaskCoverage(lat: number, lng: number): boolean {
  return STRACKOR.some(s => tacker(s, lat, lng))
}

export function hasNavigableWaterNear(lat: number, lng: number): boolean {
  return kartaFor(_last ?? strackaFor(lat, lng, lat, lng)).hasNavigableWaterNear(lat, lng)
}

export function ruttensAndpunkt(lat: number, lng: number): ReturnType<Landmask['ruttensAndpunkt']> {
  return kartaFor(_last ?? strackaFor(lat, lng, lat, lng)).ruttensAndpunkt(lat, lng)
}

/**
 * Håller en sparad väg mot land i de trånga sunden? Samma fråga som kartans
 * sparadVagHaller, ställd delsträcka för delsträcka när vägen går i två
 * sträckor (vagIRastervatten här ovanför).
 */
export function sparadVagHaller(path: Array<[number, number]>): boolean {
  return vagIRastervatten(path, { baraSunden: true }).ok
}

/**
 * Är en sparad väg räknad före dagens vägsökning? Tidpunkten hör till
 * sökningens kod, inte till en karta: den är densamma i varje sträcka
 * (VAGSOKNING_FRAN i landMask.ts).
 */
export function sparadForeVagsokningen(sparadVid: string | null | undefined): boolean {
  return STRACKOR[0]!.karta.sparadForeVagsokningen(sparadVid)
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
