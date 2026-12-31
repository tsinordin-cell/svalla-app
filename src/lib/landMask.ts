/**
 * landMask.ts — raster-baserad land-validering för sjöleds-routing
 *
 * 2026-08-04: OMSKRIVEN. Tidigare version läste swedish-coastline.json som
 * bara innehöll öar (0,38 % av Sveriges landyta — fastlandet saknades) och
 * godkände Stockholm→Göteborg tvärs över Sverige som "vattenväg", samtidigt
 * som rubriken lovade "INGA APPROXIMATIONER". Se /team-tavlan,
 * "Ersätt land-masken", för hela grävningen.
 *
 * Nu: bitpackat 25 m-raster byggt från OSM:s kustlinje (939 569 segment,
 * scripts/build-land-mask.mjs → scripts/build-land-raster.mjs), verifierat
 * mot 8 handkontrollerade sanity-punkter vid bygget. Even-odd-paritet
 * förankrad i östkanten (öppet hav).
 *
 * TRE NIVÅER, med olika uppgift (omskrivet 2026-12-26):
 *
 *  RUTAN (rasterfilen). En ruta är land om någon del av den är land. Det
 *  gäller säkert inom 200 m från de farbara passagerna, där filen hålls mot
 *  kartan av scripts/oppna-passager-i-raster.mjs. I övrigt är det byggets
 *  avsikt, men smala landformer kan saknas. Vägsökningen går bara mellan
 *  rutor som är vatten i filen, och en genväg måste hålla en halv ruta till
 *  varje landruta. Enda undantaget är ruttens första och sista ben nära en
 *  hamn, som prövas mot kartan på 5 m: se STRANDMASKEN och UTFARTEN nedan.
 *
 *  PUNKTEN (pointOnLand, vagIRastervatten). En punkt i en landruta är land.
 *  Enda undantaget är mittlinjen genom en farbar passage: se RÄLSEN nedan.
 *  En sträcka mellan två punkter i vatten får dessutom gå genom en landruta
 *  nära en hamn, i de delrutor där kartan har vatten (STRANDMASKEN).
 *
 *  DJUPT I LAND (validatePathLand, defense-in-depth). En provpunkt underkänner
 *  bara om allt inom 75 m är land. Fångar varje grov katastrof (rutnätsmarsch
 *  över en ö, rak linje över fastlandet) utan att underkänna handgjorda rutter
 *  nära kusten: rutnivån underkände 464 av 609 sådana på grund av
 *  kvantisering. Uppmätt 2026-08-04.
 *
 * ÄRLIGA BEGRÄNSNINGAR:
 *  - Täckning: Stockholms skärgård (bbox i land-raster.json). Utanför bboxen
 *    kan vi inte skilja land från vatten — pointOnLand svarar false
 *    (vi PÅSTÅR inte land) och validatePathLand rapporterar coverage så att
 *    ett "ok" utanför täckning aldrig kan tas som verifiering.
 *  - Upplösning: 25 m, KONSERVATIVT rastrerad (en cell är land om någon del
 *    av den är land). Kobbar och uddar mindre än en cell finns därmed med,
 *    men deras form är avrundad uppåt. Följ alltid sjökort.
 */

import stockholmRaster from './data/land-raster.json'
import stockholmPassager from './data/farbara-passager.json'
import stockholmZoner from './data/passagezoner.json'
import stockholmFinmask from './data/land-finmask.json'
import stockholmStrandmask from './data/land-strandmask.json'
import stockholmForbud from './data/tilltradesforbud-rutor.json'
import stockholmGrund from './data/kanda-grund.json'

/** Ett lager ovanpå rastret, packat. `rows` och `cols` ska vara rastrets, annars vägrar kartan byggas. */
type Lager = { rows: number; cols: number; data: string }

/**
 * Underlaget till en kuststräckas landkarta: rastret och det som ligger ovanpå.
 * Formaten är de som skripten under `scripts/` skriver. Ett lager utan innehåll
 * har tom `data`.
 */
export type LandmaskData = {
  /** `scripts/build-land-raster.mjs`. En bit per ruta, 1 är land, rad för rad från söder. */
  raster: {
    format: string
    bbox: { s: number; w: number; n: number; e: number }
    cellLat: number
    cellLng: number
    rows: number
    cols: number
    bits: string
  }
  /** Farbara passager med mittlinje, `farbara-passager.json`. */
  passager: { passager: ReadonlyArray<{ namn: string; mittlinje: number[][] }> }
  /** Rutor i zonen kring passagerna, `passagezoner.json`. Rutnummer i rastret: rad * kolumner + kolumn. */
  zoner: { land: number[]; vatten: number[] }
  finmask: Lager
  strandmask: Lager
  forbud: Lager
  grund: { grund: ReadonlyArray<{ lat: number; lng: number; radie_m: number }>; rutor?: Lager }
}

export type RalsLage = {
  namn: string
  /** Antal rutor på kedjan, och hur många av dem som är land i filen. */
  rutor: number
  landrutor: number
  /** Landrutor som delas med en annan mittlinje och därför är stängda. Ska vara 0. */
  krockar: number
  /**
   * Landrutor som kedjan går igenom mer än en gång. Ska vara 0: annars slutar
   * ett stycke och börjar nästa i samma landruta, med en sträcka mellan två
   * punkter på mittlinjen som ingen kontroll prövar.
   */
  dubblaLandrutor: number
  /** Ligger kedjans första och sista ruta i vatten? Annars når rälsen inte ut. */
  borjarIVatten: boolean
  slutarIVatten: boolean
}

export type PathLandValidation = {
  ok: boolean
  crossesAt?: string
  /**
   * 'full'    = hela vägen inom rastrets täckning — ok betyder verifierad.
   * 'partial' = delar utanför täckning — ok betyder bara "inget KÄNT landfel".
   * 'none'    = helt utanför täckning — ok är vakuöst, INTE en verifiering.
   */
  coverage: 'full' | 'partial' | 'none'
}

/** Rutans sida i meter. Sökningens avstånd i antal rutor förutsätter den. */
const RUTA_M = 25
/** Så mycket får rutans bredd avvika från RUTA_M mitt i kartan, och i dess norra och södra kant. */
const RUTA_TOL_MITT = 0.02
const RUTA_TOL_KANT = 0.05

function avkoda(data: string): Uint8Array {
  return typeof Buffer !== 'undefined'
    ? new Uint8Array(Buffer.from(data, 'base64'))
    : Uint8Array.from(atob(data), c => c.charCodeAt(0))
}

/**
 * Prövar ett underlag innan en karta byggs ur det (2026-12-31).
 *
 * VARFÖR. Koden i skapaLandmask litar på sitt underlag: ett raster med för få
 * bitar läses som vatten där bitarna saknas, och en ruta utanför rastret i ett
 * lager tas emot utan ett ord. Med en enda karta, byggd av skripten i
 * `scripts/`, har det aldrig hänt. Med en karta per kuststräcka ska ett
 * trasigt underlag stoppa bygget, inte ge en rutt över land.
 */
export function kontrolleraUnderlag(u: LandmaskData): void {
  const fel = (vad: string): never => { throw new Error(`landMask: underlaget håller inte: ${vad}`) }
  const R = u.raster
  if (!Number.isInteger(R.rows) || !Number.isInteger(R.cols) || R.rows < 1 || R.cols < 1) fel('rastret saknar rader eller kolumner')
  const antal = R.rows * R.cols
  if (avkoda(R.bits).length !== Math.ceil(antal / 8)) fel(`rastret har ${avkoda(R.bits).length} byte, ${R.rows} x ${R.cols} rutor kräver ${Math.ceil(antal / 8)}`)

  // Rutan ska vara 25 m åt båda håll, och hörnen ska stämma med rader och kolumner.
  if (!(R.cellLat > 0) || !(R.cellLng > 0)) fel('rutans gradsteg saknas')
  if (Math.abs(R.bbox.s + R.rows * R.cellLat - R.bbox.n) > R.cellLat) fel('rastrets norra kant stämmer inte med antalet rader')
  if (Math.abs(R.bbox.w + R.cols * R.cellLng - R.bbox.e) > R.cellLng) fel('rastrets östra kant stämmer inte med antalet kolumner')
  const hojd = R.cellLat * 111_320
  const bredd = (lat: number): number => R.cellLng * 111_320 * Math.cos((lat * Math.PI) / 180)
  const avviker = (m: number, tol: number): boolean => !(Math.abs(m / RUTA_M - 1) <= tol)
  if (avviker(hojd, RUTA_TOL_MITT)) fel(`rutan är ${hojd.toFixed(1)} m hög, ska vara ${RUTA_M}`)
  if (avviker(bredd((R.bbox.s + R.bbox.n) / 2), RUTA_TOL_MITT)) fel(`rutan är ${bredd((R.bbox.s + R.bbox.n) / 2).toFixed(1)} m bred mitt i kartan, ska vara ${RUTA_M}`)
  if (avviker(bredd(R.bbox.s), RUTA_TOL_KANT) || avviker(bredd(R.bbox.n), RUTA_TOL_KANT)) {
    fel(`rutan är ${bredd(R.bbox.s).toFixed(1)} m bred i söder och ${bredd(R.bbox.n).toFixed(1)} m i norr: kartan spänner över för många breddgrader`)
  }

  const iRastret = (i: number): boolean => Number.isInteger(i) && i >= 0 && i < antal
  // Lagren: samma mått som rastret, och varje ruta de nämner ska finnas i det.
  const lager = (namn: string, l: { rows: number; cols: number; data: string }, lopp: boolean): void => {
    if (l.rows !== R.rows || l.cols !== R.cols) fel(`${namn} hör till ett annat raster`)
    const b = avkoda(l.data)
    if (b.length % 8 !== 0) fel(`${namn} har ${b.length} byte, ska vara jämna åttor`)
    const tal = new DataView(b.buffer, b.byteOffset, b.byteLength)
    for (let o = 0; o < b.length; o += 8) {
      const i = tal.getUint32(o, true)
      // Ett lopp är första rutan och antalet rutor. Annars är det en ruta och dess mask.
      const sist = lopp ? i + Math.max(1, tal.getUint32(o + 4, true)) - 1 : i
      if (!iRastret(i) || !iRastret(sist)) fel(`${namn} nämner en ruta utanför rastret`)
    }
  }
  lager('tillträdesförbuden', u.forbud, true)
  lager('finmasken', u.finmask, false)
  lager('strandmasken', u.strandmask, false)
  if (u.grund.rutor) lager('grundens rutor', u.grund.rutor, true)
  for (const i of u.zoner.land) if (!iRastret(i)) fel('passagezonerna nämner en ruta utanför rastret')
  for (const i of u.zoner.vatten) if (!iRastret(i)) fel('passagezonerna nämner en ruta utanför rastret')
  for (const p of u.passager.passager) {
    if (!Array.isArray(p.mittlinje) || p.mittlinje.length < 2) fel(`passagen ${p.namn} saknar mittlinje`)
    for (const q of p.mittlinje) if (!Number.isFinite(q[0]) || !Number.isFinite(q[1])) fel(`passagen ${p.namn} har en punkt utan koordinater`)
  }
}

/**
 * Bygger landkartan för en kuststräcka (2026-12-31).
 *
 * VARFÖR. Svalla ska täcka hela Sveriges kust, inte bara Stockholm. Förut låg
 * rastret och allt som räknas ur det som modulens egna variabler, så det kunde
 * bara finnas en karta i taget. Nu är allt det en funktions inre, och varje
 * anrop ger en egen karta med eget rutnät, egna masker och eget sökminne.
 *
 * En karta per sträcka, inte ett rutnät över hela landet: säkerhetsavstånden
 * i sökningen räknas i antal rutor, och de stämmer bara när rutan är 25 m åt
 * båda håll. Det är den på sträckans egen breddgrad. I ett gemensamt rutnät
 * vore rutan 28 m bred i Skåne och 20 m i Haparanda (mätt 2026-12-31).
 *
 * Underlaget prövas innan något byggs (kontrolleraUnderlag): ett raster med
 * fel antal bitar, en ruta som inte är 25 m eller ett lager med rutor utanför
 * rastret ger ett fel i stället för en karta som svarar "vatten" där det är
 * land.
 *
 * INTE BYGGT ÄN: bara Stockholm finns som karta. En rutt som går från en
 * sträcka till nästa kräver att kartorna överlappar och att sökningen lämnar
 * över i överlappet. Det hör till den första nya sträckan, inte hit.
 *
 * Koden här under är oförändrad sedan den låg i modulen. Den är med avsikt
 * inte indragen, så att historiken per rad finns kvar.
 */
export function skapaLandmask(underlag: LandmaskData) {
kontrolleraUnderlag(underlag)
const landRaster = underlag.raster
const passageData = underlag.passager
const zonData = underlag.zoner
const finData = underlag.finmask
const strandData = underlag.strandmask
const forbudData = underlag.forbud
const grundData = underlag.grund

const R = landRaster as {
  format: string
  bbox: { s: number; w: number; n: number; e: number }
  cellLat: number
  cellLng: number
  rows: number
  cols: number
  bits: string
}

if (R.format !== 'land-raster-v1') {
  throw new Error(`landMask: oväntat rasterformat "${R.format}", kör scripts/build-land-raster.mjs`)
}

// Avkoda base64 → bitfält en gång per karta (5,3 MB för Stockholm).
const BITS: Uint8Array = typeof Buffer !== 'undefined'
  ? new Uint8Array(Buffer.from(R.bits, 'base64'))
  : Uint8Array.from(atob(R.bits), c => c.charCodeAt(0))

/** Är rutan land i rasterfilen? Utanför rastret: obekräftat, alltså inte land. */
function filLand(r: number, c: number): boolean {
  if (r < 0 || r >= R.rows || c < 0 || c >= R.cols) return false
  const i = r * R.cols + c
  return (BITS[i >> 3]! & (1 << (i & 7))) !== 0
}

/** Samma fråga med rutans nummer (rad * kolumner + kolumn). Numret ska ligga i rastret. */
const landNr = (i: number): boolean => (BITS[i >> 3]! & (1 << (i & 7))) !== 0

// ── TILLTRÄDESFÖRBUD: vatten där man inte får färdas ──────────────────────
//
// 2026-12-28. Toms önskemål: "vi ska kunna garantera vart man kan åka och inte åka".
// I skärgården finns fågel- och sälskyddsområden där det under delar av året
// är förbjudet att färdas eller vistas, också på vattnet intill öarna.
// Underlaget kände bara till land och vatten. MÄTT den dagen mot
// Naturvårdsverkets register: 496 av 2 988 färdigräknade rutter gick genom ett
// sådant område, flest vid Nåttarö, Gålö, Stora Nassa och i Nämdöskärgården.
//
// tilltradesforbud-rutor.json (scripts/bygg-tilltradesforbud.mjs) har varje
// ruta som något område rör, och rutan intill (se MARGINALEN nedan). Här görs de till land, före finmasken och
// strandmasken, så att allt som frågar om en ruta är land får samma svar:
// vägsökningen, genvägarna, kontrollen av en sparad väg och frågan om en
// punkt går att starta från.
//
// Spärren gäller året runt fast förbuden gäller delar av året. En färdig rutt
// vet inte vilket datum den används, och omvägen är kort: de flesta områden
// är en ö med hundra meter vatten omkring.
//
// Strandmasken får inte öppna en sådan ruta igen (se STRAND nedan): den gör
// landrutor nära en hamn farbara där kartan har vatten, och ett förbud kan
// ligga inom hamnens fönster. MÄTT: Svenska Högarnas ruttände ligger 81 m från
// förbudet kring Skrubban.
//
// MÄTT efter omräkningen samma dag: 0 rutter genom ett område, provat var 5:e
// meter mot områdenas egna gränser (scripts/kontrollera-rutter-mot-
// tilltradesforbud.mjs). Inget hamnpar tappade sin väg (33 utan väg före och
// efter). Störst omväg 1,2 km, Svenska Högarna till Grisslehamn, medianen för
// de 496 är 10 m. Rutan intill en spärrad ruta får samma påslag som rutan
// intill land (cellNearLand), så vägen håller en ruta från gränsen där det går.
//
// 1 150 rutter som aldrig gick nära ett område fick också en ny linje. MÄTT på
// åtta av dem: sökningen kostar lika mycket före och efter, till sista
// siffran (Strömkajen till Sandhamn 2463,312 båda gångerna). Många rutvägar
// kostar lika, och vilken som väljs beror på ordningen i sökningens kö, som
// ändras när rutor faller bort. Linjen som dras ur rutvägen kan då skilja upp
// till 1,2 km på en rutt på tio mil. Det är inte ett fel i spärren, men det
// betyder att en ändring i underlaget flyttar rutter den inte rör.
//
// MARGINALEN (2026-12-28, samma dag): rutfilen har också rutan intill varje
// ruta som ett område rör, åt alla åtta håll (medMarginal i
// scripts/lib/tilltradesforbud.mjs). Påslaget ovan höll vägen en ruta från
// gränsen där det gick, men inte där det var trångt. MÄTT före marginalen: 21
// rutter gick närmare en gräns än 25 m, som närmast 14,5 m (Löka till Svenska
// Högarna, vid Stora Nassa), och 115 närmare än 37,5 m. Gränsen syns inte på
// vattnet, och den som följer linjen med några meters fel på positionen ska
// inte hamna innanför. MÄTT efter, mot områdenas egna gränser: närmast 45,7 m.
// Inget hamnpar tappade sin väg (33 utan väg före och efter), ingen rutt blev
// mer än 2 % och 0,2 km längre, och de 115 blev 6 m längre i median, som mest
// 199 m. En fri ruta har ingen ruta med ett område i sig som granne, så varje
// punkt på en väg i fria rutor ligger minst en ruta från närmaste gräns:
// 25 m i nord och syd, 24,3 m i öst och väst längst i norr.
//
// Två rutor (50 m) är inte mätt. En ruta är vald för att den täcker felet i
// en position, och för att marginalen stänger vatten där man får vara: 18 001
// vattenrutor, drygt 11 km², med en ruta.
const FORBUDBIT = new Uint8Array(BITS.length)
let FORBUD_RUTOR = 0
let FORBUD_VATTEN = 0
{
  const f = forbudData as { rows: number; cols: number; data: string }
  if (f.rows !== R.rows || f.cols !== R.cols) {
    throw new Error('landMask: tilltradesforbud-rutor.json hör till ett annat raster, kör scripts/bygg-tilltradesforbud.mjs')
  }
  const bytes: Uint8Array = typeof Buffer !== 'undefined'
    ? new Uint8Array(Buffer.from(f.data, 'base64'))
    : Uint8Array.from(atob(f.data), c => c.charCodeAt(0))
  const tal = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let o = 0; o + 8 <= bytes.length; o += 8) {
    const start = tal.getUint32(o, true), antal = tal.getUint32(o + 4, true)
    for (let i = start; i < start + antal; i++) {
      FORBUD_RUTOR++
      if (!landNr(i)) FORBUD_VATTEN++
      FORBUDBIT[i >> 3] = FORBUDBIT[i >> 3]! | (1 << (i & 7))
      BITS[i >> 3] = BITS[i >> 3]! | (1 << (i & 7))
    }
  }
}
const iForbud = (i: number): boolean => (FORBUDBIT[i >> 3]! & (1 << (i & 7))) !== 0

/** Ligger punkten i en ruta som ett område med tillträdesförbud rör, eller i rutan intill en sådan (marginalen)? Utanför rastret: nej. */
function iTilltradesforbud(lat: number, lng: number): boolean {
  const r = Math.floor((lat - R.bbox.s) / R.cellLat), c = Math.floor((lng - R.bbox.w) / R.cellLng)
  if (r < 0 || r >= R.rows || c < 0 || c >= R.cols) return false
  return iForbud(r * R.cols + c)
}

/** Läget för testerna: hur många rutor förbuden spärrar med marginalen inräknad, och hur många av dem som var vatten i rasterfilen. */
function tilltradesforbudLage(): { rutor: number; vatten: number } {
  return { rutor: FORBUD_RUTOR, vatten: FORBUD_VATTEN }
}

// ── KÄNDA GRUND (2026-12-28) ──────────────────────────────────────────────
//
// Underlaget har inget djup. En oberoende granskning av hamnen Stora Nassa
// MÄTTE samma dag att 56 av hamnens 75 nya rutter gick inom 50 m från en
// grundmarkering i Länsstyrelsens beslutskarta, och att en gick rakt över en.
// Kartan är Terrängkartan, och korsen ligger på flaket norr om Stora Bonden,
// där vägen in från Nassafjärden är kortast.
//
// kanda-grund.json har de grund som är lästa i en källa, på två sätt: listan
// grund med en punkt och en radie per grund, läst med ögat längs rutterna, och
// fältet rutor, läst maskinellt över hela kartbilden. Handläsningen ensam blev
// en jakt: en rutt som spärrades flyttade till nästa grund som ingen hade läst.
// Här görs varje ruta inom en radie och varje ruta i fältet till land, och
// rutan intill åt alla åtta håll, på samma sätt och av samma skäl som
// tillträdesförbuden ovan. Strandmasken får inte öppna en sådan ruta igen.
//
// Filen är inte ett djupunderlag. Vatten utan post är inte mätt som djupt,
// och spärren lovar bara att ingen rutt dras över ett grund som står i filen.
const GRUNDBIT = new Uint8Array(BITS.length)
let GRUND_RUTOR = 0
let GRUND_VATTEN = 0
{
  const inom = new Set<number>()
  for (const g of (grundData as { grund: { lat: number; lng: number; radie_m: number }[] }).grund) {
    const mLat = 111_320, mLng = 111_320 * Math.cos((g.lat * Math.PI) / 180)
    const r0 = Math.floor((g.lat - g.radie_m / mLat - R.bbox.s) / R.cellLat), r1 = Math.floor((g.lat + g.radie_m / mLat - R.bbox.s) / R.cellLat)
    const c0 = Math.floor((g.lng - g.radie_m / mLng - R.bbox.w) / R.cellLng), c1 = Math.floor((g.lng + g.radie_m / mLng - R.bbox.w) / R.cellLng)
    for (let r = Math.max(0, r0); r <= Math.min(R.rows - 1, r1); r++) {
      for (let c = Math.max(0, c0); c <= Math.min(R.cols - 1, c1); c++) {
        // Avståndet från punkten till rutans närmaste kant, noll om punkten ligger i rutan.
        const s = R.bbox.s + r * R.cellLat, w = R.bbox.w + c * R.cellLng
        const dLat = Math.max(s - g.lat, 0, g.lat - (s + R.cellLat)) * mLat
        const dLng = Math.max(w - g.lng, 0, g.lng - (w + R.cellLng)) * mLng
        if (Math.hypot(dLat, dLng) <= g.radie_m) inom.add(r * R.cols + c)
      }
    }
  }
  // Rutor lästa maskinellt ur samma karta (fältet rutor, se _meta.rutor): kors,
  // ringar och grundklackar över hela kartbilden, inte bara längs rutterna.
  const gr = (grundData as { rutor?: { rows: number; cols: number; data: string } }).rutor
  if (gr) {
    if (gr.rows !== R.rows || gr.cols !== R.cols) {
      throw new Error('landMask: rutorna i kanda-grund.json hör till ett annat raster')
    }
    const bytes: Uint8Array = typeof Buffer !== 'undefined'
      ? new Uint8Array(Buffer.from(gr.data, 'base64'))
      : Uint8Array.from(atob(gr.data), c => c.charCodeAt(0))
    const tal = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    for (let o = 0; o + 8 <= bytes.length; o += 8) {
      const start = tal.getUint32(o, true), antal = tal.getUint32(o + 4, true)
      for (let i = start; i < start + antal; i++) inom.add(i)
    }
  }
  const alla = new Set<number>()
  for (const i of inom) {
    const r = Math.floor(i / R.cols), c = i % R.cols
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc
        if (rr >= 0 && rr < R.rows && cc >= 0 && cc < R.cols) alla.add(rr * R.cols + cc)
      }
    }
  }
  for (const i of alla) {
    GRUND_RUTOR++
    if (!landNr(i)) GRUND_VATTEN++
    GRUNDBIT[i >> 3] = GRUNDBIT[i >> 3]! | (1 << (i & 7))
    BITS[i >> 3] = BITS[i >> 3]! | (1 << (i & 7))
  }
}
const iGrund = (i: number): boolean => (GRUNDBIT[i >> 3]! & (1 << (i & 7))) !== 0

/** Ligger punkten i en ruta som är spärrad för ett känt grund, marginalen inräknad? Utanför rastret: nej. */
function iGrundsparr(lat: number, lng: number): boolean {
  const r = Math.floor((lat - R.bbox.s) / R.cellLat), c = Math.floor((lng - R.bbox.w) / R.cellLng)
  if (r < 0 || r >= R.rows || c < 0 || c >= R.cols) return false
  return iGrund(r * R.cols + c)
}

/** Läget för testerna: hur många rutor de kända grunden spärrar med marginalen inräknad, och hur många av dem som var farbara före spärren. */
function kandaGrundLage(): { rutor: number; vatten: number } {
  return { rutor: GRUND_RUTOR, vatten: GRUND_VATTEN }
}

// ── FINMASKEN: land enligt kartan inne i rutor som filen kallar vatten ────
//
// Rasterfilen byggs ur OpenStreetMaps kustlinje, kartan som visas ritas ur
// OpenFreeMaps vattenytor, och de två stämmer inte överens överallt. MÄTT
// 2026-12-26 över hela rastret: 46 722 av 17,2 miljoner vattenrutor har land
// enligt kartan, oftast en strandkant på några meter. En linje genom en sådan
// ruta kunde ritas över land. Uppmätt samma dag på vägsökningens egna vägar
// mellan alla hamnpar: 91 av 1 396 gick genom en delruta med land, som längst
// 97 m i rad.
//
// land-finmask.json (scripts/bygg-finmask.mjs) delar varje sådan ruta i 5 × 5
// delrutor på 5 m och säger vilka som har land enligt kartan i sig eller
// inom 5 m. Reglerna här:
//
//   1. En ruta vars mittersta delruta är spärrad räknas som land. Vägen dras
//      mellan rutornas mittpunkter, och där går det inte att stå.
//   2. Ett steg mellan två rutors mittpunkter är bara tillåtet om delrutorna
//      längs steget är fria i båda rutorna (FIN_UT och FIN_IN i vägsökningen).
//   3. En genväg och en ände som dras till en exakt punkt får inte gå genom
//      en spärrad delruta (finFriIRuta).
//
// Att stänga hela rutorna vore enklare men för grovt. Provat 2026-12-26: då
// tappar 58 hamnpar sin rutt, 57 av dem till Smådalarö, vars inlopp är 40 till
// 60 m brett med strandkant i nästan varje ruta.
//
// I passagezonerna räknar finmasken inte stranden: där är filen satt efter
// kartan och rutten följer en mittlinje som är provad meter för meter.
// Bryggorna räknas däremot också där, se nedan.
//
// BRYGGOR, 2026-12-27. En brygga på pålar ligger över vatten i kartan, och
// underlaget läste bara vattenytan. MÄTT den dagen på svalla.se: 1 122 av
// 1 789 färdigräknade rutter gick tvärs över en brygga, på 85 platser. Nu
// läser scripts/lib/kartvatten.mjs kartans bryggor som ett eget lager, och en
// delruta är spärrad också när en brygga ligger i den eller inom 2 m (mot 5 m
// för strand). Samma sak i strandmasken. Reglerna ovan är oförändrade, och
// därför gäller regel 1 också här: en brygga genom en rutas mitt gör hela
// rutan på 25 m till land. MÄTT samma dag: 7 194 rutor har spärrad mitt mot
// 3 227 förut. Det är för grovt i en korridor som är en enda ruta bred:
// sundet under Singöbron stängdes så (se precomputedRoutes.test.ts).
//
// Också i passagezonerna: zonerna är satta efter kartans vattenyta, som går
// obruten under en brygga. MÄTT samma dag på 1 758 vägar från slumpade
// startpunkter: två gick över ledverket i Danvikskanalens södra mynning, på
// väg in till mittlinjen. 105 rutor i zonerna har en brygga i sig eller inom
// 2 m, och 32 av dem har spärrad mitt. Ingen mittlinje korsar en brygga, och
// ingen färdigräknad rutt tappade sin väg.
const FIN_DEL = 5
const FIN_MITT = 1 << (2 * FIN_DEL + 2)
const FIN = new Map<number, number>()
const FINBIT = new Uint8Array(BITS.length)
/** Rutor som finmasken gör till land (regel 1), för läget i testerna. */
let FIN_STANGDA = 0
{
  const f = finData as { rows: number; cols: number; data: string }
  if (f.rows !== R.rows || f.cols !== R.cols) {
    throw new Error('landMask: land-finmask.json hör till ett annat raster, kör scripts/bygg-finmask.mjs')
  }
  const bytes: Uint8Array = typeof Buffer !== 'undefined'
    ? new Uint8Array(Buffer.from(f.data, 'base64'))
    : Uint8Array.from(atob(f.data), c => c.charCodeAt(0))
  const tal = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let o = 0; o + 8 <= bytes.length; o += 8) {
    const i = tal.getUint32(o, true), mask = tal.getUint32(o + 4, true)
    if (landNr(i)) continue // filen har ändrats sedan finmasken byggdes: land är redan land
    if (mask & FIN_MITT) {
      BITS[i >> 3] = BITS[i >> 3]! | (1 << (i & 7))
      FIN_STANGDA++
    } else {
      FIN.set(i, mask)
      FINBIT[i >> 3] = FINBIT[i >> 3]! | (1 << (i & 7))
    }
  }
}
/** Rutans spärrade delrutor: bit dr * 5 + dk, dr från söder och dk från väster. 0 för en ruta utan land enligt kartan. */
const finMask = (i: number): number => ((FINBIT[i >> 3] ?? 0) & (1 << (i & 7))) !== 0 ? FIN.get(i)! : 0

