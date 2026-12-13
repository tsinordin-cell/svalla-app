/**
 * Thorkels faktaregler och kontrollen av öppettider i hans svar.
 *
 * Varför (2026-12-12): testet med nio västkustfrågor gav 9 av 9 fel
 * (/mnt/project-files/thorkel-test/svar.md). Thorkel skrev öppettider "enligt
 * Svalla" som inte fanns i databasen (Bratten's Wärdshus), andra tider än de som
 * stod där (Lotsen 11–21 mot 10–18), en båtlinje ur minnet (Brännö "samma linje"),
 * en turtäthet ur minnet ("var tjugonde minut"), en bastuflotte från Stockholms
 * skärgård på en västkustfråga och "lördag är högsäsong" i december. Han visste
 * inte vilket datum det var och platslistan sa inte vilken region en plats låg i.
 *
 * Reglerna här står SIST i systemprompten och går före personlighetstexten.
 * Kontrollen av öppettider körs på det färdiga svaret, eftersom en regel i
 * prompten inte räcker: modellen bryter mot den ibland.
 */

const VECKODAGAR = ['söndag', 'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag']
const MANADER = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']

/** Datum och årstid i Stockholm. Svensk tid oavsett var servern står. */
export function datumIStockholm(nu: Date): { ar: number; manad: number; dag: number; veckodag: number } {
  const delar = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short',
  }).formatToParts(nu)
  const v = (t: string) => delar.find(d => d.type === t)?.value ?? ''
  const veckodag = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(v('weekday'))
  return { ar: Number(v('year')), manad: Number(v('month')), dag: Number(v('day')), veckodag }
}

export function arstid(manad: number): 'vinter' | 'vår' | 'sommar' | 'höst' {
  if (manad === 12 || manad <= 2) return 'vinter'
  if (manad <= 5) return 'vår'
  if (manad <= 8) return 'sommar'
  return 'höst'
}

/** Raden med dagens datum som står i systemprompten. */
export function datumRad(nu: Date): string {
  const d = datumIStockholm(nu)
  const tid = arstid(d.manad)
  const tillagg = tid === 'sommar'
    ? ''
    : ' Många krogar, kaféer och boenden i skärgården har bara öppet på sommaren, och båttrafiken går ofta glesare utanför sommaren.'
  return `DAGENS DATUM: ${VECKODAGAR[d.veckodag]} ${d.dag} ${MANADER[d.manad - 1]} ${d.ar}. Det är ${tid}.${tillagg} ` +
    'Jämför varje säsongsuppgift med dagens datum, eller med månaden gästen tänker resa om den nämns, innan du säger att något är öppet.'
}

/** Reglerna som står sist i systemprompten. */
export const FAKTAREGLER = `=== FAKTAREGLER (GÄLLER FÖRE ALLT OVAN) ===
1. Öppettider, säsong, priser och telefonnummer skriver du bara om de står på platsens egen rad i platslistan eller i ett verktygssvar, och då ordagrant. Står de inte där säger du att du inte har uppgiften och länkar platssidan. Skriv aldrig "enligt Svalla" om något som inte står i datan.
2. Jämför säsongen med tiden frågan gäller: månaden gästen tänker resa om den nämns, annars dagens datum. Har en plats öppettider som bara nämner andra månader (till exempel "Jun–aug" när resan är i januari), och inget verktygssvar säger att den har öppet då: föreslå den inte för den resan, varken för mat eller för att sova, och länka den inte. Säger öns data (hamta_o) att den har öppet året runt gäller det, och då säger du det. Säg aldrig "året runt" om varken platsens rad eller ett verktygssvar säger det. Saknar platsen öppettider: säg bara att du inte har dem. Gissa inte att den har säsongsöppet eller är stängd.
3. Båt, buss och färja: tider, linjenummer, turtäthet, restid och avgångshamn tar du bara ur get_transit_to_island eller ur fältet ta_sig_dit i hamta_o. Har du inte det: säg att du inte har tidtabellen och länka öns sida om att komma dit (https://svalla.se/o/<slug>/komma-dit). Säg aldrig "samma båt", "var tjugonde minut" eller "30 minuter" ur minnet.
4. Vad en plats har (bastu, servering, uteservering, sandstrand, barnvänligt) säger du bara om platsens beskrivning eller öns data säger det.
5. Platslistan är grupperad per region. Svara med platser i den region frågan gäller. En plats i Stockholms skärgård är aldrig svaret på en fråga om västkusten, och tvärtom. Samma önamn finns på flera håll: Björkö i Mälaren (Birka) är inte Björkö i Öckerö.
6. Frågar någon om en ö som står i öllistan: anropa hamta_o med öns slug innan du svarar, och svara ur det. Frågar någon om flera öar: anropa hamta_o för var och en.
7. Exemplen och rekommendationerna i bakgrundstexten ovan (Sandhamn, Grinda, Möja och de andra) är din personlighet, inte fakta om dagens läge. Säger datan något annat gäller datan.
8. Vet du inte: säg det kort och peka på var svaret finns. "Det vet jag inte" är alltid bättre än en gissning som låter säker.
9. Nämn bara platser (krogar, hotell, bastur, butiker) som står i platslistan eller i ett verktygssvar. En plats du bara känner till ur minnet nämner du inte alls, inte ens som "kan ha öppet".
10. Datum, stängningar, renoveringar och andra händelser nämner du bara om de står på platsens rad eller i ett verktygssvar, och då med källan som där står (till exempel "enligt värdshusets engelska sida").`

export type PlatsMedTider = { name: string; opening_hours: string | null }

