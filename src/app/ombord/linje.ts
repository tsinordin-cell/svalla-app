import { BARN } from './fler'
import { VAXHOLM_BARN } from './vaxholmbarn'
import { KANNETECKEN, type Klipp, type Ord, type Riktning, type Sprak, type Tur } from './data'
import { dela } from './dela'
import { LINJER, VAXHOLM } from './linjer'
import type { Linje } from './linjetyp'

// Varje funktion tar linjen sist. Utan den gäller den första linjen, till Vaxholm.

/** Rät linje mellan punkterna i en stigande tabell. */
function mellan(tabell: Array<[number, number]>, x: number): number {
  for (let i = 1; i < tabell.length; i++) {
    const p = tabell[i - 1]!, q = tabell[i]!
    if (x <= q[0]) return p[1] + ((x - p[0]) / (q[0] - p[0] || 1)) * (q[1] - p[1])
  }
  return tabell[tabell.length - 1]![1]
}

/** Hela resan i minuter. Hemresan kan ta en minut mer eller mindre än resan ut. */
export const turMin = (tur: Tur, riktning: Riktning, l: Linje = VAXHOLM): number => tabell(tur, riktning, l).at(-1)![1]

function tabell(tur: Tur, riktning: Riktning, l: Linje): Array<[number, number]> {
  const t = l.tider[riktning]
  return t[tur] ?? t[l.turer[0]]!
}

/** Var båten är efter så här många minuter, i kilometer från linjens start. */
export function kmVid(minut: number, tur: Tur, riktning: Riktning, l: Linje = VAXHOLM): number {
  const m = riktning === 'ut' ? minut : turMin(tur, riktning, l) - minut
  const vand = tabell(tur, riktning, l).map(([km, min]): [number, number] => [min, km])
  return Math.min(l.langdKm, Math.max(0, mellan(vand, Math.max(0, m))))
}

/** Minuter från avgång när båten är här. */
export function minutVid(km: number, tur: Tur, riktning: Riktning, l: Linje = VAXHOLM): number {
  const m = mellan(tabell(tur, riktning, l), Math.min(l.langdKm, Math.max(0, km)))
  return riktning === 'ut' ? m : turMin(tur, riktning, l) - m
}

export function plats(km: number, l: Linje = VAXHOLM): [number, number] {
  const RUTT = l.rutt
  for (let i = 1; i < RUTT.length; i++) {
    const a = RUTT[i - 1]!, b = RUTT[i]!
    if (km <= b[2]) {
      const f = (km - a[2]) / (b[2] - a[2] || 1)
      return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]
    }
  }
  const s = RUTT[RUTT.length - 1]!
  return [s[0], s[1]]
}

/**
 * Närmaste punkt på linjen från telefonens position. Där båten vänder vid en brygga ligger vägen in och vägen ut
 * bredvid varandra. Då väljs den som är närmast förra läget.
 */
/**
 * Där båten bör vara vid nästa position. Vid några bryggor går båten ut samma väg som den kom in, så platsen passar på två
 * ställen på linjen. Utgick man bara från förra platsen kunde den fastna på fel ben, och då gick turen baklänges.
 */
export const framat = (km: number, riktning: Riktning): number => km + (riktning === 'ut' ? 0.03 : -0.03)

