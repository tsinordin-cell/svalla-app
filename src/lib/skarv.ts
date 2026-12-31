/**
 * En rutt mellan två kuststräckor (2026-12-31).
 *
 * VARFÖR. Varje kuststräcka har sin egen karta, och en sökning går i en
 * karta (kuststrackor.ts). En rutt som börjar i en sträcka och slutar i
 * nästa fick förut ingen väg. Här läggs den ihop av två ben som möts i en
 * port: en punkt i sträckornas överlapp som är fritt vatten i båda kartorna.
 *
 * PORTARNA står i data/strackor/skarvar.json och räknas av
 * scripts/bygg-skarv.ts. De ligger längs ett snitt genom överlappet som
 * skriptet har bevisat att varje väg mellan sträckorna korsar.
 *
 * SÅ VÄLJS PORTEN. Varje port prövas: benet från punkten i den ena sträckan
 * till porten, och benet från porten till punkten i den andra. Den port som
 * ger kortast väg sammanlagt vinner. En port vars raka avstånd redan är
 * längre än den bästa funna vägen prövas inte: en väg genom vatten är aldrig
 * kortare än fågelvägen.
 *
 * PORTEN BLIR INGEN KROK. Var rutten korsar snittet mellan två portar ska
 * sökningen avgöra, inte portens läge. När porten är vald söks därför biten
 * kring den om, FONSTER_M åt var sida längs vägen, mellan vägens egna
 * brytpunkter: först i den ena kartan kring porten, sedan i den andra kring
 * den punkt där den första omsökningen började. Varje bit av den färdiga
 * vägen kommer ur en sökning i en karta som täcker hela biten. Ingen linje
 * dras för hand.
 *
 * SAMMA VÄG ÅT BÅDA HÅLL. Allt räknas från sidan a till sidan b i skarvens
 * post, vilket håll rutten än frågas åt, och vägen vänds sist.
 */
import skarvdata from './data/strackor/skarvar.json'
import { kuststrackor, tacker, type Kuststracka } from './kuststrackor'

export type Punkt = [number, number]

/** Biten kring porten som söks om: så långt åt var sida, längs vägen. Längre än PORT_NARA_M i scripts/bygg-skarv.ts. */
export const FONSTER_M = 3000
/** En punkt så här nära kanten av en karta räknas inte som täckt när en bit ska sökas om: sökningen behöver plats runt punkten. */
const KANT_GRADER = 0.005

type Skarvpost = { id: string; a: string; b: string; portar: Array<{ lat: number; lng: number }> }
const SKARVAR: readonly Skarvpost[] = (skarvdata as unknown as { skarvar: Skarvpost[] }).skarvar

/** En rutts väg över en skarv: sträckorna på var sida, portarna, och vilken sida rutten börjar på. */
export type Overgang = { id: string; a: Kuststracka; b: Kuststracka; portar: Punkt[]; borjarI: 'a' | 'b' }

/** Söker ett ben i en sträckas karta, från den första punkten till den andra. Null när ingen väg finns. */
export type Bensok = (s: Kuststracka, fran: Punkt, till: Punkt) => Punkt[] | null

export const meter = (p: Punkt, q: Punkt): number =>
  Math.hypot((q[0] - p[0]) * 111_320, (q[1] - p[1]) * 111_320 * Math.cos((p[0] * Math.PI) / 180))

export const vagMeter = (v: ReadonlyArray<Punkt>, fran = 0, till = v.length - 1): number => {
  let s = 0
  for (let i = fran; i < till; i++) s += meter(v[i]!, v[i + 1]!)
  return s
}

const samma = (p: Punkt | undefined, q: Punkt | undefined): boolean => !!p && !!q && p[0] === q[0] && p[1] === q[1]

/**
 * Övergången för en rutt mellan två punkter: null när en sträcka täcker båda
 * punkterna (rutten söks då i den), när någon av punkterna ligger utanför
 * alla sträckor, eller när sträckorna inte har någon skarv.
 */
