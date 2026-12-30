/**
 * Sjövägen för ett turförslag (/rutter/[id]), räknad av samma ruttmotor som
 * Planera (2026-12-26, Tom: ingen rutt får gå över land).
 *
 * Regeln: turens karta och delningsbild ritar bara en linje som ruttmotorn har
 * räknat fram och landkontrollen har godkänt, lagd så att en segelbåt går
 * under varje fast bro på vägen. Finns ingen sådan linje ritas
 * ingen alls, bara stoppen. Raka streck mellan stopp ritas aldrig.
 *
 * Körs bara på servern: filen drar in landrastret och de färdigräknade rutterna.
 */
import { hamnMedId } from '@/lib/planner-client'
import { findSeaPathWithQuality } from '@/lib/seaPathfinder'
import { validatePathLand } from '@/lib/landMask'
import { beraknaViaRutt, type Punkt } from '@/lib/viaRutt'
import { okandaPaVagen, strackbok, vagEfterHojd, type Hojdval } from '@/lib/hojdsokning'
import { FORVALD_HOJD_M } from '@/lib/batHojd'
import { TUR_HAMNAR, type TurAnde } from '@/lib/turVisning'

const minne = new Map<string, Punkt[] | null>()

/** Lägets koordinat: hamnens ur ruttplaneraren, eller det egna läget. null för en hamn som inte finns. */
function lage(ande: TurAnde): Punkt | null {
  if (typeof ande !== 'string') return [ande[0], ande[1]]
  const hamn = hamnMedId(ande)
  return hamn ? [hamn.lat, hamn.lng] : null
}

/**
 * Räknar turens linje utan minnet. sok byter ut sökningen runt en bro, för
 * testerna (turLinjeUtanVag.test.ts). Sidorna använder turLinje.
 */
export function raknaTurLinje(slug: string, sok?: Hojdval['sok']): Punkt[] | null {
  const lagen = (TUR_HAMNAR[slug] ?? []).map(lage)
  if (lagen.length < 2 || lagen.some(p => !p)) return null
  const bok = strackbok((a, b) => findSeaPathWithQuality(a[0], a[1], b[0], b[1]))
  const r = beraknaViaRutt(lagen as Punkt[], bok.berakna, vag => !validatePathLand(vag).ok)
  // Ett läge som inte gick att nå, eller som hoppades över, betyder att linjen
  // inte är turen. Kvaliteten waypoint är en grov väg längs huvudleder som
  // Planera ritar streckad med varning: den duger inte som turens linje.
  if (!r.ok || r.hoppade.length > 0 || r.quality === 'waypoint') return null
  // Ett turförslag säger inte vilken båt läsaren har, så linjen läggs för en
  // segelbåt med förvald höjd (14 m): den vägen går också turens lägre båtar
  // under. Går den vanliga vägen under en fast bro som en sådan båt inte går
  // under läggs linjen runt bron, med samma regler som ruttplaneraren
  // (src/lib/hojdsokning.ts).
  // MÄTT 2026-12-30: turen till Sandhamn gick under bron mellan Rindö och
  // Skarpö (3,5 m). Norr om Skarpö är linjen 59,8 km mot 59,2 km och går inte
  // under någon bro alls.
  const svar = vagEfterHojd(lagen as Punkt[], r, FORVALD_HOJD_M.segel, { oppen: bok.oppen, sok })
  // Ingen linje alls när det inte finns någon väg som segelbåten går under,
  // när räkningen inte blev klar, eller när vägen går under en bro som saknas
  // i broregistret: tursidan visar inga broar, så linjen ska gå att följa som
  // den är ritad. Testerna kräver att varje tur har sin provade linje, så
  // bygget faller då tills någon har tagit ställning till bron.
  if (svar.hojd && !('undvikna' in svar.hojd)) return null
  const vag = svar.path
  if (okandaPaVagen(vag) > 0) return null
  // Hela den skarvade vägen kontrolleras en gång till, och bara en väg som i
  // sin helhet ligger inom landrastrets täckning räknas som kontrollerad.
  const kontroll = validatePathLand(vag)
  if (!kontroll.ok || kontroll.coverage !== 'full') return null
  return vag
}

/** Turens sjöväg som [lat, lng], eller null när ingen kontrollerad linje finns. */
export function turLinje(slug: string): Punkt[] | null {
  if (!minne.has(slug)) minne.set(slug, raknaTurLinje(slug))
  return minne.get(slug) ?? null
}