/** Ett tidsintervall som "11–21", "11.30-22", "10:00 – 18:00", "kl 12 till 16". */
const INTERVALL = /\b(\d{1,2})(?:[.:](\d{2}))?\s*(?:[-–—]|till)\s*(\d{1,2})(?:[.:](\d{2}))?\b/g
const OM_OPPETTIDER = /öppe[tn]|stänge[rt]|öppnar|enligt svalla|serverar|har lunch|har middag/i

function normaliseraTid(h: string, m: string | undefined): string {
  return `${Number(h)}:${m ?? '00'}`
}

function intervallI(text: string): string[] {
  const ut: string[] = []
  for (const m of text.matchAll(INTERVALL)) {
    const fran = Number(m[1]), till = Number(m[3])
    if (fran > 24 || till > 24) continue
    ut.push(`${normaliseraTid(m[1]!, m[2])}-${normaliseraTid(m[3]!, m[4])}`)
  }
  return ut
}

function utanDiakrit(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Delar upp i meningar men behåller radbrytningar och listpunkter. */
function meningar(text: string): string[] {
  return text.split(/(?<=[.!?])(?=\s)|(?=\n)/)
}

/**
 * Stryker meningar där Thorkel anger öppettider för en plats som inte har de
 * tiderna i databasen. En mening räknas när den handlar om öppettider, nämner en
 * plats ur listan och innehåller ett tidsintervall. Tiderna måste då finnas i
 * platsens opening_hours; annars byts meningen mot en ärlig mening.
 * Exempel ur testet 2026-12-12: "Lotsen har öppet fre–lör 11–21" när databasen
 * säger 10–18, och tider "enligt Svalla" för Bratten's Wärdshus som saknar tider.
 */
export function kontrolleraOppettider(text: string, platser: readonly PlatsMedTider[]): { text: string; struket: string[] } {
  const kandidater = platser
    .filter(p => p.name && p.name.trim().length >= 4)
    .map(p => ({ ...p, nyckel: utanDiakrit(p.name.trim()) }))
    .sort((a, b) => b.nyckel.length - a.nyckel.length)
  const struket: string[] = []
  const delar = meningar(text).map(mening => {
    if (!OM_OPPETTIDER.test(mening)) return mening
    const tider = intervallI(mening)
    const sagtEnligtSvalla = /enligt svalla/i.test(mening)
    if (tider.length === 0 && !sagtEnligtSvalla) return mening
    const m = utanDiakrit(mening)
    const plats = kandidater.find(p => m.includes(p.nyckel))
    if (!plats) return mening
    const kalla = plats.opening_hours ?? ''
    const kallTider = new Set(intervallI(kalla))
    const stammer = kalla.trim() !== '' && tider.every(t => kallTider.has(t))
    if (stammer) return mening
    struket.push(mening.trim())
    const ledande = mening.match(/^\s*(?:[-•*]\s*)?/)?.[0] ?? ''
    return `${ledande}Öppettiderna för ${plats.name.trim()} har jag inga säkra uppgifter om. Titta på platssidan och ring innan du åker.`
  })
  return { text: delar.join(''), struket }
}

// ─── Månader i öppettider (2026-12-13) ─────────────────────────────────
// Thorkel föreslog Seglarhotellet (tider "Jun–aug") för en resa i januari.
// Hjälparna nedan låter testbatteriet fånga det: vilka månader en tidsuppgift
// täcker, och vilken månad en fråga gäller.

const MANADSSTAM = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']
/** Hela namn och vanliga förkortningar; slutar på ordgräns så att "Marstrand" inte blir mars. */
const MANADSALT = '(januari|jan|februari|feb|mars|mar|april|apr|maj|juni|jun|juli|jul|augusti|aug|september|sept|sep|oktober|okt|november|nov|december|dec)\\.?(?![a-zåäö])'
const MANADSORD = new RegExp(`(?<![a-zåäö])${MANADSALT}`, 'gi')
const INTERVALL_MANAD = new RegExp(
  `(?<![a-zåäö])${MANADSALT}\\s*(?:[-–—]|till)\\s*(?:(?:mitten|slutet|början)\\s+av\\s+)?${MANADSALT}`,
  'gi',
)

function manadsnummer(ord: string): number {
  return MANADSSTAM.indexOf(ord.toLowerCase().slice(0, 3)) + 1
}

/** Månaderna (1–12) som nämns i en text, i ordning, utan dubbletter. */
export function manaderIText(text: string): number[] {
  const ut: number[] = []
  for (const m of text.matchAll(MANADSORD)) {
    const n = manadsnummer(m[1]!)
    if (n > 0 && !ut.includes(n)) ut.push(n)
  }
  return ut
}

/**
 * Månaderna en öppettidsuppgift täcker, eller null när den inte begränsar året
 * (inga månader nämns, "året runt" eller "övrig tid"). "Jun–aug" ger 6, 7, 8.
 */
export function oppetManader(oppettider: string | null | undefined): Set<number> | null {
  const s = (oppettider ?? '').toLowerCase()
  if (!s.trim() || /året runt|året om|övrig tid|övriga året|resten av året/.test(s)) return null
  const ut = new Set<number>()
  let rest = s
  for (const m of s.matchAll(INTERVALL_MANAD)) {
    let a = manadsnummer(m[1]!)
    const b = manadsnummer(m[2]!)
    for (let i = 0; i < 12; i++) {
      ut.add(a)
      if (a === b) break
      a = a % 12 + 1
    }
    rest = rest.replace(m[0], ' ')
  }
  for (const n of manaderIText(rest)) ut.add(n)
  return ut.size ? ut : null
}

/** Månaden en fråga gäller: den första som nämns, annars dagens månad i Stockholm. */
export function resmanad(fraga: string, nu: Date): number {
  return manaderIText(fraga)[0] ?? datumIStockholm(nu).manad
}

export function manadsnamn(n: number): string {
  return MANADER[n - 1] ?? ''
}