export function motLinjen(lat: number, lng: number, l: Linje = VAXHOLM, forraKm?: number): { km: number; bortKm: number } {
  const RUTT = l.rutt, nara = l.vandplatser && forraKm !== undefined ? forraKm : null
  const poang = (km: number, d: number) => d + (nara === null ? 0 : 0.08 * Math.min(1, Math.abs(km - nara)))
  const ky = 111.32, kx = 111.32 * Math.cos((l.lat0 * Math.PI) / 180)
  let bast = { km: 0, bortKm: Infinity }
  for (let i = 1; i < RUTT.length; i++) {
    const a = RUTT[i - 1]!, b = RUTT[i]!
    const bx = (b[1] - a[1]) * kx, by = (b[0] - a[0]) * ky
    const px = (lng - a[1]) * kx, py = (lat - a[0]) * ky
    const f = Math.min(1, Math.max(0, (px * bx + py * by) / (bx * bx + by * by || 1)))
    const d = Math.hypot(px - f * bx, py - f * by)
    const km = a[2] + f * (b[2] - a[2])
    if (poang(km, d) < (bast.bortKm === Infinity ? Infinity : poang(bast.km, bast.bortKm))) bast = { km, bortKm: d }
  }
  return bast
}

/** Snabbaste båten på linjen, med marginal, i kilometer per minut. */
const SNABBAST = 1.2
/**
 * Telefoner hoppar ibland flera hundra meter. Ett hopp som båten inte kan ha gjort räknas inte,
 * annars berättar Thorkel om fel ö.
 */
export function rimligt(forra: { km: number; vid: number } | null, km: number, vid: number, osakerM: number): boolean {
  if (osakerM > 400) return false
  return !forra || Math.abs(km - forra.km) <= 0.35 + (SNABBAST * Math.max(0, vid - forra.vid)) / 60_000
}

/** Vilka klipp hör till var båten är just nu? Används när telefonens position styr. */
export function klippHar(km: number, riktning: Riktning, klipp: Klipp, l: Linje = VAXHOLM): boolean {
  if (klipp.km === undefined) return true
  const start = l.plan[riktning][l.turer[0]]!.find(p => p[0] === klipp.id)?.[1]
  if (start === undefined) return false
  const borjar = kmVid(start, l.turer[0], riktning, l)
  return riktning === 'ut' ? km >= borjar - 0.05 && km <= klipp.km + 0.6 : km <= borjar + 0.05 && km >= (klipp.kmHem ?? klipp.km) - 0.6
}

/** Så långt hinner båten medan skeppsklockan klingar ut, i kilometer. */
const UNDER_KLOCKAN = 0.012
/** Var båten är när han börjar tala, om klockan ringer nu. */
export const efterKlockan = (km: number, riktning: Riktning): number => km + (riktning === 'ut' ? 1 : -1) * UNDER_KLOCKAN
/**
 * Ska han börja nu? På båten kommer positionen lite före eller efter planen. Pekar han åt ett håll väntar han tills ön ligger där,
 * annars skulle han behöva hoppa över sin första mening. Kommer den aldrig dit, för att man klev på sent, börjar han ändå.
 */
export function dagsFor(k: Klipp, rader: string[], km: number, riktning: Riktning, l: Linje): boolean {
  if (!klippHar(km, riktning, k, l)) return false
  if (!pekarForst(rader) || k.lat === undefined) return true
  const fram = riktning === 'ut' ? 1 : -1, da = efterKlockan(km, riktning)
  if (pekarRatt(k, da, riktning, l)) return true
  for (let x = da; klippHar(x, riktning, k, l) && x >= 0 && x <= l.langdKm; x += fram * 0.02) if (pekarRatt(k, x, riktning, l)) return false
  return true
}

const SIDA: Record<Sprak, { h: string; v: string }> = {
  sv: { h: 'Till höger', v: 'Till vänster' },
  en: { h: 'On your right', v: 'On your left' },
  de: { h: 'Rechts', v: 'Links' },
}
const RAKT_FRAM: Record<Sprak, string> = { sv: 'Rakt fram', en: 'Straight ahead', de: 'Geradeaus' }

/** Texten på rätt språk. Saknas tyskan blir det engelska, aldrig tomt. */
export const ord = (o: Ord, sprak: Sprak): string => o[sprak] ?? o.en

function arHoger(k: Klipp, riktning: Riktning): boolean {
  return (k.sida === 'h') === (riktning === 'ut')
}

