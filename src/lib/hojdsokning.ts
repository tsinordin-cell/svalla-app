/**
 * Väg för en båts höjd, räknad vid anropet (2026-12-30).
 *
 * De färdigräknade rutterna har sina vägar för höga båtar i
 * src/lib/data/hojdvarianter.json (se hojdvarianter.ts). En väg med egna
 * stopp, eller mellan två punkter som inte är ett färdigräknat hamnpar, finns
 * inte där. Den räknas här, med de fasta broar båten inte går under stängda
 * medan sökningen pågår (medStangt i landMask.ts). Det är samma stängning som
 * scripts/bygg-hojdvarianter.ts räknar filens vägar med.
 *
 * Varje svar kontrolleras oberoende av sökningen: vägen får inte gå under
 * någon fast bro som är för låg för båten. Gör den det, eller hittas ingen
 * väg, är svaret null och ruttsidan varnar för bron i stället.
 *
 * Bara för servern: modulen laddar rastret.
 */
import { arFastBro, brodelar, broarLangsRutt, BROAR, type Bro } from './broar'
import { gaarUnder } from './batHojd'
import { medStangt, validatePathLand } from './landMask'
import { findSeaPathWithQuality } from './seaPathfinder'
import { beraknaViaRutt, haversineKm, type Punkt, type Sjovag } from './viaRutt'

/**
 * Är bron stängd för en båt med höjden? En fast bro med läst höjd som båten
 * inte går under med marginalen kvar. En bro som öppnas stängs aldrig, och
 * inte heller en bro vars höjd vi inte känner: den har sin egen varning på
 * raden (samma regel som forLagaBroar i batHojd.ts).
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
 * Vilka broar som är stängda för höjden, som en kort nyckel: två höjder som
 * stänger samma broar ger samma vägar. Tom sträng när ingen bro är stängd.
 */
export function stangningsNyckel(batHojdM: number): string {
  return BROAR.filter(b => stangdFor(b, batHojdM)).map(b => b.namn).sort().join('|')
}

/** Sökrutans marginal i rutor (25 m) när den vanliga sökningen inte hittar någon väg: 30 km, sedan 60 km. */
const STORRE_RUTOR = [1200, 2400]

/**
 * Vägen mellan två punkter med produktionens sökning, utan de färdigräknade
 * rutterna, och i större ruta när den vanliga är tom. Anropas inne i medStangt.
 *
 * Sökningens vanliga ruta växer med avståndet mellan punkterna. Två punkter
 * nära varandra på var sin sida om en stängd bro får då en ruta som vägen
 * runt inte ryms i. MÄTT 2026-12-30 av en oberoende granskning: Grisslehamn
 * till Grisslehamn västra (840 m isär) fick ingen väg med Singöbron stängd,
 * fast vägen runt Singö är 33,6 km. Först när den största rutan också är tom
 * är svaret att ingen väg finns.
 */
export function sokIStorreRuta(from: Punkt, to: Punkt): { path: Punkt[] | null; quality: string } {
  let svar = findSeaPathWithQuality(from[0], from[1], to[0], to[1], { utanFardiga: true })
  // Avståndet i rutor, så som sökningen själv räknar sin ruta (marginal = rutor / avstånd).
  const rutor = Math.max(1, Math.abs(from[0] - to[0]) * 111_320 / 25, Math.abs(from[1] - to[1]) * 111_320 * Math.cos((from[0] * Math.PI) / 180) / 25)
  for (const storre of STORRE_RUTOR) {
    if (svar.path) break
    svar = findSeaPathWithQuality(from[0], from[1], to[0], to[1], { utanFardiga: true, marginal: storre / rutor })
  }
  return svar
}

const _punkter = new Map<string, Punkt[]>()
const _strackor = new Map<string, Sjovag>()

/**
 * Vägen genom punkterna (start, stopp i turordning, mål) för en båt med
 * höjden, eller null om ingen väg hittas som båten går under.
 *
 * Varje sträcka räknas med produktionens sökning på rastret. Reservvägarna
 * över sjökortets ledgraf känner inte till de stängda broarna och används
 * därför inte här: en sträcka som inte går att lägga på rastret har ingen väg.
 */
export function vagForHojd(punkter: Punkt[], batHojdM: number): { path: Punkt[]; hoppade: number[] } | null {
  const nyckel = stangningsNyckel(batHojdM)
  if (nyckel === '') return null
  let stangda = _punkter.get(nyckel)
  if (!stangda) { stangda = stangdaPunkter(b => stangdFor(b, batHojdM)); _punkter.set(nyckel, stangda) }
  const r = medStangt(stangda, () => beraknaViaRutt(
    punkter,
    (a, b) => {
      const k = `${nyckel}#${a[0]},${a[1]},${b[0]},${b[1]}`
      const finns = _strackor.get(k)
      if (finns) return finns
      const s = sokIStorreRuta(a, b)
      const svar: Sjovag = s.path && s.quality === 'grid' ? { path: s.path, quality: 'grid' } : { path: null, quality: 'unavailable' }
      if (_strackor.size > 2000) _strackor.clear()
      _strackor.set(k, svar)
      return svar
    },
    p => !validatePathLand(p).ok,
  ))
  if (!r.ok) return null
  // Oberoende av sökningen: ingen för låg fast bro på vägen.
  if (forLagaPaVagen(r.path, batHojdM).length > 0) return null
  return { path: r.path, hoppade: r.hoppade }
}

/** Båtens höjd över vattnet i meter ur ett anrop. Annat än ett tal mellan 0,3 och 40 räknas som inte angivet. */
export function tolkaBatHojd(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0.3 && v <= 40 ? v : null
}

/**
 * Det svaret säger om båtens höjd: null när höjden inte ändrade något,
 * annars vilka broar som undveks och hur lång den vanliga vägen är, eller att
 * ingen väg hittades som båten går under.
 */
export type HojdSvar =
  | null
  | { batHojdM: number; ingenVag: true }
  | { batHojdM: number; undvikna: Array<{ namn: string; segelfriHojdM: number | null }>; vanligKm: number }

/**
 * Vägen som ska visas för en båt med höjden batHojdM, given den vanliga vägen
 * genom samma punkter. Går den vanliga vägen under en fast bro som är för låg
 * räknas vägen om med de broarna stängda. Hittas ingen sådan väg är svaret
 * den vanliga vägen och ingenVag: sidan varnar då för bron.
 */
export function vagEfterHojd(punkter: Punkt[], vanlig: Punkt[], batHojdM: number): { path: Punkt[]; lagdOm: boolean; hojd: HojdSvar } {
  const laga = forLagaPaVagen(vanlig, batHojdM)
  if (laga.length === 0) return { path: vanlig, lagdOm: false, hojd: null }
  const om = vagForHojd(punkter, batHojdM)
  if (!om) return { path: vanlig, lagdOm: false, hojd: { batHojdM, ingenVag: true } }
  let km = 0
  for (let i = 1; i < vanlig.length; i++) km += haversineKm(vanlig[i - 1]!, vanlig[i]!)
  return {
    path: om.path, lagdOm: true,
    hojd: { batHojdM, undvikna: laga.map(b => ({ namn: b.namn, segelfriHojdM: b.segelfriHojdM })), vanligKm: km },
  }
}
