import type { Sprak } from './data'
import type { LinjeId } from './linjetyp'

/** Fyra val före gåtans svar. Rätt svar är det Thorkel själv säger på turen. De andra är påhittade. */
type Fraga = { fraga: string; val: [string, string, string, string] }
const OAR: Fraga['val'] = ['Asperö', 'Köpstadsö', 'Styrsö', 'Donsö']
export const FRAGOR: Record<LinjeId, { ratt: number; sv: Fraga } & Partial<Record<Sprak, Fraga>>> = {
  vaxholm: {
    ratt: 1,
    sv: { fraga: 'Hur låste man Stockholm?', val: ['Med en jättelik port', 'Man fyllde vattnet med sten och skepp', 'Man släckte alla fyrar', 'Man flyttade staden varje vinter'] },
    en: { fraga: 'How did they lock Stockholm?', val: ['With a giant gate', 'They filled the water with stone and ships', 'They put out all the lighthouses', 'They moved the city every winter'] },
    de: { fraga: 'Wie hat man Stockholm abgeschlossen?', val: ['Mit einem riesigen Tor', 'Man füllte das Wasser mit Steinen und Schiffen', 'Man löschte alle Leuchttürme', 'Man zog jeden Winter mit der Stadt um'] },
  },
  sandhamn: {
    ratt: 1,
    sv: { fraga: 'Hur hittade man in i mörkret?', val: ['Man följde måsarna', 'Ett ljus i ett fönster', 'Lotsen sjöng', 'Man väntade till våren'] },
    en: { fraga: 'How did they find their way in the dark?', val: ['They followed the gulls', 'A light in a window', 'The harbour pilot sang', 'They waited until spring'] },
    de: { fraga: 'Wie fand man im Dunkeln hinein?', val: ['Man folgte den Möwen', 'Ein Licht in einem Fenster', 'Der Lotse sang', 'Man wartete bis zum Frühling'] },
  },
  vrango: {
    ratt: 3,
    sv: { fraga: 'Vilken ö kan få hela Sverige att stanna?', val: OAR },
    en: { fraga: 'Which island could make Sweden stop?', val: OAR },
    de: { fraga: 'Welche Insel könnte ganz Schweden stilllegen?', val: OAR },
  },
  resan1719: {
    ratt: 1,
    sv: { fraga: 'Var är den svenska flottan?', val: ['Den har rymt', 'Den ligger vid Vaxholm', 'Den har rott till Åland', 'Den är såld'] },
  },
}

/** Frågan på rätt språk. Finns den inte där är turen bara på svenska. */
export const fragaFor = (id: LinjeId, sprak: Sprak): Fraga => FRAGOR[id][sprak] ?? FRAGOR[id].sv

/** Så här många minuter före svaret kommer frågan. */
export const FRAGA_FORE = 5
