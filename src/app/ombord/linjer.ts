import { BRYGGOR, KLIPP, LANGD_KM, LJUDFILER, PLAN, RUTT, TIDER } from './data'
import { inspelade, type Linje, type Ljudfil } from './linjetyp'
import { SANDHAMN } from './linje16'
import { VRANGO } from './linje281'

export const VAXHOLM: Linje = {
  id: 'vaxholm', start: 'Strömkajen', mal: 'Vaxholm', hemOrt: 'Stockholm',
  klipp: KLIPP, rutt: RUTT, langdKm: LANGD_KM, lat0: 59.36, bryggor: BRYGGOR,
  turer: ['55', '80'], tider: { ut: TIDER, hem: TIDER }, plan: PLAN, ljud: LJUDFILER,
  sprak: inspelade('vaxholm', KLIPP, LJUDFILER), barn: inspelade('vaxholm', KLIPP, LJUDFILER, 'barn-'),
  ansikten: ['kastell', 'fjader', 'hoggarn', 'tynningo', 'vaxholm'],
  svar: { id: 'svar', fran: 0, till: -1 },
  // Oxdjupet, sundet mellan Rindö och Värmdö. Plats: OpenStreetMap, mitt i sundet vid Fredriksborgs fästning (läst 2026-12-30).
  sankt: { lat: 59.4012, lng: 18.4384, vuxna: [1, 3, 6], barn: [2, 2, 4] },
  // Läst 2026-12-30: "Waxholmsbolaget byter tidtabell fyra gånger om året".
  tidtabell: { bolag: 'Waxholmsbolaget', url: 'https://waxholmsbolaget.se/reseplanering/tidtabeller' },
  vidare: [['vaxholm', 'Vaxholm', 'vaxholm'], ['grinda', 'Grinda', 'grinda'], ['fjaderholmarna', 'Fjäderholmarna', 'fjader']],
}

export const LINJER: Linje[] = [VAXHOLM, SANDHAMN, VRANGO]
export const linjeMed = (id: string | null): Linje => LINJER.find(l => l.id === id) ?? VAXHOLM

/** Alla inspelningar, för spelaren i rost.ts. */
export const LJUD: Record<string, Ljudfil> = Object.assign({}, ...LINJER.map(l => l.ljud))
