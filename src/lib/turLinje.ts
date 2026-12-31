/**
 * Sjövägen för ett turförslag (/rutter/[id]), räknad av samma ruttmotor som
 * Planera (2026-12-26, Tom: ingen rutt får gå över land).
 *
 * Regeln: turens karta och delningsbild ritar bara en linje som ruttmotorn har
 * räknat fram och landkontrollen har godkänt. Finns ingen sådan linje ritas
 * ingen alls, bara stoppen. Raka streck mellan stopp ritas aldrig.
 *
 * En tur har en väg per båt (2026-12-30, Tom: "Bör ju kunna föreslå olika
 * rutter beroende på vad man åker"). turLinjer ger turens vanliga väg, den
 * som sökningen föredrar, och vägarna runt de fasta broarna på den, ett steg
 * per bro som är för låg för någon båt. Tursidan väljer mellan dem efter båtens höjd (src/lib/turBat.ts).
 * turLinje är vägen för en segelbåt med förvald höjd (14 m): den går också
 * turens lägre båtar under, och den ritas där ingen kan välja båt, som i
 * delningsbilden.
 *
 * Körs bara på servern: filen drar in landrastret och de färdigräknade rutterna.
 */
import { hamnMedId } from '@/lib/planner-client'
import { findSeaPathWithQuality } from '@/lib/seaPathfinder'
import { validatePathLand } from '@/lib/kuststrackor'
import { beraknaViaRutt, haversineKm, type Punkt } from '@/lib/viaRutt'
import { okandaPaVagen, strackbok, vagEfterHojd, type Hojdval } from '@/lib/hojdsokning'
import { FORVALD_HOJD_M, HOJDSTEG, kravdHojdM, valjVag } from '@/lib/batHojd'
import { arFastBro, broarLangsRutt } from '@/lib/broar'
import { passagerLangsRutt, tillKlient } from '@/lib/farbaraPassager'
import type { TurLinjer, TurSteg, TurVag } from '@/lib/turBat'
import { byggSteg } from '@/lib/turSteg'
import { TUR_HAMNAR, type TurAnde } from '@/lib/turVisning'

const minne = new Map<string, TurLinjer | null>()

/** Lägets koordinat: hamnens ur ruttplaneraren, eller det egna läget. null för en hamn som inte finns. */
function lage(ande: TurAnde): Punkt | null {
  if (typeof ande !== 'string') return [ande[0], ande[1]]
  const hamn = hamnMedId(ande)
  return hamn ? [hamn.lat, hamn.lng] : null
}

/** Bara en väg som i sin helhet ligger i vatten och inom landrastrets täckning räknas som kontrollerad. */
function godkand(vag: Punkt[]): boolean {
  const kontroll = validatePathLand(vag)
  return kontroll.ok && kontroll.coverage === 'full'
}

function somVag(path: Punkt[]): TurVag {
  let km = 0
  for (let i = 1; i < path.length; i++) km += haversineKm(path[i - 1]!, path[i]!)
  return { path, km: Math.round(km * 10) / 10, passager: passagerLangsRutt(path).map(tillKlient) }
}

/** En bro som den högsta valbara båten går under behöver aldrig ett steg. */
const TAK_M = kravdHojdM(Math.max(...Object.values(HOJDSTEG).map(s => s.max)))

/** Höjderna på de fasta broar en väg går under och som stoppar någon båt. En bro som öppnas stoppar ingen. */
function fastaBroar(vag: Punkt[]): number[] {
  return broarLangsRutt(vag).flatMap(t =>
    t.bro && arFastBro(t.bro) && t.bro.segelfriHojdM != null && t.bro.segelfriHojdM < TAK_M ? [t.bro.segelfriHojdM] : [])
}

/**
 * Vägarna genom punkterna (start, lägen i ordning, mål): den vanliga och en
 * per fast bro som stoppar någon båt. null när ingen kontrollerad linje finns.
 * sok byter ut sökningen runt en bro, för testerna.
 */
