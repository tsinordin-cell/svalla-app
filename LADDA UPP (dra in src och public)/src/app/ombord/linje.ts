import { LANGD_KM, PLAN, RUTT, TIDER, type Klipp, type Riktning, type Sprak, type Tur } from './data'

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

/** Kursen i grader medurs från norr, mätt över 300 meter så att båten svänger mjukt. */
export function kurs(km: number, riktning: Riktning): number {
  const a = plats(Math.max(0, km - 0.15)), b = plats(Math.min(LANGD_KM, km + 0.15))
  const ut = (Math.atan2((b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180), b[0] - a[0]) * 180) / Math.PI
  return riktning === 'ut' ? ut : ut + 180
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

export function meningar(k: Klipp, sprak: Sprak, riktning: Riktning): string[] {
  const hem = sprak === 'sv' ? k.svhem : k.enhem
  const rad = riktning === 'hem' && hem ? hem : k[sprak]
  return rad.map(m => m.replace('{sida}', SIDA[sprak][arHoger(k, riktning) ? 'h' : 'v']))
}

export function vartTitta(k: Klipp, sprak: Sprak, riktning: Riktning): string {
  if (!k.sida) return ''
  if (k.id === 'vaxholm' && riktning === 'ut') return sprak === 'sv' ? 'Rakt fram' : 'Straight ahead'
  return SIDA[sprak][arHoger(k, riktning) ? 'h' : 'v']
}

/** Rösten läser årtalen som ord. I bild står de med siffror. */
const ARTAL: Record<string, string> = {
  artonhundrafyrtiofem: '1845', nittonhundranittio: '1990', nittonhundraett: '1901', nittonhundrafyrtio: '1940',
  nittonhundratre: '1903', nittonhundranittiotvå: '1992', artonhundrasjuttiofyra: '1874', sextonhundratolv: '1612',
  sjuttonhundranitton: '1719', etthundrafemtiosex: '156', nittonhundrafyrtiosju: '1947',
}
const ARTAL_EN: Array<[RegExp, string]> = [
  [/eighteen forty five/i, '1845'], [/nineteen ninety two/i, '1992'], [/nineteen ninety/i, '1990'],
  [/nineteen oh one/i, '1901'], [/nineteen oh three/i, '1903'], [/nineteen forty/i, '1940'],
  [/eighteen seventy four/i, '1874'], [/sixteen twelve/i, '1612'], [/seventeen nineteen/i, '1719'],
  [/one hundred and fifty six/i, '156'],
]
export function skrift(mening: string, sprak: Sprak): string {
  if (sprak === 'en') return ARTAL_EN.reduce((s, [r, t]) => s.replace(r, t), mening)
  return mening.replace(/[A-Za-zÅÄÖåäö]+/g, ord => ARTAL[ord.toLowerCase()] ?? ord)
}