/** Var kameran står när hela linjen ska synas i en ruta som är w gånger h pixlar, med luft upptill och en panel nedtill. */
export function oversikt(l: Linje, w: number, h: number, topp: number, botten: number): { c: [number, number]; z: number } {
  const { c, z } = ryms([...l.rutt.map(r => [r[1], r[0]] as [number, number]), ...l.klipp.filter(k => k.lat !== undefined).map(k => [k.lng!, k.lat!] as [number, number])], w, h, topp, botten)
  return { c, z: Math.max(9, z) }
}

/** Så nära det går, men alla punkter ska synas. Punkterna är [lng, lat]. */
export function ryms(p: Array<[lng: number, lat: number]>, w: number, h: number, topp: number, botten: number): { c: [number, number]; z: number } {
  const lng = p.map(x => x[0]), lat = p.map(x => x[1])
  const v = Math.min(...lng), o = Math.max(...lng), s = Math.min(...lat), n = Math.max(...lat)
  const y = (la: number) => Math.log(Math.tan(Math.PI / 4 + (la * Math.PI) / 360))
  const zx = Math.log2((Math.max(120, w - 120) * 360) / (512 * Math.max(0.01, o - v)))
  const zy = Math.log2((Math.max(120, h - topp - botten - 130) * 2 * Math.PI) / (512 * Math.max(0.0002, y(n) - y(s))))
  return { c: [(v + o) / 2, (s + n) / 2], z: Math.min(12.5, zx, zy + 0.1) }
}

/** Manusets stycken, med rätt sida ifylld. */
function stycken(k: Klipp, sprak: Sprak, riktning: Riktning, barn: boolean): string[] {
  const hem = { sv: k.svhem, en: k.enhem, de: k.dehem }[sprak]
  const rad = (barn && (sprak === 'sv' ? VAXHOLM_BARN[k.id]?.[riktning].text : BARN[k.id]?.en)) || (riktning === 'hem' && hem ? hem : k[sprak] ?? k.en)
  const sida = SIDA[sprak][arHoger(k, riktning) ? 'h' : 'v']
  return rad.map(m => m.replace('{sida}', sida).replace('{sidan}', sida.toLowerCase()))
}

/** Allt han säger, en mening i taget. Varje mening har en tid i inspelningen. */
export const meningar = (k: Klipp, sprak: Sprak, riktning: Riktning, barn = false): string[] => stycken(k, sprak, riktning, barn).flatMap(dela)

/** Vilken mening ett stycke börjar med. Minus räknas från slutet. */
export function meningVid(k: Klipp, sprak: Sprak, riktning: Riktning, barn: boolean, stycke: number): number {
  return stycken(k, sprak, riktning, barn).slice(0, stycke).flatMap(dela).length
}

/** Gåtans svar, utan det han säger före och efter. I barnspåret upprepas gåtan först. */
export function svaret(l: Linje, sprak: Sprak, riktning: Riktning, barn: boolean): { fran: number; text: string[] } {
  const k = l.klipp.find(x => x.id === l.svar.id)!, fran = meningVid(k, sprak, riktning, barn, barn ? 2 : l.svar.fran)
  return { fran, text: meningar(k, sprak, riktning, barn).slice(fran, l.svar.till === undefined ? undefined : meningVid(k, sprak, riktning, barn, l.svar.till)) }
}

const PEKAR = /vänster|höger|on (your|the) (left|right)|\blinks\b|\brechts\b/i
/** Börjar han med att peka åt vänster eller höger? Den meningen sägs bara när ön ligger där. */
export const pekarForst = (rader: string[]): boolean => PEKAR.test(rader[0] ?? '')

/** Säger att man åker samma väg. Det stämmer bara ombord och inte på kartans ansikten. */
export const BARA_OMBORD = /samma väg som du|same way as you|same trip as you|denselben Weg gefahren wie du/i

