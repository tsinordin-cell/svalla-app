/**
 * Väg för en båts höjd, räknad vid anropet (2026-12-30).
 *
 * De färdigräknade rutterna har sina vägar för höga båtar i
 * src/lib/data/hojdvarianter.json (se hojdvarianter.ts). En väg med egna
 * stopp, eller mellan två punkter som inte är ett färdigräknat hamnpar, finns
 * inte där. Den räknas här, med de fasta broar båten inte går under stängda
 * medan sökningen pågår (medStangt i kuststrackor.ts, som stänger dem i den
 * karta sökningen går i). Det är samma stängning som
 * scripts/bygg-hojdvarianter.ts räknar filens vägar med.
 *
 * Fyra regler håller svaret ärligt. Alla fyra kommer ur en oberoende
 * granskning 2026-12-30, som hittade fall där sidan sa "lagd för båten" fast
 * det inte stämde:
 *
 *  1. Går den omlagda vägen under en bro som saknas i registret säger svaret
 *     det (okandaBroar), och sidan påstår då inte att vägen är lagd för
 *     båtens höjd. Sådana broar stängs inte i rastret. MÄTT 2026-12-30: med
 *     alla 643 oregistrerade brodelar stängda ändrades 217 av filens 789 steg
 *     och 25 fick "ingen väg", fast ingen av de vägarna går under en sådan
 *     bro. Rutorna intill en bro stängs med, och de spärrade farbart vatten
 *     bredvid.
 *  2. En omräknad sträcka ska börja och sluta i exakt samma punkter som den
 *     vanliga. Med en bro stängd blir viken innanför ett litet avskilt vatten,
 *     och sökningen flyttar då ändpunkten till det stora vattnet utanför bron
 *     (MÄTT: upp till 495 m). Linjen slutade på fel sida om bron.
 *  3. Samma stopp ska nås som på den vanliga vägen. Ett stopp som inte går att
 *     nå med bron stängd får inte hoppas över som "samma hamn".
 *  4. Svaret kontrolleras oberoende av sökningen: ingen för låg fast bro på
 *     vägen.
 *
 * Håller inte en regel är svaret "ingen väg", och ruttsidan visar den vanliga
 * vägen med varning för bron.
 *
 * Bara för servern: modulen laddar rastret.
 */
import { allaHinder, arFastBro, brodelar, broarLangsRutt, type Bro } from './broar'
import { gaarUnder } from './batHojd'
import { medStangt, slappSokminne, validatePathLand } from './kuststrackor'
import { findSeaPathWithQuality } from './seaPathfinder'
import { beraknaViaRutt, haversineKm, type Punkt, type Sjovag, type ViaKvalitet } from './viaRutt'

/**
 * Är bron stängd för en båt med höjden? En fast bro med läst höjd som båten
 * inte går under med marginalen kvar. En bro som öppnas stängs aldrig (samma
 * regel som forLagaBroar i batHojd.ts). En luftledning räknas som en fast bro
 * (broar.ts).
 */
export function stangdFor(bro: Bro, batHojdM: number): boolean {
  return arFastBro(bro) && bro.segelfriHojdM != null && !gaarUnder(bro.segelfriHojdM, batHojdM)
}

/**
 * Punkterna som stänger de utpekade broarna, för medStangt. En punkt var femte
 * meter längs varje stängd brodel: rutorna är 25 m, så ingen ruta under bron
 * blir över.
 */
export function stangdaPunkter(stangd: (bro: Bro) => boolean): Punkt[] {
  const ut: Punkt[] = []
  for (const d of brodelar()) {
    if (!d.bro || !stangd(d.bro)) continue
    for (let j = 0; j + 3 < d.p.length; j += 2) {
      const lat1 = d.p[j]!, lng1 = d.p[j + 1]!, lat2 = d.p[j + 2]!, lng2 = d.p[j + 3]!
      const m = Math.hypot((lat2 - lat1) * 111_320, (lng2 - lng1) * 111_320 * Math.cos((lat1 * Math.PI) / 180))
      const n = Math.max(1, Math.ceil(m / 5))
      for (let i = 0; i <= n; i++) ut.push([lat1 + ((lat2 - lat1) * i) / n, lng1 + ((lng2 - lng1) * i) / n])
    }
  }
  return ut
}

