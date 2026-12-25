/**
 * Forumets sökning, den del som inte rör databasen (Tom 2026-12-25). Förut krävdes samma ord i samma
 * ordning: "ankring möja" gav inget fast frågan "Ankra vid Möja" fanns.
 *
 * Varje ord söks för sig, utan prickar och ringar, med böjningar (ankra, ankring), sammansättningar
 * (hamn, gästhamn), några ord som betyder samma sak, och små stavfel. Ren text in och ut, så att
 * webbläsaren och testerna kan använda samma regler.
 */

export interface SokDok {
  id: string
  titel: string
  text: string
  svar: string[]
  /** Öarna och kategorin som frågan hör till, som ord */
  taggar?: string[]
}

export interface Traff { id: string; poang: number; /** Alla sökta ord finns med */ alla: boolean; antalOrd: number; /** Så många av orden står i rubriken */ iRubrik: number }

/** Små bokstäver utan prickar och ringar: Möja och moja blir samma ord. Lika lång som originalet. */
export function platt(s: string): string {
  let ut = ''
  for (const tecken of s.toLowerCase()) {
    const bas = tecken.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    // Bokstaven tecken för tecken, så att träffen kan märkas ut på rätt plats i texten.
    ut += bas.length === tecken.length ? bas : (bas[0] ?? tecken).padEnd(tecken.length, ' ')
  }
  return ut
}

// Ord som inte säger vad frågan handlar om
const STOPP = new Set(('och att det som en ett den de dom i pa av for med till om vid fran kan ska skall man jag vi du ni han hon '
  + 'ar var vad hur nar vem vilken vilket vilka varfor far fa finns nagon nagot nagra har hade blir bli eller men sa inte dar har '
  + 'dit hit min mitt mina din ditt dina sin er ens mer mest bra basta bast tips fraga hej tack gar ga gor gora vill behover '
  + 'under over efter innan mellan utan sig sitt man mig dig oss sen sedan nu ocksa bara galler galla skiljer mot '
  + 'kontrollera kontrolleras kontrollerar').split(/\s+/))

const ANDELSER = ['ningarna', 'ningar', 'ningen', 'ingarna', 'ingar', 'ingen', 'ning', 'ing', 'arna', 'erna', 'orna', 'ande', 'ende', 'ade', 'are', 'aste',
  'ar', 'er', 'or', 'en', 'et', 'an', 'na', 'at', 'ad', 'as', 'a', 'e', 'n', 't', 'r']

/** Ordet utan böjning, grovt: ankra, ankrar och ankring blir ankr. Aldrig kortare än tre bokstäver. */
export function stam(plattOrd: string): string {
  let o = plattOrd
  if (o.length > 5 && /[^stiou]s$/.test(o)) o = o.slice(0, -1) // Sandhamns, men inte badplats och prognos
  for (const a of ANDELSER) {
    const kvar = o.length - a.length
    if (!o.endsWith(a) || kvar < (a.length > 2 ? 4 : 3)) continue
    // Motorn och flottan har en ändelse, barn och gästhamn har det inte
    if (/^[nrt]$/.test(a) && (kvar < 4 || !(a === 'n' ? /[aeiouyrl]$/ : /[aeiouy]$/).test(o.slice(0, kvar)))) continue
    return o.slice(0, kvar)
  }
  return o
}

/** Ord som en besökare byter mellan, som början av orden i platt form: ankra och ankring börjar inte som ankar. */
const LIKA: string[][] = [
  ['ankra', 'ankri', 'ankar', 'naturhamn', 'svaj'],
  ['gasthamn', 'batplats', 'gastplats', 'hamnplats', 'bryggplats'],
  ['farj', 'waxholmsbat', 'skargardsbat', 'turbat'],
  ['krog', 'restaurang', 'cafe'],
  ['pris', 'kosta', 'kostn', 'avgift', 'hamnavgift', 'taxa'],
  ['bada', 'badplats', 'strand'],
  ['boende', 'overnatt', 'vandrarhem', 'hotell', 'stug'],
  ['prognos', 'vader', 'vadr'],
  ['vind', 'blas'],
  ['tanka', 'tankst', 'sjomack', 'bensin', 'diesel', 'bransl'],
  ['kajak', 'kanot', 'paddl'],
  ['vinterforvar', 'upplagg', 'vinterupplagg'],
  ['familj', 'barn'],
]
const grupp = (ord: string) => LIKA.find(g => g.some(x => ord.startsWith(x)))

const ORD = /[\p{L}\p{N}]+/gu

/** Orden i en sökning: utan utfyllnadsord och dubbletter. Blir inget kvar gäller alla ord. */
export function sokord(q: string): string[] {
  const alla = [...new Set([...platt(q).matchAll(ORD)].map(m => m[0].slice(0, 30)))]
  const viktiga = alla.filter(o => !STOPP.has(o) && (o.length > 1 || /\d/.test(o)))
  return (viktiga.length > 0 ? viktiga : alla).slice(0, 8)
}

/** Högst så många ändringar mellan två ord, räknat med omkastade bokstäver som en. */
function avstandHogst(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false
  let fore: number[] = []
  let rad = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const ny = [i]
    for (let j = 1; j <= b.length; j++) {
      const kostnad = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min(rad[j]! + 1, ny[j - 1]! + 1, rad[j - 1]! + kostnad)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, fore[j - 2]! + 1)
      ny.push(v)
    }
    if (Math.min(...ny) > max) return false
    fore = rad
    rad = ny
  }
  return rad[b.length]! <= max
}