export function raknaLinjer(punkter: Punkt[], sok?: Hojdval['sok']): TurLinjer | null {
  const bok = strackbok((a, b) => findSeaPathWithQuality(a[0], a[1], b[0], b[1]))
  const r = beraknaViaRutt(punkter, bok.berakna, vag => !validatePathLand(vag).ok)
  // Ett läge som inte gick att nå, eller som hoppades över, betyder att linjen
  // inte är turen. Kvaliteten waypoint är en grov väg längs huvudleder som
  // Planera ritar streckad med varning: den duger inte som turens linje.
  if (!r.ok || r.hoppade.length > 0 || r.quality === 'waypoint') return null
  // Hela den skarvade vägen kontrolleras en gång till.
  if (!godkand(r.path)) return null

  // Stegen byggs i turSteg.ts. Vägen för en båt räknas med samma regler som
  // ruttplaneraren lägger om en väg med (src/lib/hojdsokning.ts). Finns ingen
  // väg runt bron, eller blev räkningen inte klar, står steget kvar utan väg,
  // och tursidan säger att båten inte går under bron.
  // MÄTT 2026-12-30: turen till Sandhamn har ett steg, bron mellan Rindö och
  // Skarpö (3,5 m). Runt den, norr om Skarpö, är vägen 59,8 km mot 59,2 km
  // och går inte under någon bro.
  const steg: TurSteg[] = byggSteg(r.path, fastaBroar, batHojdM => {
    const svar = vagEfterHojd(punkter, r, batHojdM, { oppen: bok.oppen, sok })
    // vagEfterHojd kontrollerar varje sträcka mot land. godkand kontrollerar
    // dessutom hela den skarvade vägen, med samma krav som på den vanliga.
    return svar.lagdOm && godkand(svar.path) ? svar.path : null
  }).map(s => (s.vag ? { over: s.over, ...somVag(s.vag) } : { over: s.over, path: null, km: null, passager: [] }))
  return { vanlig: somVag(r.path), steg }
}

/**
 * Räknar turens vägar utan minnet. sok byter ut sökningen runt en bro, för
 * testerna (turLinjeUtanVag.test.ts). Sidorna använder turLinjer och turLinje.
 */
export function raknaTurLinjer(slug: string, sok?: Hojdval['sok']): TurLinjer | null {
  const lagen = (TUR_HAMNAR[slug] ?? []).map(lage)
  if (lagen.length < 2 || lagen.some(p => !p)) return null
  return raknaLinjer(lagen as Punkt[], sok)
}

/** Turens vägar: den vanliga och en per fast bro som är för låg för någon båt. null när ingen kontrollerad linje finns. */
export function turLinjer(slug: string): TurLinjer | null {
  if (!minne.has(slug)) minne.set(slug, raknaTurLinjer(slug))
  return minne.get(slug) ?? null
}

/**
 * Vägen för en segelbåt med förvald höjd (14 m), eller null när den inte
 * finns: ingen väg runt en för låg bro, eller en väg under en bro som saknas
 * i broregistret. Den ritas där ingen kan välja båt och inga broar visas, så
 * den ska gå att följa som den är ritad.
 */
export function segelLinje(linjer: TurLinjer | null): Punkt[] | null {
  if (!linjer) return null
  const { visas, ingenVag } = valjVag(linjer.steg, FORVALD_HOJD_M.segel)
  if (ingenVag) return null
  const path = visas?.path ?? linjer.vanlig.path
  return okandaPaVagen(path) > 0 ? null : path
}

/**
 * Turens sjöväg för delningsbilden och platserna längs turen, som [lat, lng]:
 * segelbåtens väg, eller null när ingen kontrollerad linje finns. Testerna
 * kräver att varje tur har sin provade linje, så bygget faller om den saknas.
 */
export function turLinje(slug: string): Punkt[] | null {
  return segelLinje(turLinjer(slug))
}