/** Läget för testerna: hur många rutor finmasken har delrutor i, och hur många den gör till land. */
function finmaskLage(): { rutor: number; stangda: number } {
  return { rutor: FIN.size, stangda: FIN_STANGDA }
}

// ── STRANDMASKEN: vatten enligt kartan inne i landrutor nära en hamn ──────
//
// Filen är grov med flit: en ruta är land så fort kustlinjen rör den. Längs
// en kaj är rutorna därför land fast större delen av dem är vatten.
// land-strandmask.json (scripts/bygg-strandmask.mjs) delar landrutorna inom
// 200 m från varje hamn i samma 5 × 5 delrutor som finmasken och säger vilka
// som har land enligt kartan i sig eller inom 5 m. Två regler:
//
//   1. Ruttens första och sista ben får dras genom de fria delrutorna (se
//      UTFARTEN). Vägsökningen i övrigt går aldrig i en landruta.
//   2. Kontrollen (vagIRastervatten) godkänner en sträcka genom en sådan ruta
//      om den inte rör en spärrad delruta.
//   3. En rutt får börja och sluta i en fri delruta (pointOnLand, andeIVatten).
//      Därför kan en hamn ligga intill sin brygga i stället för i första rutan
//      som är vatten i sin helhet, 25 till 75 m ut. MÄTT 2026-12-27: 61 av 80
//      hamnar låg 20 m eller mer från land.
//
// En landruta som inte står i filen är spärrad i sin helhet. Saknas filen
// eller en ruta i den blir svaret alltså alltid "land".
//
// Rutorna i passagezonerna finns med: flera hamnar ligger intill ett sund.
// Genom själva sundet bär mittlinjen rutten ändå, för utfarten hoppar aldrig
// över en fast knut.
const STRAND = new Map<number, number>()
{
  const f = strandData as { rows: number; cols: number; data: string }
  if (f.rows !== R.rows || f.cols !== R.cols) {
    throw new Error('landMask: land-strandmask.json hör till ett annat raster, kör scripts/bygg-strandmask.mjs')
  }
  const bytes: Uint8Array = typeof Buffer !== 'undefined'
    ? new Uint8Array(Buffer.from(f.data, 'base64'))
    : Uint8Array.from(atob(f.data), c => c.charCodeAt(0))
  const tal = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let o = 0; o + 8 <= bytes.length; o += 8) {
    const i = tal.getUint32(o, true)
    // Bara landrutor: en ruta som är vatten har sina delrutor i finmasken.
    // Inte en ruta med tillträdesförbud eller ett känt grund: den ska förbli spärrad i sin helhet.
    if (landNr(i) && !iForbud(i) && !iGrund(i)) STRAND.set(i, tal.getUint32(o + 4, true))
  }
}

/** Ligger punkten (i rutenheter) i en landruta nära en hamn, i en delruta där kartan har vatten och inget land inom 5 m? */
function strandFri(x: number, y: number): boolean {
  const c = Math.floor(x), r = Math.floor(y)
  if (r < 0 || r >= R.rows || c < 0 || c >= R.cols) return false
  const mask = STRAND.get(r * R.cols + c)
  if (mask === undefined) return false
  const bit = Math.min(FIN_DEL - 1, Math.floor((y - r) * FIN_DEL)) * FIN_DEL + Math.min(FIN_DEL - 1, Math.floor((x - c) * FIN_DEL))
  return (mask & (1 << bit)) === 0
}

/** Läget för testerna: hur många landrutor strandmasken har fria delrutor i. */
function strandmaskLage(): { rutor: number } {
  return { rutor: STRAND.size }
}

// ── RÄLSEN: mittlinjen bär rutten genom de trånga sunden ──────────────────
//
// 2026-12-26 (Tom: ingen rutt får gå över land). Ett sund som är trängre än
// rutorna har ingen ruta som är helt vatten. Förut löstes det genom att öppna
// ett band av rutor längs sundet. Bandet målade vatten över stränderna och
// rutterna gick i det som i öppet vatten. MÄTT samma dag: 139 färdigräknade
// rutter hade landsträckor på upp till 222 m i fyra sund.
//
// Nu är rutorna i sundet land i filen, som de ska. I stället finns en räls:
// kedjan av rutor som passagens mittlinje går igenom. Reglerna är tre.
//
//   1. Vägsökningen får gå mellan två rutor i följd på kedjan även när de är
//      land i filen. Från en sådan ruta får den bara fortsätta längs kedjan.
//   2. Där vägen går genom landrutor på kedjan ritas mittlinjen själv, punkt
//      för punkt, inte rutornas mittpunkter. Den biten förenklas aldrig.
//   3. En punkt i en landruta räknas som vatten bara om den ligger på en
//      mittlinje (inom RALS_TOL_M).
//
// Mittlinjen är därmed det enda som bär en rutt genom sundet, och den provas
// mot kartan var halv meter av scripts/oppna-passager-i-raster.mjs. Testet
// src/lib/passagezoner.test.ts håller filerna mot varandra i varje bygge.
// Kartan säger var det är vatten. Den säger ingenting om djup eller farled:
// det står i farbara-passager.json och visas av farbaraPassager.ts.

/** En ruta på kedjan och var mittlinjen går in i och ut ur den (sträckans nummer plus andel). */
type Lank = { ruta: number; in: number; ut: number }

type Rals = {
  namn: string
  /** Mittlinjen som den står i farbara-passager.json: [lat, lng]. */
  linje: Array<[number, number]>
  /** Samma punkter i rutenheter: x är kolumn och y rad, med decimaler. */
  x: Float64Array
  y: Float64Array
  /** Rutorna linjen går igenom, i ordning. Två i följd delar alltid en sida. */
  kedja: Lank[]
}

/** Så långt från mittlinjen räknas en punkt som liggande på den. Rymmer avrundning till fem decimaler. */
const RALS_TOL_M = 2

const tillX = (lng: number): number => (lng - R.bbox.w) / R.cellLng
const tillY = (lat: number): number => (lat - R.bbox.s) / R.cellLat
const M_PER_RAD = R.cellLat * 111_320
const mPerKolumn = (lat: number): number => R.cellLng * 111_320 * Math.cos((lat * Math.PI) / 180)

/** Lägger till var sträckan a→b korsar rutnätets linjer, som andel av sträckan. */
function korsningar(a: number, b: number, t: number[]): void {
  if (a === b) return
  for (let g = Math.ceil(Math.min(a, b)); g <= Math.floor(Math.max(a, b)); g++) {
    const v = (g - a) / (b - a)
    if (v > 0 && v < 1) t.push(v)
  }
}

/** Kedjan av rutor som linjen går igenom. null om linjen lämnar rastret. */
function byggKedja(x: Float64Array, y: Float64Array): Lank[] | null {
  const kedja: Lank[] = []
  for (let k = 0; k + 1 < x.length; k++) {
    const x0 = x[k]!, y0 = y[k]!, x1 = x[k + 1]!, y1 = y[k + 1]!
    const t = [0, 1]
    korsningar(x0, x1, t)
    korsningar(y0, y1, t)
    t.sort((p, q) => p - q)
    for (let i = 0; i + 1 < t.length; i++) {
      const a = t[i]!, b = t[i + 1]!
      if (b - a < 1e-12) continue
      const m = (a + b) / 2
      const c = Math.floor(x0 + (x1 - x0) * m), r = Math.floor(y0 + (y1 - y0) * m)
      if (r < 0 || r >= R.rows || c < 0 || c >= R.cols) return null
      const ruta = r * R.cols + c
      const sist = kedja[kedja.length - 1]
      if (sist && sist.ruta === ruta) sist.ut = k + b
      else kedja.push({ ruta, in: k + a, ut: k + b })
    }
  }
  // En linje som går exakt genom ett hörn hoppar snett mellan två rutor. Rutan
  // emellan läggs in, så att två rutor i följd alltid delar en sida.
  for (let i = 0; i + 1 < kedja.length; i++) {
    const a = kedja[i]!.ruta, b = kedja[i + 1]!.ruta
    const dr = Math.abs(((b / R.cols) | 0) - ((a / R.cols) | 0))
    const dc = (b % R.cols) - (a % R.cols)
    if (dr + Math.abs(dc) === 1) continue
    if (dr !== 1 || Math.abs(dc) !== 1) return null
    kedja.splice(i + 1, 0, { ruta: a + dc, in: kedja[i]!.ut, ut: kedja[i]!.ut })
  }
  return kedja.length > 0 ? kedja : null
}

const RALSAR: Rals[] = []
/** En bit per ruta: ligger rutan på en kedja? */
const RALSBIT = new Uint8Array(BITS.length)
/** Rutans grannar längs kedjorna. */
const RALSGRANNE = new Map<number, number[]>()
/**
 * Hur långt mittlinjen går mellan två grannar på en kedja, i rutor. Nyckeln
 * är ralsNyckel(från, till). Fylls i när kedjorna är byggda.
 */
const RALSLANGD = new Map<number, number>()
/** Två grannar på en kedja delar alltid en sida, så riktningen är en av fyra. */
const ralsNyckel = (fran: number, till: number): number =>
  fran * 4 + (till === fran + 1 ? 0 : till === fran - 1 ? 1 : till > fran ? 2 : 3)
/** Var på kedjorna rutan ligger: [räls, länk, räls, länk, ...]. */
const RALSPLATS = new Map<number, number[]>()
/** Landrutor som två olika mittlinjer går igenom. Ingen av dem får bära en rutt där. */
const RALSKROCK = new Set<number>()

for (const p of (passageData as unknown as { passager: Array<{ namn: string; mittlinje: number[][] }> }).passager) {
  const linje = p.mittlinje.map(q => [q[0]!, q[1]!] as [number, number])
  const x = Float64Array.from(linje, q => tillX(q[1]))
  const y = Float64Array.from(linje, q => tillY(q[0]))
  const kedja = linje.length >= 2 ? byggKedja(x, y) : null
  // En mittlinje utanför rastret ger ingen räls, och passagen förblir stängd.
  // ralsLage visar det, och testet kräver att varje passage har sin räls.
  if (kedja) RALSAR.push({ namn: p.namn, linje, x, y, kedja })
}
/**
 * Kedjornas tabeller: var varje ruta ligger på kedjorna, vilka rutor två
 * mittlinjer krockar i, och vilka rutor som är grannar längs en kedja.
 *
 * stangd pekar ut mittlinjer som inte får bära någon rutt. Vid laddningen är
 * det ingen. medStangt (längst ned) bygger om tabellerna med mittlinjerna
 * genom en stängd bro borttagna, och bygger om dem igen när sökningen är klar.
 */
function byggRals(stangd: (rals: Rals) => boolean): void {
  RALSPLATS.clear(); RALSKROCK.clear(); RALSGRANNE.clear(); RALSBIT.fill(0)
  RALSAR.forEach((rals, nr) => {
    if (stangd(rals)) return
    rals.kedja.forEach((lank, i) => {
      const plats = RALSPLATS.get(lank.ruta)
      if (plats) plats.push(nr, i)
      else RALSPLATS.set(lank.ruta, [nr, i])
    })
  })
  for (const [ruta, plats] of RALSPLATS) {
    if (!landNr(ruta)) continue
    for (let i = 2; i < plats.length; i += 2) if (plats[i] !== plats[0]) RALSKROCK.add(ruta)
  }
  for (const rals of RALSAR) {
    if (stangd(rals)) continue
    for (let i = 0; i < rals.kedja.length; i++) {
      const a = rals.kedja[i]!.ruta
      if (RALSKROCK.has(a)) continue
      RALSBIT[a >> 3]! |= 1 << (a & 7)
      const b = rals.kedja[i + 1]?.ruta
      if (b === undefined || b === a || RALSKROCK.has(b)) continue
      for (const [u, v] of [[a, b], [b, a]] as const) {
        const g = RALSGRANNE.get(u)
        if (!g) RALSGRANNE.set(u, [v])
        else if (!g.includes(v)) g.push(v)
      }
    }
  }
}
byggRals(() => false)

const paRals = (i: number): boolean => (RALSBIT[i >> 3]! & (1 << (i & 7))) !== 0

/**
 * Rutorna i passagezonerna, alltså inom zonM meter från en mittlinje. Där är
 * filen satt efter kartan ruta för ruta (scripts/oppna-passager-i-raster.mjs),
 * så där går det att kräva att en väg håller sig i vattenrutor. Utanför
 * zonerna är filen inte kontrollerad på det sättet än.
 */
const ZONRUTOR = new Set<number>([...zonData.land, ...zonData.vatten])

/** Ligger punkten i en passagezon, alltså inom zonM meter från en mittlinje? */
function iPassagezon(lat: number, lng: number): boolean {
  if (!inMaskCoverage(lat, lng)) return false
  return ZONRUTOR.has(Math.floor(tillY(lat)) * R.cols + Math.floor(tillX(lng)))
}

/**
 * Land på rutnivå: land i filen och inte på en kedja. Används där frågan är
 * om det finns vatten i trakten (djupt i land, närmaste vatten), aldrig för
 * att avgöra var en linje får gå.
 */
function cellLand(r: number, c: number): boolean {
  if (r < 0 || r >= R.rows || c < 0 || c >= R.cols) return false // utanför = obekräftat
  const i = r * R.cols + c
  return landNr(i) && !paRals(i)
}

/**
 * Får vägen gå mellan två rutor som delar en sida? Samma regel som
 * vägsökningen följer. k är stegets riktning (0 till 3, se RASTER_DR).
 *
 * Finmasken räknas med (2026-12-26, hittat av en oberoende granskning): utan
 * den kunde en punkt snappa till en ficka som sökningen inte tar sig ur,
 * eftersom delrutorna längs vartenda steg ut är spärrade. MÄTT på 6 000
 * slumpade par nära en strandkant: 5 tappade sin väg av det skälet.
 */
function stegFarbart(a: number, b: number, k: number): boolean {
  if (!landNr(a) && !landNr(b)) return (finMask(a) & FIN_UT[k]!) === 0 && (finMask(b) & FIN_IN[k]!) === 0
  return RALSGRANNE.get(a)?.includes(b) ?? false
}

/** Mittlinjens punkt vid ett läge (sträckans nummer plus andel), i rutenheter. */
function ralsXY(rals: Rals, u: number): [number, number] {
  const k = Math.max(0, Math.min(rals.x.length - 2, Math.floor(u)))
  const t = u - k
  return [rals.x[k]! + (rals.x[k + 1]! - rals.x[k]!) * t, rals.y[k]! + (rals.y[k + 1]! - rals.y[k]!) * t]
}

/** Läget på mittlinjen inom en länk som ligger närmast rutans mitt, en bit in från rutans kant. */
function ankarlage(rals: Rals, lank: number): number {
  const L = rals.kedja[lank]!
  const cx = (L.ruta % R.cols) + 0.5, cy = ((L.ruta / R.cols) | 0) + 0.5
  const kant = (L.ut - L.in) * 0.05
  const fran = L.in + kant, till = L.ut - kant
  let bast = fran, bastD = Infinity
  const sista = rals.x.length - 2
  for (let k = Math.min(sista, Math.floor(fran)); k <= Math.min(sista, Math.floor(till)); k++) {
    const ta = Math.max(fran, k) - k, tb = Math.min(till, k + 1) - k
    const x0 = rals.x[k]!, y0 = rals.y[k]!
    const dx = rals.x[k + 1]! - x0, dy = rals.y[k + 1]! - y0
    const l2 = dx * dx + dy * dy
    const t = Math.max(ta, Math.min(tb, l2 > 0 ? ((cx - x0) * dx + (cy - y0) * dy) / l2 : ta))
    const d = Math.hypot(x0 + dx * t - cx, y0 + dy * t - cy)
    if (d < bastD) { bastD = d; bast = k + t }
  }
  return bast
}

/** Ligger punkten på en mittlinje (inom RALS_TOL_M)? */
function paMittlinje(lat: number, lng: number): boolean {
  const x = tillX(lng), y = tillY(lat)
  const c = Math.floor(x), r = Math.floor(y)
  const matta: number[] = [] // rälsar som redan är mätta
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr, cc = c + dc
      if (rr < 0 || rr >= R.rows || cc < 0 || cc >= R.cols) continue
      const plats = RALSPLATS.get(rr * R.cols + cc)
      if (!plats) continue
      for (let i = 0; i < plats.length; i += 2) {
        const nr = plats[i]!
        if (matta.includes(nr)) continue
        matta.push(nr)
        if (meterTillRals(RALSAR[nr]!, x, y, lat) <= RALS_TOL_M) return true
      }
    }
  return false
}

/** Kortaste avstånd i meter från en punkt (i rutenheter) till mittlinjen. */
function meterTillRals(rals: Rals, x: number, y: number, lat: number): number {
  const mx = mPerKolumn(lat), my = M_PER_RAD
  let bast = Infinity
  for (let k = 0; k + 1 < rals.x.length; k++) {
    const ax = (rals.x[k]! - x) * mx, ay = (rals.y[k]! - y) * my
    const dx = (rals.x[k + 1]! - rals.x[k]!) * mx, dy = (rals.y[k + 1]! - rals.y[k]!) * my
    const l2 = dx * dx + dy * dy
    const t = l2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0
    bast = Math.min(bast, Math.hypot(ax + dx * t, ay + dy * t))
  }
  return bast
}

/**
 * Läget på mittlinjen (sträckans nummer plus andel) närmast punkten, inom en
 * länk. null om punkten ligger längre från mittlinjen där än RALS_TOL_M.
 */
function lagePaRals(rals: Rals, lank: number, x: number, y: number, lat: number): number | null {
  const L = rals.kedja[lank]!
  const mx = mPerKolumn(lat), my = M_PER_RAD
  const sista = rals.x.length - 2
  let bast = -1, bastD = Infinity
  for (let k = Math.min(sista, Math.floor(L.in)); k <= Math.min(sista, Math.floor(L.ut)); k++) {
    const ta = Math.max(L.in, k) - k, tb = Math.min(L.ut, k + 1) - k
    if (tb < ta) continue
    const ax = (rals.x[k]! - x) * mx, ay = (rals.y[k]! - y) * my
    const dx = (rals.x[k + 1]! - rals.x[k]!) * mx, dy = (rals.y[k + 1]! - rals.y[k]!) * my
    const l2 = dx * dx + dy * dy
    const s = Math.max(ta, Math.min(tb, l2 > 0 ? -(ax * dx + ay * dy) / l2 : ta))
    const d = Math.hypot(ax + dx * s, ay + dy * s)
    if (d < bastD) { bastD = d; bast = k + s }
  }
  return bastD <= RALS_TOL_M ? bast : null
}


/** Läget för varje passage i farbara-passager.json. En passage utan räls har rutor 0. */
function ralsLage(): RalsLage[] {
  return (passageData as unknown as { passager: Array<{ namn: string }> }).passager.map(p => {
    const rals = RALSAR.find(q => q.namn === p.namn)
    if (!rals) return { namn: p.namn, rutor: 0, landrutor: 0, krockar: 0, dubblaLandrutor: 0, borjarIVatten: false, slutarIVatten: false }
    const rutor = [...new Set(rals.kedja.map(l => l.ruta))]
    // Två länkar i följd kan ligga i samma ruta. En ruta räknas som dubbel först när kedjan lämnat den och kommit tillbaka.
    const sedda = new Set<number>(), dubbla = new Set<number>()
    rals.kedja.forEach((l, i) => {
      if (i > 0 && rals.kedja[i - 1]!.ruta === l.ruta) return
      if (sedda.has(l.ruta) && landNr(l.ruta)) dubbla.add(l.ruta)
      sedda.add(l.ruta)
    })
    return {
      namn: p.namn,
      rutor: rutor.length,
      landrutor: rutor.filter(landNr).length,
      krockar: rutor.filter(i => RALSKROCK.has(i)).length,
      dubblaLandrutor: dubbla.size,
      borjarIVatten: !landNr(rals.kedja[0]!.ruta),
      slutarIVatten: !landNr(rals.kedja[rals.kedja.length - 1]!.ruta),
    }
  })
}

/** Ligger punkten inom rastrets täckningsområde? */
function inMaskCoverage(lat: number, lng: number): boolean {
  return lat >= R.bbox.s && lat < R.bbox.n && lng >= R.bbox.w && lng < R.bbox.e
}

/**
 * Är punkten på land? En punkt i en landruta är land, utom på mittlinjen
 * genom en farbar passage (se RÄLSEN ovan) och i en delruta som strandmasken
 * har fri (se STRANDMASKEN ovan).
 * false utanför täckning = OKÄNT, inte "vatten". Se inMaskCoverage.
 */
function pointOnLand(lat: number, lng: number): boolean {
  if (!inMaskCoverage(lat, lng)) return false
  if (!filLand(Math.floor(tillY(lat)), Math.floor(tillX(lng)))) return false
  // Vatten enligt kartan inne i en landruta nära en hamn (se STRANDMASKEN).
  if (strandFri(tillX(lng), tillY(lat))) return false
  return !paMittlinje(lat, lng)
}

/**
 * Avståndet från rutan till närmaste ruta som är land i filen eller har land
 * enligt kartan (se FINMASKEN), i rutor åt alla åtta håll, och högst tak. 0 är
 * en sådan ruta själv. Rastrets kant räknas inte som land.
 */
function landRutor(r: number, c: number, tak: number): number {
  for (let d = 0; d < tak; d++) {
    const r0 = Math.max(0, r - d), r1 = Math.min(R.rows - 1, r + d)
    const c0 = Math.max(0, c - d), c1 = Math.min(R.cols - 1, c + d)
    for (let rr = r0; rr <= r1; rr++) {
      const kant = rr === r - d || rr === r + d
      for (let cc = c0; cc <= c1; cc += kant ? 1 : Math.max(1, c1 - c0)) {
        if (!kant && cc !== c - d && cc !== c + d) continue
        const i = rr * R.cols + cc
        if (((BITS[i >> 3]! | FINBIT[i >> 3]!) & (1 << (i & 7))) !== 0) return d
      }
    }
  }
  return tak
}

/** Samma avstånd för en punkt, för mätningar och tester. Utanför rastret: tak. */
function landavstandRutor(lat: number, lng: number, tak = 12): number {
  if (!inMaskCoverage(lat, lng)) return tak
  return landRutor(Math.floor(tillY(lat)), Math.floor(tillX(lng)), tak)
}

/**
 * Ligger punkten DJUPT i land — allt inom ~87 m åt alla håll är land?
 *
 * Radien är mätt fram, inte gissad. Rastret är KONSERVATIVT rastrerat (en
 * cell är land om någon del av den är land), vilket är rätt för vägsökning
 * men gör att smala farleder ser ut som land på cellnivå. Med radie 1
 * underkände den här funktionen 245 av 609 verifierade rutter — 188 av dem
 * med fel mer än en kilometer från närmaste hamn, dvs mitt i farbara sund.
 *
 * Uppmätt 2026-08-04 mot alla 609 rutter och fem kända lögner (rak linje
 * över Södermalm, Sthlm–Göteborg, Värmdö-hoppet, Djurgården, Lidingö):
 *   radie 1 → 245 falska underkännanden, 5/5 lögner fångade
 *   radie 2 →  11 falska underkännanden, 5/5
 *   radie 3 →   0 falska underkännanden, 5/5   ← vald: strängast utan falsklarm
 *
 * Små skär fångas alltså inte här — de hanteras av A*-sökningen, som går på
 * cellnivå i den konservativa masken. Den här funktionen är defense-in-depth
 * mot GROVA fel: rutnätsmarscher över öar och raka linjer över fastlandet.
 */
const DEEP_LAND_RADIUS = 3

function pointDeepOnLand(lat: number, lng: number): boolean {
  if (!inMaskCoverage(lat, lng)) return false
  const r = Math.floor((lat - R.bbox.s) / R.cellLat)
  const c = Math.floor((lng - R.bbox.w) / R.cellLng)
  for (let dr = -DEEP_LAND_RADIUS; dr <= DEEP_LAND_RADIUS; dr++)
    for (let dc = -DEEP_LAND_RADIUS; dc <= DEEP_LAND_RADIUS; dc++)
      if (!cellLand(r + dr, c + dc)) return false
  return true
}

/**
 * Korsar segmentet land? (cellnivå — för kantbygge i vägsökning)
 * Samplar mellanpunkter; ändpunkter exkluderade (hamnar ligger på kustlinjen).
 */
const SAMPLES_PER_SEGMENT = 20

function segmentCrossesLand(lat1: number, lng1: number, lat2: number, lng2: number): boolean {
  for (let i = 1; i < SAMPLES_PER_SEGMENT; i++) {
    const t = i / SAMPLES_PER_SEGMENT
    if (pointOnLand(lat1 + (lat2 - lat1) * t, lng1 + (lng2 - lng1) * t)) return true
  }
  return false
}


/** Största avstånd mellan två prov längs en delsträcka i validatePathLand: en rastercell. */
const PROVSTEG_M = 25

/**
 * Defense-in-depth-validering av en komplett väg (djupnivå).
 * ok=false ⇒ ett VERKLIGT landfel (>50 m in i land) hittades.
 * ok=true  ⇒ tolka ALLTID tillsammans med coverage (se typen ovan).
 */
function validatePathLand(path: Array<[number, number]>): PathLandValidation {
  let inne = 0
  let totalt = 0

  for (let i = 0; i < path.length - 1; i++) {
    const [lat1, lng1] = path[i]!
    const [lat2, lng2] = path[i + 1]!

    // 2026-12-24 (kort de47716f): prov var 25:e meter, inte 19 prov per
    // delsträcka oavsett längd. På en delsträcka på 2,8 km låg proven 147 m
    // isär, och den raka linjen Riddarholmen → Saltsjöqvarn, tvärs över
    // Slussen, godkändes fast 99 m av den ligger djupt i land. Hamnskarvning,
    // waypoint-vägar och rak linje har inget annat landskydd än den här
    // funktionen, och det är de som har långa delsträckor. Uppmätt samma dag:
    // alla 724 handgjorda rutter inom täckningen klarar även den täta
    // kontrollen. Rutnätsvägens egna delsträckor kan inte falla på den:
    // genvägskontrollen (fri) har redan prövat dem ruta för ruta, och djupt
    // i land kräver land 75 m åt alla håll. Anslutningen
    // från anroparens punkt till första vattencell kan däremot falla.
    const prov = Math.max(SAMPLES_PER_SEGMENT, Math.ceil(avstandM(lat1, lng1, lat2, lng2) / PROVSTEG_M))
    for (let k = 1; k < prov; k++) {
      const t = k / prov
      const lat = lat1 + (lat2 - lat1) * t
      const lng = lng1 + (lng2 - lng1) * t
      totalt++
      if (!inMaskCoverage(lat, lng)) continue
      inne++
      if (pointDeepOnLand(lat, lng)) {
        return {
          ok: false,
          coverage: 'partial',
          crossesAt: `segment ${i}-${i + 1} [${lat1.toFixed(4)},${lng1.toFixed(4)}→${lat2.toFixed(4)},${lng2.toFixed(4)}]`,
        }
      }
    }
  }

  const coverage = totalt === 0 || inne === 0 ? 'none' : inne === totalt ? 'full' : 'partial'
  return { ok: true, coverage }
}