/** De fasta broar på vägen som båten inte går under, var och en en gång. */
export function forLagaPaVagen(vag: Punkt[], batHojdM: number): Bro[] {
  const ut: Bro[] = []
  for (const t of broarLangsRutt(vag)) {
    if (t.bro && stangdFor(t.bro, batHojdM) && !ut.includes(t.bro)) ut.push(t.bro)
  }
  return ut
}

/**
 * Så många ställen på vägen där höjden inte är känd: en bro som saknas i
 * registret, eller en fast bro eller luftledning som ingen källa anger höjden
 * för. En bro som öppnas räknas inte.
 */
export function okandaPaVagen(vag: Punkt[]): number {
  return broarLangsRutt(vag).filter(t => t.bro === null || (arFastBro(t.bro) && t.bro.segelfriHojdM == null)).length
}

/**
 * Vilka broar som är stängda för höjden, som en kort nyckel: två höjder som
 * stänger samma broar ger samma vägar. Tom sträng när ingen bro är stängd.
 */
export function stangningsNyckel(batHojdM: number): string {
  return allaHinder().filter(b => stangdFor(b, batHojdM)).map(b => b.namn).sort().join('|')
}

/** Sökrutans marginal i rutor (25 m) när den vanliga sökningen inte hittar någon väg: 30 km, sedan 60 km. */
const STORRE_RUTOR = [1200, 2400]

/**
 * Vägen mellan två punkter med produktionens rastersökning, utan de
 * färdigräknade rutterna, och i större ruta när den vanliga är tom. Anropas
 * inne i medStangt.
 *
 * Bara rastersökningen räknas (baraRaster): ledgrafen, hamnskarvningen och
 * den raka linjen känner inte rastret och därmed inte en stängd bro.
 *
 * Sökningens vanliga ruta växer med avståndet mellan punkterna. Två punkter
 * nära varandra på var sin sida om en stängd bro får då en ruta som vägen
 * runt inte ryms i. MÄTT 2026-12-30 av en oberoende granskning: Grisslehamn
 * till Grisslehamn västra (840 m isär) fick ingen väg med Singöbron stängd,
 * fast vägen runt Singö är 33,6 km. Först när den största rutan också är tom
 * är svaret att ingen väg finns.
 *
 * slutMs är klockslaget (Date.now()) då sökningen ska ge upp i stället för att
 * börja om i en större ruta. Då är tidSlut satt: svaret är inte "ingen väg".
 */
export function sokIStorreRuta(from: Punkt, to: Punkt, slutMs = Infinity): { path: Punkt[] | null; tidSlut: boolean } {
  const sok = (marginal?: number): Punkt[] | null => {
    const s = findSeaPathWithQuality(from[0], from[1], to[0], to[1], { utanFardiga: true, baraRaster: true, marginal })
    return s.path && s.quality === 'grid' ? s.path : null
  }
  let path = sok()
  // Avståndet i rutor, så som sökningen själv räknar sin ruta (marginal = rutor / avstånd).
  const rutor = Math.max(1, Math.abs(from[0] - to[0]) * 111_320 / 25, Math.abs(from[1] - to[1]) * 111_320 * Math.cos((from[0] * Math.PI) / 180) / 25)
  for (const storre of STORRE_RUTOR) {
    if (path) break
    if (Date.now() > slutMs) return { path: null, tidSlut: true }
    path = sok(storre / rutor)
  }
  return { path, tidSlut: false }
}

const _punkter = new Map<string, Punkt[]>()
const _strackor = new Map<string, Sjovag>()
const INGEN: Sjovag = { path: null, quality: 'unavailable' }
/** Sökningens arbetsminne släpps när det har vuxit över så många rutor (25 m): en ruta på 50 gånger 50 km. */
const MINNE_RUTOR = 4_000_000

const sammaPunkt = (a: Punkt | undefined, b: Punkt | undefined): boolean => !!a && !!b && a[0] === b[0] && a[1] === b[1]

