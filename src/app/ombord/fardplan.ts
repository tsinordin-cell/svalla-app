import type { Riktning, Sprak, Tur } from './data'
import type { Linje } from './linjetyp'
import { ljudnyckel } from './linjetyp'
import { turMin } from './linje'

/**
 * Turens program. Öarna har sina fasta tider i linjens plan. Historierna utan plats läggs där det är som tystast,
 * efter hur långa klippen är på varje språk. Det som ändå blir tyst längre än tre minuter fylls med mellansnack.
 */
export type Program = Array<[id: string, minut: number]>

/** Så länge får det vara helt tyst, i minuter. */
export const TYST_MAX = 3
/** Så här nära en ö får inget annat börja eller sluta, i minuter. */
export const FORE_O = 40 / 60
/** Är det tyst längre än så här före en historia ringer klockan tidigare, och första gången säger han till, i minuter. */
export const LANG_TYST = 2
export const KLOCKSNACK = 'snack-klocka'
/** Skeppsklockan och en andhämtning. */
const LUFT = 0.4
const KLOCKA = 2 / 60

type Hal = { a: number; b: number; i: number }

const sek = (l: Linje, s: Sprak, id: string, r: Riktning, barn: boolean): number =>
  (l.ljud[ljudnyckel(l, s, `${barn ? 'barn-' : ''}${id}`, r)] ?? l.ljud[ljudnyckel(l, s, id, r)])!.sek / 60 + KLOCKA

const arO = (l: Linje, id: string | undefined): boolean => l.klipp.some(k => k.id === id && k.lat !== undefined)

/** När båten lägger till, i minuter från avgång. Då berättar han inget nytt. */
function bryggor(l: Linje, r: Riktning, t: Tur): number[] {
  const slut = turMin(t, r, l)
  return l.bryggor.slice(1, -1).flatMap(b => {
    const m = l.tider[r][t]?.find(x => x[0] === b.km)?.[1]
    return m === undefined ? [] : [r === 'ut' ? m : slut - m]
  })
}

/** Tystnaderna i ett program, med platsen i listan där något nytt kan läggas in. */
function tystnader(p: Program, l: Linje, r: Riktning, t: Tur, s: Sprak, barn: boolean): Hal[] {
  const ut: Hal[] = []
  let a = 0
  p.forEach(([id, start], i) => { ut.push({ a, b: start, i }); a = start + sek(l, s, id, r, barn) })
  ut.push({ a, b: turMin(t, r, l), i: p.length })
  return ut
}

/** Den tillåtna tiden närmast den önskade. null när det inte får plats. */
function ledig(h: Hal, onskad: number, langd: number, fore: number, stopp: number[]): number | null {
  let bast: number | null = null
  for (let x = h.a + LUFT; x + langd <= h.b - fore; x += 0.05) {
    if (stopp.some(b => x < b + 0.05 && x + langd > b - 0.05)) continue
    if (bast === null || Math.abs(x - onskad) < Math.abs(bast - onskad)) bast = x
  }
  return bast === null ? null : Math.round(bast * 100) / 100
}

const minne = new Map<string, Program>()
const kom = (nyckel: string, bygg: () => Program): Program => {
  const har = minne.get(nyckel) ?? bygg()
  minne.set(nyckel, har)
  return har
}

/** Öarna och alla historier som finns på språket. */
export const planFor = (l: Linje, r: Riktning, t: Tur, s: Sprak, barn = false): Program => kom([l.id, r, t, s, barn].join(), () => {
  const p = [...l.plan[r][t]!], mer = barn ? [] : (l.mer ?? []).filter(k => ljudnyckel(l, s, k.id, r) in l.ljud)
  if (!mer.length) return l.plan[r][t]!
  const stopp = bryggor(l, r, t), langst = Math.max(...mer.map(k => sek(l, s, k.id, r, false)))
  const platser: number[] = []
  for (const _ of mer) {
    const hal = tystnader(p, l, r, t, s, false).sort((x, y) => y.b - y.a - (x.b - x.a))
    for (const h of hal) {
      const x = ledig(h, (h.a + h.b - langst) / 2, langst, arO(l, p[h.i]?.[0]) ? FORE_O : LUFT, stopp)
      if (x === null) continue
      // Tills alla platser är valda står den längsta historien där.
      p.splice(h.i, 0, [mer.find(k => sek(l, s, k.id, r, false) === langst)!.id, x])
      platser.push(x)
      break
    }
  }
  platser.sort((a, b) => a - b)
  const val = new Map<number, string>(), fria = [...platser]
  for (const k of mer.filter(x => x.nara)) {
    const o = l.plan[r][t]!.find(x => x[0] === k.nara)![1]
    const x = fria.sort((a, b) => Math.abs(a - o) - Math.abs(b - o)).shift()
    if (x !== undefined) val.set(x, k.id)
  }
  fria.sort((a, b) => a - b)
  mer.filter(x => !x.nara).forEach((k, i) => { if (fria[i] !== undefined) val.set(fria[i]!, k.id) })
  return [...l.plan[r][t]!, ...[...val].map(([x, id]): [string, number] => [id, x])].sort((a, b) => a[1] - b[1])
})

