/**
 * datumbyte — text som byter från framtid till dåtid av sig själv (2026-12-26).
 *
 * Bakgrund: daterade meningar i guiderna ("Parken har öppet 2 till 6 januari")
 * blev fel dagen efter och fick rättas för hand, ofta flera dagar sent.
 * Med fran() står båda formuleringarna i källfilen, och sidan visar dåtidsformen
 * från och med bytesdagen i svensk tid. Guidesidorna är statiska, så ett
 * nattjobb (/api/cron/datumbyte, 23.05 UTC = 00.05 svensk vintertid) bygger om
 * just de guider som har en rad med dagens bytesdag. De står i DATUMBYTEN
 * nedan, och ett test kontrollerar att listan stämmer med källfilerna.
 *
 * Använd bara för tempusbyten av samma belagda uppgift. Inga nya sakuppgifter.
 */

/** Dagens datum i Sverige som "ÅÅÅÅ-MM-DD". */
export function svenskDag(nu: Date = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(nu)
}

/**
 * Före bytesdagen: `fore`. Från och med bytesdagen (svensk tid): `efter`.
 * `bytesdag` skrivs "ÅÅÅÅ-MM-DD".
 */
export function fran(bytesdag: string, fore: string, efter: string, nu: Date = new Date()): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bytesdag)) {
    throw new Error(`datumbyte: ogiltig bytesdag "${bytesdag}", skriv ÅÅÅÅ-MM-DD`)
  }
  return svenskDag(nu) >= bytesdag ? efter : fore
}

/**
 * Samma byte i en vanlig sträng (t.ex. frågor och svar i guides-data.ts, som
 * läses in en gång per server och därför inte kan anropa fran() själv):
 *   {{fran:2027-01-01|framtid|dåtid}}
 * löses upp när sidan renderas.
 */
export function losDatumbyten(text: string, nu: Date = new Date()): string {
  return text.replace(/\{\{fran:(\d{4}-\d{2}-\d{2})\|([^|}]*)\|([^|}]*)\}\}/g,
    (_m, dag: string, fore: string, efter: string) => fran(dag, fore, efter, nu))
}

/** Sidor med datumbyten och deras bytesdagar. Nattjobbet bygger om dem på dagen. */
export const DATUMBYTEN: ReadonlyArray<{ sokvag: string; dagar: readonly string[] }> = [
  { sokvag: '/guider/nyar-skargarden', dagar: ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-07'] },
  { sokvag: '/guider/aspo-sturko-guide', dagar: ['2027-01-02'] },
  { sokvag: '/guider/host-blekinge-skargard', dagar: ['2027-01-02'] },
  { sokvag: '/guider/vinter-bohuslan', dagar: ['2027-01-07'] },
  { sokvag: '/guider/weekendresa-host-havet', dagar: ['2026-12-31', '2027-01-07', '2027-01-17'] },
  { sokvag: '/guider/romantisk-skargard', dagar: ['2026-12-31'] },
  { sokvag: '/guider/skargard-pa-budget', dagar: ['2027-01-11'] },
  { sokvag: '/guider/vinter-oland', dagar: ['2027-01-12'] },
  { sokvag: '/guider/november-skargard', dagar: ['2027-01-17'] },
  { sokvag: '/guider/wellness-retreat-skargarden', dagar: ['2027-01-18', '2027-01-25'] },
  { sokvag: '/guider/sportlov-skargarden', dagar: ['2027-03-13'] },
]

/** Dagen före, som "ÅÅÅÅ-MM-DD". */
function dagenFore(dag: string): string {
  const d = new Date(`${dag}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

/**
 * Sidor som ska byggas om nu: de med bytesdag i dag eller i går (svensk tid),
 * så att en missad nattkörning tas igen nästa natt.
 */
export function sidorAttForny(nu: Date = new Date()): string[] {
  const idag = svenskDag(nu)
  const igar = dagenFore(idag)
  return DATUMBYTEN.filter(s => s.dagar.some(d => d === idag || d === igar)).map(s => s.sokvag)
}