/** Hur bra ett sökt ord passar ett ord i texten, 0 till 1. Båda i platt form. */
export function ordtraff(sokt: string, ord: string): number {
  if (sokt === ord) return 1
  if (STOPP.has(ord)) return 0 // "väder" ska inte hitta "vad"
  const s = stam(sokt), o = stam(ord)
  if (s === o) return 0.9
  // Början av ett ord medan man skriver, och sammansättningar åt båda håll
  if (sokt.length >= 3 && ord.startsWith(sokt)) return sokt.length >= 4 ? 0.75 : 0.6
  if (s.length >= 4 && ord.startsWith(s)) return 0.7
  if (s.length >= 4 && ord.length > s.length + 2 && ord.includes(s)) return 0.6
  // "Hamnavgift" får hitta "hamnar", men "Sandhamn" får det inte
  if (o.length >= 4 && sokt.length > o.length + 2 && sokt.startsWith(o)) return 0.4
  const g = grupp(sokt)
  if (g && g === grupp(ord)) return 0.5
  // Stavfel: samma första bokstav, annars blir korta önamn varandra
  if (sokt.length >= 5 && ord.length >= 4 && sokt[0] === ord[0] && !/\d/.test(sokt)) {
    if (avstandHogst(sokt, ord, sokt.length >= 8 ? 2 : 1)) return 0.45
  }
  return 0
}

function bastaTraff(sokt: string, ord: Set<string>): number {
  let bast = 0
  for (const o of ord) {
    const t = ordtraff(sokt, o)
    if (t > bast) { bast = t; if (t === 1) break }
  }
  return bast
}

const ordmangd = (s: string) => new Set([...platt(s).matchAll(ORD)].map(m => m[0]))

/** Rangordnar frågorna. Rubriken väger tyngst, sedan ön och kategorin, sedan texten och svaren. */
export function rangordna(q: string, dok: SokDok[]): Traff[] {
  const ord = sokord(q)
  if (ord.length === 0) return []
  const varje = dok.map(d => {
    const falt: Array<[Set<string>, number]> = [
      [ordmangd(d.titel), 5], [ordmangd((d.taggar ?? []).join(' ')), 3.5], [ordmangd(d.text), 2], [ordmangd(d.svar.join(' ')), 1.6],
    ]
    return { d, iRubrik: ord.filter(o => bastaTraff(o, falt[0]![0]) > 0).length, per: ord.map(o => Math.max(...falt.map(([m, vikt]) => bastaTraff(o, m) * vikt))) }
  })
  // Ett ord som finns i nästan varje fråga skiljer inte frågorna åt
  const vikt = ord.map((_, i) => Math.log(1 + dok.length / (1 + varje.filter(v => v.per[i]! > 0).length)) + 0.3)
  return varje
    .map(({ d, per, iRubrik }) => {
      const antalOrd = per.filter(p => p > 0).length
      return { id: d.id, poang: per.reduce((s, p, i) => s + p * vikt[i]!, 0) * (antalOrd / ord.length), alla: antalOrd === ord.length, antalOrd, iRubrik }
    })
    .filter(t => t.antalOrd > 0)
    .sort((a, b) => Number(b.alla) - Number(a.alla) || b.poang - a.poang)
}

export interface Utdrag { text: string; /** Bitarna som är träffar, [från, till) i texten */ mark: Array<[number, number]> }

/** Var träffarna står i en text, så att de kan märkas ut. */
export function markera(text: string, ord: string[]): Array<[number, number]> {
  const p = platt(text)
  const ut: Array<[number, number]> = []
  for (const m of p.matchAll(ORD)) {
    if (ord.some(o => ordtraff(o, m[0]) >= 0.4)) ut.push([m.index!, m.index! + m[0].length])
  }
  return ut
}

/** Stycket där flest av orden står, ungefär två rader på en telefon. */
export function utdragMedTraff(texter: string[], q: string, langd = 150): Utdrag {
  const ord = sokord(q)
  let bast = { text: '', start: 0, poang: -1 }
  for (const text of texter) {
    if (!text) continue
    const traffar = markera(text, ord)
    if (traffar.length === 0) { if (bast.poang < 0) bast = { text, start: 0, poang: 0 }; continue }
    for (const [fran] of traffar) {
      const inom = traffar.filter(([f, t]) => f >= fran && t <= fran + langd - 30)
      const olika = new Set(inom.flatMap(([f, t]) => ord.filter(o => ordtraff(o, platt(text.slice(f, t))) >= 0.4))).size
      if (olika > bast.poang) bast = { text, start: fran, poang: olika }
    }
  }
  if (!bast.text) return { text: '', mark: [] }
  // Börja vid ett helt ord strax före träffen
  let start = bast.start < 60 ? 0 : bast.start - 30
  if (start > 0) { const mellan = bast.text.indexOf(' ', start); if (mellan >= 0 && mellan < bast.start) start = mellan + 1 }
  let slut = Math.min(bast.text.length, start + langd)
  if (slut < bast.text.length) { const mellan = bast.text.lastIndexOf(' ', slut); if (mellan > start + 40) slut = mellan }
  const bit = `${start > 0 ? '…' : ''}${bast.text.slice(start, slut).trim()}${slut < bast.text.length ? '…' : ''}`
  return { text: bit, mark: markera(bit, ord) }
}

/**
 * Mönster för databasens ilike: stammen, där vokalerna med prickar får vara vad som helst, så att
 * "moja" hittar Möja. Bara bokstäver, siffror, _ och %, så att en sökning aldrig kan ändra frågan.
 */
export function monster(ord: string): string[] {
  const s = stam(ord)
  const stammar = [s, ...(grupp(ord) ?? []).filter(x => !x.startsWith(s))]
  return stammar.slice(0, 6).map(x => `%${x.replace(/[^\p{L}\p{N}]/gu, '').replace(/[aoeu]/g, '_')}%`)
}