/** Mellansnacket i den ordning det används. Hemresan börjar med andra än resan ut. */
export function snackFor(l: Linje, r: Riktning, s: Sprak, barn: boolean): { kvar: string[]; smaprat: string[] } {
  const alla = (l.snack ?? []).filter(k => ljudnyckel(l, s, k.id, r) in l.ljud && k.id !== KLOCKSNACK && !(barn && k.id === 'snack-kaffe'))
  const vrid = (x: string[]) => (r === 'ut' ? x : [...x.slice(x.length >> 1), ...x.slice(0, x.length >> 1)])
  return { kvar: vrid(alla.filter(k => k.kvar).map(k => k.id)), smaprat: vrid(alla.filter(k => !k.kvar).map(k => k.id)) }
}

/** Lovar en ö om några minuter. Det måste stämma. */
const LOVAR_O = 'snack-tyst2'

/** Nästa snack som inte redan har sagts. `forst` är det första i en lång lucka: då säger han att han är kvar. */
export function valjSnack(alla: ReturnType<typeof snackFor>, sagda: (id: string) => boolean, forst: boolean, tillO: number | null): string | undefined {
  const fri = (id: string) => !sagda(id) && (id !== LOVAR_O || (tillO !== null && tillO >= 2))
  const [a, b] = forst ? [alla.kvar, alla.smaprat] : [alla.smaprat, alla.kvar]
  return a.find(fri) ?? b.find(fri)
}

/** Det som går att säga en gång till när båten är mycket sen och allt annat är sagt. */
const IGEN = ['snack-tyst4', 'snack-kvar', 'snack-tyst3']
/** Så länge måste det ha gått sedan sist, i minuter. */
export const IGEN_EFTER = 12
/** Hellre att han säger att han är kvar en gång till än att det låter trasigt. `sedan` är minuter sedan han sa det, eller null. */
export const sagIgenOm = (alla: ReturnType<typeof snackFor>, sedan: (id: string) => number | null): string | undefined =>
  IGEN.filter(id => alla.kvar.includes(id)).sort((a, b) => (sedan(b) ?? Infinity) - (sedan(a) ?? Infinity)).find(id => (sedan(id) ?? Infinity) >= IGEN_EFTER)

/** Hela programmet med mellansnacket på fasta tider, för den som lyssnar ihop med andra eller följer tidtabellen. */
/** Så tyst får det bli när man bara vill höra det man missade, i minuter. */
const BARA_TYST = 6
/** `bara` är de historier som ska vara med, när man bara vill höra det man missade. Pauserna fylls efter det. */
export const medSnack = (l: Linje, r: Riktning, t: Tur, s: Sprak, barn = false, bara?: string[]): Program => kom([l.id, r, t, s, barn, 'snack', ...(bara ?? [])].join(), () => {
  const hela = planFor(l, r, t, s, barn), p = bara ? hela.filter(([id]) => id === 'hej' || id === 'slut' || bara.includes(id)) : hela, alla = snackFor(l, r, s, barn), stopp = bryggor(l, r, t), sagda = new Set<string>()
  let klockan = ljudnyckel(l, s, KLOCKSNACK, r) in l.ljud
  if (!alla.smaprat.length && !klockan) return p
  const nya: Program = []
  for (const h of tystnader(p, l, r, t, s, barn)) {
    const o = arO(l, p[h.i]?.[0])
    let a = h.a
    // Den första långa pausen börjar med att han säger att klockan ringer. Efter den sista historien ringer den inte.
    if (klockan && p[h.i] && h.b - h.a > LANG_TYST) {
      const langd = sek(l, s, KLOCKSNACK, r, false), x = ledig(h, h.a, langd, o ? FORE_O : LUFT, stopp)
      if (x !== null) { klockan = false; nya.push([KLOCKSNACK, x]); a = x + langd }
    }
    if (h.b - a <= TYST_MAX || !alla.smaprat.length) continue
    const antal = Math.ceil((h.b - a) / (TYST_MAX - 0.25)) - 1
    for (let n = 0; n < antal; n++) {
      const onskad = a + (h.b - a) / (antal - n + 1)
      const id = valjSnack(alla, x => sagda.has(x), antal > 1 && n === 0 && a === h.a, o ? h.b - onskad : null)
      if (!id) break
      const langd = sek(l, s, id, r, false), x = ledig({ ...h, a }, onskad, langd, o ? FORE_O : LUFT, stopp)
      if (x === null) break
      sagda.add(id); nya.push([id, x]); a = x + langd
    }
  }
  const ut: Program = [...p, ...nya].sort((a, b) => a[1] - b[1])
  if (!bara) return ut
  // Räcker inte småpratet får han berätta något man redan har hört, hellre än att vara borta en kvart.
  const langst = tystnader(ut, l, r, t, s, barn).reduce((a, b) => (b.b - b.a > a.b - a.a ? b : a))
  const igen = langst.b - langst.a <= BARA_TYST ? undefined : hela.filter(([id, x]) => !p.some(y => y[0] === id) && id !== 'gata' && id !== l.svar.id && x > langst.a && x < langst.b)
    .sort((a, b) => Math.abs(a[1] - (langst.a + langst.b) / 2) - Math.abs(b[1] - (langst.a + langst.b) / 2))[0]?.[0]
  return igen ? medSnack(l, r, t, s, barn, [...bara, igen]) : ut
})

