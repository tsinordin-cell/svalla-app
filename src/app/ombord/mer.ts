import type { Klipp, Ord, Riktning, Sprak } from './data'
import { FLER, FLER_SPRAK, KLOCKAN, SNACK, SNACK_SPRAK, type Los } from './merljud'
import type { Linje } from './linjetyp'
import { ljudnyckel } from './linjetyp'

/**
 * Historierna utan plats på de längre turerna, och mellansnacket (2026-12-31). Ingen säger vänster eller höger.
 *
 * KÄLLA sopbåten: Österåkers kommunala bolag 2024 ("Totalt hämtas restavfallet från 139 öar").
 * KÄLLA isen: Transdev 2018 ("klarar av att gå i is som är 25cm tjock").
 * KÄLLA spriten: Stadsmuseet i Stockholm, foto F 82148 ("mer än 20000 liter sprit", mars 1930).
 * KÄLLA Tranströmer: nobelprize.org.
 * KÄLLA Melkorka: Laxdalingarnas saga, kapitel 12 och 13.
 * KÄLLA kungarna, lotsarna och husen: Brännö värdshus. Mötet 1038: snl.no, Hardeknud ("forliksmøte på Brennøyene"). Åldrarna är strukna, de stämde inte med snl.no.
 * KÄLLA teet: Göteborgs hamn (132 expeditioner).
 * KÄLLA sälen: Länsstyrelsen Västra Götaland.
 * Bremer: tidningsuppgifter, därför "berättas det".
 */
const NAMN: Record<string, Ord> = {
  sopbaten: { sv: 'Sopbåten', en: 'The rubbish boat', de: 'Das Müllboot' },
  isen: { sv: 'Isen', en: 'The ice', de: 'Das Eis' },
  spriten: { sv: 'Smuggelspriten', en: 'The smuggled spirits', de: 'Der Schmuggelschnaps' },
  transtromer: { sv: 'Pojken på Runmarö', en: 'The boy on Runmarö', de: 'Der Junge auf Runmarö' },
  melkorka: { sv: 'Melkorka', en: 'Melkorka', de: 'Melkorka' },
  kungarna: { sv: 'De två kungarna', en: 'The two kings', de: 'Die zwei Könige' },
  lotsracet: { sv: 'Lotsarnas kapplöpning', en: "The pilots' race", de: 'Das Rennen der Lotsen' },
  bremer: { sv: 'Smugglarkungen', en: 'The king of the smugglers', de: 'Der Schmugglerkönig' },
  teet: { sv: 'Teet från Kina', en: 'Tea from China', de: 'Tee aus China' },
  huset: { sv: 'Husen som åkte båt', en: 'The houses that went by boat', de: 'Die Häuser, die Boot fuhren' },
  salen: { sv: 'Sälarna', en: 'The seals', de: 'Die Robben' },
}
const SMAPRAT: Ord = { sv: 'Thorkel småpratar', en: 'Thorkel is chatting', de: 'Thorkel plaudert' }

type Alla = Record<Sprak, Los>
/** Alla klipp i `sv` finns också på engelska och tyska. Testet i linjer.test.ts vaktar det. */
const paAlla = (sv: Record<string, Los>, andra: Record<'en' | 'de', Record<string, Los>>, id: string): Alla => ({ sv: sv[id]!, en: andra.en[id]!, de: andra.de[id]! })
const los = (id: string, namn: Ord, x: Alla, mer: Partial<Klipp> = {}): Klipp => ({ id, namn, sv: x.sv.text, en: x.en.text, de: x.de.text, ...mer })
/** Säger att skeppsklockan ringer när han är tillbaka. Sägs en gång per tur. */
const KLOCKKLIPP: Klipp = { id: 'snack-klocka', namn: SMAPRAT, sv: KLOCKAN.sv.text, en: KLOCKAN.en.text, de: KLOCKAN.de.text }
const HALL: Riktning[] = ['ut', 'hem']

const SNACKKLIPP = Object.entries(SNACK).map(([id, x]) => los(`snack-${id}`, SMAPRAT, paAlla(SNACK, SNACK_SPRAK, id), { kvar: x.kvar }))

/**
 * Lägger till historierna och mellansnacket på en linje. `lanade` är historier från en annan linje som
 * inte har någon plats. De följer med på alla språk där de är inspelade.
 * `utanSnack` är mellansnack som inte passar berättelsen.
 */
export function medMer(l: Linje, egna: Array<[id: string, nara?: string]>, lanade?: { fran: Linje; id: string[] }, utanSnack: string[] = []): Linje {
  const ljud = { ...l.ljud }, mer: Klipp[] = []
  for (const [id, nara] of egna) {
    const x = paAlla(FLER, FLER_SPRAK, id)
    mer.push(los(id, NAMN[id]!, x, { nara }))
    for (const s of l.sprak) for (const r of HALL) ljud[ljudnyckel(l, s, id, r)] = x[s]
  }
  for (const id of lanade?.id ?? []) {
    mer.push(lanade!.fran.klipp.find(k => k.id === id)!)
    for (const s of lanade!.fran.sprak) for (const r of HALL) ljud[ljudnyckel(l, s, id, r)] = lanade!.fran.ljud[ljudnyckel(lanade!.fran, s, id, r)]!
  }
  for (const id of Object.keys(SNACK)) if (!utanSnack.includes(id)) {
    const x = paAlla(SNACK, SNACK_SPRAK, id)
    for (const s of l.sprak) for (const r of HALL) ljud[ljudnyckel(l, s, `snack-${id}`, r)] = x[s]
  }
  for (const s of l.sprak) for (const r of HALL) ljud[ljudnyckel(l, s, KLOCKKLIPP.id, r)] = KLOCKAN[s]
  return { ...l, ljud, mer, snack: [...SNACKKLIPP.filter(k => !utanSnack.includes(k.id.slice(6))), KLOCKKLIPP] }
}