/**
 * Går hela vägen i rastervatten? Varje ruta som vägen passerar ska vara vatten
 * i filen. Genom en landruta godkänns bara mittlinjen i en farbar passage,
 * provad meter för meter (se RÄLSEN ovan), och en sträcka genom de delrutor
 * som strandmasken har fria nära en hamn (se STRANDMASKEN ovan).
 *
 * Kontrollen är exakt sedan 2026-12-26: rutorna längs varje delsträcka räknas
 * ut, de provas inte med stickprov. Förut låg proven en halv ruta isär, och en
 * linje kunde skära ett hörn av en landruta mellan två prov.
 *
 * Finns för vägar som rutnätet inte har byggt. validatePathLand räcker inte
 * för dem: den underkänner bara land som är minst cirka 175 m brett åt alla
 * håll, och släpper därför igenom en linje över en smal landremsa. Uppmätt
 * 2026-12-24 (kort de47716f): Riddarholmen → Saltsjöqvarn gav en
 * fyrpunktslinje förbi Slussen med 212 m land i rad, och validatePathLand
 * godkände den.
 *
 * Punkter utanför rastrets täckning kan inte bedömas och räknas inte som land.
 *
 * En ruta som är vatten i filen kan ha land enligt kartan i en del av sig.
 * Då får vägen inte gå genom den delen (se FINMASKEN).
 *
 * Med baraSunden prövas bara rutorna i passagezonerna. Det är kravet på
 * vägar som sparats på en rutt innan hela filen hölls mot kartan (se
 * sparadVagHaller). De färdigräknade rutterna klarar sedan 2026-12-26 den
 * fulla kontrollen, alla 724: då byttes de mot vägsökningens egna vägar.
 * Före dess klarade 82 av 724 den.
 *
 * KÄNDA GRÄNSFALL, hittade av en oberoende granskning 2026-12-26. Båda kräver
 * koordinater som träffar rutnätets linjer exakt, och vägsökningens egna
 * vägar gör inte det:
 *   - en sträcka exakt genom hörnet mellan två landrutor godkänns, för
 *     gaRutor besöker inte rutorna som bara nuddas i hörnet.
 *   - en sträcka som börjar exakt i ett ruthörn intill land kan fällas fast
 *     ingen del av den går i landrutan. /api/route/calculate svarar då att
 *     ingen rutt finns. 8 av 35 680 konstruerade fall, 0 av 84 000 med
 *     ändpunkten 0,1 mm till 1 m från en landrutas kant.
 */
function vagIRastervatten(
  path: Array<[number, number]>,
  val: { baraSunden?: boolean } = {},
): { ok: boolean; landVid?: string } {
  const zon = val.baraSunden ? ZONRUTOR : null
  for (let i = 0; i < path.length; i++) {
    const [lat, lng] = path[i]!
    const iZon = !zon || zon.has(Math.floor(tillY(lat)) * R.cols + Math.floor(tillX(lng)))
    if (iZon && pointOnLand(lat, lng)) {
      return { ok: false, landVid: `punkt ${i} [${lat.toFixed(4)},${lng.toFixed(4)}]` }
    }
    if (i === path.length - 1) break
    const [lat2, lng2] = path[i + 1]!
    if (!strackaIVatten(lat, lng, lat2, lng2, zon)) {
      return {
        ok: false,
        landVid: `delsträcka ${i}-${i + 1} [${lat.toFixed(4)},${lng.toFixed(4)}→${lat2.toFixed(4)},${lng2.toFixed(4)}]`,
      }
    }
  }
  return { ok: true }
}

/**
 * Får en sparad väg fortfarande visas?
 *
 * En väg som sparats på en rutt (planned_routes.cached_path) räknades med det
 * raster och de mittlinjer som gällde då. När sunden sattes efter kartan
 * 2026-12-26 låg vatten kvar över stränderna i den gamla filen, och en väg
 * som sparats före dess kan gå över land i ett sund. MÄTT samma dag: 6 av 50
 * sparade vägar gör det. En sådan väg visas inte: ruttkortet, ruttsidan och
 * delningsbilden behandlar den som om ingen väg vore sparad, och
 * /api/route/calculate räknar om den och skriver över den nästa gång rutten
 * öppnas.
 *
 * Bara sunden prövas här. En väg som sparats före 2026-12-26 kan gå nära en
 * strand utanför sunden och faller då den fulla kontrollen utan att gå över
 * land. /api/route/calculate prövar den fullt och räknar om den nästa gång
 * rutten öppnas, men tills dess visas den hellre än ingen väg alls.
 */
/**
 * Från den här tidpunkten räknas vägarna med sökningen som tar den kortaste
 * vägen och ger samma linje åt båda håll (se HEURISTIC_WEIGHT och draAt). En
 * väg som sparades före den håller mot land men kan vara längre, och gå en
 * annan väg, än samma sträcka räknad i dag.
 *
 * Flyttad 2026-12-27 från 00:15 till 23:00 UTC: sedan dess dras ruttens
 * första och sista ben rakt från bryggan (se UTFARTEN) och hamnarna ligger
 * intill sina bryggor (se STRANDMASKEN). En väg som sparades före det kan
 * börja med en krok, eller 13 till 153 m från bryggan, som planeraren inte
 * längre visar.
 *
 * Flyttad igen till 2026-12-28 23:00 UTC: bryggorna i kartan är hinder (se
 * BRYGGOR ovan). En väg som sparades före det kan gå tvärs över en brygga.
 *
 * Flyttad igen till 2026-12-29 23:00 UTC: sökningen tar den kortaste av två
 * linjer (se kortasteVag). En väg som sparades före det kan vara upp till
 * 3,6 km längre än samma sträcka räknad i dag.
 *
 * Flyttad igen till 2026-12-30 23:00 UTC: linjen håller avstånd till land
 * (se AVSTÅND TILL LAND). En väg som sparades före det kan runda en kobbe på
 * 30 m där det finns plats för 100.
 * Publiceras ändringen senare än så ska tidpunkten flyttas fram med den.
 * Publiceras den tidigare räknas en väg som sparas däremellan om varje gång
 * rutten öppnas, fram till tidpunkten. Det kostar en sökning, linjen blir
 * densamma.
 */
const VAGSOKNING_FRAN = '2026-12-30T23:00:00Z'

/** Är en sparad väg räknad före dagens vägsökning? Då räknas den om nästa gång rutten öppnas. */
function sparadForeVagsokningen(sparadVid: string | null | undefined): boolean {
  if (!sparadVid) return false
  const t = Date.parse(sparadVid)
  return Number.isFinite(t) && t < Date.parse(VAGSOKNING_FRAN)
}

function sparadVagHaller(path: Array<[number, number]>): boolean {
  return vagIRastervatten(path, { baraSunden: true }).ok
}

/**
 * Går igenom rutorna som den räta sträckan mellan två punkter (i rutenheter)
 * passerar, i ordning. besok får rutans rad och kolumn och var på sträckan den
 * börjar och slutar (0 till 1), och svarar false för att avbryta. Går sträckan
 * exakt genom ett hörn besöks rutorna längs sträckan: de två som bara nuddas
 * vid hörnet får den som frågar ta hand om.
 */
function gaRutor(
  x0: number, y0: number, x1: number, y1: number,
  besok: (r: number, c: number, tIn: number, tUt: number) => boolean,
): boolean {
  let c = Math.floor(x0), r = Math.floor(y0)
  const cMal = Math.floor(x1), rMal = Math.floor(y1)
  const dx = x1 - x0, dy = y1 - y0
  const stegC = dx > 0 ? 1 : -1, stegR = dy > 0 ? 1 : -1
  const tPerC = dx !== 0 ? Math.abs(1 / dx) : Infinity
  const tPerR = dy !== 0 ? Math.abs(1 / dy) : Infinity
  let tC = dx > 0 ? (c + 1 - x0) * tPerC : dx < 0 ? (x0 - c) * tPerC : Infinity
  let tR = dy > 0 ? (r + 1 - y0) * tPerR : dy < 0 ? (y0 - r) * tPerR : Infinity
  let tIn = 0
  for (let kvar = Math.abs(cMal - c) + Math.abs(rMal - r) + 2; kvar >= 0; kvar--) {
    const tUt = Math.min(1, tC, tR)
    if (!besok(r, c, tIn, tUt)) return false
    if (tUt >= 1 || (r === rMal && c === cMal)) return true
    tIn = tUt
    if (tC < tR) { tC += tPerC; c += stegC }
    else if (tR < tC) { tR += tPerR; r += stegR }
    else { tC += tPerC; tR += tPerR; c += stegC; r += stegR }
  }
  return false // nödbroms: räknaren ska aldrig ta slut, och gör den det är svaret "inte fritt"
}

/** Den del av sträckan som ligger inom rastret, som andelar av sträckan. null om ingen del gör det. */
function inomRastret(x0: number, y0: number, x1: number, y1: number): [number, number] | null {
  let t0 = 0, t1 = 1
  for (const [p, q] of [[x0 - x1, x0], [x1 - x0, R.cols - x0], [y0 - y1, y0], [y1 - y0, R.rows - y0]] as const) {
    if (p === 0) { if (q < 0) return null; continue }
    const v = q / p
    if (p < 0) { if (v > t1) return null; if (v > t0) t0 = v }
    else { if (v < t0) return null; if (v < t1) t1 = v }
  }
  return [t0, t1]
}

/**
 * Går den räta sträckan mellan två punkter i vatten, ruta för ruta? Delar
 * utanför rastret bedöms inte. Med zon bedöms bara rutorna i den.
 */
function strackaIVatten(la1: number, ln1: number, la2: number, ln2: number, zon: Set<number> | null = null): boolean {
  const ax = tillX(ln1), ay = tillY(la1), bx = tillX(ln2), by = tillY(la2)
  const inom = inomRastret(ax, ay, bx, by)
  if (!inom) return true
  const x0 = ax + (bx - ax) * inom[0], y0 = ay + (by - ay) * inom[0]
  const x1 = ax + (bx - ax) * inom[1], y1 = ay + (by - ay) * inom[1]
  const langdM = Math.hypot((x1 - x0) * mPerKolumn(la1), (y1 - y0) * M_PER_RAD)
  return gaRutor(x0, y0, x1, y1, (r, c, tIn, tUt) => {
    if (!filLand(r, c)) {
      // Vatten i filen. Kartan kan ändå ha land i rutan (se FINMASKEN), utom i zonerna.
      if (zon) return true
      const mask = finMask(r * R.cols + c)
      return mask === 0 || finFriIRuta(x0, y0, x1, y1, r, c, mask)
    }
    if (zon && !zon.has(r * R.cols + c)) return true
    // Landruta nära en hamn där kartan har vatten (se STRANDMASKEN): sträckan får gå i de fria delrutorna.
    const strand = STRAND.get(r * R.cols + c)
    if (strand !== undefined && finFriIRuta(x0, y0, x1, y1, r, c, strand)) return true
    // Landruta: biten av sträckan som ligger i den ska följa en mittlinje. Prov var meter.
    const prov = Math.max(1, Math.ceil((tUt - tIn) * langdM))
    for (let i = 0; i <= prov; i++) {
      const t = tIn + ((tUt - tIn) * i) / prov
      const lat = R.bbox.s + (y0 + (y1 - y0) * t) * R.cellLat
      const lng = R.bbox.w + (x0 + (x1 - x0) * t) * R.cellLng
      if (!paMittlinje(lat, lng)) return false
    }
    return true
  })
}

/** Legacy-wrapper för bakåtkompatibilitet */
function isLineCrossingLand(p1: [number, number], p2: [number, number]): boolean {
  return segmentCrossesLand(p1[0], p1[1], p2[0], p2[1])
}


// ── Raster-A*: vägsökning direkt på 25 m-rastret ──────────────────────────
//
// 2026-08-04 (kväll): ersatte det gamla 550 m-gridet i seaPathfinder, som
// dels aldrig byggde en enda kant (nodnycklar "59.39000" jämfördes mot
// söknycklar "59.395" — parseFloat åt upp nollorna), dels var för grovt för
// skärgårdens sund (~300 m).
//
// 2026-08-04 (sent): rastret gick från 50 m centrumtestat till 25 m
// konservativt. Med 50 m-centrumtest gav A* vägar upp till 90 m rakt över
// skär — kobbar som täckte mindre än halva cellen fanns helt enkelt inte i
// masken (12 landträffar över 5 grid-rutter, uppmätt mot exakta segment-
// masken). Med 25 m konservativt: 0 landträffar över 7 testrutter.
//
// MINNE: 25 m ger 31 Mceller för hela bboxen. Att allokera A*-arrayer för
// hela rutnätet vore ~500 MB per lambda. I stället allokeras ett SUB-GRID
// runt start/mål (+30 % marginal), typiskt 3–60 MB, och återanvänds mellan
// anrop när det räcker. Marginalen behövs för att A* ska kunna gå runt öar
// som sticker ut utanför den raka linjen.

const RASTER_DR = [-1, 1, 0, 0, -1, -1, 1, 1]
const RASTER_DC = [0, 0, -1, 1, -1, 1, -1, 1]
const RASTER_DW = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2]
/**
 * Delrutorna som ett steg går genom, per riktning: FIN_UT från rutans mitt ut
 * till kanten, FIN_IN från kanten in till grannens mitt.
 *
 * Ett snett steg går längs delrutornas diagonal, genom hörnen. Då ska också
 * delrutorna som möts i varje hörn vara fria: de fyra bredvid diagonalen i
 * var och en av de två rutorna, och hörndelrutan i de två rutor som steget
 * passerar mellan (FIN_HORN_R i rutan en rad bort, FIN_HORN_K i rutan en
 * kolumn bort). Land ligger aldrig närmare en fri delruta än 5 m, så linjen
 * genom hörnet går inte över land. Men knutarna avrundas till fem decimaler,
 * upp till 0,6 m, och då hamnar linjen en aning in i delrutan bredvid. Är den
 * spärrad faller vägen kontrollen (vagIRastervatten), som räknar nudd som
 * träff. MÄTT av en oberoende granskning 2026-12-26: 10 av 67 157 slumpade
 * vägar föll så, innan sidorutorna krävdes.
 */
const FIN_UT: number[] = [], FIN_IN: number[] = [], FIN_HORN_R: number[] = [], FIN_HORN_K: number[] = []
for (let k = 0; k < 8; k++) {
  const dr = RASTER_DR[k]!, dc = RASTER_DC[k]!
  const bit = (rad: number, kol: number): number => 1 << (rad * FIN_DEL + kol)
  let ut = 0, inn = 0
  for (let t = 0; t <= 2; t++) {
    ut |= bit(2 + dr * t, 2 + dc * t)
    inn |= bit(2 - dr * t, 2 - dc * t)
    if (k >= 4 && t < 2) {
      ut |= bit(2 + dr * (t + 1), 2 + dc * t) | bit(2 + dr * t, 2 + dc * (t + 1))
      inn |= bit(2 - dr * (t + 1), 2 - dc * t) | bit(2 - dr * t, 2 - dc * (t + 1))
    }
  }
  FIN_UT.push(ut)
  FIN_IN.push(inn)
  FIN_HORN_R.push(k >= 4 ? bit(2 - 2 * dr, 2 + 2 * dc) : 0)
  FIN_HORN_K.push(k >= 4 ? bit(2 + 2 * dr, 2 - 2 * dc) : 0)
}
/**
 * Sökningens vikt på det beräknade avståndet till målet. 1,0 betyder att
 * sökningen inte chansar: i öppet vatten tar den då den billigaste vägen i
 * rutnätet. Längs en mittlinje i ett sund är ett steg billigare än
 * uppskattningen räknar med (RALSSTEG), och där kan vägen bli några meter
 * längre än den billigaste. Att vägen dit och hem är densamma vilar därför
 * inte på vikten utan på att findRasterPath alltid söker åt samma håll.
 *
 * 2026-12-26: var 1,3. Då gick sökningen fortare mot målet men tog inte alltid
 * den billigaste vägen, och samma sträcka blev olika åt de två hållen. MÄTT
 * över de 1 354 hamnpar som räknas fram, åt båda håll: hälften skilde mer än
 * 0,39 km, 388 par mer än 1 km och som mest 10,2 km (Nåttarö till Grisslehamn
 * 162,8 km, åter 173,1).
 *
 * MÄTT samma dag med vikt 1,0, en riktning per sträcka (findRasterPath) och
 * åtdragen linje (draAt), mot den kortaste av de två hållen med vikt 1,3:
 * kortare med mer än 0,2 km i 843 par, längre i 17, och ingen mer än 1 km
 * längre (störst 0,97 km, Saltsjöbaden till Fejan). Summan över alla par blev
 * 1,3 procent kortare än den kortaste av de två hållen, och 1,7 respektive
 * 2,4 procent kortare än vart håll för sig.
 *
 * RESONERAT om de 17: rutnätet räknar avstånd i åtta riktningar och mäter en
 * led som går snett mot dem upp till 8 procent för långt. Sökningen kan då
 * välja en annan sida om en ö än den som är kortast i verkligheten.
 * Rättat 2026-12-29: sökningen körs också med långa steg i öppet vatten, och
 * den kortaste linjen av de två lämnas ut. Se LÅNGA STEG och kortasteVag.
 *
 * Kostar tid: median 128 till cirka 350 ms, var tjugonde sökning över cirka
 * 2,7 s (förut 1,2 s). Den längsta gick från 14,0 till cirka 9 s. (Två
 * mätningar: 371 och 346 ms, 2,9 och 2,7 s, 8,6 och 9,7 s.)
 *
 * Ett steg längs en mittlinje kostar RALSSTEG (0,8) och är alltså billigare
 * än avståndet, så precis i ett sund kan uppskattningen ligga något för högt.
 */
const HEURISTIC_WEIGHT = 1.0
const NEAR_LAND_PENALTY = 2.0
const MAX_EXPANSIONS = 20_000_000
const SUBGRID_MARGIN = 0.3
/** Minsta marginalen kring start och mål i sökningen, i rutor (4 km). Se findRasterPath. */
const MIN_MARGINAL_RUTOR = 160

// Återanvändbara buffertar (växer vid behov, krymper aldrig)
let _bufCells = 0
let _g: Int32Array | null = null
let _from: Int32Array | null = null

// Kön med rutor som väntar på sin tur, se SNABBARE SÖKNING. Ett fack per
// åttondels ruta i f. Posterna i ett fack är en kedja genom _koNasta, senast
// inlagd först. Post 0 finns inte: 0 betyder tomt.
let _koHuvud = new Int32Array(1 << 12)
let _koId = new Int32Array(1 << 16)
let _koG = new Int32Array(1 << 16)
let _koNasta = new Int32Array(1 << 16)
let _koAntal = 1
let _koLedig = 0

function koIn(fack: number, id: number, g: number): void {
  if (fack >= _koHuvud.length) {
    const ny = new Int32Array(Math.max(_koHuvud.length * 2, fack + 1))
    ny.set(_koHuvud)
    _koHuvud = ny
  }
  let e = _koLedig
  if (e !== 0) _koLedig = _koNasta[e]!
  else {
    if (_koAntal === _koId.length) {
      const ni = new Int32Array(_koAntal * 2), ng = new Int32Array(_koAntal * 2), nn = new Int32Array(_koAntal * 2)
      ni.set(_koId); ng.set(_koG); nn.set(_koNasta)
      _koId = ni; _koG = ng; _koNasta = nn
    }
    e = _koAntal++
  }
  _koId[e] = id
  _koG[e] = g
  _koNasta[e] = _koHuvud[fack]!
  _koHuvud[fack] = e
}

const cellCenterLat = (r: number): number => R.bbox.s + (r + 0.5) * R.cellLat
const cellCenterLng = (c: number): number => R.bbox.w + (c + 0.5) * R.cellLng

/** Kustnära ruta (någon av 8 grannar är land i filen, eller kartan har land i rutan)? Straffas i A*, men är inte spärrad. */
function cellNearLand(r: number, c: number): boolean {
  // Land enligt kartan i själva rutan eller inom 5 m från den (se FINMASKEN).
  if (finMask(r * R.cols + c) !== 0) return true
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++)
      if ((dr !== 0 || dc !== 0) && filLand(r + dr, c + dc)) return true
  return false
}

// En hamnkoordinat kan ligga inne på land (Möja i planner-client ligger
// 1 050 m in på ön). Då snappar vi till närmaste vatten — men det får inte
// vara en damm eller insjö. Kravet: cellen ska höra till en sammanhängande
// vattenyta på minst 1,25 km². Verkliga vikar når havet genom sundet och
// passerar; isolerade fickor (Möjas damm: 6 celler) gör det inte.
const MIN_NAVIGABLE_CELLS = 2000
const _floodQueue = new Int32Array(MIN_NAVIGABLE_CELLS + 8)
const _floodSeen = new Set<number>()

// 2026-12-26: fyllningen tar samma steg som vägsökningen (stegFarbart), så att
// "farbart vatten" betyder vatten som en rutt faktiskt kan nå. Genom ett trångt
// sund går den längs mittlinjens kedja och ingen annanstans.
function isNavigableWater(r: number, c: number): boolean {
  _floodSeen.clear()
  let qh = 0, qt = 0
  const start = r * R.cols + c
  _floodQueue[qt++] = start
  _floodSeen.add(start)
  while (qh < qt && qt < MIN_NAVIGABLE_CELLS) {
    const id = _floodQueue[qh++]!
    const rr = (id / R.cols) | 0, cc = id % R.cols
    for (let k = 0; k < 4; k++) {
      const nr = rr + RASTER_DR[k]!, nc = cc + RASTER_DC[k]!
      if (nr < 0 || nr >= R.rows || nc < 0 || nc >= R.cols) continue
      const nid = nr * R.cols + nc
      if (_floodSeen.has(nid) || !stegFarbart(id, nid, k)) continue
      _floodSeen.add(nid)
      if (qt < _floodQueue.length) _floodQueue[qt++] = nid
    }
  }
  return qt >= MIN_NAVIGABLE_CELLS
}

/** Spiralsök närmsta FARBARA vattencell (max ~3 km). null om ingen hittas. */
/**
 * Sant om punkten kan snappas till farbart vatten (≥ MIN_NAVIGABLE_CELLS
 * sammanhängande vattenceller). Används för att skilja "hamnkoordinaten
 * ligger fel" från "det finns ingen väg mellan hamnarna" när en rutt
 * misslyckas — två helt olika besked till användaren.
 */
function hasNavigableWaterNear(lat: number, lng: number): boolean {
  return snapToWaterCell(lat, lng) !== null
}

// ── Hamn vid vatten som masken inte förbinder med havet ───────────────────
//
// 2026-12-16 (Tom, skärmbild): Nacka Strand → Hammarby Sjöstad ritades som
// "Beräknad sjöled" in i Svindersviken, där linjen slutade 1,0 km från
// målnålen. Orsak, uppmätt: i rastret är vattnet vid Hammarby Sjöstad en
// avskild ficka på 321 celler (0,2 km²) utan förbindelse med Saltsjön. Den
// är för liten för MIN_NAVIGABLE_CELLS, så snapToWaterCell letade vidare och
// tog närmaste farbara vatten 1,0 km bort, i en annan vik. Målpunkten ligger
// på land i rastret och lades därför inte till som slutpunkt. Ingen spärr
// såg att linjen slutade någon annanstans än vid hamnen.
//
// Mönstret som fångas: hamnen ligger nära (≤ 300 m) ett vatten som är
// större än en damm, men det vattnet hänger inte ihop med havet i masken,
// och närmaste farbara vatten ligger mer än 500 m bort. Då slutar en
// beräknad linje i fel vatten, och den är värre än ingen linje.
//
// Gränserna är uppmätta mot alla 80 hamnar inom täckningen (2026-12-16):
// bara Hammarby Sjöstad fångas. Närmast gränsen bland dem som INTE fångas:
// Gålö (ficka 390 m bort), Ingmarsö (375 m), Boo (876 m), Singö (1 193 m).
// Dammar under 30 celler (Möjas damm: 6) räknas inte.
const AVSKILT_NARA_M = 300
const AVSKILT_MIN_SNAP_M = 500
const AVSKILT_MIN_FICKA = 30

function avstandM(la1: number, ln1: number, la2: number, ln2: number): number {
  const dLat = (la2 - la1) * 111_320
  const dLng = (ln2 - ln1) * 111_320 * Math.cos(la1 * Math.PI / 180)
  return Math.hypot(dLat, dLng)
}

/** Antal 4-grannar-sammanhängande vattenceller, räknat upp till tak. */
function vattenytaCeller(r: number, c: number, tak: number): number {
  const sedda = new Set<number>([r * R.cols + c])
  const ko = [r * R.cols + c]
  let h = 0
  while (h < ko.length && sedda.size < tak) {
    const id = ko[h++]!
    const rr = (id / R.cols) | 0, cc = id % R.cols
    for (let k = 0; k < 4; k++) {
      const nr = rr + RASTER_DR[k]!, nc = cc + RASTER_DC[k]!
      if (nr < 0 || nr >= R.rows || nc < 0 || nc >= R.cols) continue
      const nid = nr * R.cols + nc
      if (sedda.has(nid) || !stegFarbart(id, nid, k)) continue
      sedda.add(nid)
      ko.push(nid)
    }
  }
  return sedda.size
}

/**
 * Sant när punkten ligger vid ett vatten som masken inte förbinder med havet,
 * och närmaste farbara vatten ligger så långt bort att en beräknad linje
 * skulle sluta på fel ställe. Se kommentaren ovan.
 */
function vidAvskiltVatten(lat: number, lng: number): boolean {
  if (!inMaskCoverage(lat, lng)) return false
  const farbar = snapToWaterCell(lat, lng)
  if (!farbar) return false // hanteras som harbour_not_in_water
  const snapp = rutansKnut(farbar[0] * R.cols + farbar[1])
  if (!snapp || avstandM(lat, lng, snapp.lat, snapp.lng) <= AVSKILT_MIN_SNAP_M) {
    return false
  }
  const r = Math.floor((lat - R.bbox.s) / R.cellLat)
  const c = Math.floor((lng - R.bbox.w) / R.cellLng)
  const maxRad = Math.ceil(AVSKILT_NARA_M / 20)
  for (let rad = 0; rad <= maxRad; rad++)
    for (let dr = -rad; dr <= rad; dr++)
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue
        const nr = r + dr, nc = c + dc
        if (nr < 0 || nr >= R.rows || nc < 0 || nc >= R.cols || cellLand(nr, nc)) continue
        if (avstandM(lat, lng, cellCenterLat(nr), cellCenterLng(nc)) > AVSKILT_NARA_M) continue
        const yta = vattenytaCeller(nr, nc, MIN_NAVIGABLE_CELLS)
        if (yta < AVSKILT_MIN_FICKA) continue // damm, räknas inte
        return yta < MIN_NAVIGABLE_CELLS
      }
  return false
}

/**
 * Var en beräknad rutt börjar eller slutar för punkten. Samma regel som
 * findPathViaGrid i seaPathfinder.ts använder:
 *   - punkten själv, om den ligger i vatten och sträckan till det farbara
 *     vatten den snappar till går i vatten hela vägen,
 *   - annars mitten av den farbara vattenruta den snappar till, eller
 *     mittlinjens punkt i rutan om den ligger i ett trångt sund.
 * null om inget farbart vatten finns.
 *
 * 2026-12-26: förut svarade funktionen med punkten själv så fort den inte låg
 * på land. Sedan findPathViaGrid slutade dra linjen över land till en punkt i
 * en vik som rutnätet inte når, börjar vägen där i den snappade rutan. Då
 * skilde sig svaren åt med mer än INAKTUELL_M i /api/route/calculate, och den
 * nyräknade vägen dömdes ut som inaktuell vid varje anrop. MÄTT av en
 * oberoende granskning: 22 av 60 slumpade punkter i avskilda vikar.
 *
 * Används för att känna igen sparade vägar som räknats mot ett äldre raster
 * (2026-12-16: Hammarby Sjöstad fick en ny slutpunkt när Danvikskanalen
 * öppnades, men fyra rutter låg kvar med den gamla vägen i cachen).
 */
function ruttensAndpunkt(lat: number, lng: number): [number, number] | null {
  if (!inMaskCoverage(lat, lng)) return null
  const cell = snapToWaterCell(lat, lng)
  if (!cell) return null
  const k = rutansKnut(cell[0] * R.cols + cell[1])
  if (!k) return null
  if (andeIVatten(lat, lng, k.lat, k.lng)) return [lat, lng]
  return [k.lat, k.lng]
}

/**
 * Får en rutt börja eller sluta i anroparens egen punkt, med en rak sträcka
 * till punkten där rutnätets väg tar vid? Punkten ska ligga i vatten (en fri
 * delruta intill en brygga räknas, se STRANDMASKEN), och
 * sträckan ska klara den fulla kontrollen och dessutom hålla FIN_LUFT till
 * spärrade delrutor: från den punkten dras sedan genvägar, och de prövas med
 * samma luft.
 *
 * EN regel på tre ställen: exaktAnde här, findPathViaGrid i seaPathfinder.ts
 * och ruttensAndpunkt. Svarar de olika räknas en sparad väg om varje gång
 * den öppnas (se inaktuellCacheVag i /api/route/calculate).
 */
