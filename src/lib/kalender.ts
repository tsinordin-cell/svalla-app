/**
 * VAD HÄNDER I SKÄRGÅRDEN: kalendern på /erbjudanden (förhandsvisning 2026-12-03).
 * Max: "bygga erbjudandesidan likt en kalender". Underlag: iCloud Svalla.se,
 * "Superprompt erbjudandekalendern (2026-12-03).md", version 2 efter djävulens advokat.
 *
 * Kalendern blandar två saker som alltid syns olika:
 *  1. Skärgårdens datum: riktiga, källgranskade rader ur src/lib/skargardsdatum.ts.
 *     Här skrivs inget nytt om dem, texterna och länkarna kommer rakt från listan.
 *  2. Erbjudanden från verksamheter. I förhandsvisningen är ALLA erbjudanden exempel:
 *     påhittade verksamheter på riktiga öar, märkta "Exempel" överallt där de syns.
 *     Inga riktiga verksamheter, inga priser, inga procent, inga klockslag.
 *
 * Exemplens datum räknas från dagens datum så att förhandsvisningen alltid har innehåll.
 * När riktiga erbjudanden finns ersätts EXEMPEL av en tabell i databasen.
 */
import type { Skargardsdatum } from '@/lib/skargardsdatum'
import type { IconName } from '@/components/Icon'

export type Typ = 'datum' | 'mat' | 'boende' | 'upplevelse' | 'evenemang' | 'hamn'
export type Omrade = 'stockholm' | 'vast' | 'ovrigt' | 'hela'

export const TYPER: { id: Typ; namn: string; ikon: IconName }[] = [
  { id: 'datum', namn: 'Skärgårdens datum', ikon: 'compass' },
  { id: 'mat', namn: 'Mat och dryck', ikon: 'utensils' },
  { id: 'boende', namn: 'Boende', ikon: 'bed' },
  { id: 'upplevelse', namn: 'Upplevelser', ikon: 'paddle' },
  { id: 'evenemang', namn: 'Evenemang', ikon: 'fire' },
  { id: 'hamn', namn: 'Hamn och båt', ikon: 'anchor' },
]
export function typInfo(t: Typ): { namn: string; ikon: IconName } {
  return TYPER.find(x => x.id === t) ?? { namn: '', ikon: 'compass' }
}

export const OMRADEN: { id: Omrade; namn: string }[] = [
  { id: 'hela', namn: 'Hela kusten' },
  { id: 'stockholm', namn: 'Stockholms skärgård' },
  { id: 'vast', namn: 'Västkusten' },
  { id: 'ovrigt', namn: 'Övriga kusten' },
]

/** En rad i kalendern, färdig att visa. Byggs på servern. */
export type KalenderPost = {
  id: string
  slag: 'erbjudande' | 'datum'
  typ: Typ
  rubrik: string
  text: string
  start: string
  slut: string
  omrade: Omrade
  /** Perioder längre än två veckor (biljettperioder, fredningstider). Visas i "Pågår just nu", inte varje dag. */
  lang: boolean
  /** Ungefärligt datum (till exempel isvägarna). Visas bara med källans egen formulering. */
  ungefar: boolean
  oSlug?: string
  oNamn?: string
  verksamhet?: string
  villkor?: string
  /** Betald placering. Visas alltid med etiketten Reklam. */
  reklam?: boolean
  upprepas?: string
  /** Källans egen formulering av när, för Skärgårdens datum. */
  nar?: string
  lank: { href: string; text: string }
  bild?: { url: string; fotograf: string; licens: string }
}

/** Påhittade verksamheter på riktiga öar. fran och till är dagar från i dag (0 = i dag, negativt = redan börjat). */
export type Exempel = {
  id: string
  typ: Exclude<Typ, 'datum'>
  o: string
  verksamhet: string
  rubrik: string
  text: string
  /** Längre text till erbjudandets egen sida, skriven som verksamheten skulle skriva den. */
  mer: string
  villkor: string
  fran: number
  till: number
  reklam?: boolean
  upprepas?: string
  /** Veckodag som exemplet ska börja på (0 söndag, 5 fredag), så att "Varje torsdag" alltid hamnar på en torsdag. */
  dag?: number
}