/** Så många grader från fören ön ligger, räknat åt den sida han pekar, och hur långt bort. */
export function lagetFor(k: Klipp, km: number, riktning: Riktning, l: Linje): { grader: number; km: number } {
  const [lat, lng] = mjukPlats(km, l), a = avstand(lat, lng, k.lat!, k.lng!)
  const v = ((a.kurs - mjukKurs(km, l)) / RAD + (riktning === 'hem' ? 180 : 0)) * (arHoger(k, riktning) ? 1 : -1)
  return { grader: ((((v + 180) % 360) + 360) % 360) - 180, km: a.km }
}

/** Ön måste ligga ungefär tvärs och nära när han säger vänster eller höger (Max 2026-12-30). */
export const TVARS: [fran: number, till: number] = [45, 110]
/** Snett bakom båten. */
const BAKOM: typeof TVARS = [100, 165]
/** En stor ö syns länge efter att man har åkt förbi, i kilometer. */
const BAKOM_KM = 5
export function pekarRatt(k: Klipp, km: number, riktning: Riktning, l: Linje): boolean {
  if (k.lat === undefined || k.lng === undefined) return false
  const h = lagetFor(k, km, riktning, l), narmast = motLinjen(k.lat, k.lng, l).bortKm, [fran, till] = k.bakom === riktning ? BAKOM : TVARS
  return h.grader >= fran && h.grader <= till && h.km <= (k.bakom === riktning ? BAKOM_KM : Math.max(narmast * 2, narmast + 0.25))
}

/** Vart man ska titta just nu, eller null när ön inte ligger åt något bestämt håll. */
export function pilen(k: Klipp, km: number, riktning: Riktning, l: Linje): 'h' | 'v' | 'fram' | null {
  if (k.lat === undefined || k.utanPek?.includes(riktning)) return null
  if (rakt(k, riktning)) return Math.abs(lagetFor(k, km, riktning, l).grader) < 45 ? 'fram' : null
  return pekarRatt(k, km, riktning, l) ? sidaFor(k, riktning) : null
}

/** Ligger ön fortfarande tydligt åt sidan, fast båten har hunnit en bit förbi? */
export function kvarAtSidan(k: Klipp, km: number, riktning: Riktning, l: Linje): boolean {
  const g = lagetFor(k, km, riktning, l).grader
  return g > 25 && g < 145
}

/** De första sekunderna som hoppas över, när ön inte ligger där han pekar. */
export function hoppaOver(k: Klipp, rader: string[], tider: number[] | undefined, km: number, riktning: Riktning, l: Linje): number {
  return pekarForst(rader) && !pekarRatt(k, km, riktning, l) ? tider?.[1] ?? 0 : 0
}

/** Målet dyker upp rakt fram. */
const rakt = (k: Klipp, riktning: Riktning) => (k.id === 'vaxholm' || k.id === 'sandhamn') && riktning === 'ut'

export function vartTitta(k: Klipp, sprak: Sprak, riktning: Riktning): string {
  if (!k.sida || k.utanPek?.includes(riktning)) return ''
  if (rakt(k, riktning)) return RAKT_FRAM[sprak]
  if (k.bakom === riktning) return `Snett bakom, ${SIDA.sv[arHoger(k, riktning) ? 'h' : 'v'].toLowerCase()}`
  return SIDA[sprak][arHoger(k, riktning) ? 'h' : 'v']
}

/** Hur man vet att det är rätt ö. */
export const kannetecken = (k: Klipp, sprak: Sprak, l: Linje = VAXHOLM): string => {
  const o = l.kannetecken?.[k.id] ?? KANNETECKEN[k.id]
  return o ? ord(o, sprak) : ''
}