export type Hojdvag = { utfall: 'vag'; path: Punkt[]; quality: ViaKvalitet } | { utfall: 'ingen' } | { utfall: 'tid' }

export type Hojdval = {
  /**
   * Den vanliga vägens sträcka mellan två punkter, så som den räknades utan
   * stängning. undefined när sträckan inte räknades: då nås stoppen i en
   * annan ordning än på den vanliga vägen, och svaret är "ingen väg".
   */
  oppen: (a: Punkt, b: Punkt) => Sjovag | undefined
  /** Stoppen som den vanliga vägen hoppade över som samma hamn (index i punktlistan). */
  hoppade: number[]
  /** Klockslaget (Date.now()) då räkningen ska ge upp. Utelämnat: ingen gräns. */
  slutMs?: number
  /** Bara för test: sökningen mellan två punkter med broarna stängda. */
  sok?: typeof sokIStorreRuta
}

/**
 * Vägen genom punkterna (start, stoppen i ordning, mål) för en båt med
 * höjden batHojdM, med de fasta broar båten inte går under stängda.
 *
 * En sträcka som på den vanliga vägen inte går under något stängt behålls
 * som den är: stängningen tar bara bort vägar, så den är fortfarande den
 * sökningen skulle välja, och den är redan kontrollerad mot land. Bara
 * sträckor som går under något stängt räknas om.
 */
export function vagForHojd(punkter: Punkt[], batHojdM: number, val: Hojdval): Hojdvag {
  const nyckel = stangningsNyckel(batHojdM)
  if (nyckel === '') return { utfall: 'ingen' }
  let stangda = _punkter.get(nyckel)
  if (!stangda) { stangda = stangdaPunkter(b => stangdFor(b, batHojdM)); _punkter.set(nyckel, stangda) }
  const slut = val.slutMs ?? Infinity
  const sok = val.sok ?? sokIStorreRuta
  const behallna = new Set<Punkt[]>()
  let tidSlut = false
  const r = medStangt(stangda, () => beraknaViaRutt(
    punkter,
    (a, b) => {
      const o = val.oppen(a, b)
      if (!o || !o.path || o.path.length < 2 || o.quality === 'unavailable') return INGEN
      if (forLagaPaVagen(o.path, batHojdM).length === 0) { behallna.add(o.path); return o }
      // Sträckan räknas om mellan den vanliga sträckans egna ändar, inte
      // mellan de frågade punkterna. De är inte alltid samma: en punkt inom
      // 80 m från en hamn får hamnens färdigräknade rutt, som slutar vid
      // hamnens brygga, och sträckminnet i /api/route/via kan ge en sträcka
      // som räknades för en punkt några meter bort. MÄTT 2026-12-30 av en
      // oberoende granskning: med de frågade punkterna gav 40 av 40 stopp
      // 30 m från en hamn "ingen väg", fast vägen finns.
      const fran = o.path[0]!, till = o.path[o.path.length - 1]!
      const k = `${nyckel}#${fran[0]},${fran[1]},${till[0]},${till[1]}`
      const finns = _strackor.get(k)
      if (finns) return finns
      if (tidSlut || Date.now() > slut) { tidSlut = true; return INGEN }
      const s = sok(fran, till, slut)
      if (s.tidSlut) { tidSlut = true; return INGEN }
      const p = s.path
      // Regel 2: samma ändar som den vanliga sträckan.
      const svar: Sjovag = p && p.length > 1 && sammaPunkt(p[0], fran) && sammaPunkt(p[p.length - 1], till)
        ? { path: p, quality: 'grid' }
        : INGEN
      if (_strackor.size > 2000) _strackor.clear()
      _strackor.set(k, svar)
      return svar
    },
    // En behållen sträcka är kontrollerad mot land med rastret öppet. Med
    // broarna stängda räknas rutorna intill en bro som land, och en sträcka
    // som går förbi ett brofäste skulle fällas fast den inte går under bron.
    p => !behallna.has(p) && !validatePathLand(p).ok,
  ))
  slappSokminne(MINNE_RUTOR)
  if (tidSlut) return { utfall: 'tid' }
  if (!r.ok) return { utfall: 'ingen' }
  // Regel 3: samma stopp som på den vanliga vägen.
  if (r.hoppade.length !== val.hoppade.length || r.hoppade.some((x, i) => x !== val.hoppade[i])) return { utfall: 'ingen' }
  // Regel 4: oberoende av sökningen.
  if (forLagaPaVagen(r.path, batHojdM).length > 0) return { utfall: 'ingen' }
  return { utfall: 'vag', path: r.path, quality: r.quality }
}

