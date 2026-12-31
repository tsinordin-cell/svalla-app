import { BRYGGOR, KLIPP, LANGD_KM, LJUDFILER, PLAN, RUTT, TIDER } from './data'
import { inspelade, type Linje, type Ljudfil } from './linjetyp'
import { SANDHAMN } from './linje16'
import { VRANGO } from './linje281'
import { RESAN1719 } from './linje1719'
import { medMer } from './mer'
import { VAXHOLM_BAKAT as BAKAT } from './merljud'

/** På båten hem från Vaxholm ligger kastellet bakom båten, så där har det en egen öppning. */
const PA_BATEN = KLIPP.map(k => k.id !== 'vaxholm' ? k : {
  ...k, utanPek: ['hem' as const],
  svhem: [BAKAT.sv.forst, ...k.svhem!.slice(1)], enhem: [BAKAT.en.forst, ...k.enhem!.slice(1)], dehem: [BAKAT.de.forst, ...k.dehem!.slice(1)],
})
const LJUD_PA_BATEN: Record<string, Ljudfil> = {
  ...LJUDFILER, ...Object.fromEntries(Object.entries(BAKAT).map(([s, { src, tider, sek }]) => [`${s}-vaxholm-hem`, { src, tider, sek }])),
}

export const VAXHOLM: Linje = medMer({
  id: 'vaxholm', start: 'Strömkajen', mal: 'Vaxholm', hemOrt: 'Stockholm',
  klipp: PA_BATEN, rutt: RUTT, langdKm: LANGD_KM, lat0: 59.36, bryggor: BRYGGOR,
  turer: ['55', '80'], tider: { ut: TIDER, hem: TIDER }, plan: PLAN, ljud: LJUD_PA_BATEN,
  sprak: inspelade('vaxholm', KLIPP, LJUDFILER), barn: inspelade('vaxholm', KLIPP, LJUDFILER, 'barn-'),
  ansikten: ['kastell', 'fjader', 'hoggarn', 'tynningo', 'vaxholm'],
  svar: { id: 'svar', fran: 0, till: -1 },
  // Oxdjupet, sundet mellan Rindö och Värmdö. Plats: OpenStreetMap, mitt i sundet vid Fredriksborgs fästning (läst 2026-12-30).
  sankt: { lat: 59.4012, lng: 18.4384, vuxna: [1, 3, 6], barn: [2, 2, 4] },
  // Läst 2026-12-30: "Waxholmsbolaget byter tidtabell fyra gånger om året".
  tidtabell: { bolag: 'Waxholmsbolaget', url: 'https://waxholmsbolaget.se/reseplanering/tidtabeller' },
  vidare: [['vaxholm', 'Vaxholm', 'vaxholm'], ['grinda', 'Grinda', 'grinda'], ['fjaderholmarna', 'Fjäderholmarna', 'fjader']],
}, [])

export const LINJER: Linje[] = [
  VAXHOLM,
  medMer(SANDHAMN, [['transtromer', 'runmaro'], ['sopbaten'], ['isen'], ['spriten']], { fran: VAXHOLM, id: ['oar', 'semafor', 'orn'] }),
  medMer(VRANGO, [['melkorka'], ['kungarna'], ['lotsracet'], ['bremer'], ['teet'], ['huset'], ['salen']]),
]
/** En annan berättelse på en av båtarna. Kaffe och flaggstänger hör inte hemma på flykt från ryssarna. */
export const VARIANTER: Linje[] = [medMer(RESAN1719, [], undefined, ['kaffe', 'hus', 'flaggstang'])]
export const ALLA_TURER: Linje[] = [...LINJER, ...VARIANTER]
export const linjeMed = (id: string | null): Linje => ALLA_TURER.find(l => l.id === id) ?? VAXHOLM

/** Alla inspelningar, för spelaren i rost.ts. */
export const LJUD: Record<string, Ljudfil> = Object.assign({}, ...ALLA_TURER.map(l => l.ljud))