/** Rösten läser årtalen som ord. I bild står de med siffror. */
const ARTAL: Record<string, string> = {
  artonhundrafyrtiofem: '1845', nittonhundranittio: '1990', nittonhundraett: '1901', nittonhundrafyrtio: '1940',
  nittonhundratre: '1903', nittonhundranittiotvå: '1992', artonhundrasjuttiofyra: '1874', sextonhundratolv: '1612',
  sjuttonhundranitton: '1719', etthundrafemtiosex: '156', nittonhundrafyrtiosju: '1947', nittonhundranittioett: '1991',
  nittonhundrafyrtiosex: '1946', nittonhundranittiofem: '1995', nittonhundrasjuttiotre: '1973', nittonhundrasjuttiofyra: '1974',
  nittonhundranittiosju: '1997', nittonhundra: '1900', sjuttonhundratjugotalet: '1720-talet', tvåtusentalet: '2000-talet',
  sextonhundrasextiotalet: '1660-talet', artonhundrasjuttiotalet: '1870-talet', sextonhundratalet: '1600-talet', nittonhundrasju: '1907', nittonhundrasex: '1906', sextonhundra: '1 600',
  trettiotusen: '30 000', artonhundrasextiotalet: '1860-talet', artonhundratalet: '1800-talet', trettiotalet: '30-talet', tjugohundratjugoett: '2021',
  artonhundratrettio: '1830', artonhundrafemtiotalet: '1850-talet', sjuttonhundratalet: '1700-talet', tolvhundratalet: '1200-talet',
}
const ARTAL_EN: Array<[RegExp, string]> = [
  [/nineteen ninety one/i, '1991'], [/nineteen ninety five/i, '1995'], [/nineteen ninety seven/i, '1997'], [/nineteen forty six/i, '1946'],
  [/nineteen seventy three/i, '1973'], [/nineteen seventy four/i, '1974'], [/nineteen thirties/i, '1930s'], [/seventeen twenties/i, '1720s'],
  [/early two thousands/i, 'early 2000s'], [/nineteen hundred\b/i, '1900'], [/sixteen sixties/i, '1660s'], [/eighteen sixties/i, '1860s'], [/eighteen seventies/i, '1870s'], [/twenty twenty one/i, '2021'], [/nineteen oh seven/i, '1907'],
  [/thirty thousand/i, '30,000'], [/late eighteen hundreds/i, 'late 1800s'], [/sixteen hundreds/i, '1600s'], [/sixteen hundred/i, '1,600'],
  [/eighteen forty five/i, '1845'], [/nineteen ninety two/i, '1992'], [/nineteen ninety/i, '1990'],
  [/nineteen oh one/i, '1901'], [/nineteen oh three/i, '1903'], [/nineteen forty/i, '1940'],
  [/eighteen seventy four/i, '1874'], [/sixteen twelve/i, '1612'], [/seventeen nineteen/i, '1719'],
  [/(one|a) hundred and fifty six/i, '156'],
  [/twelve hundreds/i, '1200s'], [/seventeen hundreds/i, '1700s'], [/eighteen fifties/i, '1850s'], [/eighteen thirty\b/i, '1830'],
]
const ETTOR_DE = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn']
const TIOTAL_DE = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig']
const TAL_DE: Array<[RegExp, string]> = [
  [/zweitausendeinundzwanzig/i, '2021'], [/dreißigtausend/i, '30.000'], [/sechzehnhundert Fässer/i, '1.600 Fässer'], [/hundertsechsundfünfzig Kanonen/i, '156 Kanonen'],
]
/** Fotona ligger som 1280 bildpunkter. Här väljs den storlek som faktiskt visas. */
export const fotoUrl = (url: string, bredd: 330 | 500 | 960) => url.replace('/1280px-', `/${bredd}px-`)
/** Vykortet är 128 brett i mobilen och 300 på dator. */
export const vykortUrl = (url: string) => fotoUrl(url, typeof window !== 'undefined' && window.innerWidth >= 900 ? 960 : 500)