function andeIVatten(lat: number, lng: number, tillLat: number, tillLng: number): boolean {
  if (pointOnLand(lat, lng)) return false
  if (!vagIRastervatten([[lat, lng], [tillLat, tillLng]]).ok) return false
  const x0 = tillX(lng), y0 = tillY(lat), x1 = tillX(tillLng), y1 = tillY(tillLat)
  const inom = inomRastret(x0, y0, x1, y1)
  if (!inom) return true
  const ax = x0 + (x1 - x0) * inom[0], ay = y0 + (y1 - y0) * inom[0]
  const bx = x0 + (x1 - x0) * inom[1], by = y0 + (y1 - y0) * inom[1]
  // Med strandmaskens delrutor: en punkt intill en brygga ligger i en landruta.
  return gaRutor(ax, ay, bx, by, (r, c) => finLuftKring(ax, ay, bx, by, r, c, true))
}

function snapToWaterCell(lat: number, lng: number): [number, number] | null {
  let r = Math.floor((lat - R.bbox.s) / R.cellLat)
  let c = Math.floor((lng - R.bbox.w) / R.cellLng)
  r = Math.max(0, Math.min(R.rows - 1, r))
  c = Math.max(0, Math.min(R.cols - 1, c))
  if (!cellLand(r, c) && isNavigableWater(r, c)) return [r, c]
  const maxRad = Math.ceil(3000 / 25)
  for (let rad = 1; rad <= maxRad; rad++)
    for (let dr = -rad; dr <= rad; dr++)
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue
        const nr = r + dr, nc = c + dc
        if (nr < 0 || nr >= R.rows || nc < 0 || nc >= R.cols) continue
        if (cellLand(nr, nc)) continue
        if (isNavigableWater(nr, nc)) return [nr, nc]
      }
  return null
}

/** Avståndet i rutor från en punkt till rutan i kolumn cx, rad cy. 0 om punkten ligger i den. */
function punktRuta(px: number, py: number, cx: number, cy: number): number {
  return Math.hypot(Math.max(cx - px, 0, px - cx - 1), Math.max(cy - py, 0, py - cy - 1))
}

/** Avståndet i rutor från en punkt till sträckan (x0,y0)→(x1,y1). */
function punktStracka(px: number, py: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = x1 - x0, dy = y1 - y0
  const l2 = dx * dx + dy * dy
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / l2)) : 0
  return Math.hypot(x0 + dx * t - px, y0 + dy * t - py)
}

/** Avståndet i rutor från sträckan till rutan i kolumn cx, rad cy. 0 om sträckan når in i den. */
function strackaRuta(x0: number, y0: number, x1: number, y1: number, cx: number, cy: number): number {
  // Når sträckan in i rutan? Klipp den mot rutans fyra sidor.
  let t0 = 0, t1 = 1, utanfor = false
  for (const [p, q] of [[x0 - x1, x0 - cx], [x1 - x0, cx + 1 - x0], [y0 - y1, y0 - cy], [y1 - y0, cy + 1 - y0]] as const) {
    if (p === 0) { if (q < 0) { utanfor = true; break } continue }
    const v = q / p
    if (p < 0) { if (v > t1) { utanfor = true; break } if (v > t0) t0 = v }
    else { if (v < t0) { utanfor = true; break } if (v < t1) t1 = v }
  }
  if (!utanfor) return 0
  // Annars är det närmast vid en ändpunkt eller vid ett av rutans hörn.
  return Math.min(
    punktRuta(x0, y0, cx, cy), punktRuta(x1, y1, cx, cy),
    punktStracka(cx, cy, x0, y0, x1, y1), punktStracka(cx + 1, cy, x0, y0, x1, y1),
    punktStracka(cx, cy + 1, x0, y0, x1, y1), punktStracka(cx + 1, cy + 1, x0, y0, x1, y1),
  )
}

/**
 * Går sträckan (i rutenheter) fri från rutans spärrade delrutor? mask är
 * rutans finmask. En sträcka som bara nuddar en spärrad delruta räknas som
 * att den går in i den. Med luft (i delrutor) ska sträckan dessutom hålla
 * det avståndet till var och en av dem.
 */
function finFriIRuta(
  x0: number, y0: number, x1: number, y1: number,
  r: number, c: number, mask: number, luft: number = 0,
): boolean {
  for (let bit = 0; bit < FIN_DEL * FIN_DEL; bit++) {
    if ((mask & (1 << bit)) === 0) continue
    const dr = (bit / FIN_DEL) | 0, dk = bit % FIN_DEL
    const d = strackaRuta(x0 * FIN_DEL, y0 * FIN_DEL, x1 * FIN_DEL, y1 * FIN_DEL, c * FIN_DEL + dk, r * FIN_DEL + dr)
    if (d === 0 || d < luft) return false
  }
  return true
}

/**
 * Så långt från en spärrad delruta ska en linje som vägsökningen själv drar
 * gå, i delrutor (1 m). Kontrollen efteråt (vagIRastervatten) kräver bara att
 * linjen inte rör delrutan. Skillnaden är till för avrundningen: knutarna
 * skrivs med fem eller sex decimaler och flyttas då upp till 0,6 m, och en
 * linje som låg kant i kant med en spärrad delruta hamnade i den. MÄTT av en
 * oberoende granskning 2026-12-26: 6 av 67 157 slumpade vägar föll så.
 * Sökningen ska vara strängare än kontrollen, aldrig tvärtom.
 */
const FIN_LUFT = 0.2

/** Håller sträckan (i rutenheter) FIN_LUFT till alla spärrade delrutor i rutan (r, c) och dess åtta grannar? */
function finLuftKring(x0: number, y0: number, x1: number, y1: number, r: number, c: number, medStrand = false): boolean {
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr, nc = c + dc
      if (nr < 0 || nr >= R.rows || nc < 0 || nc >= R.cols) continue
      const mask = medStrand && filLand(nr, nc) ? STRAND.get(nr * R.cols + nc) ?? 0 : finMask(nr * R.cols + nc)
      if (mask !== 0 && !finFriIRuta(x0, y0, x1, y1, nr, nc, mask, FIN_LUFT)) return false
    }
  return true
}

/** Så nära en landruta får en genväg gå, i rutor. Ett vanligt steg mellan två rutors mittpunkter håller precis det. */
const GENVAG_MARGINAL = 0.5

/**
 * Genvägskontroll: får linjen dras rakt mellan två punkter (i rutenheter)?
 *
 *   1. Varje ruta den går igenom ska vara vatten i filen. Rutorna räknas ut
 *      exakt, de provas inte med stickprov. Har kartan land i en del av
 *      rutan eller i en ruta intill håller linjen en meter till den delen
 *      (se FINMASKEN och FIN_LUFT).
 *   2. Ingen landruta får ligga närmare linjen än en halv ruta (cirka 12 m).
 *
 * 2026-12-26: förut provades linjen var halva ruta och fick gå kant i kant
 * med land. Den kunde skära ett hörn av en landruta mellan två prov, och
 * rutter strök längs stränder. Nu håller varje genväg samma avstånd till land
 * som vägsökningens egna steg, så regeln gäller hela den beräknade linjen.
 *
 * Undantaget i punkt 2 är en ändpunkt som är mittlinjens egen punkt i ett sund
 * (ankare). Den ligger där sundet är som trängst och har ofta land närmare än
 * en halv ruta. Då får linjen komma lika nära den landrutan som ankaret själv
 * gör, men inte närmare. Punkt 1 gäller alltid.
 */
function fri(
  x0: number, y0: number, x1: number, y1: number,
  ankare0: boolean, ankare1: boolean,
  marginal: number = GENVAG_MARGINAL,
): boolean {
  return gaRutor(x0, y0, x1, y1, (r, c) => {
    // Inget hinder i rutan eller i någon av de åtta grannarna: inget att pröva.
    if (friVid(r, c) >= 2) return true
    if (filLand(r, c)) return false
    if (!finLuftKring(x0, y0, x1, y1, r, c)) return false
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        if ((dr === 0 && dc === 0) || !filLand(r + dr, c + dc)) continue
        let grans = marginal
        if (ankare0) grans = Math.min(grans, punktRuta(x0, y0, c + dc, r + dr))
        if (ankare1) grans = Math.min(grans, punktRuta(x1, y1, c + dc, r + dr))
        if (strackaRuta(x0, y0, x1, y1, c + dc, r + dr) < grans - 1e-9) return false
      }
    return true
  })
}

/** En punkt som linjen dras genom: en rutas mitt (fri) eller mittlinjens egen punkt i ett sund (fast). */
type Knut = {
  x: number; y: number
  lat: number; lng: number
  /** Fast: får aldrig hoppas över när linjen förenklas. Mittlinjens punkter i trångt vatten. */
  fast: boolean
  /** Änden av en bit mittlinje, där linjen går mellan räls och fritt vatten. */
  ankare: boolean
}

function mittKnut(ruta: number): Knut {
  const r = (ruta / R.cols) | 0, c = ruta % R.cols
  return {
    x: c + 0.5, y: r + 0.5,
    lat: Number(cellCenterLat(r).toFixed(5)), lng: Number(cellCenterLng(c).toFixed(5)),
    fast: false, ankare: false,
  }
}

/** Finns land i filen inom två rutor från punkten? Där är vattnet trångt. */
function trangt(x: number, y: number): boolean {
  const r = Math.floor(y), c = Math.floor(x)
  for (let dr = -2; dr <= 2; dr++)
    for (let dc = -2; dc <= 2; dc++) if (filLand(r + dr, c + dc)) return true
  return false
}

/**
 * En punkt på mittlinjen. Den är fast där vattnet är trångt: där ska linjen
 * ligga kvar mitt i sundet. I öppet vatten får förenklingen räta ut linjen
 * förbi den, annars blir det en krok där vägen går in i eller ut ur sundet.
 */
function ralsKnut(rals: Rals, u: number, ankare: boolean): Knut {
  const hel = Math.round(u)
  if (Math.abs(u - hel) < 1e-9) {
    // Mittlinjens egen punkt, precis som den står i farbara-passager.json.
    const x = rals.x[hel]!, y = rals.y[hel]!
    return { x, y, lat: rals.linje[hel]![0], lng: rals.linje[hel]![1], fast: trangt(x, y), ankare }
  }
  const [x, y] = ralsXY(rals, u)
  return {
    x, y,
    lat: Number((R.bbox.s + y * R.cellLat).toFixed(6)), lng: Number((R.bbox.w + x * R.cellLng).toFixed(6)),
    fast: trangt(x, y), ankare,
  }
}

/** Där en rutt börjar eller slutar i rutan: rutans mitt, eller mittlinjens punkt om rutan är land i filen. */
function rutansKnut(ruta: number): Knut | null {
  if (!landNr(ruta)) return mittKnut(ruta)
  const plats = RALSPLATS.get(ruta)
  if (!plats || !paRals(ruta)) return null
  const rals = RALSAR[plats[0]!]!
  return ralsKnut(rals, ankarlage(rals, plats[1]!), true)
}

/** Så många rutor i följd längs en kedja, alla i vatten, som krävs för att linjen ska byta till mittlinjen. */
const RALSLOPP_MIN = 3

/**
 * Det längsta stycket av vägen, med början i ruta nummer i, som följer en
 * kedja ruta för ruta. Svarar med rälsen, länkarna i var ände och antalet
 * rutor. null om vägen inte följer någon kedja där.
 *
 * Ett stycke som innehåller en landruta räknas alltid: där är mittlinjen det
 * enda som bär. Ett stycke i bara vattenrutor räknas när det är minst
 * RALSLOPP_MIN rutor långt. Kortare än så har vägen bara korsat kedjan.
 */
function ralslopp(rutor: number[], i: number): { nr: number; fran: number; till: number; langd: number } | null {
  const plats = RALSPLATS.get(rutor[i]!)
  if (!plats || i + 1 >= rutor.length) return null
  let bast: { nr: number; fran: number; till: number; langd: number } | null = null
  for (let q = 0; q < plats.length; q += 2) {
    const nr = plats[q]!, l = plats[q + 1]!
    const kedja = RALSAR[nr]!.kedja
    for (const d of [1, -1]) {
      let k = 0
      while (i + k + 1 < rutor.length && kedja[l + d * (k + 1)]?.ruta === rutor[i + k + 1]) k++
      if (k > 0 && (!bast || k + 1 > bast.langd)) bast = { nr, fran: l, till: l + d * k, langd: k + 1 }
    }
  }
  if (!bast) return null
  if (bast.langd >= RALSLOPP_MIN) return bast
  for (let k = 0; k < bast.langd; k++) if (landNr(rutor[i + k]!)) return bast
  return null
}

/**
 * Linjen genom en följd av rutor från vägsökningen.
 *
 * Där vägen följer en passages kedja ritas mittlinjen själv: från mittlinjens
 * punkt i styckets första ruta, punkt för punkt, till mittlinjens punkt i den
 * sista. Det gäller hela sundet, inte bara rutorna som är land i filen, så
 * att linjen går mitt i vattnet genom sundet i stället för i trappsteg mellan
 * rutornas mittpunkter. Övriga rutor ger sin mittpunkt.
 *
 * Steget mellan en rutas mitt och mittlinjens punkt i grannrutan ligger helt i
 * vattenrutor: båda rutorna är vatten i filen, och sökningen kräver vatten på
 * båda sidor om ett snedsteg. En landruta ligger alltid inne i ett stycke
 * längs kedjan, aldrig i dess ände, utom där vägen själv börjar eller slutar.
 *
 * null om följden inte går att lägga så. Då lämnas ingen väg ut.
 */
function knutarGenomRutor(rutor: number[], ander: { start?: [number, number]; slut?: [number, number] } = {}): Knut[] | null {
  const n = rutor.length
  const knutar: Knut[] = []
  // EN VÄG SOM BÖRJAR ELLER SLUTAR PÅ MITTLINJEN INNE I ETT SUND (2026-12-27,
  // gästbryggan i Tappströmskanalen). Rutan är land i filen och bärs av
  // kedjan. Förut började stycket i rutans ankarpunkt, och anroparens egen
  // punkt lades till utanför. Låg ankarpunkten bakom färdriktningen gick
  // linjen först bakåt till den och sedan framåt. MÄTT samma dag: 19 rutter
  // till Ekerö och 9 till Tappström vände så. Nu börjar stycket i anroparens
  // egen punkt, och mittlinjens punkter läggs bara på den sida dit vägen går.
  const andknut = (rals: Rals, lank: number, p: [number, number] | undefined): { u: number; knut: Knut } | null => {
    if (!p) return null
    const x = tillX(p[1]), y = tillY(p[0])
    if (Math.floor(y) * R.cols + Math.floor(x) !== rals.kedja[lank]!.ruta) return null
    const u = lagePaRals(rals, lank, x, y, p[0])
    return u === null ? null : { u, knut: { x, y, lat: p[0], lng: p[1], fast: true, ankare: true } }
  }
  // En punkt på mittlinjen som ligger närmare vägens egen ände än så här
  // läggs inte: benet dit vore kortare än mittlinjens egen tolerans.
  const intill = (k: Knut, a: Knut | undefined): boolean =>
    !!a && Math.hypot((k.x - a.x) * mPerKolumn(a.lat), (k.y - a.y) * M_PER_RAD) < RALS_TOL_M * 2
  // Punkten där vägen kliver på eller av en kedja är mittlinjens punkt närmast
  // rutans mitt. Kliver vägen på mitt i ett sund ligger den punkten ofta
  // bakom färdriktningen, och står den fast får linjen en krok: först bakåt
  // till den, sedan framåt. MÄTT 2026-12-26 i Farstavikens inlopp, 20
  // färdigräknade rutter. Därför är den aldrig fast, och förenklingen drar
  // linjen rakt till nästa punkt på mittlinjen när genvägskontrollen
  // tillåter det. Punkten mellan två kedjor (Baggensstäkets västra passage
  // och Knapens hål) rörs inte.
  const lossa = (k: Knut | undefined): void => { if (k?.ankare) k.fast = false }
  const lagg = (k: Knut): void => {
    const sist = knutar[knutar.length - 1]
    if (sist && Math.abs(sist.x - k.x) < 1e-9 && Math.abs(sist.y - k.y) < 1e-9) {
      if (k.fast) knutar[knutar.length - 1] = k
      return
    }
    knutar.push(k)
  }
  let i = 0
  let ankrad = false // ruta nummer i har redan fått mittlinjens punkt från stycket före
  while (i < n) {
    const lopp = ralslopp(rutor, i)
    if (!lopp) {
      // En landruta bärs bara av en kedja. Står den här utan stycke är vägen fel.
      if (landNr(rutor[i]!)) return null
      // Vägen lämnar kedjan här: punkten där den kliver av är inte fast, se nedan.
      if (ankrad) lossa(knutar[knutar.length - 1])
      else lagg(mittKnut(rutor[i]!))
      i++
      ankrad = false
      continue
    }
    const rals = RALSAR[lopp.nr]!
    const sist = i + lopp.langd - 1
    // Ligger vägens egen ände på mittlinjen börjar (slutar) stycket där, se ovan.
    const borjan = i === 0 ? andknut(rals, lopp.fran, ander.start) : null
    const anden = sist === n - 1 ? andknut(rals, lopp.till, ander.slut) : null
    // Annars börjar vägen i sin första rutas mitt, också när den genast följer kedjan.
    if (i === 0 && !landNr(rutor[0]!) && !borjan) lagg(mittKnut(rutor[0]!))
    const ua = borjan ? borjan.u : ankarlage(rals, lopp.fran), ub = anden ? anden.u : ankarlage(rals, lopp.till)
    const in0 = borjan ? borjan.knut : ralsKnut(rals, ua, true)
    // Kommer vägen från fritt vatten är punkten där den kliver på inte fast.
    if (!ankrad && !borjan) lossa(in0)
    lagg(in0)
    const mellan = (v: number): void => {
      const k = ralsKnut(rals, v, false)
      if (!intill(k, borjan?.knut) && !intill(k, anden?.knut)) lagg(k)
    }
    if (ua <= ub) for (let v = Math.floor(ua) + 1; v <= Math.ceil(ub) - 1; v++) mellan(v)
    else for (let v = Math.ceil(ua) - 1; v >= Math.floor(ub) + 1; v--) mellan(v)
    lagg(anden ? anden.knut : ralsKnut(rals, ub, true))
    if (sist === n - 1) {
      if (!landNr(rutor[sist]!) && !anden) {
        lossa(knutar[knutar.length - 1])
        lagg(mittKnut(rutor[sist]!)) // och slutar i sin sista rutas mitt
      }
      break
    }
    // Styckets sista ruta kan vara början på nästa stycke, på en annan kedja.
    i = sist
    ankrad = true
  }
  return knutar
}

/**
 * Rutans värde i kartan över fritt vatten (se fyllFri): så många rutor är det
 * till närmaste hinder åt åtta håll, högst FRI_TAK. Noll för en ruta utanför
 * sökrutan som kartan senast räknades för. Kartan beror bara på rastret, så
 * värdet gäller oavsett vilken sökning som räknade den.
 *
 * Efterarbetet frågar här först. MÄTT 2026-12-29 på 59 rutter: proven mot
 * land ruta för ruta tog 30 procent av söktiden (8,9 av 29,5 s), det mesta
 * mitt på öppet vatten där svaret är givet.
 */
function friVid(r: number, c: number): number {
  if (sokProv.utanSnabbsvar) return 0
  return r >= _rutaR0 && r <= _rutaR1 && c >= _rutaC0 && c <= _rutaC1 ? _fri![(r - _friR0) * _friW + (c - _friC0)]! : 0
}

/** Avståndet från rutan till land i femtedels rutor (se AVSTÅND TILL LAND), högst AVST_RACKVIDD. Ur kartan kring vägen där den gäller (se fyllLand), annars räknat på stället. */
function landVid(r: number, c: number): number {
  const fr = r - _friR0
  if (fr >= _landR0 && fr <= _landR1) {
    const fc = c - _friC0
    if (fc >= _innMin![fr]! && fc <= _innMax![fr]!) return Math.min(AVST_RACKVIDD, _land![fr * _friW + fc]!)
  }
  // Utanför bandet: ligger närmaste hinder minst fem rutor bort åt åtta håll
  // gör land det också, och fem rutor är 25 femtedelar även rakt.
  if (friVid(r, c) * 5 >= AVST_RACKVIDD) return AVST_RACKVIDD
  return landRaknat(r, c)
}

/** Samma avstånd räknat på stället: närmaste landruta inom räckvidden, med måttet 5/7/11. */
function landRaknat(r: number, c: number): number {
  let v = AVST_RACKVIDD
  const n = Math.ceil(AVST_RACKVIDD / 5)
  for (let dr = -n; dr <= n; dr++)
    for (let dc = -n; dc <= n; dc++) {
      const rr = r + dr, cc = c + dc
      if (rr < 0 || rr >= R.rows || cc < 0 || cc >= R.cols) continue
      const i = rr * R.cols + cc
      if (((BITS[i >> 3]! | FINBIT[i >> 3]!) & (1 << (i & 7))) === 0) continue
      const d = avstFemtedelar(Math.abs(dr), Math.abs(dc))
      if (d < v) v = d
    }
  return v
}

/**
 * För testerna (sokning.test.ts): avståndet till land som efterarbetet får
 * det (landVid) mot samma avstånd räknat på stället, efter den senaste
 * sökningen. Två slags rutor prövas:
 *
 *   - i bandet kring vägen, där svaret kommer ur kartan (se fyllLand): varje
 *     ruta där kartan säger sig vara exakt,
 *   - utanför bandet, i resten av sökrutan: varje ruta där kartan över fritt
 *     vatten ger snabbsvaret "inget land inom räckvidden".
 */
function landkartaProv(): { rutor: number; utanforBandet: number; fel: number } {
  let rutor = 0, utanforBandet = 0, fel = 0
  for (let fr = 0; fr < _friH; fr++) {
    const iBandet = fr >= _landR0 && fr <= _landR1
    for (let fc = 0; fc < _friW; fc++) {
      const r = fr + _friR0, c = fc + _friC0
      if (iBandet && fc >= _innMin![fr]! && fc <= _innMax![fr]!) rutor++
      else if (friVid(r, c) * 5 >= AVST_RACKVIDD - 10) utanforBandet++
      else continue
      if (landVid(r, c) !== landRaknat(r, c)) fel++
    }
  }
  return { rutor, utanforBandet, fel }
}

/**
 * Hur mycket landnärhet en sträcka samlar på sig: påslaget för avståndet till
 * land i varje ruta den går igenom, gånger sträckans längd i rutan. I rutor,
 * samma mått som sökningens kostnad. Noll i öppet vatten. Med tak: Infinity
 * så fort summan går över det.
 */
function avgiftLangs(x0: number, y0: number, x1: number, y1: number, tak = Infinity): number {
  const langd = Math.hypot(x1 - x0, y1 - y0)
  if (langd === 0) return 0
  let sum = 0
  // Över taket räcker det att veta att summan är för stor: räkningen avbryts.
  const hela = gaRutor(x0, y0, x1, y1, (r, c, tIn, tUt) => {
    const d = landVid(r, c)
    if (d < AVST_RACKVIDD) sum += AVST_FLYT[d]! * (tUt - tIn) * langd
    return sum <= tak
  })
  return hela ? sum : Infinity
}

/**
 * EFTERARBETET HÅLLER AVSTÅNDET (2026-12-29). En ny sträcka får inte kosta
 * mer än vägen den ersätter, räknat som sökningen räknar: längden och
 * landnärheten (se avgiftLangs). Utan det drar förenklingen linjen rakt förbi
 * en kobbe som sökningen gick runt.
 *
 * I förenklingens första steg ersätter en sträcka en bit av rutvägen, och
 * rutvägen är längre än den behöver vara: den går i åtta eller 32 riktningar.
 * Över tio kilometer öppet vatten kan det skilja hundra meter, och det skulle
 * räcka för att köpa en linje tätt förbi en kobbe. Därför räknas högst
 * AVST_KREDIT rutor av det sträckan sparar i längd, plus AVST_SLACK för
 * avrundningen. När linjen sedan spänns (spannLinjen) och dras åt (draAt)
 * jämförs den med sig själv, och då räknas hela längden. När spannLinjen tar
 * bort en brytpunkt får linjen bli högst AVST_TOLERANS rutor dyrare utan
 * den. Åtdragningen (friMedLuft) och utfarten (utfartFran) har ingen sådan
 * tolerans: där får den nya sträckan inte kosta mer alls.
 *
 * MÄTT 2026-12-29 på 236 rutter, med påslaget 1,0 (AVST_FORST): utan kredit
 * 16 543 brytpunkter och 1,8 procent av linjen inom två rutor från land, med
 * 0,5 rutor 14 980 och 1,8 procent, med 2 rutor (och påslaget 0,5) 12 930 och
 * 3,9 procent. Toleransen gör lite: 17 271 punkter utan, 16 543 med 0,25 och
 * 15 945 med 0,5.
 */
const AVST_KREDIT = 0.5
const AVST_SLACK = 0.25
const AVST_TOLERANS = 0.25

/**
 * Förenklar linjen i tre steg (forenklaLinjen) och drar sedan åt den (draAt).
 *
 * 1. Från varje knut dras linjen så långt fram som genvägskontrollen (fri)
 *    tillåter och landnärheten räcker till (se EFTERARBETET HÅLLER
 *    AVSTÅNDET). En fast knut hoppas aldrig över, så mittlinjen står kvar punkt
 *    för punkt där sundet är trångt. Ett hopp mellan två knutar i följd prövas
 *    inte: det är ett steg som redan är godkänt, och på mittlinjen genom
 *    landrutor skulle genvägskontrollen fälla det.
 *
 *    Hur långt fram: först prövas hela vägen till nästa fasta knut, sedan
 *    halva, en fjärdedel och så vidare. När ett hopp går söks gränsen mellan
 *    det och det närmast längre som inte gick, så att hoppet blir så långt som
 *    möjligt där.
 * 2. Samma sak från andra hållet, vilket tar bort brytpunkter som det första
 *    varvet lämnade strax före ett hinder.
 * 3. Linjen spänns, se spannLinjen.
 *
 * Stegen arbetar med knutarnas nummer i den ursprungliga följden, så att det
 * tredje steget kan välja bland knutarna som de två första hoppade över.
 */
function forenklaKnutar(knutar: Knut[]): Knut[] {
  return draAt(forenklaLinjen(knutar))
}

function forenklaLinjen(knutar: Knut[]): Knut[] {
  // Landnärheten och längden längs rutvägen fram till varje knut.
  const kum = new Float64Array(knutar.length), kumL = new Float64Array(knutar.length)
  for (let i = 1; i < knutar.length; i++) {
    const a = knutar[i - 1]!, b = knutar[i]!
    kum[i] = kum[i - 1]! + avgiftLangs(a.x, a.y, b.x, b.y)
    kumL[i] = kumL[i - 1]! + Math.hypot(a.x - b.x, a.y - b.y)
  }
  const fram = forenklaEttVarv(knutar, knutar.map((_, i) => i), kum, kumL)
  const bak = forenklaEttVarv(knutar, fram.reverse(), kum, kumL).reverse()
  return spannLinjen(knutar, bak).map(i => knutar[i]!)
}

/** Så många varv som mest dras linjen åt. */
const DRA_VARV = 40
/** Ett hörn flyttas bara när linjen blir minst så här mycket kortare, i rutor (cirka en halv meter). */
const DRA_MINST = 0.02
/** Kortaste biten av ett ben som prövas, i rutor. */
const DRA_KORTAST = 0.5
/** Så långt från land håller åtdragningens nya sträckor, i rutor (cirka 50 m). */
const DRA_LUFT = 2
/** Var på ett ben, räknat från hörnet, som ett kap med två punkter prövas. */
const DRA_KAP = [0.9, 0.75, 0.5]