/** Båtens höjd över vattnet i meter ur ett anrop. Annat än ett tal mellan 0,3 och 40 räknas som inte angivet. */
export function tolkaBatHojd(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0.3 && v <= 40 ? v : null
}

/**
 * Det svaret säger om båtens höjd: null när höjden inte ändrade något,
 * annars vilka broar som undveks och hur lång den vanliga vägen är, att ingen
 * väg hittades som båten går under, eller att räkningen inte hann klart.
 */
export type HojdSvar =
  | null
  | { batHojdM: number; ingenVag: true }
  | { batHojdM: number; ejRaknad: true }
  /** okandaBroar: så många broar och luftledningar på den omlagda vägen har okänd höjd (okandaPaVagen). */
  | { batHojdM: number; undvikna: Array<{ namn: string; segelfriHojdM: number | null }>; vanligKm: number; okandaBroar: number }

/** Nyckeln för en sträcka i en sträckbok (se strackbok). */
const paret = (a: Punkt, b: Punkt): string => `${a[0]},${a[1]},${b[0]},${b[1]}`

/**
 * Lägger en bok om en sträckräknare: boken minns varje sträcka som räknas, så
 * att vagEfterHojd kan slå upp den vanliga vägens sträckor efteråt.
 */
export function strackbok(berakna: (a: Punkt, b: Punkt) => Sjovag): { berakna: (a: Punkt, b: Punkt) => Sjovag; oppen: (a: Punkt, b: Punkt) => Sjovag | undefined } {
  const bok = new Map<string, Sjovag>()
  return {
    berakna: (a, b) => { const s = berakna(a, b); bok.set(paret(a, b), s); return s },
    oppen: (a, b) => bok.get(paret(a, b)),
  }
}

/**
 * Vägen som ska visas för en båt med höjden batHojdM, given den vanliga vägen
 * genom samma punkter. Går den vanliga vägen under en fast bro som är för låg
 * räknas vägen om. Hittas ingen sådan väg är svaret den vanliga vägen och
 * ingenVag: sidan varnar då för bron. Hann räkningen inte klart är svaret den
 * vanliga vägen och ejRaknad: sidan säger det rakt ut.
 */
export function vagEfterHojd(
  punkter: Punkt[],
  vanlig: { path: Punkt[]; quality: ViaKvalitet; hoppade: number[] },
  batHojdM: number,
  val: Pick<Hojdval, 'oppen' | 'slutMs' | 'sok'>,
): { path: Punkt[]; quality: ViaKvalitet; lagdOm: boolean; hojd: HojdSvar } {
  const som = { path: vanlig.path, quality: vanlig.quality, lagdOm: false }
  const laga = forLagaPaVagen(vanlig.path, batHojdM)
  if (laga.length === 0) return { ...som, hojd: null }
  const om = vagForHojd(punkter, batHojdM, { ...val, hoppade: vanlig.hoppade })
  if (om.utfall === 'tid') return { ...som, hojd: { batHojdM, ejRaknad: true } }
  if (om.utfall === 'ingen') return { ...som, hojd: { batHojdM, ingenVag: true } }
  let km = 0
  for (let i = 1; i < vanlig.path.length; i++) km += haversineKm(vanlig.path[i - 1]!, vanlig.path[i]!)
  return {
    path: om.path, quality: om.quality, lagdOm: true,
    hojd: { batHojdM, undvikna: laga.map(b => ({ namn: b.namn, segelfriHojdM: b.segelfriHojdM })), vanligKm: km, okandaBroar: okandaPaVagen(om.path) },
  }
}