/** Tyska årtal från 1100 till 1999. Jämna hundratal är oftast antal och står kvar som ord. */
function artalDe(helt: string, hundra: string, slut: string, er = ''): string {
  const n = Array.from({ length: 100 }, (_, i) => i < 20 ? ETTOR_DE[i]! : (i % 10 ? `${ETTOR_DE[i % 10]}und` : '') + TIOTAL_DE[Math.floor(i / 10)]!)
  const a = ETTOR_DE.indexOf(hundra.toLowerCase()), b = slut === 'eins' ? 1 : n.indexOf(slut)
  return a < 11 || b < 1 ? helt : `${a}${String(b).padStart(2, '0')}${er}`
}

export function skrift(mening: string, sprak: Sprak): string {
  if (sprak === 'de') return TAL_DE.reduce((s, [r, t]) => s.replace(r, t), mening).replace(/([A-Za-zäöüß]+)hundert([a-zäöüß]+?)(er)?(?![a-zäöüß])/g, artalDe)
  if (sprak === 'en') return ARTAL_EN.reduce((s, [r, t]) => s.replace(r, t), mening)
  return mening.replace(/[A-Za-zÅÄÖåäö]+/g, ord => ARTAL[ord.toLowerCase()] ?? ord)
}

const RAD = Math.PI / 180
const KM_PER_GRAD = 111.32

/** Platsen på linjen med rundade hörn: vägt medel över en halv kilometer, så att båten svänger mjukt. */
export function mjukPlats(km: number, l: Linje = VAXHOLM): [number, number] {
  const bredd = l.mjuk ?? 1
  let lat = 0, lng = 0, vikt = 0
  for (let d = -0.28; d <= 0.281; d += 0.07) {
    const w = 1 - Math.abs(d) / 0.35
    const p = plats(Math.min(l.langdKm, Math.max(0, km + d * bredd)), l)
    lat += p[0] * w
    lng += p[1] * w
    vikt += w
  }
  return [lat / vikt, lng / vikt]
}

/** Kursen på väg ut, i radianer medurs från norr. */
export function mjukKurs(km: number, l: Linje = VAXHOLM): number {
  const a = mjukPlats(Math.max(0, km - 0.06), l), b = mjukPlats(Math.min(l.langdKm, km + 0.06), l)
  return Math.atan2((b[1] - a[1]) * Math.cos(a[0] * RAD), b[0] - a[0])
}

/** Punkten så här många meter åt höger och framåt, sett längs kursen. Svaret är [longitud, latitud]. */
export function tillPunkt(lat: number, lng: number, kursen: number, hoger: number, fram: number): [number, number] {
  const n = fram * Math.cos(kursen) - hoger * Math.sin(kursen)
  const o = fram * Math.sin(kursen) + hoger * Math.cos(kursen)
  return [lng + o / (KM_PER_GRAD * 1000 * Math.cos(lat * RAD)), lat + n / (KM_PER_GRAD * 1000)]
}

/** Vilken sida av båten platsen ligger på i färdriktningen. */
export const sidaFor = (k: Klipp, riktning: Riktning): 'h' | 'v' => (arHoger(k, riktning) ? 'h' : 'v')

/** Hur länge det är kvar, i ord. Vad som väntar är nästa historia, eller att båten är framme. */
export function omTid(minuter: number, sprak: Sprak, vad: 'historia' | 'framme' = 'historia'): string {
  const m = Math.round(minuter)
  const h = vad === 'historia'
  if (sprak === 'en') return `${h ? 'Next story' : 'Arriving'} ${m < 1 ? 'any moment' : m === 1 ? 'in a minute' : `in ${m} minutes`}`
  if (sprak === 'de') return `${h ? 'Nächste Geschichte' : 'Ankunft'} ${m < 1 ? 'gleich' : m === 1 ? 'in einer Minute' : `in ${m} Minuten`}`
  return `${h ? 'Nästa historia' : 'Framme'} ${m < 1 ? 'strax' : m === 1 ? 'om en minut' : `om ${m} minuter`}`
}