export function overgangFor(lat1: number, lng1: number, lat2: number, lng2: number): Overgang | null {
  const alla = kuststrackor()
  if (alla.length < 2) return null
  const vid1: Kuststracka[] = [], vid2: Kuststracka[] = []
  for (const s of alla) {
    const a = tacker(s, lat1, lng1), b = tacker(s, lat2, lng2)
    if (a && b) return null
    if (a) vid1.push(s)
    if (b) vid2.push(s)
  }
  for (const s1 of vid1) for (const s2 of vid2) {
    for (const post of SKARVAR) {
      const rak = post.a === s1.id && post.b === s2.id, vand = post.a === s2.id && post.b === s1.id
      if (!rak && !vand) continue
      return {
        id: post.id,
        a: rak ? s1 : s2, b: rak ? s2 : s1,
        portar: post.portar.map(p => [p.lat, p.lng] as Punkt),
        borjarI: rak ? 'a' : 'b',
      }
    }
  }
  return null
}

/** Ligger punkten i sträckan, med plats för en sökning runt om? */
function valInom(s: Kuststracka, p: Punkt): boolean {
  const o = s.omfang
  return p[0] >= o.s + KANT_GRADER && p[0] < o.n - KANT_GRADER && p[1] >= o.w + 2 * KANT_GRADER && p[1] < o.e - 2 * KANT_GRADER
}

/**
 * Söker om biten kring vägens punkt nummer `mitt` i sträckan `s`: från den
 * brytpunkt som ligger längst bak inom FONSTER_M längs vägen till den som
 * ligger längst fram, så länge de ligger i sträckan. Den nya biten tas bara
 * om den börjar och slutar i samma punkter och är kortare. Svaret är vägen
 * och numret på punkten där den omsökta biten börjar (eller `mitt` när
 * ingenting byttes).
 */
function sokOmKring(vag: Punkt[], mitt: number, s: Kuststracka, sok: Bensok): { vag: Punkt[]; fran: number; bytt: boolean } {
  let lo = mitt, hi = mitt
  for (let i = mitt, m = 0; i > 0 && m < FONSTER_M && valInom(s, vag[i - 1]!); i--) { m += meter(vag[i - 1]!, vag[i]!); lo = i - 1 }
  for (let i = mitt, m = 0; i < vag.length - 1 && m < FONSTER_M && valInom(s, vag[i + 1]!); i++) { m += meter(vag[i]!, vag[i + 1]!); hi = i + 1 }
  if (lo === mitt || hi === mitt || !valInom(s, vag[mitt]!)) return { vag, fran: mitt, bytt: false }
  const ny = sok(s, vag[lo]!, vag[hi]!)
  if (!ny || ny.length < 2 || !samma(ny[0], vag[lo]) || !samma(ny[ny.length - 1], vag[hi])) return { vag, fran: mitt, bytt: false }
  if (vagMeter(ny) >= vagMeter(vag, lo, hi) - 1) return { vag, fran: mitt, bytt: false }
  return { vag: [...vag.slice(0, lo), ...ny, ...vag.slice(hi + 1)], fran: lo, bytt: true }
}

/**
 * Lägger en punkt på den raka sträckan fram till vägens punkt `mitt`, så
 * nära FONSTER_M från den som sträckan `s` täcker. Till för omsökningen när
 * brytpunkten före porten ligger utanför den andra kartan: punkten ligger på
 * linjen och ändrar inte vägen. Svaret är vägen och det nya numret på `mitt`.
 */