export const EXEMPEL: Exempel[] = [
  {
    id: 'kaffe-vinterpromenad', typ: 'mat', o: 'uto', verksamhet: 'Kaféet vid gruvan',
    rubrik: 'Kaffet bjuder vi på efter vinterpromenaden',
    text: 'Visa kalendern i kassan så bjuder vi på kaffet till fikat efter promenaden runt ön.',
    mer: 'Vi har öppet helger hela vintern. Gå runt gruvhålen och ner mot vattnet, och kom in och värm dig efteråt. Kanelbullarna bakar vi själva på morgonen.',
    villkor: 'Gäller vid köp av fikabröd. En per person.', fran: 0, till: 13,
  },
  {
    id: 'vinterplats-gasthamn', typ: 'hamn', o: 'karingon', verksamhet: 'Gästhamnen',
    rubrik: 'Vinterplatser med el vid bryggan',
    text: 'Några platser med el och vatten är öppna hela vintern för den som vill ut en helg.',
    mer: 'Bryggorna närmast servicehuset är kvar i vatten över vintern. Där finns el och vatten. Toaletten i servicehuset är öppen.',
    villkor: 'Ring hamnkaptenen innan ni lägger till.', fran: 0, till: 27,
  },
  {
    id: 'sen-utcheckning', typ: 'boende', o: 'grinda', verksamhet: 'Pensionatet på ön',
    rubrik: 'Sen utcheckning mitt i veckan',
    text: 'Bo söndag till torsdag och behåll rummet en bit in på eftermiddagen sista dagen.',
    mer: 'Mitt i veckan är det tyst på ön. Ta en sista promenad till udden och frukosten i lugn och ro innan båten hem.',
    villkor: 'Söndag till torsdag. Säg till när du bokar.', fran: 0, till: 20, upprepas: 'Söndag till torsdag',
  },
  {
    id: 'quizkvall', typ: 'evenemang', o: 'smogen', verksamhet: 'Puben vid bryggan',
    rubrik: 'Skärgårdsquiz med frågor om havet',
    text: 'Frågor om havet, öarna och båtarna. Lag med två till sex personer.',
    mer: 'Varje vecka skriver någon från bryggan frågorna. Vinnarlaget får äran och en plats på tavlan vid baren.',
    villkor: 'Gratis att vara med. Anmäl laget på plats.', fran: 1, till: 1, upprepas: 'Varje torsdag', dag: 4,
  },
  {
    id: 'vinterbastu', typ: 'upplevelse', o: 'moja', verksamhet: 'Bastun på klippan',
    rubrik: 'Vinterbastu med dopp från bryggan',
    text: 'Vedeldad bastu på klippan med stege ner i vattnet. Handdukar finns att låna.',
    mer: 'Bastun eldas med ved från ön. Stegen går rakt ner i vattnet från bryggan, och efteråt finns varm saft i stugan.',
    villkor: 'Förboka ett pass. Barn i vuxens sällskap.', fran: 1, till: 1, upprepas: 'Varje fredag', dag: 5,
  },
  {
    id: 'fisksoppa-bryggan', typ: 'mat', o: 'sandhamn', verksamhet: 'Krogen vid hamnen',
    rubrik: 'Fisksoppa på dagens fångst hela helgen',
    text: 'Vi lagar fisksoppa på det som kommit in och serverar den inne i värmen med utsikt över hamnen.',
    mer: 'Fisken kommer från fiskarna i trakten och soppan blir lite olika varje helg. Bröd och aioli står på bordet.',
    villkor: 'Lunch och middag. Boka bord i förväg.', fran: -2, till: 0, reklam: true, dag: 5,
  },
  {
    id: 'julbord-skargard', typ: 'mat', o: 'vaxholm', verksamhet: 'Värdshuset på kajen',
    rubrik: 'Skärgårdsjulbord två helger till',
    text: 'Sill, lax och rökt fisk från trakten, och julgröt till efterrätt.',
    mer: 'Vi dukar upp i den gamla matsalen mot vattnet. Sillen lägger vi in själva och laxen röks i trakten.',
    villkor: 'Endast förbokade bord.', fran: 3, till: 10,
  },
  {
    id: 'kajak-vintersol', typ: 'upplevelse', o: 'marstrand', verksamhet: 'Kajakuthyrningen',
    rubrik: 'Guidad kajaktur i vintersol',
    text: 'Två timmar längs Marstrandsön med guide. Torrdräkt och kajak ingår.',
    mer: 'Vi paddlar i skydd av öarna och stannar på en klippa för något varmt att dricka. Guiden bestämmer rutten efter vinden.',
    villkor: 'Från 15 år. Ställs in vid hård vind.', fran: 5, till: 5,
  },
  {
    id: 'glogg-hamnen', typ: 'evenemang', o: 'fjaderholmarna', verksamhet: 'Rökeriet',
    rubrik: 'Glögg och pepparkakor i hamnen',
    text: 'Vi tänder marschaller vid bryggan och bjuder på glögg till alla som kommer ut.',
    mer: 'En helg före jul tänder vi hela bryggan. Rökeriet har öppet och det finns varm glögg, både med och utan alkohol.',
    villkor: 'Så länge glöggen räcker.', fran: 6, till: 7, dag: 6,
  },
  {
    id: 'frukost-hela-veckan', typ: 'boende', o: 'styrso', verksamhet: 'Vandrarhemmet',
    rubrik: 'Frukosten ingår om du stannar fyra nätter',
    text: 'Bo minst fyra nätter i veckan så ingår frukosten varje morgon.',
    mer: 'Ön är bilfri och det går att gå överallt. Fyra nätter räcker för att hinna runt både Styrsö och grannöarna.',
    villkor: 'Minst fyra nätter, måndag till fredag.', fran: 7, till: 25,
  },
  {
    id: 'rokt-fisk', typ: 'mat', o: 'orno', verksamhet: 'Gårdsbutiken',
    rubrik: 'Nyrökt fisk till helgen',
    text: 'Vi röker på fredagen och har öppet på lördagen. Kom med båten och hämta.',
    mer: 'Vi röker fisk från fiskarna runt ön. Beställ gärna i förväg så lägger vi undan din.',
    villkor: 'Förbeställ gärna. Så länge lagret räcker.', fran: 7, till: 8, dag: 5,
  },
  {
    id: 'vinterfaglar', typ: 'upplevelse', o: 'arholma', verksamhet: 'Guiderna på ön',
    rubrik: 'Vinterfåglar med guide',
    text: 'En förmiddag med kikare längs stränderna. Vi lånar ut kikare till den som saknar.',
    mer: 'På vintern syns andra fåglar än på sommaren. Vi går i lugnt tempo och stannar där det finns något att se.',
    villkor: 'Förboka. Klä dig varmt.', fran: 11, till: 11,
  },
]

