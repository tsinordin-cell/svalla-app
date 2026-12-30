/**
 * Turförslagets linje för just din båt (2026-12-30).
 *
 * VARFÖR: en tur som passar både segelbåt och motorbåt har inte samma väg för
 * båda när det ligger en låg bro på den vanliga vägen. Förut ritade tursidan en
 * enda linje. Nu räknar servern turens vanliga väg och vägarna runt de fasta
 * broarna (src/lib/turLinje.ts), och tursidan väljer här, i webbläsaren,
 * vilken som gäller för båtens höjd. Samma regler och samma ord som
 * ruttplaneraren (batHojd.ts och passageText.ts).
 *
 * Egen modul utan data, så att tursidan kan använda den i webbläsaren.
 */
import type { BoatProfile } from './routeTime'
import type { PassageForKlient } from './farbaraPassager'
import { HOJDMARGINAL_M, forLagaBroar, valjVag } from './batHojd'
import { hojdBesked, type Hojdbesked } from './passageText'

type Punkt = [number, number]

/** En väg med det tursidan visar om den: längden och broarna och sunden på vägen. */
export type TurVag = { path: Punkt[]; km: number; passager: PassageForKlient[] }

/**
 * Vägen för båtar som inte går under en fast bro med höjden `over`. `path` är
 * null när ingen sådan väg finns. Stegen ligger i stigande ordning, så som
 * valjVag i batHojd.ts vill ha dem.
 */
export type TurSteg = { over: number; path: Punkt[] | null; km: number | null; passager: PassageForKlient[] }

export type TurLinjer = { vanlig: TurVag; steg: TurSteg[] }

/** Turens färdsätt så som de står i tabellen tours, och båttypen vi räknar med för vart och ett. */
const BATTYP: Record<string, BoatProfile> = { segelbåt: 'segel', motorbåt: 'motor', rib: 'motor', kajak: 'kajak' }

export type TurBat = { profil: BoatProfile; namn: string }

/**
 * Båttyperna en tur går att välja mellan, med turens egna ord som namn
 * ("Motorbåt, RIB"). Ett färdsätt vi inte har någon höjd för (SUP) ger ingen
 * båttyp.
 */
export function turensBatar(transport: string[]): TurBat[] {
  const namn = new Map<BoatProfile, string[]>()
  for (const t of transport) {
    const p = BATTYP[t.trim().toLowerCase()]
    if (p) namn.set(p, [...(namn.get(p) ?? []), t.trim()])
  }
  return (['segel', 'motor', 'kajak'] as BoatProfile[]).flatMap(profil => {
    const n = namn.get(profil)
    return n ? [{ profil, namn: n.map((x, i) => (i === 0 ? x.charAt(0).toUpperCase() + x.slice(1) : x)).join(', ') }] : []
  })
}

export type TurForBat = {
  /** Vägen som ritas. */
  path: Punkt[]
  km: number
  /** Broarna och sunden på vägen som ritas. */
  passager: PassageForKlient[]
  /** Raderna i passager med en fast bro som båten inte går under. */
  forLaga: PassageForKlient[]
  /** Beskedet om båtens höjd, eller null när höjden inte ändrar något. */
  besked: Hojdbesked | null
}

/**
 * Båten tursidan räknar för: den sparade båttypen om turen har den, annars
 * turens första (segelbåten när turen har den). En tur vars färdsätt vi inte
 * har någon höjd för räknas som för en segelbåt. Höjden är den sparade för
 * just den båttypen.
 */
export function valdBat(batar: TurBat[], sparad: BoatProfile, hojd: Record<BoatProfile, number>): { profil: BoatProfile; batHojdM: number } {
  const profil = batar.find(b => b.profil === sparad)?.profil ?? batar[0]?.profil ?? 'segel'
  return { profil, batHojdM: hojd[profil] }
}

/** Vägen och beskedet för en båt med höjden batHojdM. */
export function turForBat(linjer: TurLinjer, batHojdM: number): TurForBat {
  const { visas, ingenVag } = valjVag(linjer.steg, batHojdM)
  const vag = visas ? { path: visas.path!, km: visas.km!, passager: visas.passager } : linjer.vanlig
  const forLaga = forLagaBroar(vag.passager, batHojdM)
  return {
    ...vag,
    forLaga,
    besked: hojdBesked({
      batHojdM, marginalM: HOJDMARGINAL_M, forLaga,
      undvikna: visas ? forLagaBroar(linjer.vanlig.passager, batHojdM) : [],
      ingenVag,
      // Skillnaden mellan sträckorna så som tursidan visar dem, i hela
      // kilometer: 59,4 mot 59,6 km står som 59 och 60 km, och då är vägen
      // 1 km längre, inte "ungefär lika lång".
      kmLangre: visas ? Math.round(vag.km) - Math.round(linjer.vanlig.km) : null,
      // En bro i kartan som saknas i registret står som en rad med läget och utan höjd.
      okandaBroar: visas ? vag.passager.filter(p => p.bro && p.broMedOkandHojd).length : 0,
    }),
  }
}