/** Hur länge det har varit tyst när något i programmet börjar, i minuter. Lika på alla telefoner som lyssnar ihop. */
export const tystFore = (p: Program, i: number, l: Linje, r: Riktning, s: Sprak, barn: boolean): number =>
  i < 1 ? 0 : p[i]![1] - p[i - 1]![1] - sek(l, s, p[i - 1]![0], r, barn)

/**
 * Följer han telefonens position kommer båten aldrig precis på minuten. Då räknas den riktiga tystnaden:
 * `tyst` är minuter sedan han sa något, `kvar` minuter till nästa historia. Svaret är om det är dags att säga något.
 */
export const dagsAttPrata = (tyst: number, kvar: number): boolean =>
  kvar >= FORE_O + 0.25 && tyst + kvar > TYST_MAX && (tyst >= TYST_MAX - 0.4 || (kvar <= FORE_O + 0.45 && tyst > 0.6))

/** Det man måste ha hört för att resten ska gå att förstå: gåtan, och på resan 1719 vad kriget handlar om. */
const GRUND = ['gata', 'krig']
/** Så långt ska det vara kvar för att det ska löna sig, i minuter. */
const GRUND_KVAR = 8
/** Den som kliver på halvvägs får grunden först. Annars kommer svaret på en gåta man aldrig har hört. */
export function grundForst(plan: Program, hord: (id: string) => boolean, tid: number, slut: number, efter: number): string | undefined {
  if (slut - tid < GRUND_KVAR) return undefined
  return plan.find(([id, start]) => GRUND.includes(id) && !hord(id) && tid >= start + efter)?.[0]
}

/**
 * Lyssna ihop, när båten är någon annanstans än klockan: så många hela minuter ska alla telefoner flytta tiden. Varje telefon
 * räknar själv ur sin egen position. Hela minuter, och aldrig nära en halv, gör att alla kommer fram till samma svar.
 */
export function flyttaIhop(skillnadMin: number): number {
  const hel = Math.round(skillnadMin)
  return Math.abs(skillnadMin) < 1.5 || Math.abs(skillnadMin - hel) > 0.35 ? 0 : hel
}
/** Telefonerna räknar på samma gång, så här ofta efter att alla tryckte på Nu. I sekunder. */
export const IHOP_VARV = 20
/** Mitten av skillnaderna under ett varv. En position som ligger fel får inte flytta tiden för en enda telefon. */
export const mitten = (x: number[]): number => [...x].sort((a, b) => a - b)[x.length >> 1] ?? 0

const FORA = new WeakMap<Program, Program>()
/** För den som vill ha det lugnare: välkomsten, gåtan, öarna och svaret. Samma lista varje gång, så att resan inte räknas om. */
export function baraOarna(p: Program, l: Linje): Program {
  const har = FORA.get(p) ?? p.filter(([id]) => arO(l, id) || id === 'hej' || id === 'gata' || id === 'slut' || id === l.svar.id)
  FORA.set(p, har)
  return har
}
