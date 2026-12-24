/**
 * Bygger listan över hamnar, öar och orter som går att välja som hemmahamn i guiden.
 * Bara för servern: ö-datan är stor. Söklogiken ligger i hamnval.ts.
 *
 * Inget namn är skrivet för hand här. Allt kommer från det Svalla redan har:
 *  1. platsdatabasen (restaurants): gästhamnar, marinor och båtklubbar, även
 *     medlemshamnar, och öarna och orterna som platserna ligger på
 *  2. ö-sidorna (island-data): öar och orter, och deras hamnar där databasen saknar en
 *  3. planerarens avgångshamnar (Stockholm, Mälaren, Roslagen)
 *  4. kommunnamnen, för städer utan egen sida: Karlskrona, Kalmar, Luleå
 *     KÄLLA: SCB, "Kommuner i kodnummerordning 2026" (vaderOrtnamn.ts)
 */
import { ALL_ISLANDS } from '@/app/o/island-data'
import { DEPARTURES } from '@/lib/planner'
import { KOMMUNLISTA } from '@/lib/vaderOrtnamn'
import { regionEtikett } from '@/lib/regionEtikett'
import { vik, type HamnPost } from '@/lib/hamnval'

export type HamnRad = {
  name: string | null
  type: string | null
  island: string | null
  archipelago_region: string | null
}

/**
 * Länen i samma ordning som kommunkoderna, med länets första kommun. Listan från SCB är
 * sorterad på kommunkod, så länet följer av ordningen.
 */
const LAN: readonly (readonly [string, string])[] = [
  ['Upplands Väsby', 'Stockholms län'], ['Håbo', 'Uppsala län'], ['Vingåker', 'Södermanlands län'],
  ['Ödeshög', 'Östergötlands län'], ['Aneby', 'Jönköpings län'], ['Uppvidinge', 'Kronobergs län'],
  ['Högsby', 'Kalmar län'], ['Gotland', 'Gotlands län'], ['Olofström', 'Blekinge län'],
  ['Svalöv', 'Skåne län'], ['Hylte', 'Hallands län'], ['Härryda', 'Västra Götalands län'],
  ['Kil', 'Värmlands län'], ['Lekeberg', 'Örebro län'], ['Skinnskatteberg', 'Västmanlands län'],
  ['Vansbro', 'Dalarnas län'], ['Ockelbo', 'Gävleborgs län'], ['Ånge', 'Västernorrlands län'],
  ['Ragunda', 'Jämtlands län'], ['Nordmaling', 'Västerbottens län'], ['Arvidsjaur', 'Norrbottens län'],
]

export function lanForKommun(): Map<string, string> {
  const start = new Map(LAN)
  const ut = new Map<string, string>()
  let lan = ''
  for (const k of KOMMUNLISTA) {
    lan = start.get(k) ?? lan
    ut.set(k, lan)
  }
  return ut
}

/** Ankringsvikar, campingar och boenden är ingen hemmahamn. */
const INTE_HEMMAHAMN = /naturhamn|naturreservat|ankring|klippf|bensin|uthamn|ställplats|bed & breakfast|^\S+ camping$|^fladen mellan|^maren vid|^långviksskär,|^(gummaskär|idskär|hallskär)$/i

/** "Flottvik (Märsta)" → namn och ort var för sig. */
function delaParentes(namn: string): [string, string | undefined] {
  const m = namn.match(/^(.+?)\s*\(([^)]+)\)$/)
  return m ? [m[1]!, m[2]!] : [namn, undefined]
}

export function byggHamnval(rader: readonly HamnRad[]): HamnPost[] {
  const ut: HamnPost[] = []
  const sedda = new Set<string>()
  const lagg = (p: HamnPost) => {
    // Samma namn på samma ort är samma hamn. Samma namn på olika orter får båda stå kvar.
    const nyckel = p.t === 'hamn' ? `${vik(p.n)}|${vik(p.o)}` : `ort|${p.n.toLocaleLowerCase('sv-SE')}`
    if (sedda.has(nyckel)) return
    sedda.add(nyckel)
    ut.push(Object.fromEntries(Object.entries(p).filter(([, v]) => v)) as HamnPost)
  }

  // Öar och orter med egen sida först, de har den bästa etiketten.
  // "Agön och Kråkön" är en sida om två öar: de listas var för sig. En nationalpark är ingen hemmahamn.
  for (const o of ALL_ISLANDS) {
    if (o.slag === 'nationalpark' || /nationalpark/.test(o.name)) continue
    for (const n of o.name.split(/, | och /)) lagg({ n, t: 'ort', u: o.regionLabel })
  }

  // Öar och orter som platser i databasen ligger på. "Badholmen, Fjällbacka" är ett läge, ingen ort.
  for (const r of rader) {
    const o = r.island?.trim()
    if (!o || /[,(]/.test(o)) continue
    lagg({ n: o, t: 'ort', u: regionEtikett(r.archipelago_region) ?? undefined })
  }

  // Namngivna hamnar ur databasen.
  const harHamn = new Set<string>()
  for (const r of rader) {
    if (r.type !== 'harbor' && r.type !== 'marina') continue
    const namn = r.name?.trim().replace(/ AB$/, '')
    if (!namn || INTE_HEMMAHAMN.test(namn)) continue
    const ort = r.island?.trim() || undefined
    if (ort) harHamn.add(vik(delaParentes(ort)[0]))
    if (ort && vik(ort) === vik(namn)) continue
    lagg({ n: namn, t: 'hamn', u: ort ?? regionEtikett(r.archipelago_region) ?? undefined, o: ort })
  }

  // Ö-sidornas hamnar, bara där databasen inte redan har en hamn på ön (annars står samma hamn två gånger).
  for (const o of ALL_ISLANDS) {
    if (harHamn.has(vik(o.name))) continue
    for (const h of o.harbors ?? []) {
      if (INTE_HEMMAHAMN.test(h.name) || /^\S+ och /.test(h.name)) continue
      const [namn] = delaParentes(h.name)
      lagg({ n: namn.replace(/,.*$/, ''), t: 'hamn', u: o.name, o: o.name })
    }
  }

  // Planerarens avgångshamnar som inte redan finns.
  const namnSedda = new Set(ut.map(p => vik(p.n)))
  for (const d of DEPARTURES) {
    const [namn, ort] = delaParentes(d.name)
    // Trosa och Norrtälje kommer med rätt län bland kommunerna nedan.
    if (namnSedda.has(vik(namn)) || KOMMUNLISTA.includes(namn) || / fyr$/.test(namn)) continue
    lagg({ n: namn, t: 'ort', u: ort ?? (d.region === 'Mälaren' || d.region === 'Lidingö' ? d.region : 'Stockholms skärgård') })
  }

  // Kommunnamnen sist: Vaxholm och Lysekil finns redan som orter.
  const lan = lanForKommun()
  for (const k of KOMMUNLISTA) lagg({ n: k, t: 'kommun', u: lan.get(k) })

  // Visby är en ort men finns bara i hamnens namn på Gotlands sida.
  const visby = ut.find(p => /^Visby /.test(p.n))
  if (visby) lagg({ n: 'Visby', t: 'ort', u: 'Gotland' })

  return ut
}