/** Meningen som sägs visas stort. De längsta blir lite mindre, så att knapparna ligger kvar på skärmen. */
export const storText = (mening: string): string => (mening.length > 140 ? 'ob-text ob-text-stor ob-text-lang' : 'ob-text ob-text-stor')

/** Så länge tar klippet ungefär, i sekunder. Samma takt som när texten läses utan inspelning. */
export const langd = (rader: string[]): number => rader.reduce((s, r) => s + r.split(/\s+/).length / 2.2 + 0.35, 0)

/** Så nära ska man vara i en egen båt innan Thorkel börjar, i kilometer. */
export const NARA_KM = 0.9

/** Avstånd i kilometer och kurs i radianer från norr. */
export function avstand(lat: number, lng: number, tillLat: number, tillLng: number): { km: number; kurs: number } {
  const n = (tillLat - lat) * KM_PER_GRAD, o = (tillLng - lng) * KM_PER_GRAD * Math.cos(lat * RAD)
  return { km: Math.hypot(n, o), kurs: Math.atan2(o, n) }
}

/**
 * Egen båt, utan linje: närmaste plats som inte är hörd och som inte redan ligger akterut.
 * Sidan räknas från båtens kurs.
 */
export function iNarheten(lat: number, lng: number, kurs: number, horda: ReadonlySet<string>, platser: Klipp[]): { klipp: Klipp; km: number; sida: 'h' | 'v' } | null {
  let bast: { klipp: Klipp; km: number; sida: 'h' | 'v' } | null = null
  for (const k of platser) {
    if (k.lat === undefined || k.lng === undefined || horda.has(k.id)) continue
    const a = avstand(lat, lng, k.lat, k.lng)
    const vinkel = Math.atan2(Math.sin(a.kurs - kurs), Math.cos(a.kurs - kurs))
    // Han pekar åt sidan. Då får ön inte ligga rakt fram eller bakom.
    if (a.km > NARA_KM || Math.abs(vinkel) < TVARS[0] * RAD || Math.abs(vinkel) > TVARS[1] * RAD) continue
    if (!bast || a.km < bast.km) bast = { klipp: k, km: a.km, sida: vinkel >= 0 ? 'h' : 'v' }
  }
  return bast
}

/** Under den här farten är telefonens egen kurs inte att lita på, i meter per sekund. */
const KURS_FART = 1.5
export type KursMinne = { fran: { lat: number; lng: number } | null; kurs: number | null }
/**
 * Vart en egen båt är på väg, i radianer. Telefonens egen kurs gäller när båten rör sig. Finns den inte räknas kursen mellan två
 * platser, och ju sämre position desto längre emellan. Annars blir några meters fel i positionen till fel sida.
 */
export function egenKurs(m: KursMinne, p: { latitude: number; longitude: number; accuracy?: number | null; heading?: number | null; speed?: number | null }): number | null {
  const har = { lat: p.latitude, lng: p.longitude }
  if (typeof p.heading === 'number' && Number.isFinite(p.heading) && (p.speed ?? 0) >= KURS_FART) { m.kurs = p.heading * RAD; m.fran = har; return m.kurs }
  m.fran ??= har
  const a = avstand(m.fran.lat, m.fran.lng, har.lat, har.lng)
  if (a.km >= Math.max(0.06, (5 * (p.accuracy ?? 10)) / 1000)) { m.kurs = a.kurs; m.fran = har }
  return m.kurs
}

/** Den inspelning som säger rätt sida. Turens röst finns i två varianter, en per håll. */
export const hallFor = (k: Klipp, sida: 'h' | 'v'): Riktning => (k.sida === sida ? 'ut' : 'hem')

/** Så nära en kaj står man och väntar på båten, i kilometer. */
const VID_KAJ_KM = 1.5
/** Längre bort än så här från linjen är man inte ombord. */
export const LANGT_BORT_KM = 1.5

