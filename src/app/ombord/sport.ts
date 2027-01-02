import type { Sprak } from './data'
import { FRAGOR, fragaFor } from './fragor'
import type { LinjeId } from './linjetyp'

/**
 * Frågesporten (Max 2027-01-02): en fråga efter varje historia, om det Thorkel just berättade. Man kan vara upp till fyra
 * på samma telefon och lägga ihop poängen med andra telefoner efteråt. Inget lämnar telefonen av sig självt.
 *
 * Rätt svar står alltid först här. De andra två är påhittade. De ska låta rimliga, så att man måste ha lyssnat
 * (Max 2027-01-02), men får aldrig vara sanna. Korta svar: de ligger tre i bredd på kartan. `barn` är barnspårets fråga.
 */
type Rad = [fraga: string, ratt: string, fel1: string, fel2: string]
type Sprakrader = { sv: Rad; en?: Rad; de?: Rad }
type Fraga = Sprakrader & { barn?: Sprakrader }

export const SPORT: Record<LinjeId, Record<string, Fraga>> = {
  vaxholm: {
    kastell: { sv: ['Hur försvann det gamla kastellet 1845?', 'Det flög i luften', 'Det brann ner', 'Det revs'], en: ['How did the old castle disappear in 1845?', 'It blew up', 'It burned down', 'They tore it down'], de: ['Wie verschwand das alte Kastell 1845?', 'Es flog in die Luft', 'Es brannte ab', 'Man riss es ab'] },
    beck: { sv: ['Vad kallades tjäran utomlands?', 'Stockholm Tar', 'Swedish Pitch', 'Baltic Black'], en: ['What did they call the tar abroad?', 'Stockholm Tar', 'Swedish Pitch', 'Baltic Black'], de: ['Wie nannte man den Teer im Ausland?', 'Stockholm Tar', 'Swedish Pitch', 'Baltic Black'] },
    waldemar: { sv: ['Vem fick huset och konsten när prinsen dog?', 'Staten', 'Hans bror', 'Kyrkan'], en: ['Who got the house and the art when the prince died?', 'The state', 'His brother', 'The church'], de: ['Wer bekam das Haus und die Kunst, als der Prinz starb?', 'Der Staat', 'Sein Bruder', 'Die Kirche'], barn: { sv: ['Vad ville prinsen helst göra?', 'Måla', 'Segla', 'Jaga'], en: ['What did the prince want to do?', 'Paint', 'Sail', 'Hunt'], de: ['Was wollte der Prinz am liebsten machen?', 'Malen', 'Segeln', 'Jagen'] } },
    finnboda: { sv: ['Varför flyttade varvet hit ut?', 'Fartygen blev för stora', 'Varvet brann', 'Grannarna klagade'], en: ['Why did the shipyard move out here?', 'The ships got too big', 'It burned down', 'The neighbours complained'], de: ['Warum zog die Werft hierher?', 'Die Schiffe wurden zu groß', 'Die Werft brannte ab', 'Die Nachbarn klagten'] },
    milles: { sv: ['Vad var skulpturen tänkt som?', 'Ett monument för fred', 'En hyllning till kungen', 'Ett minne av ett vrak'], en: ['What was the sculpture meant to be?', 'A monument to peace', 'A tribute to the king', 'A memory of a wreck'], de: ['Was sollte die Skulptur sein?', 'Ein Denkmal für Frieden', 'Eine Ehrung des Königs', 'Andenken an ein Wrack'], barn: { sv: ['Vem står längst ut på bågen?', 'Gud', 'Neptunus', 'Gustav Vasa'], en: ['Who stands at the end of the arc?', 'God', 'Neptune', 'Gustav Vasa'], de: ['Wer steht ganz außen auf dem Bogen?', 'Gott', 'Neptun', 'Gustav Vasa'] } },
    fjader: { sv: ['Varför sålde L O Smith brännvin just här?', 'Ön låg utanför stan', 'Han bodde här', 'Kungen bad honom'], en: ['Why did L O Smith sell his liquor here?', 'It was outside the city', 'He lived here', 'The king asked him'], de: ['Warum verkaufte L O Smith seinen Schnaps hier?', 'Es lag vor der Stadt', 'Er wohnte hier', 'Der König bat ihn'] },
    hasselud: { sv: ['Vem byggde det långa, mörka huset?', 'LO', 'Japans ambassad', 'En hotellkedja'], en: ['Who built the long, dark house?', 'The trade unions', 'The embassy of Japan', 'A hotel chain'], de: ['Wer hat das lange, dunkle Haus gebaut?', 'Gewerkschaften', 'Japans Botschaft', 'Eine Hotelkette'], barn: { sv: ['Vad var det långa, mörka huset från början?', 'En skola', 'Ett fängelse', 'En fabrik'], en: ['What was the long, dark house at first?', 'A school', 'A prison', 'A factory'], de: ['Was war das lange, dunkle Haus am Anfang?', 'Eine Schule', 'Ein Gefängnis', 'Eine Fabrik'] } },
    gashaga: { sv: ['Vilka odlade potatis här på trettiotalet?', 'Folk utan jobb', 'Soldater', 'Skolbarn'], en: ['Who grew potatoes here in the thirties?', 'People with no job', 'Soldiers', 'School children'], de: ['Wer hat hier in den Dreißigern Kartoffeln angebaut?', 'Leute ohne Arbeit', 'Soldaten', 'Schulkinder'], barn: { sv: ['Vad odlade folk i Gåshaga?', 'Potatis', 'Bananer', 'Tobak'], en: ['What did people grow in Gåshaga?', 'Potatoes', 'Bananas', 'Tobacco'], de: ['Was haben die Leute in Gåshaga angebaut?', 'Kartoffeln', 'Bananen', 'Tabak'] } },
    hoggarn: { sv: ['När fick vem som helst komma till ön igen?', '1992', '1945', '1971'], en: ['When could anybody visit the island again?', '1992', '1945', '1971'], de: ['Ab wann durfte wieder jeder auf die Insel?', '1992', '1945', '1971'], barn: { sv: ['Vad hade de som bodde bland oljetankarna?', 'En egen skola', 'En egen kung', 'En egen järnväg'], en: ['What did the people among the oil tanks have?', 'Their own school', 'Their own king', 'Their own railway'], de: ['Was hatten die Leute zwischen den Öltanks?', 'Eine eigene Schule', 'Einen eigenen König', 'Eine eigene Eisenbahn'] } },
    stromming: { sv: ['Hur långt kunde de ro för att få strömming?', 'Till Sandhamn', 'Till Åland', 'Till Lidingö'], en: ['How far could they row to catch herring?', 'To Sandhamn', 'To Åland', 'To Lidingö'], de: ['Wie weit ruderten sie für den Hering?', 'Bis Sandhamn', 'Bis Åland', 'Bis Lidingö'] },
    hallander: { sv: ['Vad var Hallander på middagen efteråt?', 'Hedersgäst', 'Inte bjuden', 'Kock'], en: ['What was Hallander at the dinner afterwards?', 'Guest of honour', 'Not invited', 'The cook'], de: ['Was war Hallander beim Abendessen danach?', 'Ehrengast', 'Nicht eingeladen', 'Der Koch'], barn: { sv: ['Hur många varv körde racerbåten runt ångbåten?', 'Tre', 'Ett', 'Tio'], en: ['How many times did the racing boat go around the steamboat?', 'Three', 'One', 'Ten'], de: ['Wie viele Runden fuhr das Rennboot um das Dampfschiff?', 'Drei', 'Eine', 'Zehn'] } },
    vaxholm: { sv: ['Hur lång tid tog det att bygga kastellet?', '30 år', '3 år', '100 år'], en: ['How long did it take to build the fortress?', '30 years', '3 years', '100 years'], de: ['Wie lange hat der Bau der Festung gedauert?', '30 Jahre', '3 Jahre', '100 Jahre'] },
  },
  sandhamn: {
    berghamn: { sv: ['Vilket straff fick lotsen som körde på grund?', 'Vatten och bröd', 'Han fick sparken', 'Böter'], en: ['How was the pilot who hit a rock punished?', 'Water and bread', 'He lost his job', 'A fine'], de: ['Welche Strafe bekam der Lotse, der auf Grund lief?', 'Wasser und Brot', 'Er verlor den Beruf', 'Eine Geldbuße'] },
    runmaro: { sv: ['Vad ville Strindberg ha hämtat i Sandhamn varje dag?', 'Posten', 'Brännvin', 'Färsk fisk'], en: ['What did Strindberg want from Sandhamn every day?', 'His post', 'Liquor', 'Fresh fish'], de: ['Was wollte Strindberg jeden Tag aus Sandhamn?', 'Seine Post', 'Schnaps', 'Frischen Fisch'] },
    ryssarna: { sv: ['Var bodde gumman som klarade sig?', 'På en ö i en sjö', 'I en källare', 'Ute på ett skär'], en: ['Where did the old woman who was fine live?', 'On an island in a lake', 'In a cellar', 'Out on a rock'], de: ['Wo wohnte die alte Frau, der nichts passiert ist?', 'Auf einer Insel im See', 'In einem Keller', 'Auf einer Klippe'] },
    kalk: { sv: ['När bröt man kalk här till kyrkan i Stockholm?', 'På 1200-talet', 'På 1500-talet', 'På 1800-talet'], en: ['When did they dig limestone here for the church?', 'In the 1200s', 'In the 1500s', 'In the 1800s'], de: ['Wann hat man hier Kalk für die Kirche abgebaut?', 'Im 13. Jahrhundert', 'Im 16. Jahrhundert', 'Im 19. Jahrhundert'] },
    kvinnorna: { sv: ['Hur mycket står det om kvinnorna i boken?', 'En mening', 'Ett kapitel', 'Ingenting'], en: ['How much does the book say about the women?', 'One sentence', 'One chapter', 'Nothing'], de: ['Wie viel steht in dem Buch über die Frauen?', 'Ein Satz', 'Ein Kapitel', 'Nichts'] },
    strindberg: { sv: ['Varför antecknade Strindberg bakom ryggen?', 'Det skulle inte synas', 'Det var för mörkt', 'Han slog vad'], en: ['Why did Strindberg write behind his back?', 'Nobody should see it', 'It was too dark', 'It was a bet'], de: ['Warum schrieb Strindberg hinter dem Rücken mit?', 'Keiner sollte es sehen', 'Es war zu dunkel', 'Es war eine Wette'] },
    ekno: { sv: ['Varför klättrade lotsarna upp i tallen?', 'För att se fartyg', 'För att tända ett ljus', 'För att hissa en flagga'], en: ['Why did the pilots climb the pine tree?', 'To look for ships', 'To light a lamp', 'To raise a flag'], de: ['Warum kletterten die Lotsen auf die Kiefer?', 'Um Schiffe zu sehen', 'Um Licht zu machen', 'Um zu winken'] },
    lotsliv: { sv: ['Hur länge var lotsen med på fartyget 1830?', '49 dagar', '9 dagar', '99 dagar'], en: ['How long was the pilot on the ship in 1830?', '49 days', '9 days', '99 days'], de: ['Wie lange war der Lotse 1830 auf dem Schiff?', '49 Tage', '9 Tage', '99 Tage'] },
    sandhamn: { sv: ['Hur trivdes tullchefen Sehlstedt vid havet?', 'Han kände sig förvisad', 'Han älskade det', 'Han flyttade snart'], en: ['How did Sehlstedt, the head of customs, like the sea?', 'He felt sent away', 'He loved it', 'He left after a year'], de: ['Wie gefiel dem Zollchef Sehlstedt das Meer?', 'Er war wie verbannt', 'Er liebte es', 'Er zog bald weg'] },
    transtromer: { sv: ['Vad samlade Tomas Tranströmer på?', 'Insekter', 'Frimärken', 'Snäckor'], en: ['What did Tomas Tranströmer collect?', 'Insects', 'Stamps', 'Shells'], de: ['Was hat Tomas Tranströmer gesammelt?', 'Insekten', 'Briefmarken', 'Muscheln'] },
    isen: { sv: ['Hur tjock is klarar en av båtarna?', '25 centimeter', '5 centimeter', '75 centimeter'], en: ['How thick is the ice that one of the boats can take?', '25 centimetres', '5 centimetres', '75 centimetres'], de: ['Wie dickes Eis schafft eins der Schiffe?', '25 Zentimeter', '5 Zentimeter', '75 Zentimeter'] },
  },
  vrango: {
    aspero: { sv: ['Vad kallas de som bor på Asperö?', 'Krabbor', 'Måsar', 'Torskar'], en: ['What are the people on Asperö called?', 'Crabs', 'Gulls', 'Cods'], de: ['Wie nennt man die Leute auf Asperö?', 'Krabben', 'Möwen', 'Dorsche'] },
    kopstadso: { sv: ['Vad får man inte göra på Kössö?', 'Cykla', 'Bada', 'Fiska'], en: ['What are you not allowed to do on Kössö?', 'Ride a bicycle', 'Swim', 'Fish'], de: ['Was darf man auf Kössö nicht?', 'Rad fahren', 'Baden', 'Angeln'] },
    bratten: { sv: ['Vad hade madam Öberg, förutom värdshus?', 'En kägelbana', 'Ett tivoli', 'Ett bageri'], en: ['What did Madam Öberg have, besides the inn?', 'A skittle alley', 'A funfair', 'A bakery'], de: ['Was hatte Madame Öberg, außer dem Gasthaus?', 'Eine Kegelbahn', 'Einen Rummel', 'Eine Bäckerei'] },
    stena: { sv: ['Vem fick det första fartyget sitt namn efter?', 'Hans son', 'Hans fru', 'Hans mamma'], en: ['Who was the first ship named after?', 'His son', 'His wife', 'His mother'], de: ['Nach wem wurde das erste Schiff genannt?', 'Nach dem Sohn', 'Nach der Frau', 'Nach der Mutter'] },
    vrango: { sv: ['Hur lurade lotsen danskarna?', 'Han körde på grund', 'Han hoppade i', 'Han låtsades sova'], en: ['How did the pilot trick the Danes?', 'He hit the rocks', 'He jumped overboard', 'He pretended to sleep'], de: ['Wie hat der Lotse die Dänen hereingelegt?', 'Er fuhr auf die Felsen', 'Er sprang ins Wasser', 'Er stellte sich schlafend'] },
    melkorka: { sv: ['Hur kom det fram att kvinnan inte var stum?', 'Hon pratade med sin son', 'Hon sjöng på en fest', 'Hon skrek i en storm'], en: ['How did they find out that the woman could speak?', 'She talked to her son', 'She sang at a party', 'She screamed in a storm'], de: ['Wie kam heraus, dass die Frau nicht stumm war?', 'Sie sprach mit dem Sohn', 'Sie sang auf einem Fest', 'Sie schrie im Sturm'] },
    lotsracet: { sv: ['Vad fick lotsen som kom tvåa?', 'Ingenting', 'Halva lönen', 'Nästa fartyg'], en: ['What did the pilot who came second get?', 'Nothing', 'Half the money', 'The next ship'], de: ['Was bekam der Lotse, der Zweiter wurde?', 'Nichts', 'Das halbe Geld', 'Das nächste Schiff'] },
    bremer: { sv: ['Vad tyckte Bremer om filmen om honom?', 'Han gillade den inte', 'Han älskade den', 'Han såg den aldrig'], en: ['What did Bremer think of the film about him?', 'He did not like it', 'He loved it', 'He never saw it'], de: ['Wie fand Bremer den Film über sich?', 'Er mochte ihn nicht', 'Er liebte ihn', 'Er sah ihn nie'] },
    teet: { sv: ['Hur många resor till Kina blev det?', '132', '12', '1 032'], en: ['How many voyages to China were there?', '132', '12', '1,032'], de: ['Wie viele Reisen nach China wurden es?', '132', '12', '1.032'] },
  },
  resan1719: {
    eldar: { sv: ['Hur länge hade folk i Stavsnäs vetat att ryssarna kom?', 'Tre dagar', 'En timme', 'Tre veckor'] },
    brev: { sv: ['Vems fel var det att det brann, enligt tsaren?', 'Regeringens', 'Kyrkans', 'Danskarnas'] },
    fjard: { sv: ['Hur tog sig galärerna fram där det var grunt?', 'Man rodde', 'Man drog dem med rep', 'Man väntade på vind'] },
    skog: { sv: ['Hur länge gömde sig prästen i skogen?', 'Ett dygn', 'En timme', 'En vecka'] },
    ekno: { sv: ['Hur många gårdar fanns kvar på Eknö på kvällen?', 'Ingen', 'Sex', 'Tre'] },
    ugnar: { sv: ['Vad kallas stenhögarna som finns kvar?', 'Ryssugnar', 'Ryssgravar', 'Tsarstenar'] },
  },
}