export function laggTill(iso: string, dagar: number): string {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + dagar)
  return d.toISOString().slice(0, 10)
}
export function dagarMellan(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000)
}

/** Öarnas regioner i island-data till kalenderns tre områden. */
export function omradeFor(region: string | undefined): Omrade {
  if (region === 'bohuslan' || region === 'goteborg') return 'vast'
  if (region === 'norra' || region === 'mellersta' || region === 'södra') return 'stockholm'
  return region ? 'ovrigt' : 'hela'
}

/** Område för en rad i Skärgårdens datum, ur radens egen text och länk. Träffar flera områden blir det hela kusten. */
const ORD: [Omrade, RegExp][] = [
  ['stockholm', /Waxholmsbolag|Stockholm|Vaxholm|Artipelag|Utö|Sandhamn|Cinderella|Värmdö|Norrtälje|Strömma/],
  ['vast', /Göteborg|Styrsö|Skagerrak|Kattegatt|Västtrafik|Marstrand|Orust|Ellös|Grebbestad|västkusten|Bohuslän|hummer/i],
  ['ovrigt', /Gotland|Visby|Öland|Borgholm|Blekinge|Aspö|Luleå|Karlskrona|Höga kusten|Skuleberget/],
]
export function omradeForDatum(d: Skargardsdatum, region: string | undefined): Omrade {
  if (region) return omradeFor(region)
  const text = d.vad + ' ' + d.regel + ' ' + d.lank.href + ' ' + d.lank.text
  if (/\btåg\b/i.test(text)) return 'hela'
  const traffar = ORD.filter(([, re]) => re.test(text)).map(([o]) => o)
  return traffar.length === 1 ? (traffar[0] ?? 'hela') : 'hela'
}

type O = { slug: string; name: string; region: string }
type Bild = { url: string; fotograf: string; licens: string } | undefined

/** Exemplets första dag: fran dagar från i dag, flyttad fram till rätt veckodag om exemplet har en. */
export function exempelStart(e: Exempel, idag: string): string {
  let d = laggTill(idag, e.fran)
  if (e.dag !== undefined) while (veckodagNr(d) !== e.dag) d = laggTill(d, 1)
  return d
}