function punktFore(vag: Punkt[], mitt: number, s: Kuststracka): { vag: Punkt[]; mitt: number } {
  if (mitt === 0 || valInom(s, vag[mitt - 1]!)) return { vag, mitt }
  const p = vag[mitt - 1]!, q = vag[mitt]!, langd = meter(p, q)
  if (langd < 50) return { vag, mitt }
  // Från porten bakåt i steg om 50 m, så långt sträckan täcker, högst FONSTER_M.
  let bast: Punkt | null = null
  for (let m = 50; m < langd && m <= FONSTER_M; m += 50) {
    const t = 1 - m / langd
    const x: Punkt = [Number((p[0] + (q[0] - p[0]) * t).toFixed(6)), Number((p[1] + (q[1] - p[1]) * t).toFixed(6))]
    if (!valInom(s, x)) break
    bast = x
  }
  if (!bast) return { vag, mitt }
  return { vag: [...vag.slice(0, mitt), bast, ...vag.slice(mitt)], mitt: mitt + 1 }
}

/** Fogar ihop de två benen i porten och söker om biten kring den, se PORTEN BLIR INGEN KROK. */
export function fogaIhop(o: Overgang, benA: Punkt[], benB: Punkt[], sok: Bensok): Punkt[] {
  let vag: Punkt[] = [...benA, ...benB.slice(1)]
  let port = benA.length - 1
  // 1. Kring porten, i kartan för sidan b. Benet från a kan komma utifrån b:s karta.
  ;({ vag, mitt: port } = punktFore(vag, port, o.b))
  const forsta = sokOmKring(vag, port, o.b, sok)
  if (!forsta.bytt) return vag
  // 2. Kring punkten där den omsökta biten började, i kartan för sidan a.
  //    Den punkten var en brytpunkt på vägen mot porten och behöver inte vara
  //    det på vägen förbi den.
  return sokOmKring(forsta.vag, forsta.fran, o.a, sok).vag
}

export type Skarvval = {
  /** Klockslaget (Date.now()) då inga fler portar prövas om en väg redan finns. Utan värde prövas alla. */
  slutMs?: number
  /**
   * Uppskattad längd i meter på benet mellan punkten och porten på en sida,
   * eller null när ingen uppskattning finns (då gäller fågelvägen). Avgör
   * bara i vilken ordning portarna prövas, aldrig vilken väg som vinner.
   */
  uppskatta?: (sida: 'a' | 'b', punkt: Punkt, port: Punkt) => number | null
}

/**
 * Vägen mellan två punkter i var sin sträcka, genom den port som ger kortast
 * väg. Null när ingen port ger en väg.
 *
 * Portarna prövas i ordning efter uppskattad längd, kortast först. En port
 * vars fågelväg (golvet) är längre än den bästa funna vägen prövas aldrig.
 */
export function sokOverSkarv(o: Overgang, start: Punkt, mal: Punkt, sok: Bensok, val: Skarvval = {}): Punkt[] | null {
  const slutMs = val.slutMs ?? Infinity
  const pa = o.borjarI === 'a' ? start : mal, pb = o.borjarI === 'a' ? mal : start
  const ordnade = o.portar
    .map((p, nr) => ({
      p, nr,
      golv: meter(pa, p) + meter(p, pb),
      trolig: (val.uppskatta?.('a', pa, p) ?? meter(pa, p)) + (val.uppskatta?.('b', pb, p) ?? meter(p, pb)),
    }))
    .sort((x, y) => x.trolig - y.trolig || x.nr - y.nr)
  let bast: { langd: number; benA: Punkt[]; benB: Punkt[] } | null = null
  for (const k of ordnade) {
    if (bast && Date.now() > slutMs) break
    if (bast && k.golv >= bast.langd) continue
    const benA = sok(o.a, pa, k.p)
    if (!benA || benA.length < 2 || !samma(benA[benA.length - 1], k.p)) continue
    const la = vagMeter(benA)
    if (bast && la + meter(k.p, pb) >= bast.langd) continue
    const benB = sok(o.b, k.p, pb)
    if (!benB || benB.length < 2 || !samma(benB[0], k.p)) continue
    const langd = la + vagMeter(benB)
    if (!bast || langd < bast.langd) bast = { langd, benA, benB }
  }
  if (!bast) return null
  const vag = fogaIhop(o, bast.benA, bast.benB, sok)
  return o.borjarI === 'a' ? vag : vag.slice().reverse()
}