/**
 * Åtdragningens kontroll av en ny sträcka från a till b, som ersätter de två
 * benen a till q och q till b: genvägskontrollen (fri), och dessutom DRA_LUFT
 * rutor till varje landruta och till varje spärrad delruta i finmasken.
 *
 * En spänd lina lägger sig mot uddarna. MÄTT 2026-12-26 över 1 396 hamnpar:
 * drogs linjen åt med bara genvägskontrollens halva ruta gick 5 322 km av
 * vägarna inom 25 m från en landruta, mot 4 288 km utan åtdragning. Här får
 * en ny sträcka därför aldrig gå närmare land än DRA_LUFT. Med den regeln:
 * 3 975 km (med vikt 1,3 och utan åtdragning 4 725 km).
 *
 * Land är här både filens landrutor och finmaskens spärrade delrutor. En
 * oberoende granskning 2026-12-26 visade att regeln först bara såg
 * landrutorna: kobbar som kartan har men filen saknar skyddades då bara av
 * genvägskontrollens meter. MÄTT samma dag, vägar som går inom 5 m från en
 * spärrad delruta utan landruta inom två rutor: 40 av 1 396 när regeln bara
 * såg landrutor, 11 nu, 14 utan åtdragning.
 *
 * Undantaget är land som benen redan går nära, till exempel i inloppet till
 * en hamn. Förbi en sådan landruta får den nya sträckan gå lika nära som
 * benen gör, men inte närmare: åtdragningen flyttar aldrig linjen mot land.
 */
function friMedLuft(a: Knut, b: Knut, q: Knut): boolean {
  if (!fri(a.x, a.y, b.x, b.y, a.ankare, b.ankare)) return false
  // Den nya sträckan får inte kosta mer än de två ben den ersätter, räknat
  // som sökningen räknar: längden och landnärheten (se EFTERARBETET HÅLLER
  // AVSTÅNDET). Linjen rätas då ut där det sparar mer längd än det kostar i
  // närhet till land, och står kvar där den rundar en kobbe.
  const hyp = (u: Knut, v: Knut): number => Math.hypot(u.x - v.x, u.y - v.y)
  const far = hyp(a, q) + hyp(q, b) + avgiftLangs(a.x, a.y, q.x, q.y) + avgiftLangs(q.x, q.y, b.x, b.y) + 1e-9 - hyp(a, b)
  if (avgiftLangs(a.x, a.y, b.x, b.y, far) > far) return false
  const n = Math.ceil(DRA_LUFT), D = FIN_DEL
  // Håller den nya sträckan luften till rutan (kol, rad) med sidan 1/skala
  // ruta, eller går den åtminstone inte närmare än benen gör?
  const haller = (kol: number, rad: number, skala: number): boolean => {
    const ny = strackaRuta(a.x * skala, a.y * skala, b.x * skala, b.y * skala, kol, rad)
    if (ny >= DRA_LUFT * skala) return true
    const forut = Math.min(
      strackaRuta(a.x * skala, a.y * skala, q.x * skala, q.y * skala, kol, rad),
      strackaRuta(q.x * skala, q.y * skala, b.x * skala, b.y * skala, kol, rad),
    )
    return ny >= forut - 1e-9
  }
  return gaRutor(a.x, a.y, b.x, b.y, (r, c) => {
    // Inget hinder inom n rutor: inget land att hålla luft till.
    if (friVid(r, c) > n) return true
    for (let dr = -n; dr <= n; dr++)
      for (let dc = -n; dc <= n; dc++) {
        const lr = r + dr, lc = c + dc
        if (lr < 0 || lr >= R.rows || lc < 0 || lc >= R.cols) continue
        if (filLand(lr, lc)) {
          if (!haller(lc, lr, 1)) return false
          continue
        }
        // Land som bara finmasken känner: kobbar och strandkanter i rutor
        // som filen kallar vatten.
        const mask = finMask(lr * R.cols + lc)
        if (mask === 0) continue
        for (let bit = 0; bit < D * D; bit++) {
          if ((mask & (1 << bit)) === 0) continue
          if (!haller(lc * D + (bit % D), lr * D + ((bit / D) | 0), D)) return false
        }
      }
    return true
  })
}

/**
 * Drar åt linjen: hörn som inte behövs tas bort eller flyttas, så att linjen
 * blir kortare. Linjen kan då gå på andra sidan om en ö än rutvägen gjorde,
 * om vattnet där är så brett att varje ny sträcka klarar kontrollen nedan.
 *
 * Förenklingen kan bara välja brytpunkter bland rutorna som sökningen gick
 * igenom. Sökningen räknar i åtta riktningar, och över öppet vatten har många
 * rutvägar samma längd: rakt norrut och sedan snett är lika långt i rutnätet
 * som en rät linje, men upp till 8 procent längre i verkligheten. Ligger
 * rutvägens hörn långt från närmaste udde står linjen kvar som ett L.
 * MÄTT 2026-12-26: Möja till Grisslehamn gick 13,7 km rakt norrut över öppet
 * hav och svängde sedan 45 grader, 88,56 km. Åtdragen är linjen 86,25 km.
 * Sedan 2026-12-29 söker sökningen också med 32 riktningar i öppet vatten
 * (se LÅNGA STEG), och samma rutt är 85,38 km.
 *
 * Här flyttas varje hörn längs ett av sina egna ben, så långt mot grannen att
 * linjen därifrån går fritt till grannen på andra sidan. Hörnet hamnar då där
 * sikten börjar, och efter några varv ligger brytpunkterna utanför uddarna. Går
 * det rakt mellan grannarna tas hörnet bort. Står något i vägen vid en av
 * grannarna kapas hörnet i stället mellan en punkt på vart ben.
 *
 * Varje ny sträcka prövas med friMedLuft: genvägskontrollen som i
 * förenklingen, och dessutom cirka 50 m till land, eller så långt som benen
 * den ersätter redan håller. Linjen dras alltså åt över öppet vatten men inte
 * in mot en strand. Den flyttade punkten ligger på en sträcka som redan är
 * godkänd, och en del av en godkänd sträcka är godkänd.
 * Fasta knutar och ankare rörs inte, så mittlinjen i ett trångt sund står
 * kvar. Ett hörn flyttas bara när linjen blir kortare, så det tar slut.
 */
function draAt(linje: Knut[]): Knut[] {
  if (linje.length < 3) return linje
  const punkt = (x: number, y: number): Knut => ({
    x, y,
    lat: Number((R.bbox.s + y * R.cellLat).toFixed(6)), lng: Number((R.bbox.w + x * R.cellLng).toFixed(6)),
    fast: false, ankare: false,
  })
  const avst = (a: Knut, b: Knut): number => Math.hypot(a.x - b.x, a.y - b.y)
  // Punkten på benet från q mot grannen `mot`, så långt bort från q som möjligt
  // och ändå med fri linje till grannen på andra sidan.
  const flytta = (q: Knut, mot: Knut, andra: Knut, motForst: boolean): Knut | null => {
    const ben = avst(q, mot)
    const pa = (s: number): Knut => punkt(q.x + (mot.x - q.x) * s, q.y + (mot.y - q.y) * s)
    const ser = (k: Knut): boolean => (motForst ? friMedLuft(k, andra, q) : friMedLuft(andra, k, q))
    let bra = 0, daligt = 1
    for (let s = 0.5; s * ben >= DRA_KORTAST; s /= 2) {
      if (ser(pa(s))) { bra = s; break }
      daligt = s
    }
    if (bra === 0) return null
    for (let i = 0; i < 6 && (daligt - bra) * ben > DRA_KORTAST; i++) {
      const mitt = (bra + daligt) / 2
      if (ser(pa(mitt))) bra = mitt
      else daligt = mitt
    }
    return pa(bra)
  }
  const l = linje.slice()
  // Ett hörn prövas om bara när det självt eller en granne har ändrats.
  const rord = l.map(() => true)
  for (let varv = 0; varv < DRA_VARV; varv++) {
    let andrat = false
    for (let k = 1; k + 1 < l.length; k++) {
      if (!rord[k]) continue
      rord[k] = false
      const p = l[k - 1]!, q = l[k]!, n = l[k + 1]!
      if (q.fast || q.ankare) continue
      const nu = avst(p, q) + avst(q, n)
      // Så mycket kortare kan det som mest bli: rakt mellan grannarna.
      const utrymme = nu - avst(p, n)
      if (utrymme < DRA_MINST) continue
      if (friMedLuft(p, n, q)) {
        l.splice(k, 1)
        rord.splice(k, 1)
        rord[k - 1] = true
        rord[k] = true
        k--
        andrat = true
        continue
      }
      // Det som ersätter hörnet: en punkt, eller två när hörnet kapas.
      let bast: Knut[] | null = null, bastLangd = nu - DRA_MINST
      const prova = (nya: Knut[]): void => {
        let s = avst(p, nya[0]!) + avst(nya[nya.length - 1]!, n)
        for (let i = 1; i < nya.length; i++) s += avst(nya[i - 1]!, nya[i]!)
        if (s < bastLangd) { bast = nya; bastLangd = s }
      }
      const a = flytta(q, p, n, true), b = flytta(q, n, p, false)
      if (a) prova([a])
      if (b) prova([b])
      // Gav det mindre än hälften av utrymmet står något i vägen vid en av
      // grannarna, oftast land i inloppet till en hamn: ett långt ben som
      // vrids kring sin ände kommer närmare stranden där. Då kapas hörnet
      // mellan en punkt på vart ben, och biten närmast grannen ligger kvar.
      if (nu - bastLangd < utrymme / 2) {
        for (const u of DRA_KAP) {
          const pn = punkt(q.x + (n.x - q.x) * u, q.y + (n.y - q.y) * u)
          const pp = punkt(q.x + (p.x - q.x) * u, q.y + (p.y - q.y) * u)
          if (avst(q, pn) >= 2 * DRA_KORTAST) {
            const a2 = flytta(q, p, pn, true)
            if (a2) prova([a2, pn])
          }
          if (avst(q, pp) >= 2 * DRA_KORTAST) {
            const b2 = flytta(q, n, pp, false)
            if (b2) prova([pp, b2])
          }
        }
      }
      if (!bast) continue
      const nya: Knut[] = bast
      l.splice(k, 1, ...nya)
      rord.splice(k, 1, ...nya.map(() => true))
      rord[k - 1] = true
      rord[k + nya.length] = true
      k += nya.length - 1
      andrat = true
    }
    if (!andrat) break
  }
  return l
}

function forenklaEttVarv(knutar: Knut[], val: number[], kum: Float64Array, kumL: Float64Array): number[] {
  const ut: number[] = val.length > 0 ? [val[0]!] : []
  let i = 0
  while (i < val.length - 1) {
    const a = knutar[val[i]!]!
    const gar = (j: number): boolean => {
      const b = knutar[val[j]!]!
      if (!fri(a.x, a.y, b.x, b.y, a.ankare, b.ankare)) return false
      const sparar = Math.abs(kumL[val[j]!]! - kumL[val[i]!]!) - Math.hypot(a.x - b.x, a.y - b.y)
      const far = Math.abs(kum[val[j]!]! - kum[val[i]!]!) + Math.min(AVST_KREDIT, Math.max(0, sparar)) + AVST_SLACK
      return avgiftLangs(a.x, a.y, b.x, b.y, far) <= far
    }
    let tak = i + 1
    while (tak < val.length - 1 && !knutar[val[tak]!]!.fast) tak++
    // Grannen går alltid: det är ett steg som sökningen själv har tagit.
    let j = tak
    let gickInte = tak + 1
    while (j > i + 1 && !gar(j)) {
      gickInte = j
      j = i + Math.max(1, Math.floor((j - i) / 2))
    }
    while (gickInte - j > 1) {
      const mitt = (j + gickInte) >> 1
      if (gar(mitt)) j = mitt
      else gickInte = mitt
    }
    ut.push(val[j]!)
    i = j
  }
  return ut
}

/** Så många knutar som mest prövas som ny brytpunkt, och så många varv linjen spänns. */
const SPANN_PROV = 48, SPANN_VARV = 6

/**
 * Spänner linjen, som ett snöre som dras åt.
 *
 * De två första stegen drar linjen så långt de ser från varje knut. Runt en
 * udde hamnar brytpunkten då förbi udden, och linjen får ett hack: först för
 * långt, sedan tillbaka. Här flyttas varje brytpunkt som inte är fast till den
 * knut mellan grannarna som ger den kortaste vägen, så att svängen hamnar vid
 * udden. Går det rakt mellan grannarna tas brytpunkten bort.
 *
 * Varje ny sträcka prövas med genvägskontrollen, samma som i stegen före. En
 * brytpunkt flyttas bara när vägen blir kortare, så det tar slut.
 */
function spannLinjen(knutar: Knut[], val: number[]): number[] {
  const langd = (a: Knut, b: Knut): number => Math.hypot(a.x - b.x, a.y - b.y)
  const gar = (a: Knut, b: Knut): boolean => fri(a.x, a.y, b.x, b.y, a.ankare, b.ankare)
  const avgift = (a: Knut, b: Knut, tak = Infinity): number => avgiftLangs(a.x, a.y, b.x, b.y, tak)
  for (let varv = 0; varv < SPANN_VARV; varv++) {
    let andrat = false
    for (let k = 1; k + 1 < val.length; k++) {
      const p = knutar[val[k - 1]!]!, q = knutar[val[k]!]!, n = knutar[val[k + 1]!]!
      if (q.fast) continue
      const nu = langd(p, q) + langd(q, n)
      // Vad de två ben som står nu kostar: längden och landnärheten. Inget som
      // prövas här får kosta mer (se EFTERARBETET HÅLLER AVSTÅNDET).
      const kostar = nu + avgift(p, q) + avgift(q, n)
      if (gar(p, n) && langd(p, n) + avgift(p, n, kostar + AVST_TOLERANS - langd(p, n)) <= kostar + AVST_TOLERANS) {
        val.splice(k, 1)
        k--
        andrat = true
        continue
      }
      // Knutarna mellan grannarna, kortaste vägen först. Ingen av dem är fast:
      // en fast knut hoppas aldrig över och står därför redan i val.
      const kandidater: Array<[number, number]> = []
      for (let j = val[k - 1]! + 1; j < val[k + 1]!; j++) {
        if (j === val[k]) continue
        const l = langd(p, knutar[j]!) + langd(knutar[j]!, n)
        if (l < nu - 1e-6) kandidater.push([l, j])
      }
      kandidater.sort((a, b) => a[0] - b[0])
      for (let i = 0; i < kandidater.length && i < SPANN_PROV; i++) {
        const c = knutar[kandidater[i]![1]]!
        const far = kostar + 1e-9 - kandidater[i]![0]
        if (gar(p, c) && gar(c, n) && avgift(p, c, far) + avgift(c, n, far) <= far) {
          val[k] = kandidater[i]![1]
          andrat = true
          break
        }
      }
    }
    if (!andrat) break
  }
  return val
}

/** Så nära en landruta får en avfasad sväng gå, i rutor (cirka 8 m). Se fasaAv. */
const FAS_MARGINAL = 0.33
/** Svängar under så många grader lämnas som de är. */
const FAS_MIN_GRADER = 30
/** Två ben som båda är kortare än så här, i rutor, får rätas ut med den snävare marginalen. */
const FAS_KORT = 2.5

/**
 * Fasar av trappsteg.
 *
 * Där vattnet är trångt kommer förenklingen inte åt: varje genväg hamnar
 * närmare en landruta än en halv ruta, och linjen står kvar som sökningen tog
 * den, ruta för ruta i räta vinklar. MÄTT 2026-12-26 över alla hamnpar: 406 av
 * 1 396 beräknade vägar hade sådana trappsteg, 1 024 stycken på 36 platser,
 * nästan alla i inloppet till en hamn (Mörkö, Hammarby sjöstad, Smådalarö,
 * Tjockö, Ankarudden).
 *
 * 1. Varje skarp sväng i en fri knut, där minst ett av benen är kortare än
 *    FAS_KORT, kapas: linjen lämnar benet före svängen och går snett över
 *    till benet efter. Kapet tas halvvägs ut på det kortaste av de två
 *    benen, och går inte det en fjärdedel ut. I en trappa med lika långa
 *    steg hamnar kapen då mitt på varje steg, och hela trappan blir en rät
 *    linje.
 * 2. Korta ben som blev kvar rätas ut där det går.
 *
 * Båda stegen prövas med genvägskontrollen, men med marginalen FAS_MARGINAL i
 * stället för en halv ruta. Ett kap i en trappa går snett genom den ruta som
 * svängen låg i och kommer som närmast 0,35 rutor från landrutan i innerhörnet.
 * Den snävare marginalen gäller bara här, för korta linjer intill den linje
 * förenklingen och åtdragningen lämnar: ett kap är högst 2,5 rutor långt och ett uträtat ben högst
 * 5. Linjen kan då gå genom en ruta som vägen inte gick i, men aldrig genom
 * en landruta och aldrig närmare en än FAS_MARGINAL. Finmasken gäller som
 * vanligt, och fasta knutar (mittlinjen i ett trångt sund) rörs inte.
 */
function fasaAv(knutar: Knut[]): Knut[] {
  if (knutar.length < 3) return knutar
  const punkt = (x: number, y: number): Knut => ({
    x, y,
    lat: Number((R.bbox.s + y * R.cellLat).toFixed(6)), lng: Number((R.bbox.w + x * R.cellLng).toFixed(6)),
    fast: false, ankare: false,
  })
  const langd = (a: Knut, b: Knut): number => Math.hypot(a.x - b.x, a.y - b.y)
  const nara = (a: Knut, b: Knut): boolean => fri(a.x, a.y, b.x, b.y, false, false, FAS_MARGINAL)
  const svang = (a: Knut, b: Knut, c: Knut): number => {
    const ux = b.x - a.x, uy = b.y - a.y, vx = c.x - b.x, vy = c.y - b.y
    return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)) * 180 / Math.PI
  }
  const samma = (a: Knut, b: Knut): boolean => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9

  // 1. Kapa svängarna.
  const ut: Knut[] = [knutar[0]!]
  const lagg = (k: Knut): void => { if (!samma(ut[ut.length - 1]!, k)) ut.push(k) }
  for (let i = 1; i + 1 < knutar.length; i++) {
    const a = knutar[i - 1]!, b = knutar[i]!, c = knutar[i + 1]!
    const la = langd(a, b), lc = langd(b, c)
    let kapad = false
    // Bara där ett av benen är kort. En sväng i öppet vatten ligger där den ska.
    if (!b.fast && !b.ankare && la > 1e-9 && lc > 1e-9 && Math.min(la, lc) <= FAS_KORT
      && svang(a, b, c) >= FAS_MIN_GRADER) {
      for (const d of [Math.min(la, lc) / 2, Math.min(la, lc) / 4]) {
        const p = punkt(b.x + ((a.x - b.x) * d) / la, b.y + ((a.y - b.y) * d) / la)
        const q = punkt(b.x + ((c.x - b.x) * d) / lc, b.y + ((c.y - b.y) * d) / lc)
        if (!nara(p, q)) continue
        // Kapet tar högst halva benet, så två kap på samma ben kan mötas på
        // mitten men aldrig gå om varandra. Möts de lägger lagg bara en punkt.
        lagg(p)
        lagg(q)
        kapad = true
        break
      }
    }
    if (!kapad) lagg(b)
  }
  lagg(knutar[knutar.length - 1]!)

  // 2. Räta ut korta ben.
  for (let varv = 0; varv < SPANN_VARV; varv++) {
    let andrat = false
    for (let k = 1; k + 1 < ut.length; k++) {
      const w = ut[k - 1]!, x = ut[k]!, y = ut[k + 1]!
      if (x.fast || x.ankare) continue
      if (langd(w, x) > FAS_KORT || langd(x, y) > FAS_KORT || !nara(w, y)) continue
      ut.splice(k, 1)
      k--
      andrat = true
    }
    if (!andrat) break
  }
  return ut
}

// ── UTFARTEN: ruttens första och sista ben ────────────────────────────────
//
// 2026-12-27 (Toms skärmbild, Saltsjöqvarn till Kapellskär): rutten började
// med 13 m rakt norrut, 20 m snett och först sedan det långa benet. Rutorna
// längs kajen är land i filen, och en linje måste hålla en halv ruta till en
// landruta, så det raka benet från bryggan var förbjudet fast det går i
// vatten. MÄTT samma dag: 617 av 3 572 ruttändar i 19 hamnar började så.
//
// Här prövas det första benet mot kartan på 5 m i stället för mot rutorna på
// 25 m. Linjen dras från ruttens ände rakt till en punkt längre fram på
// vägen, om hela den nya sträckan håller:
//
//   - De första UTFART_RUTOR rutorna (150 m) räknas delrutorna: både
//     finmaskens i vattenrutor och strandmaskens i landrutor. Linjen ska
//     hålla UTFART_LUFT delrutor (10 m) till varje spärrad delruta, och en
//     spärrad delruta har land inom 5 m. En landruta utan strandmask är land
//     i sin helhet och hålls som vanligt på en halv rutas avstånd.
//   - Längre ut gäller genvägskontrollens vanliga regler (se fri).
//   - Ligger målet närmare ett hinder än marginalen får sträckan gå lika nära
//     det hindret som målet gör, men inte närmare: målet ligger redan på
//     vägen. Ligger ruttens ände närmare ett hinder än marginalen får
//     sträckan inte styra närmare än 45 grader mot det (UTFART_SIDA). En
//     linje som stryker längs en kaj faller på det: kajen längre fram ligger
//     längre från bryggan än marginalen.
//
// Samma dag, sedan bryggorna lades in i maskerna (scripts/lib/kartvatten.mjs):
// en rutt som börjar intill en brygga har spärrade delrutor på några meters
// håll längs hela bryggan, och 10 m luft går då inte att hålla åt något håll.
// MÄTT: 163 ruttändar i tio hamnar började med en krok fast det gick att dra
// rakt. Därför prövas utfarten i tre steg (UTFART_LUFTER): först med 10 m
// luft, sedan med 5 m, sist med samma luft som resten av rutten håller
// (FIN_LUFT). Ett snävare steg prövas bara när det vidare inte ger någon
// utfart alls, eller bara en som lämnar en krok kvar (se arKrok, 2026-12-29).
// En linje som kan hålla 10 m och gå rakt gör alltså det.
//
// Av de mål som håller väljs det som ger minst sammanlagd sväng (se
// utfartFran). Fasta knutar (mittlinjen i ett sund) hoppas aldrig över, och
// en rutt som börjar på en mittlinje lämnas som den är.

/** Så långt från ruttens ände prövas linjen mot delrutorna, i rutor (150 m). */
const UTFART_RUTOR = 6
/** Så långt från en spärrad delruta håller utfarten, i delrutor (10 m). */
const UTFART_LUFT = 2
/** Luften som prövas i tur och ordning, i delrutor: 10 m, 5 m och sist den som resten av rutten håller. */
const UTFART_LUFTER = [UTFART_LUFT, 1, FIN_LUFT]
/**
 * Hur nära ett hinder intill ruttens ände linjen får gå, som andel av ändens
 * eget avstånd till hindret. 0,7 är sinus för 45 grader: linjen får inte styra
 * närmare än 45 grader mot ett hinder som ligger inom UTFART_LUFT från änden.
 * En rutt som börjar intill en brygga har kajen inom den gränsen åt flera
 * håll, och med kravet "aldrig närmare än änden själv" håller bara linjen
 * vinkelrätt ut från kajen.
 */
const UTFART_SIDA = 0.7
/** Alla 25 delrutor spärrade. */
const FIN_ALLA = (1 << (FIN_DEL * FIN_DEL)) - 1
/** Så många knutar framåt prövas som mål för det första benet. */
const UTFART_KNUTAR = 12
/** Var på ett ben, räknat från dess början, som ett mål prövas: andelar av benet, och på långa ben även var 25:e meter den första biten. */
const UTFART_ANDELAR = [1, 0.75, 0.5, 0.25]
const UTFART_STEG_RUTOR = 12
/** Skarpaste svängen utfarten får lägga i sitt mål, i grader, om den inte ersätter en som var minst lika skarp. */
const UTFART_SVANG = 60
/** Så mycket mindre ska den sammanlagda svängen bli för att utfarten ska tas, i grader. */
const UTFART_VINST = 10
/** Kortaste biten som får bli kvar av ett ben efter målet, i rutor (25 m). Annars blir det ett hack i linjen. */
const UTFART_REST = 1

/**
 * Landnärheten längs sträckan från p till q (se avgiftLangs), räknad bara på
 * den del som ligger längre än UTFART_RUTOR från o, ruttens ände. Närmare än
 * så gäller utfartens egna regler: där ligger bryggan och kajen.
 */
function avgiftBortom(o: Knut, p: Knut, q: Knut, tak = Infinity): number {
  const dx = q.x - p.x, dy = q.y - p.y
  const A = dx * dx + dy * dy
  if (A === 0) return 0
  const fx = p.x - o.x, fy = p.y - o.y
  const B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - UTFART_RUTOR * UTFART_RUTOR
  const disk = B * B - 4 * A * C
  // Sträckan når aldrig in i cirkeln kring änden.
  if (disk <= 0) return avgiftLangs(p.x, p.y, q.x, q.y, tak)
  // Inne i cirkeln mellan t0 och t1, som andelar av sträckan.
  const rot = Math.sqrt(disk), t0 = (-B - rot) / (2 * A), t1 = (-B + rot) / (2 * A)
  let sum = 0
  if (t0 > 0) {
    const t = Math.min(1, t0)
    sum = avgiftLangs(p.x, p.y, p.x + dx * t, p.y + dy * t, tak)
  }
  if (t1 < 1 && sum <= tak) {
    const t = Math.max(0, t1)
    sum += avgiftLangs(p.x + dx * t, p.y + dy * t, q.x, q.y, tak - sum)
  }
  return sum
}

/** Får utfarten dras rakt från a (ruttens ände) till b (en punkt längre fram på vägen)? */
function friUtfart(a: Knut, b: Knut, luft: number = UTFART_LUFT): boolean {
  // Samma koordinater som skrivs ut: då prövar kontrollen efteråt exakt den här sträckan.
  const x0 = tillX(a.lng), y0 = tillY(a.lat), x1 = tillX(b.lng), y1 = tillY(b.lat)
  const langd = Math.hypot(x1 - x0, y1 - y0)
  if (langd < 1e-9) return false
  const D = FIN_DEL
  return gaRutor(x0, y0, x1, y1, (r, c, tIn) => {
    const nara = tIn * langd <= UTFART_RUTOR
    if (filLand(r, c) && !(nara && STRAND.has(r * R.cols + c))) return false
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr, nc = c + dc
        if (nr < 0 || nr >= R.rows || nc < 0 || nc >= R.cols) continue
        const land = filLand(nr, nc)
        // Nära änden räknas en landruta utan strandmask som spärrad i alla sina delrutor.
        const mask = land ? (nara ? STRAND.get(nr * R.cols + nc) ?? FIN_ALLA : undefined) : finMask(nr * R.cols + nc)
        if (land && mask === undefined) {
          // Land i sin helhet: en halv ruta, eller så nära som ändpunkterna själva ligger.
          const grans = Math.min(GENVAG_MARGINAL, punktRuta(x0, y0, nc, nr), punktRuta(x1, y1, nc, nr))
          if (strackaRuta(x0, y0, x1, y1, nc, nr) < grans - 1e-9) return false
          continue
        }
        if (!mask) continue
        for (let bit = 0; bit < D * D; bit++) {
          if ((mask & (1 << bit)) === 0) continue
          const kol = nc * D + (bit % D), rad = nr * D + ((bit / D) | 0)
          const d = strackaRuta(x0 * D, y0 * D, x1 * D, y1 * D, kol, rad)
          if (d === 0) return false
          // Ett hinder som ligger närmare ruttens ände än luften: linjen får
          // inte styra närmare än 45 grader mot det (avståndet gånger UTFART_SIDA).
          const da = punktRuta(x0 * D, y0 * D, kol, rad)
          const grans = nara
            ? Math.max(FIN_LUFT, Math.min(da < luft ? da * UTFART_SIDA : luft, punktRuta(x1 * D, y1 * D, kol, rad)))
            : FIN_LUFT
          if (d < grans - 1e-9) return false
        }
      }
    return true
  })
}

/** Svängen i b på vägen a, b, c, i grader. Räknad på koordinaterna som skrivs ut. */
function svangGrader(a: Knut, b: Knut, c: Knut): number {
  const ux = tillX(b.lng) - tillX(a.lng), uy = tillY(b.lat) - tillY(a.lat)
  const vx = tillX(c.lng) - tillX(b.lng), vy = tillY(c.lat) - tillY(b.lat)
  return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)) * 180 / Math.PI
}

/**
 * Var utfarten från linjens första knut ska gå: läget längs linjen (knutens
 * nummer plus andelen av benet efter den) och punkten där. null om det första
 * benet får stå som det är.
 *
 * Varje mål som håller mot kartan prövas, och det som ger minst sammanlagd
 * sväng i ruttens början väljs. Vid lika: det som ligger längst fram. Två
 * villkor till, så att linjen aldrig blir kantigare än den var:
 *
 *   - den sammanlagda svängen ska bli minst UTFART_VINST grader mindre,
 *   - målet får inte lämna en stump kortare än UTFART_REST av sitt ben, och
 *   - svängen i målet får inte vara skarpare än UTFART_SVANG grader, om den
 *     inte ersätter en sväng som var minst lika skarp.
 *
 * Och ett till, så att linjen aldrig går närmare land än den gjorde: bortom
 * UTFART_RUTOR från änden får det raka benet inte kosta mer än vägen det
 * ersätter, räknat som sökningen räknar (längden och landnärheten, se
 * EFTERARBETET HÅLLER AVSTÅNDET). Närmare änden än så gäller reglerna ovan
 * ensamma: där ligger bryggan och kajen.
 *
 * MÄTT 2026-12-27 med "längst fram" som enda regel: vid Svartsö, där bryggan
 * ligger i en vik, byttes en båge på två svängar om 57 grader mot en enda
 * sväng på 84 grader, 34 m från bryggan.
 */