/**
 * Vilken tur och vilket håll, ur en enda position. Vid en ändkaj åker man därifrån.
 * Mitt på linjen avgör kursen, om båten rör sig. Går det inte att säga säkert lämnas svaret tomt, och sidan frågar.
 */
export function gissaTur(p: { latitude: number; longitude: number; heading?: number | null; speed?: number | null }): { linje: Linje; riktning: Riktning | null } | null {
  let bast: { linje: Linje; km: number; bortKm: number } | null = null
  for (const linje of LINJER) {
    const har = motLinjen(p.latitude, p.longitude, linje)
    if (har.bortKm <= LANGT_BORT_KM && (!bast || har.bortKm < bast.bortKm)) bast = { linje, ...har }
  }
  if (!bast) return null
  const { linje, km } = bast
  const vidKaj: Riktning | null = km <= VID_KAJ_KM ? 'ut' : km >= linje.langdKm - VID_KAJ_KM ? 'hem' : null
  // Ligger båten still vid en kaj ska den ut. Åker den säger kursen mer: många startar strax före framkomsten.
  if (p.heading == null || Number.isNaN(p.heading) || (p.speed ?? 0) < 3) return { linje, riktning: vidKaj }
  const [aLat, aLng] = plats(km - 0.3, linje), [bLat, bLng] = plats(km + 0.3, linje)
  const kurs = Math.atan2((bLng - aLng) * Math.cos((aLat * Math.PI) / 180), bLat - aLat)
  const med = Math.cos(kurs - (p.heading * Math.PI) / 180)
  // Tvärs mot linjen säger inget om hållet.
  return { linje, riktning: med > 0.5 ? 'ut' : med < -0.5 ? 'hem' : vidKaj }
}

/** Så långt åt fel håll ska båten ha åkt innan vi är säkra, i kilometer. */
const FEL_HALL_KM = 0.35
/** Så länge ska det se fel ut innan han byter, i sekunder. Telefonen kan hoppa. */
export const SAKER_SEK = 25
/** Så här kort in på resan räknas läget som början, i minuter kvar till slutet. */
const VID_SLUTET = 1.5
/**
 * Har man valt fel håll? Antingen står man vid kajen man ska till, eller så åker båten bakåt. `forst` är den första
 * positionen på resan. Utan det här säger han "välkommen fram" när man lägger ut, och pekar åt fel håll hela vägen.
 */
export function felHall(forst: number, km: number, tur: Tur, riktning: Riktning, l: Linje): boolean {
  const fram = (km - forst) * (riktning === 'ut' ? 1 : -1)
  if (l.vandplatser && Math.abs(fram) < 1 && fram > -1) return turMin(tur, riktning, l) - minutVid(forst, tur, riktning, l) < VID_SLUTET && fram > -0.05 && fram < 0.05
  return fram < -FEL_HALL_KM || turMin(tur, riktning, l) - minutVid(forst, tur, riktning, l) < VID_SLUTET
}

/** Var resan började: mitten av de fem första positionerna. Den allra första kan ligga hundratals meter fel. */
export const borjan = (km: number[]): number | null => (km.length < 5 ? null : km.slice(0, 5).sort((a, b) => a - b)[2]!)

/** Så länge får telefonen ligga stilla, eller vara långt från linjen, innan han undrar om man har klivit av. I minuter. */
export const STILLA_MIN = 12, BORTA_MIN = 3
/** Ligger båten still vid startkajen väntar man på avgång. Då är det inget konstigt. */
export function klivitAv(o: { stillaMin: number; bortaMin: number; km: number; riktning: Riktning; l: Linje }): boolean {
  const start = o.riktning === 'ut' ? o.km : o.l.langdKm - o.km
  return o.bortaMin >= BORTA_MIN || (o.stillaMin >= STILLA_MIN && start > 0.4)
}
