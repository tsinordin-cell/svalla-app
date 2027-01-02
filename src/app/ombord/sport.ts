import type { Sprak } from './data'
import { FRAGOR, fragaFor } from './fragor'
import type { LinjeId } from './linjetyp'

/**
 * Frågesporten (Max 2027-01-02): en fråga efter varje historia, om det Thorkel just berättade. Man kan vara upp till fyra
 * på samma telefon och lägga ihop poängen med andra telefoner efteråt. Inget lämnar telefonen av sig självt.
 *
 * Rätt svar står alltid först här. De andra två är påhittade och ska vara tydligt fel. `barn` är frågor som
 * även barnspåret svarar på.
 */
type Rad = [fraga: string, ratt: string, fel1: string, fel2: string]
type Fraga = { barn?: true; sv: Rad; en?: Rad; de?: Rad }

export const SPORT: Record<LinjeId, Record<string, Fraga>> = {
  vaxholm: {
    kastell: { sv: ['Vad hände med det gamla kastellet 1845?', 'Det flög i luften', 'Det sjönk', 'Det såldes'], en: ['What happened to the old castle in 1845?', 'It blew up', 'It sank', 'It was sold'], de: ['Was ist 1845 mit dem alten Kastell passiert?', 'Es flog in die Luft', 'Es ist versunken', 'Es wurde verkauft'] },
    beck: { sv: ['Vad kallades tjäran utomlands?', 'Stockholm Tar', 'Viking Oil', 'Black Gold'], en: ['What did they call the tar abroad?', 'Stockholm Tar', 'Viking Oil', 'Black Gold'], de: ['Wie nannte man den Teer im Ausland?', 'Stockholm Tar', 'Viking Oil', 'Black Gold'] },
    waldemar: { barn: true, sv: ['Vad ville prinsen helst göra?', 'Måla', 'Segla', 'Jaga'], en: ['What did the prince want to do?', 'Paint', 'Sail', 'Hunt'], de: ['Was wollte der Prinz am liebsten machen?', 'Malen', 'Segeln', 'Jagen'] },
    finnboda: { sv: ['Vad byggde man skrov till i Finnboda?', 'Oljeplattformar', 'Rymdraketer', 'Kyrkor'], en: ['What did they build hulls for at Finnboda?', 'Oil rigs', 'Space rockets', 'Churches'], de: ['Wofür baute man in Finnboda Rümpfe?', 'Bohrinseln', 'Raketen', 'Kirchen'] },
    milles: { barn: true, sv: ['Vem står längst ut på bågen?', 'Gud', 'Neptunus', 'Gustav Vasa'], en: ['Who stands at the end of the arc?', 'God', 'Neptune', 'Gustav Vasa'], de: ['Wer steht ganz außen auf dem Bogen?', 'Gott', 'Neptun', 'Gustav Vasa'] },
    fjader: { sv: ['Vad bjöd L O Smith på, om man köpte brännvin?', 'Båtresan', 'Middag', 'Ett bad'], en: ['What was free if you bought liquor from L O Smith?', 'The boat trip', 'Dinner', 'A bath'], de: ['Was war umsonst, wenn man bei L O Smith Schnaps kaufte?', 'Die Bootsfahrt', 'Das Abendessen', 'Ein Bad'] },
    hasselud: { barn: true, sv: ['Vad var det långa, mörka huset från början?', 'En skola', 'Ett fängelse', 'En fabrik'], en: ['What was the long, dark house at first?', 'A school', 'A prison', 'A factory'], de: ['Was war das lange, dunkle Haus am Anfang?', 'Eine Schule', 'Ein Gefängnis', 'Eine Fabrik'] },
    gashaga: { barn: true, sv: ['Vad odlade folk i Gåshaga?', 'Potatis', 'Bananer', 'Tobak'], en: ['What did people grow in Gåshaga?', 'Potatoes', 'Bananas', 'Tobacco'], de: ['Was haben die Leute in Gåshaga angebaut?', 'Kartoffeln', 'Bananen', 'Tabak'] },
    hoggarn: { barn: true, sv: ['Vad hade de som bodde bland oljetankarna?', 'En egen skola', 'En egen kung', 'En egen järnväg'], en: ['What did the people among the oil tanks have?', 'Their own school', 'Their own king', 'Their own railway'], de: ['Was hatten die Leute zwischen den Öltanks?', 'Eine eigene Schule', 'Einen eigenen König', 'Eine eigene Eisenbahn'] },
    stromming: { sv: ['Vad rodde man in till Stockholm varje morgon?', 'Strömming', 'Hummer', 'Kräftor'], en: ['What did they row in to Stockholm every morning?', 'Herring', 'Lobster', 'Crayfish'], de: ['Was hat man jeden Morgen nach Stockholm gerudert?', 'Hering', 'Hummer', 'Krebse'] },
    hallander: { barn: true, sv: ['Hur många varv körde racerbåten runt ångbåten?', 'Tre', 'Ett', 'Tio'], en: ['How many times did the racing boat go around the steamboat?', 'Three', 'One', 'Ten'], de: ['Wie viele Runden fuhr das Rennboot um das Dampfschiff?', 'Drei', 'Eine', 'Zehn'] },
    vaxholm: { sv: ['Hur var kastellet när det äntligen blev klart?', 'Omodernt', 'För litet', 'Rosa'], en: ['How was the fortress when it was finally ready?', 'Already old', 'Too small', 'Pink'], de: ['Wie war die Festung, als sie endlich fertig war?', 'Schon veraltet', 'Zu klein', 'Rosa'] },
  },
  sandhamn: {
    berghamn: { sv: ['Hur många fartyg kom det på ett helt år?', 'Två', 'Tjugo', 'Tvåhundra'], en: ['How many ships came in a whole year?', 'Two', 'Twenty', 'Two hundred'], de: ['Wie viele Schiffe kamen in einem ganzen Jahr?', 'Zwei', 'Zwanzig', 'Zweihundert'] },
    runmaro: { sv: ['Vem var den jobbiga hyresgästen?', 'August Strindberg', 'Evert Taube', 'Carl Larsson'], en: ['Who was the difficult tenant?', 'August Strindberg', 'Evert Taube', 'Carl Larsson'], de: ['Wer war der schwierige Mieter?', 'August Strindberg', 'Evert Taube', 'Carl Larsson'] },
    ryssarna: { sv: ['Var bodde gumman som klarade sig?', 'På en ö i en sjö', 'I en grotta', 'I ett torn'], en: ['Where did the old woman who was fine live?', 'On an island in a lake', 'In a cave', 'In a tower'], de: ['Wo wohnte die alte Frau, der nichts passiert ist?', 'Auf einer Insel im See', 'In einer Höhle', 'In einem Turm'] },
    kalk: { sv: ['Vad bröt man på Runmarö till kyrkan i Stockholm?', 'Kalk', 'Guld', 'Kol'], en: ['What did they dig on Runmarö for the church in Stockholm?', 'Limestone', 'Gold', 'Coal'], de: ['Was hat man auf Runmarö für die Kirche in Stockholm abgebaut?', 'Kalk', 'Gold', 'Kohle'] },
    kvinnorna: { sv: ['Vad gjorde kvinnorna när lotsarna inte räckte till?', 'De lotsade själva', 'De tände eldar', 'De stängde hamnen'], en: ['What did the women do when there were not enough pilots?', 'They did the job', 'They lit fires', 'They closed the harbour'], de: ['Was machten die Frauen, als es zu wenige Lotsen gab?', 'Sie lotsten selbst', 'Sie machten Feuer', 'Sie schlossen den Hafen'] },
    strindberg: { sv: ['Var antecknade Strindberg?', 'Bakom ryggen', 'I hatten', 'På väggen'], en: ['Where did Strindberg take his notes?', 'Behind his back', 'In his hat', 'On the wall'], de: ['Wo hat Strindberg mitgeschrieben?', 'Hinter dem Rücken', 'Im Hut', 'An der Wand'] },
    ekno: { sv: ['Vad klättrade lotsarna upp i?', 'En tall', 'En mast', 'En skorsten'], en: ['What did the pilots climb?', 'A pine tree', 'A mast', 'A chimney'], de: ['Worauf sind die Lotsen geklettert?', 'Auf eine Kiefer', 'Auf einen Mast', 'Auf einen Schornstein'] },
    lotsliv: { sv: ['Vad slapp lotsarna göra?', 'Jaga varg', 'Ro', 'Gå i kyrkan'], en: ['What did the pilots not have to do?', 'Hunt wolves', 'Row', 'Go to church'], de: ['Was mussten die Lotsen nicht machen?', 'Wölfe jagen', 'Rudern', 'In die Kirche gehen'] },
    sandhamn: { sv: ['Vad tyckte tullchefen inte om?', 'Havet', 'Visor', 'Sill'], en: ['What did the head of the customs not like?', 'The sea', 'Songs', 'Herring'], de: ['Was mochte der Chef vom Zoll nicht?', 'Das Meer', 'Lieder', 'Hering'] },
    transtromer: { sv: ['Vad samlade Tomas Tranströmer på?', 'Insekter', 'Frimärken', 'Snäckor'], en: ['What did Tomas Tranströmer collect?', 'Insects', 'Stamps', 'Shells'], de: ['Was hat Tomas Tranströmer gesammelt?', 'Insekten', 'Briefmarken', 'Muscheln'] },
    isen: { sv: ['Hur tjock is klarar en av båtarna?', '25 centimeter', '2 centimeter', '2 meter'], en: ['How thick is the ice that one of the boats can take?', '25 centimetres', '2 centimetres', '2 metres'], de: ['Wie dickes Eis schafft eins der Schiffe?', '25 Zentimeter', '2 Zentimeter', '2 Meter'] },
  },
  vrango: {
    aspero: { sv: ['Vad kallas de som bor på Asperö?', 'Krabbor', 'Måsar', 'Sillar'], en: ['What are the people on Asperö called?', 'Crabs', 'Gulls', 'Herrings'], de: ['Wie nennt man die Leute auf Asperö?', 'Krabben', 'Möwen', 'Heringe'] },
    kopstadso: { sv: ['Hur får man hem maten på Kössö?', 'Med skottkärra', 'Med häst', 'Med helikopter'], en: ['How do you get your food home on Kössö?', 'By wheelbarrow', 'By horse', 'By helicopter'], de: ['Wie kommt auf Kössö der Einkauf nach Hause?', 'Mit der Schubkarre', 'Mit dem Pferd', 'Mit dem Hubschrauber'] },
    bratten: { sv: ['Vad hade madam Öberg, förutom värdshus?', 'En kägelbana', 'En biograf', 'Ett zoo'], en: ['What did Madam Öberg have, besides the inn?', 'A skittle alley', 'A cinema', 'A zoo'], de: ['Was hatte Madame Öberg, außer dem Gasthaus?', 'Eine Kegelbahn', 'Ein Kino', 'Einen Zoo'] },
    stena: { sv: ['Vad hette det första fartyget?', 'Dan', 'Titanic', 'Måsen'], en: ['What was the first ship called?', 'Dan', 'Titanic', 'The Gull'], de: ['Wie hieß das erste Schiff?', 'Dan', 'Titanic', 'Die Möwe'] },
    vrango: { sv: ['Vad fick lotsen och hans fru?', 'Varsin silverbägare', 'En egen ö', 'Varsin häst'], en: ['What did the pilot and his wife get?', 'A silver cup each', 'Their own island', 'A horse each'], de: ['Was bekamen der Lotse und seine Frau?', 'Jeder einen Silberbecher', 'Eine eigene Insel', 'Jeder ein Pferd'] },
    melkorka: { sv: ['Vem var den tysta kvinnan, egentligen?', 'En prinsessa', 'En spion', 'En häxa'], en: ['Who was the silent woman, really?', 'A princess', 'A spy', 'A witch'], de: ['Wer war die stumme Frau in Wirklichkeit?', 'Eine Prinzessin', 'Eine Spionin', 'Eine Hexe'] },
    lotsracet: { sv: ['Vilken lots fick jobbet?', 'Den som hann först', 'Den äldsta', 'Den starkaste'], en: ['Which pilot got the job?', 'The first one there', 'The oldest', 'The strongest'], de: ['Welcher Lotse bekam die Arbeit?', 'Wer zuerst da war', 'Der älteste', 'Der stärkste'] },
    bremer: { sv: ['Vad smugglade Ernst Bremer?', 'Sprit', 'Ost', 'Katter'], en: ['What did Ernst Bremer smuggle?', 'Liquor', 'Cheese', 'Cats'], de: ['Was hat Ernst Bremer geschmuggelt?', 'Schnaps', 'Käse', 'Katzen'] },
    teet: { sv: ['Vad hade skeppen med sig hem från Kina, mest av allt?', 'Te', 'Ris', 'Pandor'], en: ['What did the ships bring home from China, most of all?', 'Tea', 'Rice', 'Pandas'], de: ['Was brachten die Schiffe vor allem aus China mit?', 'Tee', 'Reis', 'Pandas'] },
  },
  resan1719: {
    eldar: { sv: ['Hur spred sig larmet mellan öarna?', 'Med stora eldar', 'Med brevduvor', 'Med trumpeter'] },
    brev: { sv: ['Vad spikade ryssarna upp på kyrkorna?', 'Ett brev från tsaren', 'En karta', 'En flagga'] },
    fjard: { sv: ['Hur tog sig galärerna in där det var grunt?', 'Man rodde', 'Med ångmaskin', 'Hästar drog dem'] },
    skog: { sv: ['Vad saknade prästen i skogen?', 'Skor', 'Hatt', 'Glasögon'] },
    ekno: { sv: ['Hur många gårdar fanns kvar på Eknö på kvällen?', 'Ingen', 'Sex', 'Tre'] },
    ugnar: { sv: ['Vad tror man att ryssarna byggde av sten?', 'Ugnar', 'En bro', 'Ett slott'] },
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
  const f = SPORT[linje][id], rad = f?.[sprak]
  if (!f || !rad || (barn && !f.barn)) return null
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
