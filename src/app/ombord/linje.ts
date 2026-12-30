import { BARN } from './fler'
import { KANNETECKEN, LANGD_KM, PLAN, RUTT, TIDER, type Klipp, type Riktning, type Sprak, type Tur } from './data'

/** Rät linje mellan punkterna i en stigande tabell. */
function mellan(tabell: Array<[number, number]>, x: number): number {
  for (let i = 1; i < tabell.length; i++) {
    const p = tabell[i - 1]!, q = tabell[i]!
    if (x <= q[0]) return p[1] + ((x - p[0]) / (q[0] - p[0] || 1)) * (q[1] - p[1])
  }
  return tabell[tabell.length - 1]![1]
}

/** Var båten är efter så här många minuter, i kilometer från Strömkajen. */
export function kmVid(minut: number, tur: Tur, riktning: Riktning): number {
  const m = riktning === 'ut' ? minut : Number(tur) - minut
  const vand = TIDER[tur].map(([km, min]): [number, number] => [min, km])
  return Math.min(LANGD_KM, Math.max(0, mellan(vand, Math.max(0, m))))
}

/** Minuter från avgång när båten är här. */
export function minutVid(km: number, tur: Tur, riktning: Riktning): number {
  const m = mellan(TIDER[tur], Math.min(LANGD_KM, Math.max(0, km)))
  return riktning === 'ut' ? m : Number(tur) - m
}

export function plats(km: number): [number, number] {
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

/** Närmaste punkt på linjen från telefonens position. */
export function motLinjen(lat: number, lng: number): { km: number; bortKm: number } {
  const ky = 111.32, kx = 111.32 * Math.cos((59.36 * Math.PI) / 180)
  let bast = { km: 0, bortKm: Infinity }
  for (let i = 1; i < RUTT.length; i++) {
    const a = RUTT[i - 1]!, b = RUTT[i]!
    const bx = (b[1] - a[1]) * kx, by = (b[0] - a[0]) * ky
    const px = (lng - a[1]) * kx, py = (lat - a[0]) * ky
    const f = Math.min(1, Math.max(0, (px * bx + py * by) / (bx * bx + by * by || 1)))
    const d = Math.hypot(px - f * bx, py - f * by)
    if (d < bast.bortKm) bast = { km: a[2] + f * (b[2] - a[2]), bortKm: d }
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
export function klippHar(km: number, riktning: Riktning, klipp: Klipp): boolean {
  if (klipp.km === undefined) return true
  const start = PLAN[riktning]['55'].find(p => p[0] === klipp.id)?.[1]
  if (start === undefined) return false
  const borjar = kmVid(start, '55', riktning)
  return riktning === 'ut' ? km >= borjar - 0.05 && km <= klipp.km + 0.6 : km <= borjar + 0.05 && km >= klipp.km - 0.6
}

const SIDA: Record<Sprak, { h: string; v: string }> = {
  sv: { h: 'Till höger', v: 'Till vänster' },
  en: { h: 'On your right', v: 'On your left' },
}

function arHoger(k: Klipp, riktning: Riktning): boolean {
  return (k.sida === 'h') === (riktning === 'ut')
}

export function meningar(k: Klipp, sprak: Sprak, riktning: Riktning, barn = false): string[] {
  const hem = sprak === 'sv' ? k.svhem : k.enhem
  const rad = (barn && BARN[k.id]?.[sprak]) || (riktning === 'hem' && hem ? hem : k[sprak])
  const sida = SIDA[sprak][arHoger(k, riktning) ? 'h' : 'v']
  return rad.map(m => m.replace('{sida}', sida).replace('{sidan}', sida.toLowerCase()))
}

export function vartTitta(k: Klipp, sprak: Sprak, riktning: Riktning): string {
  if (!k.sida) return ''
  if (k.id === 'vaxholm' && riktning === 'ut') return sprak === 'sv' ? 'Rakt fram' : 'Straight ahead'
  return SIDA[sprak][arHoger(k, riktning) ? 'h' : 'v']
}

/** Hur man vet att det är rätt ö. */
export const kannetecken = (k: Klipp, sprak: Sprak): string => KANNETECKEN[k.id]?.[sprak] ?? ''

/** Rösten läser årtalen som ord. I bild står de med siffror. */
const ARTAL: Record<string, string> = {
  artonhundrafyrtiofem: '1845', nittonhundranittio: '1990', nittonhundraett: '1901', nittonhundrafyrtio: '1940',
  nittonhundratre: '1903', nittonhundranittiotvå: '1992', artonhundrasjuttiofyra: '1874', sextonhundratolv: '1612',
  sjuttonhundranitton: '1719', etthundrafemtiosex: '156', nittonhundrafyrtiosju: '1947', nittonhundranittioett: '1991',
  nittonhundrafyrtiosex: '1946', nittonhundranittiofem: '1995', nittonhundrasjuttiotre: '1973', nittonhundrasjuttiofyra: '1974',
  nittonhundranittiosju: '1997', nittonhundra: '1900', sjuttonhundratjugotalet: '1720-talet', tvåtusentalet: '2000-talet',
  sextonhundrasextiotalet: '1660-talet', artonhundrasjuttiotalet: '1870-talet', sextonhundratalet: '1600-talet', nittonhundrasju: '1907', nittonhundrasex: '1906', sextonhundra: '1 600',
  trettiotusen: '30 000', artonhundrasextiotalet: '1860-talet', artonhundratalet: '1800-talet', trettiotalet: '30-talet', tjugohundratjugoett: '2021',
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
]
export function skrift(mening: string, sprak: Sprak): string {
  if (sprak === 'en') return ARTAL_EN.reduce((s, [r, t]) => s.replace(r, t), mening)
  return mening.replace(/[A-Za-zÅÄÖåäö]+/g, ord => ARTAL[ord.toLowerCase()] ?? ord)
}

const RAD = Math.PI / 180
const KM_PER_GRAD = 111.32

/** Platsen på linjen med rundade hörn: vägt medel över en halv kilometer, så att båten svänger mjukt. */
export function mjukPlats(km: number): [number, number] {
  let lat = 0, lng = 0, vikt = 0
  for (let d = -0.28; d <= 0.281; d += 0.07) {
    const w = 1 - Math.abs(d) / 0.35
    const p = plats(Math.min(LANGD_KM, Math.max(0, km + d)))
    lat += p[0] * w
    lng += p[1] * w
    vikt += w
  }
  return [lat / vikt, lng / vikt]
}

/** Kursen ut mot Vaxholm, i radianer medurs från norr. */
export function mjukKurs(km: number): number {
  const a = mjukPlats(Math.max(0, km - 0.06)), b = mjukPlats(Math.min(LANGD_KM, km + 0.06))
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
    if (a.km > NARA_KM || Math.abs(vinkel) > 1.9) continue
    if (!bast || a.km < bast.km) bast = { klipp: k, km: a.km, sida: vinkel >= 0 ? 'h' : 'v' }
  }
  return bast
}

/** Den inspelning som säger rätt sida. Turens röst finns i två varianter, en per håll. */
export const hallFor = (k: Klipp, sida: 'h' | 'v'): Riktning => (k.sida === sida ? 'ut' : 'hem')