export function exempelPost(e: Exempel, idag: string, o: O, bild: Bild): KalenderPost {
  const start = exempelStart(e, idag)
  return {
    id: e.id, slag: 'erbjudande', typ: e.typ, rubrik: e.rubrik, text: e.text,
    start, slut: laggTill(start, e.till - e.fran), omrade: omradeFor(o.region),
    lang: false, ungefar: false,
    oSlug: o.slug, oNamn: o.name, verksamhet: e.verksamhet, villkor: e.villkor,
    reklam: e.reklam, upprepas: e.upprepas,
    lank: { href: '/erbjudanden/' + e.id, text: 'Läs mer' }, bild,
  }
}

export function byggKalender(idag: string, datum: Skargardsdatum[], oar: O[], bild: (slug: string) => Bild): KalenderPost[] {
  const oPa = (slug: string | undefined) => (slug ? oar.find(o => o.slug === slug) : undefined)
  const ut: KalenderPost[] = []
  for (const d of datum) {
    const slug = d.lank.href.startsWith('/o/') ? d.lank.href.split('/')[2] : undefined
    const o = oPa(slug)
    const slut = d.slut ?? d.iso
    ut.push({
      id: 'datum-' + d.iso + '-' + d.vad.toLowerCase().replace(/[^a-zåäö0-9]+/g, '-').slice(0, 40),
      slag: 'datum', typ: 'datum', rubrik: d.vad, text: d.regel,
      start: d.iso, slut, omrade: omradeForDatum(d, o?.region),
      lang: dagarMellan(d.iso, slut) > 14,
      ungefar: d.nar.startsWith('Slutet av'),
      oSlug: o?.slug, oNamn: o?.name, nar: d.nar, lank: d.lank,
    })
  }
  for (const e of EXEMPEL) {
    const o = oPa(e.o)
    if (o) ut.push(exempelPost(e, idag, o, bild(o.slug)))
  }
  return ut.sort((a, b) => a.start.localeCompare(b.start) || (a.slag === 'datum' ? -1 : 1))
}

const VECKODAG = ['sön', 'mån', 'tis', 'ons', 'tor', 'fre', 'lör']
const VECKODAG_LANG = ['söndag', 'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag']
const MAN = ['jan', 'feb', 'mars', 'april', 'maj', 'juni', 'juli', 'aug', 'sep', 'okt', 'nov', 'dec']
const MAN_LANG = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']

export function veckodagNr(iso: string): number { return new Date(iso + 'T12:00:00Z').getUTCDay() }
export function veckodag(iso: string, lang = false): string {
  const i = veckodagNr(iso)
  return (lang ? VECKODAG_LANG[i] : VECKODAG[i]) ?? ''
}
export function dagNr(iso: string): number { return Number(iso.slice(8, 10)) }
export function manad(iso: string, lang = false): string {
  const i = Number(iso.slice(5, 7)) - 1
  return (lang ? MAN_LANG[i] : MAN[i]) ?? ''
}
/** "fredag 12 december" */
export function datumText(iso: string): string { return `${veckodag(iso, true)} ${dagNr(iso)} ${manad(iso, true)}` }
/** "12 till 14 december", "30 december till 2 januari" eller "12 december" */
export function periodText(start: string, slut: string): string {
  if (start === slut) return `${dagNr(start)} ${manad(start, true)}`
  if (start.slice(0, 7) === slut.slice(0, 7)) return `${dagNr(start)} till ${dagNr(slut)} ${manad(slut, true)}`
  return `${dagNr(start)} ${manad(start, true)} till ${dagNr(slut)} ${manad(slut, true)}`
}
/** "I dag", "I morgon" eller "fredag 12 december" */
export function dagRubrik(iso: string, idag: string): string {
  const n = dagarMellan(idag, iso)
  if (n === 0) return 'I dag'
  if (n === 1) return 'I morgon'
  const t = datumText(iso)
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** Fredag till söndag i den helg som pågår eller kommer härnäst, aldrig före i dag. */
export function helgen(idag: string): string[] {
  const d = veckodagNr(idag)
  const fredag = d === 5 ? idag : d === 6 ? laggTill(idag, -1) : d === 0 ? laggTill(idag, -2) : laggTill(idag, 5 - d)
  return [0, 1, 2].map(i => laggTill(fredag, i)).filter(x => x >= idag)
}