function utfartFran(k: Knut[]): { lage: number; punkt: Knut } | null {
  const a = k[0]!
  // En rutt som börjar på en mittlinje lämnas. En som börjar i en fri delruta intill en brygga rätas.
  if (k.length < 3) return null
  if (landNr(Math.floor(tillY(a.lat)) * R.cols + Math.floor(tillX(a.lng))) && !strandFri(tillX(a.lng), tillY(a.lat))) return null
  // Benen fram till första fasta knuten, den får vara mål men aldrig hoppas över.
  let sista = Math.min(k.length - 1, UTFART_KNUTAR)
  for (let i = 1; i <= sista; i++) if (k[i]!.fast) { sista = i; break }
  // Svängen i varje knut som den är i dag, och summan från en knut till fönstrets slut.
  const svang: number[] = []
  for (let i = 0; i <= sista; i++) svang.push(i >= 1 && i + 1 < k.length ? svangGrader(k[i - 1]!, k[i]!, k[i + 1]!) : 0)
  const resten = (fran: number): number => { let s = 0; for (let i = fran; i <= sista; i++) s += svang[i]!; return s }
  const skarpast = (till: number): number => { let s = 0; for (let i = 1; i <= till; i++) s = Math.max(s, svang[i]!); return s }
  // Vad vägen kostar från änden fram till varje knut, som sökningen räknar:
  // längden och landnärheten bortom UTFART_RUTOR (se avgiftBortom). Utfarten
  // får inte kosta mer än vägen den ersätter (se EFTERARBETET HÅLLER
  // AVSTÅNDET). MÄTT 2026-12-29 av en oberoende granskning, innan regeln
  // fanns: på 250 hamnpar gick 5,8 procent mer av linjen inom två rutor från
  // land med utfarten än utan den, räknat från 150 m från ändarna. Tranholmen
  // till Bosön började med ett rakt ben på 1,2 km som gick inom en ruta från
  // land 560 till 860 m från bryggan.
  const hyp = (u: Knut, v: Knut): number => Math.hypot(u.x - v.x, u.y - v.y)
  const kostar: number[] = [0]
  const kostarTill = (i: number): number => {
    while (kostar.length <= i) {
      const j = kostar.length - 1
      kostar.push(kostar[j]! + hyp(k[j]!, k[j + 1]!) + avgiftBortom(a, k[j]!, k[j + 1]!))
    }
    return kostar[i]!
  }
  type Utfart = { lage: number; punkt: Knut; summa: number; krok: boolean }
  let bast: Utfart | null = null
  // Den vidaste luftens utfart, om den lämnar en krok kvar: se KROK_BEN.
  let medKrok: Utfart | null = null
  for (const luft of UTFART_LUFTER) {
    if (bast && !bast.krok) break
    if (bast) { medKrok ??= bast; bast = null }
    for (let m = sista - 1; m >= 1; m--) {
      const p = k[m]!, q = k[m + 1]!
      // På ett långt ben ligger andelarna hundratals meter isär, och den bästa
      // linjen möter ofta benet strax efter dess början.
      const langd = Math.hypot(q.x - p.x, q.y - p.y)
      const andelar = [...UTFART_ANDELAR]
      for (let s = UTFART_STEG_RUTOR; s >= 1; s--) if (s < langd * 0.25) andelar.push(s / langd)
      for (const andel of andelar) {
        const hel = andel === 1
        if (!hel && (1 - andel) * langd < UTFART_REST) continue
        const punkt: Knut = hel ? q : (() => {
          const lat = Number((p.lat + (q.lat - p.lat) * andel).toFixed(6)), lng = Number((p.lng + (q.lng - p.lng) * andel).toFixed(6))
          return { x: tillX(lng), y: tillY(lat), lat, lng, fast: false, ankare: false }
        })()
        // Svängen i målet, och knutarna som utfarten ersätter (i en hel knut ändras dess egen sväng).
        const efter = hel ? k[m + 2] : q
        const iMalet = efter ? svangGrader(a, punkt, efter) : 0
        const ersatta = hel ? m + 1 : m
        const summa = iMalet + resten(ersatta + 1)
        if (summa > resten(1) - UTFART_VINST) continue
        if (iMalet > Math.max(UTFART_SVANG, skarpast(ersatta))) continue
        if (bast && summa >= bast.summa - 1e-6) continue
        const far = kostarTill(m) + hyp(p, punkt) + avgiftBortom(a, p, punkt) + 1e-9 - hyp(a, punkt)
        if (avgiftBortom(a, a, punkt, far) > far) continue
        if (friUtfart(a, punkt, luft)) bast = { lage: m + andel, punkt, summa, krok: arKrok(a, punkt, efter, hel ? k[m + 3] : k[m + 2], iMalet) }
      }
    }
  }
  return bast && !bast.krok ? bast : (medKrok ?? bast)
}

/**
 * En krok i ruttens ände: första benet är kortare än KROK_BEN och linjen
 * svänger mer än KROK_SVANG direkt efter det, i en sväng eller i två med ett
 * kort ben emellan. Samma mått som krok() i strandmask.test.ts.
 *
 * En utfart som håller den vidaste luften tas inte om den lämnar en krok kvar
 * och en snävare luft ger ett rakt ben. MÄTT 2026-12-29, när sökningen fick
 * långa steg: 32 rutter söderifrån kom in mot Svartlögas brygga 25 m längre
 * norrut än förut. Med 10 m luft fanns då en utfart, men bara en som flyttade
 * närmaste knuten 8 m och lämnade två svängar inom 65 m från bryggan. Det
 * raka benet på 75 m, som rutterna hade förut, håller 5 m luft och prövades
 * aldrig, för att det snävare steget bara prövades när det vidare inte gav
 * någon utfart alls.
 */
const KROK_BEN = 40
const KROK_SVANG = 40
function arKrok(a: Knut, punkt: Knut, efter: Knut | undefined, sedan: Knut | undefined, iMalet: number): boolean {
  if (!efter || avstandM(a.lat, a.lng, punkt.lat, punkt.lng) >= KROK_BEN) return false
  if (iMalet > KROK_SVANG) return true
  return !!sedan && avstandM(punkt.lat, punkt.lng, efter.lat, efter.lng) < KROK_BEN
    && iMalet + svangGrader(punkt, efter, sedan) > KROK_SVANG
}

/** Rätar ut ruttens första och sista ben, se UTFARTEN. Samma linje åt båda håll. */
function utfarter(knutar: Knut[]): Knut[] {
  const n = knutar.length
  const fram = utfartFran(knutar)
  const bak = utfartFran([...knutar].reverse())
  // Lägena längs linjen, räknade framifrån. Går de två om varandra står linjen kvar.
  const framLage = fram ? fram.lage : 0
  const bakLage = bak ? n - 1 - bak.lage : n - 1
  if (framLage > bakLage) return knutar
  const ut: Knut[] = [knutar[0]!]
  if (fram) ut.push(fram.punkt)
  for (let i = Math.floor(framLage) + 1; i < Math.ceil(bakLage); i++) ut.push(knutar[i]!)
  if (bak) ut.push(bak.punkt)
  ut.push(knutar[n - 1]!)
  // Samma punkt två gånger i rad, när ett mål är en knut som redan står där.
  return ut.filter((p, i) => i === 0 || p.lat !== ut[i - 1]!.lat || p.lng !== ut[i - 1]!.lng)
}

/**
 * Låter linjen börja (eller sluta) i anroparens egen punkt i stället för i
 * rutans mitt, när punkten ligger i vägens första (sista) ruta och den rutan
 * är vatten i filen. Rutans mitt står kvar som nästa knut och hoppas över när
 * genvägskontrollen tillåter det. Utan det här gör linjen ett hack på upp till
 * en halv ruta i änden: först till rutans mitt, ibland bakåt, och sedan vidare.
 *
 * Punkten räknas som ankare i genvägskontrollen: linjen får lämna den lika
 * nära land som punkten själv ligger, men inte närmare.
 *
 * 2026-12-27: detsamma gäller en punkt i en fri delruta intill en brygga (se
 * STRANDMASKEN). Den rutan är land i filen och ligger bredvid vägens första
 * ruta, så linjen börjar med en sträcka därifrån till rutans mitt. Sträckan
 * prövas av andeIVatten, och UTFARTEN rätar sedan ut den.
 */
function exaktAnde(knutar: Knut[], slut: boolean, lat: number, lng: number, ruta: number): void {
  if (landNr(ruta)) return
  const x = tillX(lng), y = tillY(lat)
  // Punkten ligger i vägens första ruta, eller i en fri delruta intill en
  // brygga (se STRANDMASKEN): den rutan är land i filen och ligger bredvid.
  if (Math.floor(y) * R.cols + Math.floor(x) !== ruta && !strandFri(x, y)) return
  const k = knutar[slut ? knutar.length - 1 : 0]
  // Bara när änden är rutans mitt. Börjar vägen på en mittlinje ligger änden redan rätt.
  if (!k || k.fast || k.ankare) return
  if (Math.abs(k.x - x) < 1e-6 && Math.abs(k.y - y) < 1e-6) return
  // Kartan kan ha land mellan punkten och rutans mitt (se FINMASKEN). Samma
  // prövning som ruttensAndpunkt gör, se andeIVatten.
  if (!andeIVatten(lat, lng, k.lat, k.lng)) return
  const exakt: Knut = { x, y, lat, lng, fast: true, ankare: true }
  if (slut) knutar.push(exakt)
  else knutar.unshift(exakt)
}

/**
 * VAD ETT STEG LÄNGS EN KEDJA KOSTAR I SÖKNINGEN
 *
 * Två saker ska hålla samtidigt.
 *
 * 1. KEDJAN ÄR ALLTID BILLIGAST. Den kostar RALSSTEG per ruta mittlinje, mot
 *    1 för ett vanligt steg, och har inget påslag för rutor intill land.
 *    Mittlinjen är provad mot kartan och går mitt i sundet. Är rutorna
 *    bredvid lika billiga eller billigare kliver vägen av mittlinjen och går
 *    i trappsteg bredvid den. Längden räknas längs mittlinjen och inte per
 *    ruta: två grannar på en kedja delar alltid en sida, så en mittlinje som
 *    går snett tar två steg där ett vanligt steg tar ett.
 *
 * 2. SUNDET ÄR INTE BILLIGT. Ett vanligt steg in i en ruta intill land
 *    kostar NEAR_LAND_PENALTY extra, och det är det som gör att sökningen
 *    väljer öppet vatten framför ett trångt sund när sundet inte är klart
 *    kortare. Kedjan har inget sådant påslag. I stället tas en avgift ut vid
 *    infarten till sundets trängsta stycken (TULL): rutorna inom TULL_RUTOR
 *    rutor från en landruta på kedjan. Varje steg från en ruta utanför in i
 *    en sådan ruta kostar avgiften, längs kedjan eller bredvid den. Summan
 *    genom hela sundet är TULL_ANDEL av vad vanliga steg hade kostat extra:
 *    NEAR_LAND_PENALTY för varje ruta på kedjan som är land eller ligger
 *    intill land.
 *
 * Avgiften tas ut vid infarten och inte per steg, för att inget ska gå att
 * vinna på att lämna mittlinjen inne i sundet. Den som vill undgå den måste
 * hålla sig mer än TULL_RUTOR rutor från sundets trängsta ställe, och finns
 * det vatten där är det en annan väg.
 *
 * TULL_ANDEL är uppmätt, inte uträknad: valet mellan ett sund och öppet vatten
 * beror på hur rutnätet räknar avstånd och går inte att räkna fram ur
 * kostnaderna. MÄTT 2026-12-26, med sökningens vikt 1,0, på nio hamnpar där
 * valet står mellan Baggensstäket och leden runt Värmdö:
 *   - 0,1 till 0,6: alla nio får den kortaste vägen.
 *   - 0,7: Saltsjöbaden till Norrtälje går runt Värmdö, 3,9 km längre än
 *     genom Baggensstäket. Vid 1,0 gör Resarö till Fjärdlång det också.
 * Med vikt 1,3 var fönstret 0,35 till 0,50. Paren står i passagezoner.test.ts,
 * från båda håll, och den som ändrar en kostnad här ska mäta om alla hamnpar.
 *
 * MÄTT 2026-12-26, på de 165 färdigräknade rutterna genom sunden och på alla
 * 3 160 hamnpar. Fyra enklare sätt provades och föll:
 *   - RALSSTEG utan avgift: inga knyckar utöver svängen in i sundet (31
 *     rutter), men Frihamnen, Värtahamnen och Fjäderholmarna fick rutten till
 *     Stavsnäs och Sandhamn genom Baggensstäket, 1,2 till 2,5 km längre än
 *     farleden norr om Värmdö som de fick förut, och genom en passage med
 *     gräns för djupgående.
 *   - påslag per steg på kedjans rutor intill land: vägen klev av i Knapens
 *     håls östra del, där mittlinjen går snett. 130 knyckar.
 *   - hela påslaget samlat i kedjans landrutor: vägen klev runt dem genom
 *     vattenrutan bredvid. 323 knyckar, 64 av dem vändningar.
 *   - påslag per ruta mittlinje i hela det trånga stycket och ett högre för
 *     rutorna bredvid: vägen gick i öppet vatten längs Farstavikens inlopp
 *     och klev på mittlinjen först där det blev trångt, med en krok. 20 rutter.
 *
 * En kedja utan landrutor (Skurusundet) går i vatten som rastret klarar
 * självt. Den har ingen avgift, och påslaget för rutor intill land tas ut
 * per steg som för vanliga steg.
 */
const RALSSTEG = 0.8
const TULL_RUTOR = 2
const TULL_ANDEL = 0.42
/** En bit per ruta: ligger rutan i ett av sundens trängsta stycken? */
const TULLBIT = new Uint8Array(BITS.length)
/** Avgiften för att gå in i rutan från en ruta utanför. */
const TULL = new Map<number, number>()
/** Rutorna på kedjor som har avgift. Steg längs dem har inget påslag för rutor intill land. */
const RALSMEDTULL = new Set<number>()
const iTull = (i: number): boolean => (TULLBIT[i >> 3]! & (1 << (i & 7))) !== 0
for (const rals of RALSAR) {
  const ankare = rals.kedja.map((_, i) => ralsXY(rals, ankarlage(rals, i)))
  for (let i = 0; i + 1 < rals.kedja.length; i++) {
    const a = rals.kedja[i]!.ruta, b = rals.kedja[i + 1]!.ruta
    if (a === b) continue
    // Aldrig noll: en länk som bara nuddar ett ruthörn har ingen längd, och ett gratis steg får sökningen att gå i ring.
    const langd = Math.max(0.05, Math.hypot(ankare[i + 1]![0] - ankare[i]![0], ankare[i + 1]![1] - ankare[i]![1]))
    for (const nyckel of [ralsNyckel(a, b), ralsNyckel(b, a)]) {
      RALSLANGD.set(nyckel, Math.min(RALSLANGD.get(nyckel) ?? Infinity, langd))
    }
  }
  const rutor = [...new Set(rals.kedja.map(l => l.ruta))].filter(paRals)
  const land = rutor.filter(landNr)
  if (land.length === 0) continue
  for (const i of rutor) RALSMEDTULL.add(i)
  // Styckena: rutorna inom TULL_RUTOR från en landruta på kedjan.
  const stycke = new Set<number>()
  for (const ruta of land) {
    const r = (ruta / R.cols) | 0, c = ruta % R.cols
    for (let dr = -TULL_RUTOR; dr <= TULL_RUTOR; dr++) {
      for (let dc = -TULL_RUTOR; dc <= TULL_RUTOR; dc++) {
        const nr = r + dr, nc = c + dc
        if (nr >= 0 && nr < R.rows && nc >= 0 && nc < R.cols) stycke.add(nr * R.cols + nc)
      }
    }
  }
  // Så många gånger går kedjan in i ett stycke, från ena änden till den andra.
  let infarter = 0, inne = false
  for (const { ruta } of rals.kedja) {
    const nu = stycke.has(ruta)
    if (nu && !inne) infarter++
    inne = nu
  }
  const tranga = rutor.filter(i => landNr(i) || cellNearLand((i / R.cols) | 0, i % R.cols)).length
  const avgift = (TULL_ANDEL * NEAR_LAND_PENALTY * tranga) / Math.max(1, infarter)
  for (const i of stycke) {
    TULLBIT[i >> 3]! |= 1 << (i & 7)
    TULL.set(i, Math.max(TULL.get(i) ?? 0, avgift))
  }
}

// ── LÅNGA STEG I ÖPPET VATTEN (2026-12-29) ────────────────────────────────
//
// Med bara åtta riktningar mäter rutnätet en led som går snett mot dem upp
// till 8,2 procent för långt (värst vid 22,5 grader). Den färdiga linjen dras
// sedan rak och är kortare än så, men valet av väg är redan gjort: sökningen
// kan ha gått på fel sida om en ö. MÄTT 2026-12-28: när rutor spärrades för
// kända grund blev åtta färdigräknade rutter KORTARE, som mest 945 m
// (Sandhamn till Söderarm, 61,5 km). Den kortare vägen fanns alltså förut
// också, men rutnätet räknade den som dyrare.
//
// I öppet vatten får sökningen därför också ta steg på två och tre rutor:
// (1,2), (1,3) och (2,3) åt alla håll, 24 steg till. De kostar sin verkliga
// längd. Då finns 32 riktningar, och felet är som mest 1,3 procent.
//
// Öppet vatten betyder här att ingen ruta inom LANGSTEG_FRITT rutor är land,
// har land enligt kartan, ligger i ett sunds trånga stycke eller på en
// mittlinje. Då går varje långt steg bara genom rutor utan påslag, och
// kostnaden är densamma som för de korta stegen genom samma rutor, så när som
// på längden. Nära land är allt som förut.
const LANGSTEG_FRITT = 4
const HINDERBIT = new Uint8Array(BITS.length)
function byggHinder(): void {
  for (let i = 0; i < BITS.length; i++) HINDERBIT[i] = BITS[i]! | FINBIT[i]! | RALSBIT[i]! | TULLBIT[i]!
}
byggHinder()
const LANG_DR: number[] = [], LANG_DC: number[] = []
for (const [x, y] of [[1, 2], [1, 3], [2, 3]] as const) {
  for (const [p, q] of [[x, y], [y, x]] as const) {
    for (const sr of [-1, 1]) for (const sc of [-1, 1]) {
      LANG_DR.push(p * sr); LANG_DC.push(q * sc)
    }
  }
}
const ROT5 = Math.sqrt(5), ROT10 = Math.sqrt(10), ROT13 = Math.sqrt(13)

/**
 * Kortaste vägen mellan två rutor som ligger dr rader och dc kolumner isär,
 * om inget är i vägen: avståndet med de 32 riktningarna ovan. Aldrig längre
 * än vägen med åtta riktningar, så uppskattningen lovar inte för mycket nära
 * land heller.
 */
function avstand32(dr: number, dc: number): number {
  const x = Math.max(dr, dc), y = Math.min(dr, dc)
  if (3 * y <= x) return (x - 3 * y) + y * ROT10
  if (2 * y <= x) return (x - 2 * y) * ROT10 + (3 * y - x) * ROT5
  if (3 * y <= 2 * x) return (2 * x - 3 * y) * ROT5 + (2 * y - x) * ROT13
  return (x - y) * ROT13 + (3 * y - 2 * x) * Math.SQRT2
}

// ── SNABBARE SÖKNING (2026-12-29) ─────────────────────────────────────────
//
// Sedan sökningen körs två gånger (se kortasteVag) tog en väg som räknas på
// begäran 3,7 gånger så lång tid som förut. MÄTT 2026-12-29 på var 40:e
// färdigräknad rutt, 77 stycken: 41,7 s före de två sökningarna, 153,5 s
// efter. Fyra ändringar tar tillbaka tiden: 40,6 s på samma 77 rutter, och
// den längsta sökningen 4,4 s mot 27,2. Reglerna för var en väg får gå och
// vad den kostar är desamma. Det som ändras är hur fort den billigaste hittas.
//
// 1. KOSTNADER I HELTAL. En ruta är ENHET (16 384) enheter. Varje steg kostar
//    sin längd avrundad uppåt, och uppskattningen till målet avrundas nedåt,
//    så den lovar aldrig för mycket. Med flyttal blev två lika långa vägar
//    olika på sista decimalen beroende på i vilken ordning stegen lades ihop.
//    Nu är lika långa vägar exakt lika, och det är det som gör punkt 2 och 4
//    möjliga.
//
// 2. KÖ MED FACK. Rutorna som väntar på sin tur låg i en sorterad hög. Med
//    flera miljoner väntande rutor var högen den största enskilda kostnaden
//    (MÄTT: en hög med ett jämförelsesteg till gjorde hela sökningen 45
//    procent långsammare). Nu ligger de i fack efter f, en åttondels ruta per
//    fack, och facken töms i ordning. Inom ett fack tas rutorna i den ordning
//    de ligger, så en ruta kan få en bättre väg efter att den har behandlats.
//    Då behandlas den igen: en post i kön gäller bara om rutans kostnad är
//    densamma som när posten lades in. Sökningen slutar när målets fack är
//    tomt. Utanför sunden kan ingen väntande ruta då ge målet en billigare
//    väg, och vägen är den billigaste som finns.
//
//    I ETT SUND GÄLLER DET INTE HELT, och gjorde det inte förut heller. Ett
//    steg längs en mittlinje kostar mindre än avståndet (se RALSSTEG), så
//    uppskattningen ligger där upp till en femtedel av kedjans längd för
//    högt (se HEURISTIC_WEIGHT). Börjar och slutar vägen i eller intill ett
//    sund kan sökningen sluta innan vägen längs mittlinjen är funnen. MÄTT
//    2026-12-29 mot en sökning utan uppskattning (sokProv.utanUppskattning):
//    480 slumpade par med båda ändar inom 300 m från samma sunds mittlinje,
//    960 sökningar: 7 var dyrare än den billigaste vägen, som mest 0,32
//    rutor. Ett par i Farstavikens inlopp, funnet av en oberoende granskning
//    samma dag: 1,26 rutor. 92 par med ändarna 2 till 10 km från ett sund:
//    ingen. Alla 212 färdigräknade hamnpar som ligger högst 10 km isär, 36
//    av dem med båda ändar inom 3 km från ett sund: ingen. Linjen går i
//    vatten i alla fall. Det som kan hända är att den går bredvid mittlinjen
//    en bit i stället för på den.
//
//    Förut behandlades dessutom en ruta bara en gång, och då kunde en ruta
//    bli klar innan dess billigaste väg var funnen. MÄTT på de 77 rutterna,
//    154 sökningar: i 11 hittar den nya sökningen en väg som är 1,2 till 4,1
//    rutor billigare än den gamla. I övriga skiljer kostnaden högst 0,24
//    rutor, vilket är avrundningen till hela enheter.
//
//    Taket MAX_EXPANSIONS räknar varje behandling, också den andra av samma
//    ruta. MÄTT: som mest 8,7 miljoner i en sökning (Mörkö till Grisslehamn,
//    219 km), mot taket 20.
//
// 3. KARTA ÖVER FRITT VATTEN. För sökrutan räknas en gång hur långt varje ruta
//    har till närmaste hinder (se HINDERBIT), upp till FRI_TAK rutor. Förut
//    prövades 81 rutor kring varje behandlad ruta. Kartan delas av de två
//    sökningarna (se kortasteVag). Den räknas för hela sökrutan, vad
//    sökningen än når: under 1 ms för den minsta rutan, cirka 200 ms för de
//    längsta sträckorna. Minst FRITT_STEG fria rutor: de åtta grannarna är vatten,
//    ingen ligger intill land, i ett sunds trånga stycke eller på en
//    mittlinje, så proven i det vanliga steget går igenom och inget påslag
//    läggs på. Minst LANGSTEG_FRITT: också de långa stegen, se LÅNGA STEG.
//
// 4. GALLRING. I fritt vatten går den billigaste vägen rakt. Kom vägen in i
//    rutan med ett steg och går vidare med ett annat, och det finns en
//    strikt billigare väg mellan samma två rutor genom rutor som säkert är
//    fria, då ligger de två stegen aldrig efter varandra i en billigaste väg,
//    och steget vidare behöver inte prövas. Vilka steg som behålls beror på
//    riktningen in och på hur mycket fritt vatten rutan har, och står i en
//    tabell som räknas fram en gång (se byggBehall). Långt ute blir det tre
//    till sex steg av 32: rakt fram och de närmaste på var sida. Startrutan
//    har ingen riktning och prövar alla.
//
// LINJERNA FLYTTAR SIG EN GÅNG. Två vägar som kostar lika valdes förut efter
// flyttalens sista decimal, nu efter ordningen i facket. Vilken som väljs är
// lika godtyckligt som förut, men det blir en annan. MÄTT på alla 3 063
// färdigräknade rutter, räknade om med den nya sökningen: 57 har samma linje,
// 158 skiljer mindre än en halv meter i längd, 1 569 blev kortare och 1 279
// längre. Hälften av de 3 006 ändrade skiljer mindre än 9 m. Som mest
// 158 m kortare (Saltsjöbaden till Arholma, 95 km) och 259 m längre (Eknö
// till Ornö, 39 km). Summan blev 4,7 km kortare av 174 289. 794 rutter går på
// andra sidan om någon kobbe eller ö än förut. Antalet punkter och svängar
// är detsamma inom en procent. Att sökningen inte kan skilja två så lika
// vägar åt beror på rutnätets 32 riktningar, se LÅNGA STEG.
//
// Kostnaderna ryms i 32 bitar så länge en väg kostar under 100 000 rutor,
// alltså 2 500 km. Rastret är 240 km från hörn till hörn.
const ENHET = 1 << 14
const KO_SKIFT = 11
const OANDLIGT = 0x7fffffff
const FRITT_STEG = 2
const FRI_TAK = 8
const PASLAG = NEAR_LAND_PENALTY * ENHET
/**
 * AVSTÅND TILL LAND (2026-12-29). Ett steg kostar mer ju närmare land rutan
 * det går till ligger. Avståndet räknas i femtedels rutor (5 m) från rutans
 * mitt till mitten av närmaste ruta som är land i filen eller har land enligt
 * kartan: 5 för ett steg rakt, 7 snett och 11 för ett språng (1, 2). Måttet
 * följer det verkliga avståndet inom ett par procent åt alla håll. Ett mått i
 * hela rutor åt åtta håll är 41 procent fel snett över rutnätet, och då
 * skulle en linje snett genom en vik räknas närmare land än rutvägen den
 * ersätter.
 *
 *   - till och med AVST_INTILL (rutan har land i sig eller i en av de åtta
 *     grannarna): NEAR_LAND_PENALTY per steg. Land är här också en granne
 *     som bara kartan har land i (finmasken). Regeln som väljer vägen
 *     (cellNearLand) räknar finmasken bara i rutan själv. MÄTT 2026-12-29 av
 *     en oberoende granskning: 52 452 vattenrutor fler får fullt påslag här
 *     (627 988 mot 680 440), ingen färre. Stegen längs en mittlinje utan
 *     avgift räknas med cellNearLand i båda sökningarna.
 *   - därifrån avtar påslaget från AVST_FORST vid 50 m till noll vid
 *     AVST_RACKVIDD (125 m), med kvadraten på det som är kvar till gränsen.
 *     Nära land väger varje meter tungt, längre ut lite.
 *
 * Steg längs ett sunds mittlinje räknas som förut (se RALSSTEG): där är
 * vägen redan lagd mitt i sundet.
 *
 * Påslaget gäller bara när linjen läggs om i korridoren kring den valda
 * vägen (se KORRIDOREN). Vilken väg som väljs avgörs som förut, med påslag
 * bara för rutan intill land.
 *
 * MÄTT 2026-12-29 på alla 3 063 färdigräknade rutter, före mot efter, utan
 * de första och sista 400 m och utan sunden: 4,3 mot 0,3 procent av linjen
 * går inom en ruta från land (upp till 37 m), 13,8 mot 1,7 procent inom två
 * (62 m) och 22,1 mot 8,0 procent inom tre (87 m). Rutterna blev 0,96 procent
 * längre tillsammans (174 493 till 176 174 km), medianen 519 m, som mest
 * 1 522 m (Saltsjöbaden till Grisslehamn, 126,5 km). 268 blev mer än 1 km
 * längre, ingen mer än 2 km, och åtta mer än 5 procent, alla kortare än
 * 10 km. Brytpunkterna blev 61 procent fler (122 453 till 196 666): en kobbe
 * som rundas på avstånd ger en båge där det förut var ett hörn.
 *
 * I de talen ingår att utfarten håller avståndet (se utfartFran). MÄTT samma
 * dag, före mot efter den regeln, från 150 m från ruttens ändar: 5 703 mot
 * 5 326 km av linjen inom två rutor från land, 1 979 mot 1 855 km inom en.
 * 2 038 rutter fick en annan linje, ingen mer än 65 m längre, och det raka
 * benet från bryggan blev i snitt 244 m i stället för 427.
 *
 * Fyra ställen i öppet vatten, mätta mot kartans strandlinje före och efter
 * (närmaste land inom 450 m från stället): Släpphäll 28 till 112 m, Kasholmen
 * 30 till 99 m, Munkö 33 till 85 m, Stora Lökholmen 38 till 108 m.
 *
 * Nivån: med påslaget 0,5 i stället för 1,0 blev medianen 0,64 procent
 * längre i stället för 1,01 (236 rutter), men Munkö rundades på 67 m.
 *
 * Tiden: MÄTT samma dag på 118 rutter, sökningen förut och nu växelvis i
 * samma körning och den minsta av tre omgångar. Två körningar: 49,0 mot
 * 53,2 s (8,5 procent längre) och 56,5 mot 57,7 s (2,2 procent längre).
 * Maskinens fart skiljer alltså mer mellan körningarna än sökningarna gör.
 * Utan korridoren (sokProv.utanKorridor) 48,7 och 53,9 s: korridoren kostar
 * 7 till 9 procent. Den längsta sökningen tog 3,1 mot 3,3 s och 3,7 mot
 * 3,5 s.
 */