/** Gåtan är svårast och man gissar före svaret, så den ger mest. */
export const GATA = 'gata', GATPOANG = 3
export const MAX_LAG = 4, NAMN_LANGD = 12

/** Samma ordning på alla telefoner, annars går det inte att jämföra. Rätt svar ligger på olika plats för olika frågor. */
function ordning(id: string): readonly number[] {
  let h = 7
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]][h % 6]!
}

export type Kort = { id: string; fraga: string; val: readonly string[]; ratt: number; poang: number }
/** Frågan om en historia, eller null när det inte finns någon på språket. */
export function kortFor(linje: LinjeId, id: string, sprak: Sprak, barn: boolean): Kort | null {
  if (id === GATA) { const f = fragaFor(linje, sprak); return { id, fraga: f.fraga, val: f.val, ratt: FRAGOR[linje].ratt, poang: GATPOANG } }
  const f = SPORT[linje][id], rad = (barn ? f?.barn : f)?.[sprak]
  if (!rad) return null
  const o = ordning(id), svar = rad.slice(1)
  return { id, fraga: rad[0], val: o.map(i => svar[i]!), ratt: o.indexOf(0), poang: 1 }
}

/** `svar[fråga][spelare]` är vilket val man tryckte på. */
export type Spel = { tur: string; vid: number; namn: string[]; rid: string; svar: Record<string, number[]> }
export const nyttSpel = (tur: string, namn: string[] = [''], vid = Date.now()): Spel => ({ tur, vid, namn, rid: vid.toString(36).slice(-5), svar: {} })