const AVST_INTILL = 7
const AVST_RACKVIDD = 25
const AVST_FORST = 1
/** Påslaget per steg för ett avstånd i femtedels rutor. */
function avstPaslag(d: number): number {
  if (d <= AVST_INTILL) return NEAR_LAND_PENALTY
  if (d >= AVST_RACKVIDD) return 0
  return AVST_FORST * ((AVST_RACKVIDD - d) / (AVST_RACKVIDD - 10)) ** 2
}
/** Så långt räknas avståndet till land i kartan för sökrutan. Räcker till FRI_TAK i fritt vatten: ett steg ändrar avståndet med högst 7 per ruta. */
const LAND_TAK = AVST_RACKVIDD + 7 * (FRI_TAK - 2)
const AVST_FLYT = new Float64Array(LAND_TAK + 1)
const AVST_HEL = new Int32Array(LAND_TAK + 1)
for (let d = 0; d <= LAND_TAK; d++) { AVST_FLYT[d] = avstPaslag(d); AVST_HEL[d] = Math.round(avstPaslag(d) * ENHET) }
/** Måttets avstånd mellan två rutor som ligger a och b rutor isär. */
function avstFemtedelar(a: number, b: number): number {
  if (a < b) { const t = a; a = b; b = t }
  return a >= 2 * b ? 5 * (a - 2 * b) + 11 * b : 11 * (a - b) + 7 * (2 * b - a)
}
/** Rutans värde i kartan över fritt vatten, räknat på avståndet till land: från 3 får inget av de åtta stegen påslag, från 5 inget långt steg heller. */
const friAvLand = (d: number): number => Math.floor((d - AVST_RACKVIDD) / 7) + 2
/** Avgiften i sundens trånga stycken (se TULL) i hela enheter. */
const TULL_HEL = new Map<number, number>()
for (const [ruta, avgift] of TULL) TULL_HEL.set(ruta, Math.round(avgift * ENHET))
const KOST8 = RASTER_DW.map(w => Math.ceil(w * ENHET))
/** De 32 riktningarna i varvsordning, och var i listan ett steg (dr, dc) står. */
const VARV_DR: number[] = [], VARV_DC: number[] = [], VARV_KOST: number[] = [], VARV_KORT: boolean[] = []
const VARV_PLATS = new Int8Array(49).fill(-1)
{
  const alla: Array<[number, number, boolean]> = []
  for (let k = 0; k < 8; k++) alla.push([RASTER_DR[k]!, RASTER_DC[k]!, true])
  for (let k = 0; k < LANG_DR.length; k++) alla.push([LANG_DR[k]!, LANG_DC[k]!, false])
  alla.sort((p, q) => Math.atan2(p[0], p[1]) - Math.atan2(q[0], q[1]))
  alla.forEach(([dr, dc, kort], i) => {
    VARV_DR.push(dr); VARV_DC.push(dc); VARV_KORT.push(kort)
    VARV_KOST.push(Math.ceil(Math.hypot(dr, dc) * ENHET))
    VARV_PLATS[(dr + 3) * 7 + dc + 3] = i
  })
}

/**
 * Tabellen för gallringen: vilka steg som ska prövas från en ruta, som en bit
 * per riktning i varvsordning. Plats: (sökning * (FRI_TAK + 1) + fritt) * 33 +
 * riktningen in + 1, där sökning är 1 med långa steg och 0 utan, fritt är
 * rutans värde i kartan över fritt vatten och riktningen in är -1 för en ruta
 * utan föregångare.
 *
 * Ett steg j stryks efter ett steg i när det finns en väg på högst tre steg
 * från rutan före till rutan efter som kostar strikt mindre än i och j
 * tillsammans. Varje steg på den vägen ska vara säkert att ta till ren
 * längdkostnad: en ruta d rutor bort har minst fritt - 1 - d fria rutor kring
 * sig, och det ska räcka till FRITT_STEG för ett kort steg och LANGSTEG_FRITT
 * för ett långt. Vägen ska också hålla sig inom rektangeln kring de tre
 * rutorna, för de ligger alla i sökrutan, och då gör vägen det med.
 */
function byggBehall(): Int32Array {
  const T = new Int32Array(2 * (FRI_TAK + 1) * 33)
  for (let langa = 0; langa < 2; langa++) {
    for (let fritt = FRITT_STEG + 1; fritt <= FRI_TAK; fritt++) {
      const far = (wr: number, wc: number, k: number): boolean => {
        const kvar = fritt - 1 - Math.max(Math.abs(wr), Math.abs(wc))
        return VARV_KORT[k]! ? kvar >= FRITT_STEG : langa === 1 && kvar >= LANGSTEG_FRITT
      }
      // Rektangeln kring rutan före (pr, pc), rutan själv (0, 0) och rutan efter (yr, yc).
      let rMin = 0, rMax = 0, cMin = 0, cMax = 0
      const billigare = (wr: number, wc: number, yr: number, yc: number, kvar: number, steg: number): boolean => {
        // Framme. Varje steg hit kostade strikt mindre än det som var kvar,
        // så vägen är strikt billigare än de två stegen.
        if (wr === yr && wc === yc) return true
        if (steg === 0 || avstand32(Math.abs(yr - wr), Math.abs(yc - wc)) * ENHET >= kvar) return false
        for (let k = 0; k < 32; k++) {
          if (VARV_KOST[k]! >= kvar || !far(wr, wc, k)) continue
          const nr = wr + VARV_DR[k]!, nc = wc + VARV_DC[k]!
          if (nr < rMin || nr > rMax || nc < cMin || nc > cMax) continue
          if (billigare(nr, nc, yr, yc, kvar - VARV_KOST[k]!, steg - 1)) return true
        }
        return false
      }
      let alla = 0
      for (let k = 0; k < 32; k++) if (far(0, 0, k)) alla |= 1 << k
      const bas = (langa * (FRI_TAK + 1) + fritt) * 33
      T[bas] = alla
      for (let i = 0; i < 32; i++) {
        let mask = alla
        for (let j = 0; j < 32; j++) {
          if ((alla & (1 << j)) === 0) continue
          const pr = -VARV_DR[i]!, pc = -VARV_DC[i]!, yr = VARV_DR[j]!, yc = VARV_DC[j]!
          rMin = Math.min(pr, 0, yr); rMax = Math.max(pr, 0, yr); cMin = Math.min(pc, 0, yc); cMax = Math.max(pc, 0, yc)
          if (billigare(pr, pc, yr, yc, VARV_KOST[i]! + VARV_KOST[j]!, 3)) mask &= ~(1 << j)
        }
        T[bas + i + 1] = mask
      }
    }
  }
  return T
}
let _behall: Int32Array | null = null

/**
 * För testerna (sokning.test.ts). kostnad är vad den billigaste vägen kostade
 * i den senaste sökningen med bara de åtta stegen (plats 0) och med långa steg
 * (plats 1), i enheter (se ENHET), eller -1 om ingen väg fanns.
 *
 * kostnadAvst är detsamma för sökningen i korridoren (se KORRIDOREN), eller
 * -1 om den inte gjordes.
 *
 * De tre strömbrytarna ger samma väg på ett långsammare sätt, och testet
 * prövar att kostnaden då är densamma:
 *   - utanGallring: alla steg prövas i fritt vatten.
 *   - utanFritt: kartan över fritt vatten styr bara de långa stegen. De åtta
 *     stegen går genom alla prov och påslag, ruta för ruta, som nära land.
 *   - utanUppskattning: avståndet till målet räknas som noll. Sökningen går
 *     då i ren kostnadsordning och hittar alltid den billigaste vägen, också
 *     i sunden.
 *
 * Med baraKorridor gäller utanGallring och utanFritt bara sökningen i
 * korridoren. Stängs en genväg av i den första sökningen också kan den välja
 * en annan lika dyr väg, och då är korridoren en annan. utanKorridor hoppar
 * över korridoren helt: linjen följer då vägen som den första sökningen fann.
 * korridor sätter korridorens bredd i rutor, 0 för den vanliga.
 *
 * Med matUtanfor räknas i utanfor hur många av den nya vägens rutor som
 * ligger utanför korridoren, eller -1 om sökningen i korridoren inte gjordes.
 * Ett långt steg läggs in i vägen ruta för ruta (se kedja) utan att de
 * rutorna har prövats, så det får bara tas där korridorens kant ligger längre
 * bort än steget når. Det ser kartan över fritt vatten till, som i korridoren
 * räknar med kanten. Kostnaden säger inget om det: utan regeln blir den
 * densamma med och utan genvägarna, och vägen går ändå utanför.
 *
 * Med utanSnabbsvar svarar friVid alltid noll. Efterarbetet prövar då varje
 * sträcka mot land ruta för ruta och räknar avståndet till land på stället,
 * och linjen ska bli densamma.
 */
const sokProv = {
  utanGallring: false, utanFritt: false, utanUppskattning: false, utanKorridor: false, baraKorridor: false, korridor: 0,
  matUtanfor: false, utanSnabbsvar: false,
  kostnad: [-1, -1] as [number, number], kostnadAvst: [-1, -1] as [number, number], utanfor: [-1, -1] as [number, number],
}

/** Marginalen som den senaste lyckade sökningen fann sin väg med, och om den senaste sökningen gick igenom hela den största rutan utan att nå målet. */
let _lyckadMarginal = 0
let _ingenVag = false

/** Så långt från den valda vägen får linjen läggas om, i rutor (300 m). Se KORRIDOREN. */
const KORRIDOR_RUTOR = 12
let _korr: Uint8Array | null = null
let _korrMin: Int32Array | null = null, _korrMax: Int32Array | null = null
// Kartan över fritt vatten för sökrutan: för varje ruta avståndet till
// närmaste hinder eller till rastrets kant, räknat i rutor åt alla åtta håll,
// högst FRI_TAK. Kartan täcker sökrutan och LAND_KANT rutor utanför (14, mer
// än FRI_TAK - 1), så att ett hinder strax utanför rutan räknas med och
// kartan över avståndet till land (fyllLand) får plats.
let _fri: Uint8Array | null = null
/** Samma ruta som _fri: avståndet till närmaste land i femtedels rutor (se AVSTÅND TILL LAND), högst LAND_TAK. Fylls bara i ett band kring vägen, se fyllLand. */
let _land: Uint8Array | null = null
let _friRuta = ''
let _friR0 = 0, _friC0 = 0, _friW = 0
let _friH = 0
/** Sökrutan som kartan över fritt vatten är räknad för. Där är den exakt, i kanten utanför inte. */
let _rutaR0 = 0, _rutaR1 = -1, _rutaC0 = 0, _rutaC1 = -1
/** Bandet som avståndet till land är räknat i, se fyllLand: raderna, bandets kanter per rad och var värdet är exakt. */
let _landR0 = 0, _landR1 = -1
let _bandMin: Int32Array | null = null, _bandMax: Int32Array | null = null
let _innMin: Int32Array | null = null, _innMax: Int32Array | null = null
/** Så brett är bandet åt varje håll från vägen, i rutor (1,5 km), och så långt bort kan land spela roll. */
const LAND_BAND = 60
const LAND_KANT = Math.ceil(LAND_TAK / 5)

function fyllFri(r0: number, c0: number, r1: number, c1: number): void {
  const ruta = `${r0},${c0},${r1},${c1}`
  if (ruta === _friRuta) return
  const kant = Math.max(FRI_TAK - 1, LAND_KANT)
  const a0 = Math.max(0, r0 - kant), a1 = Math.min(R.rows - 1, r1 + kant)
  const b0 = Math.max(0, c0 - kant), b1 = Math.min(R.cols - 1, c1 + kant)
  const W = b1 - b0 + 1, n = (a1 - a0 + 1) * W
  if (!_fri || _fri.length < n) { _fri = new Uint8Array(n); _land = new Uint8Array(n) }
  const F = _fri
  // Uppifrån och ner: hinder ovanför och till vänster.
  for (let r = a0; r <= a1; r++) {
    const rad = (r - a0) * W, bas = r * R.cols
    const kantR = Math.min(r + 1, R.rows - r)
    for (let c = b0; c <= b1; c++) {
      const i = rad + c - b0, nr = bas + c
      if ((HINDERBIT[nr >> 3]! & (1 << (nr & 7))) !== 0) { F[i] = 0; continue }
      let v = Math.min(FRI_TAK, kantR, c + 1, R.cols - c)
      if (r > a0) {
        let t = F[i - W]! + 1; if (t < v) v = t
        if (c > b0) { t = F[i - W - 1]! + 1; if (t < v) v = t }
        if (c < b1) { t = F[i - W + 1]! + 1; if (t < v) v = t }
      }
      if (c > b0) { const t = F[i - 1]! + 1; if (t < v) v = t }
      F[i] = v
    }
  }
  // Nerifrån och upp: hinder nedanför och till höger.
  for (let r = a1; r >= a0; r--) {
    const rad = (r - a0) * W
    for (let c = b1; c >= b0; c--) {
      const i = rad + c - b0
      let v = F[i]!
      if (v === 0) continue
      if (r < a1) {
        let t = F[i + W]! + 1; if (t < v) v = t
        if (c > b0) { t = F[i + W - 1]! + 1; if (t < v) v = t }
        if (c < b1) { t = F[i + W + 1]! + 1; if (t < v) v = t }
      }
      if (c < b1) { const t = F[i + 1]! + 1; if (t < v) v = t }
      F[i] = v
    }
  }
  _friRuta = ruta; _friR0 = a0; _friC0 = b0; _friW = W; _friH = a1 - a0 + 1
  _rutaR0 = r0; _rutaR1 = r1; _rutaC0 = c0; _rutaC1 = c1
  _landR1 = -1
}

/**
 * Avståndet till land i ett band kring en rutväg: LAND_BAND rutor åt varje
 * håll, rad för rad från bandets vänstra till dess högra kant. Samma två varv
 * som i fyllFri, med måttet 5/7/11 (se AVSTÅND TILL LAND). Rastrets kant räknas
 * inte som land.
 *
 * Värdet är exakt i en ruta när hela kvadraten på LAND_KANT rutor kring den
 * ligger i bandet: längre bort än så spelar inget land någon roll, och den
 * kortaste vägen i måttet mellan två rutor går inom rektangeln kring dem.
 * _innMin och _innMax säger var det gäller, och det gör det minst
 * LAND_BAND - LAND_KANT rutor från vägen. Utanför räknar landVid på stället.
 *
 * MÄTT 2026-12-29 på 118 rutter: med kartan över hela sökrutan tog sökningen
 * 16 procent längre tid än utan (61,9 mot 53,4 s).
 */
function fyllLand(rutor: number[]): void {
  const W = _friW, H = _friH, a0 = _friR0, b0 = _friC0
  if (!_bandMin || _bandMin.length < H) {
    _bandMin = new Int32Array(H); _bandMax = new Int32Array(H); _innMin = new Int32Array(H); _innMax = new Int32Array(H)
  }
  const lo = _bandMin, hi = _bandMax!, il = _innMin!, ih = _innMax!, L = _land!
  const INGEN = 1 << 30
  let ra = H, rb = -1
  for (const ruta of rutor) {
    const pr = ((ruta / R.cols) | 0) - a0
    if (pr < ra) ra = pr
    if (pr > rb) rb = pr
  }
  ra = Math.max(0, ra - LAND_BAND); rb = Math.min(H - 1, rb + LAND_BAND)
  lo.fill(INGEN, ra, rb + 1); hi.fill(-INGEN, ra, rb + 1)
  for (const ruta of rutor) {
    const pr = ((ruta / R.cols) | 0) - a0, pc = (ruta % R.cols) - b0
    const k0 = pc - LAND_BAND, k1 = pc + LAND_BAND
    for (let rr = Math.max(ra, pr - LAND_BAND), slut = Math.min(rb, pr + LAND_BAND); rr <= slut; rr++) {
      if (k0 < lo[rr]!) lo[rr] = k0
      if (k1 > hi[rr]!) hi[rr] = k1
    }
  }
  // Uppifrån och ner: land ovanför och till vänster.
  for (let rr = ra; rr <= rb; rr++) {
    const c0 = Math.max(0, lo[rr]!), c1 = Math.min(W - 1, hi[rr]!)
    const l1 = rr > ra ? Math.max(0, lo[rr - 1]!) : INGEN, h1 = rr > ra ? Math.min(W - 1, hi[rr - 1]!) : -INGEN
    const l2 = rr > ra + 1 ? Math.max(0, lo[rr - 2]!) : INGEN, h2 = rr > ra + 1 ? Math.min(W - 1, hi[rr - 2]!) : -INGEN
    const rad = rr * W, bas = (rr + a0) * R.cols + b0
    for (let c = c0; c <= c1; c++) {
      const i = rad + c, nr = bas + c
      if (((BITS[nr >> 3]! | FINBIT[nr >> 3]!) & (1 << (nr & 7))) !== 0) { L[i] = 0; continue }
      let v = LAND_TAK, t = 0
      if (c >= l1 && c <= h1) { t = L[i - W]! + 5; if (t < v) v = t }
      if (c - 1 >= l1 && c - 1 <= h1) { t = L[i - W - 1]! + 7; if (t < v) v = t }
      if (c + 1 >= l1 && c + 1 <= h1) { t = L[i - W + 1]! + 7; if (t < v) v = t }
      if (c - 2 >= l1 && c - 2 <= h1) { t = L[i - W - 2]! + 11; if (t < v) v = t }
      if (c + 2 >= l1 && c + 2 <= h1) { t = L[i - W + 2]! + 11; if (t < v) v = t }
      if (c - 1 >= l2 && c - 1 <= h2) { t = L[i - 2 * W - 1]! + 11; if (t < v) v = t }
      if (c + 1 >= l2 && c + 1 <= h2) { t = L[i - 2 * W + 1]! + 11; if (t < v) v = t }
      if (c > c0) { t = L[i - 1]! + 5; if (t < v) v = t }
      L[i] = v
    }
  }
  // Nerifrån och upp: land nedanför och till höger.
  for (let rr = rb; rr >= ra; rr--) {
    const c0 = Math.max(0, lo[rr]!), c1 = Math.min(W - 1, hi[rr]!)
    const l1 = rr < rb ? Math.max(0, lo[rr + 1]!) : INGEN, h1 = rr < rb ? Math.min(W - 1, hi[rr + 1]!) : -INGEN
    const l2 = rr < rb - 1 ? Math.max(0, lo[rr + 2]!) : INGEN, h2 = rr < rb - 1 ? Math.min(W - 1, hi[rr + 2]!) : -INGEN
    const rad = rr * W
    for (let c = c1; c >= c0; c--) {
      const i = rad + c
      let v = L[i]!, t = 0
      if (v === 0) continue
      if (c >= l1 && c <= h1) { t = L[i + W]! + 5; if (t < v) v = t }
      if (c - 1 >= l1 && c - 1 <= h1) { t = L[i + W - 1]! + 7; if (t < v) v = t }
      if (c + 1 >= l1 && c + 1 <= h1) { t = L[i + W + 1]! + 7; if (t < v) v = t }
      if (c - 2 >= l1 && c - 2 <= h1) { t = L[i + W - 2]! + 11; if (t < v) v = t }
      if (c + 2 >= l1 && c + 2 <= h1) { t = L[i + W + 2]! + 11; if (t < v) v = t }
      if (c - 1 >= l2 && c - 1 <= h2) { t = L[i + 2 * W - 1]! + 11; if (t < v) v = t }
      if (c + 1 >= l2 && c + 1 <= h2) { t = L[i + 2 * W + 1]! + 11; if (t < v) v = t }
      if (c < c1) { t = L[i + 1]! + 5; if (t < v) v = t }
      L[i] = v
    }
  }
  // Var värdet är exakt. Där kartan slutar utan att rastret gör det finns
  // land utanför som inte är med, så där gäller inget inom LAND_KANT från kanten.
  const vansterFri = b0 === 0, hogerFri = b0 + W === R.cols, uppeFri = a0 === 0, nereFri = a0 + H === R.rows
  for (let rr = ra; rr <= rb; rr++) {
    let a = vansterFri ? -INGEN : 0, b = hogerFri ? INGEN : W - 1
    if ((!uppeFri && rr < LAND_KANT) || (!nereFri && rr > H - 1 - LAND_KANT)) { a = INGEN; b = -INGEN }
    else for (let q = Math.max(0, rr - LAND_KANT), slut = Math.min(H - 1, rr + LAND_KANT); q <= slut; q++) {
      if (q < ra || q > rb) { a = INGEN; b = -INGEN; break }
      if (lo[q]! > a) a = lo[q]!
      if (hi[q]! < b) b = hi[q]!
    }
    il[rr] = a + LAND_KANT; ih[rr] = b - LAND_KANT
  }
  _landR0 = ra; _landR1 = rb
}

/**
 * A* över 25 m-rastret mellan två punkter inom maskens täckning.
 * Returnerar förenklad väg av [lat, lng] (start/mål är snappade vattenceller,
 * INTE anroparens exakta punkter) — eller null om täckning saknas, om
 * punkterna inte har farbart vatten inom 3 km, eller om ingen väg finns.
 *
 * Med exaktaAndar börjar och slutar vägen i anroparens egna punkter när de
 * ligger i vägens första och sista ruta, se exaktAnde. Ligger en punkt på
 * land eller i vatten som sökningen inte når är änden den snappade rutan,
 * som utan tillvalet.
 *
 * Vanliga steg går bara mellan rutor som är vatten i filen. Genom ett trångt
 * sund går sökningen längs mittlinjens kedja (se RÄLSEN ovan).
 */
function findRasterPath(
  startLat: number, startLng: number,
  endLat: number, endLng: number,
  marginMultiplier: number = SUBGRID_MARGIN,
  val: { exaktaAndar?: boolean } = {},
): Array<[number, number]> | null {
  // EN VÄG PER STRÄCKA. Sökningen körs alltid från den sydligaste punkten (vid
  // lika latitud den västligaste), och vägen vänds om anroparen frågade åt
  // andra hållet. Vägen dit och vägen hem är då samma linje. Utan det kan två
  // rutvägar som kostar lika mycket väljas olika åt de två hållen.
  const omvant = startLat > endLat || (startLat === endLat && startLng > endLng)
  if (!omvant) return kortasteVag(startLat, startLng, endLat, endLng, marginMultiplier, val)
  const vag = kortasteVag(endLat, endLng, startLat, startLng, marginMultiplier, val)
  return vag ? vag.reverse() : null
}

/**
 * Linjens längd i meter, längs storcirkeln: samma mått som sträckan som visas
 * för användaren (calculatePathDistance i seaPathfinder.ts), och lika åt båda
 * håll. MÄTT 2026-12-28 med ett plant mått som räknade longituden vid varje
 * sträckas början: Runmarö till Kymmendö fick då en linje som var 4,7 m längre
 * än den gamla, av 26,7 km.
 */
function vagLangd(vag: Array<[number, number]>): number {
  const rad = Math.PI / 180
  let m = 0
  for (let i = 0; i + 1 < vag.length; i++) {
    const a = vag[i]!, b = vag[i + 1]!
    const h = Math.sin(((b[0] - a[0]) * rad) / 2) ** 2
      + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2
    m += 2 * 6_371_000 * Math.asin(Math.sqrt(h))
  }
  return m
}

/**
 * TVÅ SÖKNINGAR, DEN KORTASTE LINJEN (2026-12-29). Sökningen körs en gång med
 * de långa stegen (se LÅNGA STEG) och en gång med bara de åtta, och den väg
 * som ger kortast färdig linje lämnas ut. Vid lika längd den med långa steg.
 *
 * Varför inte bara de långa stegen: påslaget för rutor intill land och
 * avgiften i sunden (TULL_ANDEL) är uppmätta mot de åtta riktningarna. Med
 * långa steg räknas öppet vatten kortare än förut, och då väger påslagen
 * tyngre. MÄTT 2026-12-28 på alla 3 063 rutter med bara långa steg: 1 651
 * blev mer än 50 m kortare, men 132 blev längre och 17 mer än 1 km längre,
 * som mest 3,2 km (Saltsjöbaden till Blidö, som lämnade Baggensstäket och
 * Furusundsleden för en väg utanför Värmdö). De längre linjerna gick förbi
 * färre rutor intill land och var billigare enligt sökningens egen regel,
 * men avgiften är satt för att den kortaste vägen ska väljas (se TULL_ANDEL).
 * Med lägre avgift (0,1) försvann de 17, men 114 av de 132 var fortfarande
 * mer än 50 m längre.
 *
 * Med två sökningar blir ingen väg längre än den var med åtta riktningar, och
 * avgiften behöver inte mätas om. MÄTT 2026-12-29 på alla 3 063: 1 647 mer
 * än 50 m kortare, 237 mer än 1 km, som mest 3,6 km (Huvudskär till
 * Grisslehamn, 140,8 km). Ingen längre. 767 har samma linje som förut.
 * Summan av alla rutter blev 866 km kortare, 0,49 procent.
 *
 * Det kostar tid: två sökningar i stället för en, och sökningen med långa
 * steg prövade 32 steg per ruta i öppet vatten. MÄTT: hela omräkningen av de
 * färdiga rutterna gick från 1 101 s till mellan 1 553 och 1 716 s i fyra
 * processer.
 *
 * Sedan sökningen gjordes om samma dag (se SNABBARE SÖKNING) prövas tre till
 * sex steg långt ute, och omräkningen tar 437 till 512 s i fyra processer
 * (tre körningar). Talet 1 101 s är från en tidigare mätning och är inte
 * mätt om.
 */
function kortasteVag(
  startLat: number, startLng: number,
  endLat: number, endLng: number,
  marginMultiplier: number,
  val: { exaktaAndar?: boolean },
): Array<[number, number]> | null {
  // Testernas mätvärden gäller den här sträckan. Sökningen med åtta steg görs
  // inte alltid (se nedan), och ska då inte lämna förra sträckans värden kvar.
  sokProv.kostnad[0] = sokProv.kostnad[1] = sokProv.kostnadAvst[0] = sokProv.kostnadAvst[1] = sokProv.utanfor[0] = sokProv.utanfor[1] = -1
  const langa = sokVag(startLat, startLng, endLat, endLng, marginMultiplier, val, true)
  // De två sökningarna når samma rutor: ett långt steg går bara genom fritt
  // vatten, där de åtta stegen också går. Fann den första ingen väg i den
  // största rutan gör den andra det inte heller, och behövde den första den
  // större rutan börjar den andra där. Förut söktes den mindre rutan igenom en
  // gång till i onödan. Kartan över fritt vatten (fyllFri) är då också redan
  // räknad för rätt ruta.
  if (!langa && _ingenVag) return null
  const atta = sokVag(startLat, startLng, endLat, endLng, langa ? _lyckadMarginal : marginMultiplier, val, false)
  if (!langa || !atta) return langa ?? atta
  // Den kortaste av de två, inte den billigaste med landnärheten inräknad.
  // De två sökningarna kan ha valt olika vatten, och vilket vatten rutten går
  // i ska avgöras som förut (se KORRIDOREN). MÄTT 2026-12-29 på 236 rutter
  // med valet på längd plus landnärhet: 55 fick en annan linje, och
  // Saltsjöbaden till Singö bytte till en väg som var 1,6 km längre.
  return vagLangd(atta) < vagLangd(langa) ? atta : langa
}