/** Nästa spelare svarar. Det går inte att ändra sig, för då är det inte rättvist. */
export function svara(s: Spel, id: string, val: number): Spel {
  const har = s.svar[id] ?? []
  return har.length >= s.namn.length ? s : { ...s, svar: { ...s.svar, [id]: [...har, val] } }
}
export const klar = (s: Spel, id: string): boolean => (s.svar[id]?.length ?? 0) >= s.namn.length

/** Poängen för var och en, och hur mycket man kunde få. En fråga räknas när alla i laget har svarat. */
export function stallning(s: Spel, kort: Kort[]): { poang: number[]; max: number } {
  const gjorda = kort.filter(k => klar(s, k.id))
  return { poang: s.namn.map((_, i) => gjorda.reduce((n, k) => n + (s.svar[k.id]![i] === k.ratt ? k.poang : 0), 0)), max: kort.reduce((n, k) => n + k.poang, 0) }
}

const SPEL = 'ob-spel', TAVLA = 'ob-tavla', TIMME = 3_600_000
const hamta = (nyckel: string): unknown => { try { return JSON.parse(localStorage.getItem(nyckel) ?? 'null') } catch { return null } }
const spara = (nyckel: string, v: unknown) => { try { localStorage.setItem(nyckel, JSON.stringify(v)) } catch { /* privat läge */ } }
export const sparaSpel = (s: Spel) => spara(SPEL, s)
/** Spelet på den här turen, om det är från samma resa. */
export function sparatSpel(tur: string, nu = Date.now()): Spel | null {
  const s = hamta(SPEL) as Partial<Spel> | null
  if (!s || s.tur !== tur || typeof s.vid !== 'number' || nu - s.vid > 4 * TIMME || typeof s.rid !== 'string' || !Array.isArray(s.namn) || !s.namn.length || s.namn.length > MAX_LAG || !s.namn.every(n => typeof n === 'string') || !s.svar || typeof s.svar !== 'object') return null
  return Object.values(s.svar).every(x => Array.isArray(x) && x.every(Number.isInteger)) ? s as Spel : null
}