function sokVag(
  startLat: number, startLng: number,
  endLat: number, endLng: number,
  marginMultiplier: number,
  val: { exaktaAndar?: boolean },
  langa: boolean,
): Array<[number, number]> | null {
  sokProv.kostnad[langa ? 1 : 0] = -1
  sokProv.kostnadAvst[langa ? 1 : 0] = -1
  sokProv.utanfor[langa ? 1 : 0] = -1
  _ingenVag = false
  if (!inMaskCoverage(startLat, startLng) || !inMaskCoverage(endLat, endLng)) return null

  const a = snapToWaterCell(startLat, startLng)
  const b = snapToWaterCell(endLat, endLng)
  if (!a || !b) return null

  // ── Sub-grid: bara området runt start/mål, med marginal för omvägar ──
  // Marginalen utgår från det STÖRSTA avståndet i någon axel. Med marginal
  // per axel blir en långsmal rutt (Möja→Sandhamn: 618 celler i lat, 56 i lng)
  // ett smalt band där A* inte kan gå runt öar — uppmätt: ingen väg.
  const [ar, ac] = a, [br, bc] = b
  const span = Math.max(Math.abs(ar - br), Math.abs(ac - bc))
  //
  // 2026-12-26: minsta marginalen är 4 km, förut 1 km. Sedan kartans strandkanter
  // räknas (se FINMASKEN) är en del rännor mellan kobbar stängda, och vägen runt
  // är längre än en kilometer. MÄTT på 14 000 slumpade par intill strandkanter:
  // tre par 250 till 450 m från varandra fick "ingen väg" med 1 km marginal och
  // en väg på cirka 4 km med större. En större ruta kostar bara när sökningen
  // misslyckas: hittas en väg tidigare söker den inte vidare.
  //
  // 2026-12-28: i andra försöket (se slutet av funktionen) växer också den
  // minsta marginalen, till 12 km. Förut växte bara den del som följer
  // avståndet, så två punkter nära varandra sökte samma ruta två gånger.
  // MÄTT: Grisslehamns östra och västra hamn ligger 840 m från varandra och
  // 15,1 km sjövägen, runt udden och genom sundet vid Singö. Vägen når 5,4 km
  // norr om hamnarna, och paret fick "ingen väg".
  const minst = marginMultiplier > SUBGRID_MARGIN ? MIN_MARGINAL_RUTOR * 3 : MIN_MARGINAL_RUTOR
  const padR = Math.max(minst, Math.ceil(span * marginMultiplier))
  const padC = Math.max(minst, Math.ceil(span * marginMultiplier))
  const r0 = Math.max(0, Math.min(ar, br) - padR)
  const r1 = Math.min(R.rows - 1, Math.max(ar, br) + padR)
  const c0 = Math.max(0, Math.min(ac, bc) - padC)
  const c1 = Math.min(R.cols - 1, Math.max(ac, bc) + padC)
  const H = r1 - r0 + 1, Wd = c1 - c0 + 1
  const cells = H * Wd

  if (cells > _bufCells) {
    _g = new Int32Array(cells)
    _from = new Int32Array(cells)
    _bufCells = cells
  }
  const g = _g!, from = _from!
  fyllFri(r0, c0, r1, c1)
  const fri = _fri!, land = _land!, friW = _friW, friBas = (r0 - _friR0) * friW + (c0 - _friC0)
  const behall = (_behall ??= byggBehall())
  const behallBas = (langa ? FRI_TAK + 1 : 0) * 33

  const idx = (r: number, c: number): number => (r - r0) * Wd + (c - c0)
  const startId = idx(ar, ac), targetId = idx(br, bc)
  // Uppskattningen följer stegen: med långa steg avståndet i 32 riktningar,
  // annars i åtta. I hela enheter, avrundat nedåt.
  const h = sokProv.utanUppskattning
    ? (_r: number, _c: number): number => 0
    : langa
    ? (r: number, c: number): number => Math.floor(avstand32(Math.abs(r - br), Math.abs(c - bc)) * HEURISTIC_WEIGHT * ENHET)
    : (r: number, c: number): number => {
        const dr2 = Math.abs(r - br), dc2 = Math.abs(c - bc)
        return Math.floor((dr2 + dc2 + (Math.SQRT2 - 2) * Math.min(dr2, dc2)) * HEURISTIC_WEIGHT * ENHET)
      }
  // Kön, se SNABBARE SÖKNING. Facket räknas från startens f. Längs en
  // mittlinje kan f sjunka något (se RALSSTEG), och då läggs rutan i facket
  // som töms just nu.
  const fBas = h(ar, ac)
  // sok(null) väljer väg, med de regler som gällt sedan förut. sok(korridor)
  // lägger linjen inom korridoren kring den vägen, med påslag för avståndet
  // till land (se KORRIDOREN). Svaret är om målet nåddes, null om sökningen
  // tog slut på sitt tak.
  const sok = (korr: Uint8Array | null): boolean | null => {
  // Brytarna för testerna, se sokProv. Med baraKorridor gäller de bara här i korridoren.
  const galler = !sokProv.baraKorridor || korr !== null
  const utanFritt = sokProv.utanFritt && galler, utanGallring = sokProv.utanGallring && galler
  // Med korridor är g redan nollställt där sökningen kan gå.
  if (!korr) g.fill(OANDLIGT, 0, cells)
  let nu = 0, hogst = 0
  _koHuvud.fill(0)
  _koAntal = 1
  _koLedig = 0
  g[startId] = 0
  from[startId] = -1
  koIn(0, startId, 0)

  let expanded = 0
  let found = false
  for (;;) {
    const post = _koHuvud[nu]!
    if (post === 0) {
      if (found || nu >= hogst) break
      nu++
      continue
    }
    _koHuvud[nu] = _koNasta[post]!
    const id = _koId[post]!, g0 = _koG[post]!
    _koNasta[post] = _koLedig
    _koLedig = post
    // Rutan har fått en billigare väg sedan posten lades in: posten gäller inte.
    if (g0 !== g[id]!) continue
    // Målet behandlas inte. Sökningen går facket ut, se SNABBARE SÖKNING.
    if (id === targetId) { found = true; continue }
    if (++expanded > MAX_EXPANSIONS) return null
    const rr = (id / Wd) | 0, cc = id - rr * Wd
    const r = r0 + rr, c = c0 + cc
    const ruta = r * R.cols + c
    const friNr = friBas + rr * friW + cc
    const hinder = fri[friNr]!
    // Fritt vatten: inget hinder inom räckhåll, och så långt till land att
    // inget steg härifrån får påslag för avståndet (se AVSTÅND TILL LAND).
    // I korridoren räknas också dess kant: rutans värde där säger hur långt
    // det är till kanten, på samma sätt som kartan över fritt vatten.
    const fritt = korr ? Math.min(hinder, friAvLand(land[friNr]!), korr[id]!) : hinder
    if (fritt > FRITT_STEG && !utanFritt) {
      // Fritt vatten: stegen kostar bara sin längd, och tabellen säger vilka
      // som behöver prövas.
      const fore = from[id]!
      const plats = fore === -1 || utanGallring ? 0 : VARV_PLATS[(rr - ((fore / Wd) | 0) + 3) * 7 + (cc - (fore % Wd)) + 3]! + 1
      let steg = behall[behallBas + fritt * 33 + plats]!
      while (steg !== 0) {
        const bit = steg & -steg
        steg ^= bit
        const k = 31 - Math.clz32(bit)
        const nr = r + VARV_DR[k]!, nc = c + VARV_DC[k]!
        if (nr < r0 || nr > r1 || nc < c0 || nc > c1) continue
        const nid = idx(nr, nc)
        if (korr && korr[nid] === 0) continue
        const ng = g0 + VARV_KOST[k]!
        if (ng < g[nid]!) {
          g[nid] = ng
          from[nid] = id
          let fack = (ng + h(nr, nc) - fBas) >> KO_SKIFT
          if (fack < nu) fack = nu
          else if (fack > hogst) hogst = fack
          koIn(fack, nid, ng)
        }
      }
      continue
    }
    if (korr && hinder > FRITT_STEG && !utanFritt) {
      // Inget hinder inom två rutor, men land inom räckvidden: de åtta
      // stegen går alla, och kostar längden och påslaget för avståndet till
      // land i rutan de går till.
      for (let k = 0; k < 8; k++) {
        const nr = r + RASTER_DR[k]!, nc = c + RASTER_DC[k]!
        if (nr < r0 || nr > r1 || nc < c0 || nc > c1) continue
        const nid = idx(nr, nc)
        if (korr[nid] === 0) continue
        const ng = g0 + KOST8[k]! + AVST_HEL[land[friNr + RASTER_DR[k]! * friW + RASTER_DC[k]!]!]!
        if (ng < g[nid]!) {
          g[nid] = ng
          from[nid] = id
          let fack = (ng + h(nr, nc) - fBas) >> KO_SKIFT
          if (fack < nu) fack = nu
          else if (fack > hogst) hogst = fack
          koIn(fack, nid, ng)
        }
      }
      continue
    }
    const harLand = landNr(ruta)
    const finUt = finMask(ruta)
    // Vanliga steg: bara från vatten till vatten. Från en landruta på en kedja
    // går vägen bara vidare längs kedjan.
    if (!harLand) for (let k = 0; k < 8; k++) {
      const nr = r + RASTER_DR[k]!, nc = c + RASTER_DC[k]!
      if (nr < r0 || nr > r1 || nc < c0 || nc > c1) continue
      if (filLand(nr, nc)) continue
      if (k >= 4 && (filLand(nr, c) || filLand(r, nc))) continue // hörnregel
      const nid = idx(nr, nc)
      if (korr && korr[nid] === 0) continue
      const till = nr * R.cols + nc
      // Kartan har land längs steget i någon av de två rutorna (se FINMASKEN).
      if ((finUt & FIN_UT[k]!) !== 0 || (finMask(till) & FIN_IN[k]!) !== 0) continue
      if (k >= 4 && ((finMask(nr * R.cols + c) & FIN_HORN_R[k]!) !== 0 || (finMask(r * R.cols + nc) & FIN_HORN_K[k]!) !== 0)) continue
      const ng = g0 + KOST8[k]!
        + (korr ? AVST_HEL[land[friNr + RASTER_DR[k]! * friW + RASTER_DC[k]!]!]! : cellNearLand(nr, nc) ? PASLAG : 0)
        + (iTull(till) && !iTull(ruta) ? TULL_HEL.get(till)! : 0)
      if (ng < g[nid]!) {
        g[nid] = ng
        from[nid] = id
        let fack = (ng + h(nr, nc) - fBas) >> KO_SKIFT
        if (fack < nu) fack = nu
        else if (fack > hogst) hogst = fack
        koIn(fack, nid, ng)
      }
    }
    // Steg längs en kedja. Mellan två vattenrutor finns det vanliga steget
    // också, men det här är billigare, och då håller sig vägen till kedjan
    // genom hela sundet. Se RALSSTEG.
    if (paRals(ruta)) for (const granne of RALSGRANNE.get(ruta) ?? []) {
      const nr = (granne / R.cols) | 0, nc = granne % R.cols
      if (nr < r0 || nr > r1 || nc < c0 || nc > c1) continue
      const nid = idx(nr, nc)
      if (korr && korr[nid] === 0) continue
      // En kedja med avgift har inget påslag per steg, se RALSSTEG.
      const ng = g0 + Math.max(1, Math.round((RALSLANGD.get(ralsNyckel(ruta, granne)) ?? 1) * RALSSTEG * ENHET))
        + (RALSMEDTULL.has(granne) ? 0 : cellNearLand(nr, nc) ? PASLAG : 0)
        + (iTull(granne) && !iTull(ruta) ? TULL_HEL.get(granne)! : 0)
      if (ng < g[nid]!) {
        g[nid] = ng
        from[nid] = id
        let fack = (ng + h(nr, nc) - fBas) >> KO_SKIFT
        if (fack < nu) fack = nu
        else if (fack > hogst) hogst = fack
        koIn(fack, nid, ng)
      }
    }
    // Bara i testerna (sokProv.utanFritt): de långa stegen, som annars tas i
    // grenen för fritt vatten ovan.
    if (utanFritt && langa && fritt > LANGSTEG_FRITT) for (let k = 0; k < 32; k++) {
      if (VARV_KORT[k]!) continue
      const nr = r + VARV_DR[k]!, nc = c + VARV_DC[k]!
      if (nr < r0 || nr > r1 || nc < c0 || nc > c1) continue
      const nid = idx(nr, nc)
      if (korr && korr[nid] === 0) continue
      const ng = g0 + VARV_KOST[k]!
      if (ng < g[nid]!) {
        g[nid] = ng
        from[nid] = id
        let fack = (ng + h(nr, nc) - fBas) >> KO_SKIFT
        if (fack < nu) fack = nu
        else if (fack > hogst) hogst = fack
        koIn(fack, nid, ng)
      }
    }
  }
  return found
  }
  const fann = sok(null)
  if (fann === null) return null
  const found = fann
  sokProv.kostnad[langa ? 1 : 0] = found ? g[targetId]! : -1
  // Ingen väg inom sub-gridet? Prova med tre gånger marginalen innan vi ger
  // upp — omvägen kan ligga utanför den första rutan.
  if (!found) {
    if (marginMultiplier < 1.2) return sokVag(startLat, startLng, endLat, endLng, marginMultiplier * 3, val, langa)
    _ingenVag = true
    return null
  }
  _lyckadMarginal = marginMultiplier

  // Rutvägen som sökningen fann, från start till mål.
  const kedja = (): number[] => {
  const rutor: number[] = []
  for (let cur = targetId; cur !== -1; cur = from[cur]!) {
    const ruta = (r0 + ((cur / Wd) | 0)) * R.cols + c0 + (cur % Wd)
    // Ett långt steg: lägg in rutorna längs linjen, så att kedjan går ruta
    // för ruta som förut. De ligger alla i öppet vatten (se LÅNGA STEG).
    if (rutor.length > 0) {
      const forra = rutor[rutor.length - 1]!
      const fr = (forra / R.cols) | 0, fc = forra % R.cols
      const dr = ((ruta / R.cols) | 0) - fr, dc = (ruta % R.cols) - fc
      const n = Math.max(Math.abs(dr), Math.abs(dc))
      for (let t = 1; t < n; t++) rutor.push((fr + Math.round((dr * t) / n)) * R.cols + fc + Math.round((dc * t) / n))
    }
    rutor.push(ruta)
  }
  return rutor.reverse()
  }
  let rutor = kedja()
  fyllLand(rutor)
  // KORRIDOREN (2026-12-29). Vägen ovan är vald med de regler som gällt sedan
  // förut: den säger vilket vatten rutten går i. Här läggs linjen om inom
  // KORRIDOR_RUTOR rutor från den vägen, med påslag för avståndet till land
  // (se AVSTÅND TILL LAND). Linjen flyttar sig då i sidled, ut från kobbar
  // och mot mitten av en ränna, men byter inte vatten.
  //
  // MÄTT 2026-12-29 med påslaget i hela sökningen i stället: var tredje rutt
  // i ett urval på 236 blev mer än 1 km längre. Frihamnen till Ingmarsö
  // lämnade Oxdjupet, som är huvudfarleden, för en väg som var 3,0 km längre,
  // eftersom varje smal farled blev dyr.
  //
  // Vad korridoren inte hindrar: en holme som är smalare än korridoren kan
  // rundas på andra sidan. MÄTT efter omräkningen: Stavsnäs till Djurö går
  // söder om Stora Sandholmen i stället för norr om, 280 m längre (3,19 till
  // 3,47 km, 8,7 procent, den största ändringen i procent av alla 3 063).
  //
  // Sökningen här tar samma genvägar som den första (fritt vatten, gallring),
  // och rutans värde i korridoren räknas in i kartan över fritt vatten så att
  // inget steg och ingen struken väg går utanför. MÄTT på 59 rutter: den tar
  // 5 procent av söktiden.
  if (!sokProv.utanKorridor) {
    if (!_korr || _korr.length < cells) _korr = new Uint8Array(_bufCells)
    const korr = _korr
    korr.fill(0, 0, cells)
    // Bredden är KORRIDOR_RUTOR. Testerna kan sätta en annan, se sokProv.
    const bredd = sokProv.korridor > 0 ? sokProv.korridor : KORRIDOR_RUTOR
    // Varje ruta i korridoren får värdet bredd + 1 minus avståndet
    // till vägen i rutor åt åtta håll: 1 längst ut, 0 utanför. Två varv över
    // raderna kring vägen, som i fyllFri.
    if (!_korrMin || _korrMin.length < H) { _korrMin = new Int32Array(H); _korrMax = new Int32Array(H) }
    const lo = _korrMin, hi = _korrMax!
    let ra = H, rb = -1
    for (const ruta of rutor) {
      const pr = ((ruta / R.cols) | 0) - r0
      if (pr < ra) ra = pr
      if (pr > rb) rb = pr
    }
    ra = Math.max(0, ra - bredd); rb = Math.min(H - 1, rb + bredd)
    lo.fill(Wd, ra, rb + 1); hi.fill(-1, ra, rb + 1)
    for (const ruta of rutor) {
      const pr = ((ruta / R.cols) | 0) - r0, pc = (ruta % R.cols) - c0
      const k0 = Math.max(0, pc - bredd), k1 = Math.min(Wd - 1, pc + bredd)
      for (let rr = Math.max(ra, pr - bredd), slut = Math.min(rb, pr + bredd); rr <= slut; rr++) {
        if (k0 < lo[rr]!) lo[rr] = k0
        if (k1 > hi[rr]!) hi[rr] = k1
      }
      korr[pr * Wd + pc] = bredd + 1
    }
    for (let rr = ra; rr <= rb; rr++) {
      const rad = rr * Wd, k0 = lo[rr]!, k1 = hi[rr]!
      g.fill(OANDLIGT, rad + k0, rad + k1 + 1)
      for (let c = k0; c <= k1; c++) {
        const i = rad + c
        let v = korr[i]! + 1
        if (rr > 0) {
          let t = korr[i - Wd]!; if (t > v) v = t
          if (c > 0) { t = korr[i - Wd - 1]!; if (t > v) v = t }
          if (c < Wd - 1) { t = korr[i - Wd + 1]!; if (t > v) v = t }
        }
        if (c > 0) { const t = korr[i - 1]!; if (t > v) v = t }
        korr[i] = v - 1
      }
    }
    for (let rr = rb; rr >= ra; rr--) {
      const rad = rr * Wd, k0 = lo[rr]!, k1 = hi[rr]!
      for (let c = k1; c >= k0; c--) {
        const i = rad + c
        let v = korr[i]! + 1
        if (rr < H - 1) {
          let t = korr[i + Wd]!; if (t > v) v = t
          if (c > 0) { t = korr[i + Wd - 1]!; if (t > v) v = t }
          if (c < Wd - 1) { t = korr[i + Wd + 1]!; if (t > v) v = t }
        }
        if (c < Wd - 1) { const t = korr[i + 1]!; if (t > v) v = t }
        korr[i] = v - 1
      }
    }
    // Vägen ovan ligger i korridoren och varje steg i den går här också, så
    // målet nås alltid. Skulle det inte göra det står vägen ovan kvar.
    if (sok(korr) === true) {
      sokProv.kostnadAvst[langa ? 1 : 0] = g[targetId]!
      rutor = kedja()
      if (sokProv.matUtanfor) {
        // För testerna: rutor i den nya vägen som ligger utanför korridoren.
        // Ska vara noll, se sokProv.
        let ute = 0
        for (const ruta of rutor) if (korr[(((ruta / R.cols) | 0) - r0) * Wd + (ruta % R.cols) - c0] === 0) ute++
        sokProv.utanfor[langa ? 1 : 0] = ute
      }
    }
  }
  const knutar = knutarGenomRutor(rutor, val.exaktaAndar ? { start: [startLat, startLng], slut: [endLat, endLng] } : {})
  if (!knutar) return null
  if (val.exaktaAndar) {
    exaktAnde(knutar, false, startLat, startLng, rutor[0]!)
    exaktAnde(knutar, true, endLat, endLng, rutor[rutor.length - 1]!)
  }
  return utfarter(fasaAv(forenklaKnutar(knutar))).map(k => [k.lat, k.lng] as [number, number])
}

// ── BROAR STÄNGDA FÖR EN SÖKNING (2026-12-30) ─────────────────────────────
//
// En båt som inte går under en fast bro ska få en väg som inte går under den.
// medStangt gör rutorna under bron till land medan gor() körs, och ställer
// tillbaka allt efteråt, också när gor() kastar ett fel.
//
// Rutorna under bron och rutan intill åt alla åtta håll blir land och känt
// grund, på samma sätt som kända grund görs till land när rastret laddas.
// Deras poster i finmasken och strandmasken tas undan, mittlinjerna genom dem
// bär ingen rutt (byggRals), och kartan över hinder räknas om (byggHinder).
// Kartan över fritt vatten (_fri) är räknad för en sökruta och sparas mellan
// sökningar: den nollställs både före och efter.
//
// Sökningen är synkron, så inget annat anrop kan köras medan broarna är
// stängda. hojdsokning.test.ts håller att tillståndet efteråt är exakt det som
// var före (tillstandsavtryck), och scripts/bygg-hojdvarianter.ts räknar alla
// sina vägar genom den här funktionen.
let _stangt = false

/**
 * Stänger rutorna under punkterna och svarar med funktionen som öppnar dem
 * igen. Till för kuststrackor.ts, som stänger broar i den karta en sökning
 * går i och öppnar dem när sökningen är klar. Den som kan ska använda
 * medStangt: där kan öppningen inte glömmas.
 */
function stang(punkter: ReadonlyArray<readonly [number, number]>): () => void {
  if (_stangt) throw new Error('landMask: medStangt kan inte kapslas')
  const alla = new Set<number>()
  for (const [lat, lng] of punkter) {
    const r = Math.floor((lat - R.bbox.s) / R.cellLat), c = Math.floor((lng - R.bbox.w) / R.cellLng)
    if (r < 0 || r >= R.rows || c < 0 || c >= R.cols) continue
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr, cc = c + dc
      if (rr >= 0 && rr < R.rows && cc >= 0 && cc < R.cols) alla.add(rr * R.cols + cc)
    }
  }
  if (alla.size === 0) return () => {}
  const land: number[] = [], grund: number[] = []
  const strand = new Map<number, number>(), fin = new Map<number, number>()
  let oppnad = false
  const oppna = (): void => {
    if (oppnad) return
    oppnad = true
    for (const i of land) BITS[i >> 3]! &= ~(1 << (i & 7))
    for (const i of grund) GRUNDBIT[i >> 3]! &= ~(1 << (i & 7))
    for (const [i, v] of strand) STRAND.set(i, v)
    for (const [i, v] of fin) { FIN.set(i, v); FINBIT[i >> 3]! |= 1 << (i & 7) }
    byggRals(() => false)
    byggHinder()
    _friRuta = ''
    _stangt = false
  }
  _stangt = true
  try {
    for (const i of alla) {
      const bit = 1 << (i & 7)
      if ((BITS[i >> 3]! & bit) === 0) { land.push(i); BITS[i >> 3]! |= bit }
      if ((GRUNDBIT[i >> 3]! & bit) === 0) { grund.push(i); GRUNDBIT[i >> 3]! |= bit }
      const s = STRAND.get(i)
      if (s !== undefined) { strand.set(i, s); STRAND.delete(i) }
      const f = FIN.get(i)
      if (f !== undefined) { fin.set(i, f); FIN.delete(i); FINBIT[i >> 3]! &= ~bit }
    }
    byggRals(rals => rals.kedja.some(l => alla.has(l.ruta)))
    byggHinder()
    _friRuta = ''
  } catch (e) {
    oppna()
    throw e
  }
  return oppna
}

function medStangt<T>(punkter: ReadonlyArray<readonly [number, number]>, gor: () => T): T {
  const oppna = stang(punkter)
  try {
    return gor()
  } finally {
    oppna()
  }
}

/**
 * Ett avtryck av allt medStangt rör: land, kända grund, finmask, strandmask,
 * kedjornas tabeller och kartan över hinder. Bara för testet som håller att
 * medStangt ställer tillbaka allt.
 */
/**
 * Släpper sökningens arbetsminne om det har vuxit över maxRutor rutor.
 * Buffertarna växer med den största sökrutan och krymper aldrig av sig själva.
 * MÄTT 2026-12-30: en sökning i 60 km ruta lyfte processen från 279 till
 * 700 MB, och där låg den kvar. Nästa sökning tar det minne den behöver.
 * Kartan över fritt vatten (_fri, _land) släpps inte: den läses också mellan
 * sökningar, och är en fjärdedel så stor.
 */
function slappSokminne(maxRutor: number): void {
  if (_bufCells > maxRutor) { _g = null; _from = null; _korr = null; _bufCells = 0 }
}

function tillstandsavtryck(): string {
  let h = 2166136261
  const tal = (n: number): void => { h = Math.imul(h ^ (n & 0xffff), 16777619); h = Math.imul(h ^ (n >>> 16), 16777619) }
  for (const a of [BITS, GRUNDBIT, FINBIT, RALSBIT, HINDERBIT]) { for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i]!, 16777619); tal(a.length) }
  for (const m of [STRAND, FIN]) { for (const k of [...m.keys()].sort((x, y) => x - y)) { tal(k); tal(m.get(k)!) } tal(m.size) }
  for (const m of [RALSPLATS, RALSGRANNE]) { for (const k of [...m.keys()].sort((x, y) => x - y)) { tal(k); for (const v of m.get(k)!) tal(v) } tal(m.size) }
  for (const k of [...RALSKROCK].sort((x, y) => x - y)) tal(k)
  return (h >>> 0).toString(16)
}

return {
  iTilltradesforbud,
  tilltradesforbudLage,
  iGrundsparr,
  kandaGrundLage,
  finmaskLage,
  strandmaskLage,
  iPassagezon,
  ralsLage,
  inMaskCoverage,
  pointOnLand,
  landavstandRutor,
  pointDeepOnLand,
  segmentCrossesLand,
  validatePathLand,
  vagIRastervatten,
  VAGSOKNING_FRAN,
  sparadForeVagsokningen,
  sparadVagHaller,
  isLineCrossingLand,
  hasNavigableWaterNear,
  vidAvskiltVatten,
  ruttensAndpunkt,
  andeIVatten,
  landkartaProv,
  sokProv,
  findRasterPath,
  medStangt,
  stang,
  slappSokminne,
  tillstandsavtryck,
  /** Kartans yta: sydvästra och nordöstra hörnet. */
  omfang: { s: R.bbox.s, w: R.bbox.w, n: R.bbox.n, e: R.bbox.e } as Omfang,
}
}

export type Landmask = ReturnType<typeof skapaLandmask>

/** En kartas yta i grader. Norra och östra kanten hör inte till ytan. */
export type Omfang = { readonly s: number; readonly w: number; readonly n: number; readonly e: number }

/** Stockholms skärgård och Mälaren: den första kuststräckan, och den som funktionerna här under gäller. */
export const STOCKHOLM: Landmask = skapaLandmask({
  raster: stockholmRaster,
  passager: stockholmPassager,
  zoner: stockholmZoner,
  finmask: stockholmFinmask,
  strandmask: stockholmStrandmask,
  forbud: stockholmForbud,
  grund: stockholmGrund,
})

export const {
  iTilltradesforbud,
  tilltradesforbudLage,
  iGrundsparr,
  kandaGrundLage,
  finmaskLage,
  strandmaskLage,
  iPassagezon,
  ralsLage,
  inMaskCoverage,
  pointOnLand,
  landavstandRutor,
  pointDeepOnLand,
  segmentCrossesLand,
  validatePathLand,
  vagIRastervatten,
  VAGSOKNING_FRAN,
  sparadForeVagsokningen,
  sparadVagHaller,
  isLineCrossingLand,
  hasNavigableWaterNear,
  vidAvskiltVatten,
  ruttensAndpunkt,
  andeIVatten,
  landkartaProv,
  sokProv,
  findRasterPath,
  medStangt,
  slappSokminne,
  tillstandsavtryck,
} = STOCKHOLM