/** En rad på tavlan. `id` gör att samma person inte hamnar där två gånger. */
export type Rad1 = { id: string; namn: string; poang: number; max: number }
const i64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const u64 = (s: string) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))

/** Poängen som text i en länk. Den ligger efter #, så namnen skickas aldrig till servern. */
export const packa = (tur: string, rader: Rad1[]): string => [tur, rader[0]?.max ?? 0, ...rader.flatMap(r => [r.id, r.poang, i64(r.namn)])].join('.')
/** Någon annans poäng, eller null när länken är trasig. */
export function packaUpp(s: string): { tur: string; rader: Rad1[] } | null {
  const [tur, max, ...rest] = s.replace(/^#/, '').split('.'), m = Number(max), rader: Rad1[] = []
  if (!tur || !/^[a-z0-9-]{3,40}$/.test(tur) || !Number.isInteger(m) || m < 1 || m > 99 || !rest.length || rest.length % 3 || rest.length > 3 * MAX_LAG) return null
  for (let i = 0; i < rest.length; i += 3) {
    const poang = Number(rest[i + 1])
    if (!/^[a-z0-9]{2,8}$/.test(rest[i]!) || !rest[i + 1] || !Number.isInteger(poang) || poang < 0 || poang > m) return null
    try { rader.push({ id: rest[i]!, poang, max: m, namn: u64(rest[i + 2]!).slice(0, NAMN_LANGD) }) } catch { return null }
  }
  return { tur, rader }
}
export const tavlan = (tur: string, nu = Date.now()): Rad1[] => {
  const t = hamta(TAVLA) as { tur?: unknown; vid?: unknown; rader?: unknown } | null
  if (!t || t.tur !== tur || typeof t.vid !== 'number' || nu - t.vid > 12 * TIMME || !Array.isArray(t.rader)) return []
  return (t.rader as Rad1[]).filter(r => r && typeof r.id === 'string' && typeof r.namn === 'string' && Number.isInteger(r.poang) && Number.isInteger(r.max))
}
/** Lägg till eller uppdatera rader. Svaret är hela listan, bäst först. */
export function laggTill(tur: string, nya: Rad1[], nu = Date.now()): Rad1[] {
  const alla = [...tavlan(tur, nu).filter(r => !nya.some(n => n.id === r.id)), ...nya].sort((a, b) => b.poang - a.poang).slice(0, 30)
  spara(TAVLA, { tur, vid: nu, rader: alla })
  return alla
}
/** Placeringen. Lika poäng ger delad plats. */
export const placering = (rader: Rad1[], r: Rad1): number => 1 + rader.filter(x => x.poang > r.poang).length
