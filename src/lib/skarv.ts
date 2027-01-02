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
 * SÅ VÄLJS PORTEN. För en port söks benet från punkten i den ena sträckan
 * till porten, och benet från porten till punkten i den andra. Den port som
 * ger kortast väg sammanlagt vinner. Portarna prövas i ordning efter
 * uppskattad längd, kortast först. En port vars fågelväg redan är längre än
 * den bästa funna vägen prövas inte: en väg genom vatten är aldrig kortare
 * än fågelvägen (storcirkelavståndet, se fagelvag).
 *
 * TVÅ TIDSGRÄNSER, så att en fråga aldrig tar funktionens hela tid. Efter
 * `slutMs` prövas inga fler portar om en väg redan finns. Efter `sistaMs`
 * prövas inga fler alls, och finns ingen väg då är svaret ingen väg. Mellan
 * två hamnar nås gränserna inte: benen är färdigräknade (skarvben.ts) och
 * varje port prövas på några millisekunder. För en punkt som inte är en
 * hamn söks benen medan användaren väntar, och då kan den första gränsen
 * avgöra vilka portar som hinner prövas. Svaret är då en riktig väg, men
 * inte säkert den kortaste.
 *
 * PORTEN SKA INTE BLI EN KROK. Portarna ligger upp till fyra kilometer
 * isär, och var rutten korsar snittet mellan två av dem ska sökningen
 * avgöra, inte portens läge. När porten är vald görs därför två saker.
 *
 * 1. RUTTENS EGEN PORT. Från vägens brytpunkt närmast bortom FONSTER_M före
 *    porten dras en tänkt linje till brytpunkten närmast bortom FONSTER_M
 *    efter den. Där linjen korsar snittet ligger ruttens egen port, om
 *    punkten är fritt vatten i båda kartorna. Benen dit söks på nytt, vart
 *    och ett i sin karta, och tas om vägen blir kortare. I öppet vatten blir
 *    de två benen en rak linje. Görs två gånger, eftersom brytpunkterna kan
 *    ha flyttat sig efter första varvet.
 * 2. BITEN KRING PORTEN söks om i en karta som täcker hela biten, från
 *    brytpunkt till brytpunkt på samma sätt. Ligger brytpunkten utanför
 *    kartan eller längre bort än FONSTER_TAK_M läggs en punkt på vägens egen
 *    linje i stället. Först prövas kartan för sidan b, sedan den för sidan
 *    a. Därefter söks biten kring den omsökta bitens andra ände om i den
 *    andra kartan. Det tar de fall där en rak linje mellan brytpunkterna inte
 *    går, nära land.
 *
 * 3. FOGENS PUNKTER. Porten och ändarna på de omsökta bitarna är punkter
 *    som hopfogningen har lagt dit. För var och en som ligger kvar på vägen
 *    söks biten mellan dess två grannar om, i en karta som täcker båda. Går
 *    sökningen kortare förbi punkten tas den bort. Ligger den kvar är den en
 *    sväng som vägen behöver, runt land.
 *
 * Varje bit av den färdiga vägen kommer ur en sökning i en karta som täcker
 * hela biten. Ingen linje dras för hand. scripts/kontrollera-skarv.ts prövar
 * på riktiga rutter att ingen punkt vid snittet går att söka förbi.
 *
 * DET SOM RITAS ÄR DET SOM KONTROLLERATS. Vägsökningen kontrollerar ett ben
 * mot land längs linjen som är rak i latitud och longitud. Kartan ritar ett
 * rakt streck mellan samma två punkter i sin egen projektion, och de två
 * linjerna är inte samma. MÄTT 2026-12-31 på Stockholms 3 063 färdiga
 * rutter: som mest 37,6 m isär, på ett ben om 54,8 km, och inget ritat ben
 * över land. Avståndet växer med kvadraten på benets längd, och över en
 * skarv blir benen över tio mil. sokMellanStrackor delar därför varje ben
 * längre än LANGSTA_BEN_M (fortata) innan vägen lämnas ut. Med ben om högst
 * en mil skiljer linjerna någon meter. scripts/kontrollera-skarv.ts mäter
 * det ritade strecket på riktiga rutter.
 *
 * SAMMA VÄG ÅT BÅDA HÅLL. Allt räknas från sidan a till sidan b i skarvens
 * post, vilket håll rutten än frågas åt, och vägen vänds sist.
 */
import skarvdata from './data/strackor/skarvar.json'
import { iStracka, kuststrackor, strackaFor, tacker, type Kuststracka } from './kuststrackor'

export type Punkt = [number, number]

/** Biten kring porten som söks om når minst så här långt åt var sida, längs vägen. Längre än PORT_NARA_M i scripts/bygg-skarv.ts. */
export const FONSTER_M = 3000
/** Och högst så här långt: en brytpunkt längre bort än så byts mot en punkt på vägens linje. */
export const FONSTER_TAK_M = 40_000
/** Når en omsökning inte fram till sina ändar prövas den igen med ändarna flyttade så här långt in mot mitten, längs vägen. */
const INFLYTT_M = [250, 750]
/** En punkt så här nära kanten av en karta räknas inte som täckt när en bit ska sökas om: sökningen behöver plats runt punkten. */
const KANT_GRADER = 0.005

type Skarvpost = { id: string; a: string; b: string; snitt: number[][]; portar: Array<{ lat: number; lng: number }> }
const SKARVAR: readonly Skarvpost[] = (skarvdata as unknown as { skarvar: Skarvpost[] }).skarvar

/** En rutts väg över en skarv: sträckorna på var sida, snittet genom överlappet, portarna längs det, och vilken sida rutten börjar på. */
export type Overgang = { id: string; a: Kuststracka; b: Kuststracka; snitt: Punkt[]; portar: Punkt[]; borjarI: 'a' | 'b' }

/** Söker ett ben i en sträckas karta, från den första punkten till den andra. Null när ingen väg finns. */
export type Bensok = (s: Kuststracka, fran: Punkt, till: Punkt) => Punkt[] | null

const RAD = Math.PI / 180, JORDRADIE_M = 6_371_008.8

/**
 * Fågelvägen: storcirkelavståndet i meter. Ingen väg mellan två punkter är
 * kortare, så det här är golvet när portar sorteras bort i sokOverSkarv.
 */
export function fagelvag(p: Punkt, q: Punkt): number {
  const dLat = (q[0] - p[0]) * RAD, dLng = (q[1] - p[1]) * RAD
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(p[0] * RAD) * Math.cos(q[0] * RAD) * Math.sin(dLng / 2) ** 2
  return 2 * JORDRADIE_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

// Gauss och Legendres fem punkter på sträckan 0 till 1.
const GL: ReadonlyArray<readonly [number, number]> = [
  [0.5, 0.2844444444444444],
  [0.5 - 0.5 * 0.5384693101056831, 0.2393143352496832], [0.5 + 0.5 * 0.5384693101056831, 0.2393143352496832],
  [0.5 - 0.5 * 0.906179845938664, 0.1184634425280945], [0.5 + 0.5 * 0.906179845938664, 0.1184634425280945],
]

/**
 * Längden i meter på ett ben av en väg: den linje som vägsökningen
 * kontrollerar mot land, rak i latitud och longitud. Lika åt båda håll, och
 * ett ben mäter lika hur många punkter det än är delat i. Två vägar kan
 * därför jämföras på metern fast de har olika många punkter. Aldrig kortare
 * än fågelvägen.
 */
export function meter(p: Punkt, q: Punkt): number {
  // Räknas alltid från samma ände, så att svaret är lika åt båda håll till sista siffran.
  if (p[0] > q[0] || (p[0] === q[0] && p[1] > q[1])) [p, q] = [q, p]
  const dLat = (q[0] - p[0]) * RAD, dLng = (q[1] - p[1]) * RAD
  let sum = 0
  for (const [x, vikt] of GL) sum += vikt * Math.hypot(dLat, Math.cos(p[0] * RAD + x * dLat) * dLng)
  return JORDRADIE_M * sum
}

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
        snitt: post.snitt.map(p => [p[0]!, p[1]!] as Punkt),
        portar: post.portar.map(p => [p.lat, p.lng] as Punkt),
        borjarI: rak ? 'a' : 'b',
      }
    }
  }
  return null
}

/**
 * Sträckan där ruttens start söks och den där målet söks. Samma sträcka två
 * gånger när rutten går i en sträcka. API-lagret frågar kartan om ruttens
 * ändar (vatten intill, avskilt vatten, var rutten börjar), och svaret ska
 * komma ur samma karta som sökningen använder för den änden.
 */
export function andarnasStrackor(lat1: number, lng1: number, lat2: number, lng2: number): [Kuststracka, Kuststracka] {
  const o = overgangFor(lat1, lng1, lat2, lng2)
  if (o) return o.borjarI === 'a' ? [o.a, o.b] : [o.b, o.a]
  const s = strackaFor(lat1, lng1, lat2, lng2)
  return [s, s]
}

/** Ställer frågan om ruttens start och om dess mål, var och en i sin sträckas karta (andarnasStrackor). */
export function vidRuttensAndar<T>(
  lat1: number, lng1: number, lat2: number, lng2: number,
  fraga: (lat: number, lng: number) => T,
): [T, T] {
  const [s1, s2] = andarnasStrackor(lat1, lng1, lat2, lng2)
  return [iStracka(s1, () => fraga(lat1, lng1)), iStracka(s2, () => fraga(lat2, lng2))]
}

/** Ligger punkten i sträckan, med plats för en sökning runt om? */
function valInom(s: Kuststracka, p: Punkt): boolean {
  const o = s.omfang
  return p[0] >= o.s + KANT_GRADER && p[0] < o.n - KANT_GRADER && p[1] >= o.w + 2 * KANT_GRADER && p[1] < o.e - 2 * KANT_GRADER
}

/** Punkten på sträckan från p mot q, m meter från p. Sex decimaler, som vägsökningens egna punkter. */
function langsLinjen(p: Punkt, q: Punkt, m: number): Punkt {
  const t = m / meter(p, q)
  return [Number((p[0] + (q[0] - p[0]) * t).toFixed(6)), Number((p[1] + (q[1] - p[1]) * t).toFixed(6))]
}

/**
 * Fönstrets ände åt ett håll från vägens punkt `mitt` (steg -1 bakåt, 1
 * framåt): vägen, med en punkt inlagd på dess linje om det behövdes, och
 * numret på änden. Änden är den första brytpunkten minst FONSTER_M bort
 * längs vägen. Ligger nästa brytpunkt utanför sträckan `s` eller mer än
 * FONSTER_TAK_M bort läggs en punkt på linjen mot den: FONSTER_M bort, eller
 * så långt sträckan täcker. `inflytt` flyttar änden så många meter tillbaka
 * mot mitten, också det med en punkt på linjen. Null när fönstret inte når
 * någonstans.
 */
function fonsterande(vag: Punkt[], mitt: number, steg: 1 | -1, s: Kuststracka, inflytt: number): { vag: Punkt[]; ande: number; mitt: number } | null {
  let i = mitt, m = 0
  while (m < FONSTER_M) {
    const n = i + steg
    if (n < 0 || n >= vag.length) break
    const p = vag[i]!, q = vag[n]!, d = meter(p, q)
    if (valInom(s, q) && m + d <= FONSTER_TAK_M) { i = n; m += d; continue }
    // Nästa brytpunkt duger inte: en punkt på linjen mot den, i steg om 50 m så långt sträckan täcker.
    let bast: Punkt | null = null, bastM = 0
    for (let x = 50; x < d && m + x <= FONSTER_M; x += 50) {
      const punkt = langsLinjen(p, q, x)
      if (!valInom(s, punkt)) break
      bast = punkt; bastM = x
    }
    if (!bast) break
    const plats = steg === 1 ? i + 1 : i
    vag = [...vag.slice(0, plats), bast, ...vag.slice(plats)]
    if (steg === -1) mitt++
    else i++
    m += bastM
    break
  }
  if (i === mitt) return null
  if (inflytt > 0) {
    // Änden flyttas in mot mitten längs sitt sista stycke. Räcker stycket inte till ger fönstret upp.
    const ande = vag[i]!, innan = vag[i - steg]!, d = meter(ande, innan)
    if (d <= inflytt + 50) return null
    const punkt = langsLinjen(ande, innan, inflytt)
    // Brytpunkten byts inte ut: den ligger kvar på vägen utanför fönstret, och den nya punkten läggs innanför den.
    const plats = steg === 1 ? i : i + 1
    vag = [...vag.slice(0, plats), punkt, ...vag.slice(plats)]
    if (steg === -1) { mitt++; i++ }
  }
  return { vag, ande: i, mitt }
}

/**
 * Söker om biten kring vägens punkt nummer `mitt` i sträckan `s`, se PORTEN
 * SKA INTE BLI EN KROK i filhuvudet. Den nya biten tas bara om den börjar
 * och slutar i fönstrets ändar och är minst en meter kortare. Når sökningen
 * inte ändarna (en brytpunkt intill strand kan vara land i den andra kartan)
 * prövas fönstret igen med ändarna flyttade in längs vägen. Svaret är vägen
 * och, när något byttes, numren på den omsökta bitens första och sista punkt.
 */
function sokOmKring(vag: Punkt[], mitt: number, s: Kuststracka, sok: Bensok): { vag: Punkt[]; bytt: { fran: number; till: number } | null } {
  if (!valInom(s, vag[mitt]!)) return { vag, bytt: null }
  for (const inflytt of [0, ...INFLYTT_M]) {
    const bak = fonsterande(vag, mitt, -1, s, inflytt)
    if (!bak) continue
    const fram = fonsterande(bak.vag, bak.mitt, 1, s, inflytt)
    if (!fram) continue
    const v = fram.vag, lo = bak.ande, hi = fram.ande
    const ny = sok(s, v[lo]!, v[hi]!)
    if (!ny || ny.length < 2 || !samma(ny[0], v[lo]) || !samma(ny[ny.length - 1], v[hi])) continue
    if (vagMeter(ny) >= vagMeter(v, lo, hi) - 1) return { vag, bytt: null }
    return { vag: [...v.slice(0, lo), ...ny, ...v.slice(hi + 1)], bytt: { fran: lo, till: lo + ny.length - 1 } }
  }
  return { vag, bytt: null }
}

/** Numret på vägens första brytpunkt minst FONSTER_M från punkten `mitt`, längs vägen åt ett håll. Vägens ände om ingen ligger så långt bort. */
function brytpunkt(vag: Punkt[], mitt: number, steg: 1 | -1): number {
  let i = mitt
  for (let m = 0; m < FONSTER_M && i + steg >= 0 && i + steg < vag.length; i += steg) m += meter(vag[i]!, vag[i + steg]!)
  return i
}

/** Där den raka linjen från p till q korsar snittet, eller null. Sex decimaler, som vägsökningens egna punkter. */
function korsning(snitt: ReadonlyArray<Punkt>, p: Punkt, q: Punkt): Punkt | null {
  const k = Math.cos((((p[0] + q[0]) / 2) * Math.PI) / 180)
  const rx = q[0] - p[0], ry = (q[1] - p[1]) * k
  for (let i = 0; i + 1 < snitt.length; i++) {
    const a = snitt[i]!, b = snitt[i + 1]!
    const sx = b[0] - a[0], sy = (b[1] - a[1]) * k
    const den = rx * sy - ry * sx
    if (Math.abs(den) < 1e-15) continue
    const ax = a[0] - p[0], ay = (a[1] - p[1]) * k
    const t = (ax * sy - ay * sx) / den, u = (ax * ry - ay * rx) / den
    if (t <= 0 || t >= 1 || u < 0 || u > 1) continue
    return [Number((p[0] + (q[0] - p[0]) * t).toFixed(6)), Number((p[1] + (q[1] - p[1]) * t).toFixed(6))]
  }
  return null
}

/** Fritt vatten i båda kartorna, med plats för en sökning runt om och minst en ruta till land. */
function frittIBada(o: Overgang, p: Punkt): boolean {
  return [o.a, o.b].every(s => valInom(s, p) && !s.karta.pointOnLand(p[0], p[1]) && s.karta.landavstandRutor(p[0], p[1]) >= 1)
}

/**
 * Flyttar porten dit rutten själv korsar snittet, se RUTTENS EGEN PORT i
 * filhuvudet. Svaret är vägen och numret på portens punkt i den.
 */
function egenPort(o: Overgang, vag: Punkt[], port: number, sok: Bensok): { vag: Punkt[]; port: number } {
  for (let varv = 0; varv < 2; varv++) {
    const lo = brytpunkt(vag, port, -1), hi = brytpunkt(vag, port, 1)
    if (lo === port || hi === port) break
    const x = korsning(o.snitt, vag[lo]!, vag[hi]!)
    if (!x || samma(x, vag[port]) || !frittIBada(o, x)) break
    const benA = sok(o.a, vag[lo]!, x), benB = sok(o.b, x, vag[hi]!)
    if (!benA || benA.length < 2 || !samma(benA[0], vag[lo]) || !samma(benA[benA.length - 1], x)) break
    if (!benB || benB.length < 2 || !samma(benB[0], x) || !samma(benB[benB.length - 1], vag[hi])) break
    if (vagMeter(benA) + vagMeter(benB) >= vagMeter(vag, lo, hi) - 1) break
    vag = [...vag.slice(0, lo), ...benA, ...benB.slice(1), ...vag.slice(hi + 1)]
    port = lo + benA.length - 1
  }
  return { vag, port }
}

/**
 * Tar bort en fogpunkt som vägen inte behöver, se FOGENS PUNKTER i
 * filhuvudet: för varje punkt i `fogar` som ligger kvar inne på vägen söks
 * biten mellan dess två grannar om, i en karta som täcker båda. Blir den
 * minst en meter kortare byts biten.
 */
function utanOnodigaFogar(o: Overgang, vag: Punkt[], fogar: Punkt[], sok: Bensok): Punkt[] {
  for (const fog of fogar) {
    const i = vag.findIndex(p => samma(p, fog))
    if (i <= 0 || i >= vag.length - 1) continue
    const fore = vag[i - 1]!, efter = vag[i + 1]!
    if (meter(fore, efter) > FONSTER_TAK_M) continue
    for (const s of [o.b, o.a]) {
      if (!valInom(s, fore) || !valInom(s, efter)) continue
      const ny = sok(s, fore, efter)
      if (!ny || ny.length < 2 || !samma(ny[0], fore) || !samma(ny[ny.length - 1], efter)) continue
      if (vagMeter(ny) >= vagMeter(vag, i - 1, i + 1) - 1) continue
      vag = [...vag.slice(0, i - 1), ...ny, ...vag.slice(i + 2)]
      break
    }
  }
  return vag
}

/** Fogar ihop de två benen i porten, flyttar porten dit rutten själv korsar snittet, söker om biten kring den och tar bort fogpunkter som inte behövs, se PORTEN SKA INTE BLI EN KROK. */
export function fogaIhop(o: Overgang, benA: Punkt[], benB: Punkt[], sok: Bensok): Punkt[] {
  const borjan = egenPort(o, [...benA, ...benB.slice(1)], benA.length - 1, sok)
  let vag = borjan.vag
  const fogar: Punkt[] = [vag[borjan.port]!]
  const andar = (v: Punkt[], bytt: { fran: number; till: number }): void => { fogar.push(v[bytt.fran]!, v[bytt.till]!) }
  // Kring porten: i kartan för sidan b, och om den inte ger något i kartan för sidan a.
  const iB = sokOmKring(vag, borjan.port, o.b, sok)
  if (iB.bytt) {
    andar(iB.vag, iB.bytt)
    // Den omsökta biten börjar på sidan a. Kring den punkten, i kartan för sidan a.
    const sedan = sokOmKring(iB.vag, iB.bytt.fran, o.a, sok)
    vag = sedan.vag
    if (sedan.bytt) andar(vag, sedan.bytt)
  } else {
    const iA = sokOmKring(vag, borjan.port, o.a, sok)
    if (iA.bytt) {
      andar(iA.vag, iA.bytt)
      // Den omsökta biten slutar på sidan b. Kring den punkten, i kartan för sidan b.
      const sedan = sokOmKring(iA.vag, iA.bytt.till, o.b, sok)
      vag = sedan.vag
      if (sedan.bytt) andar(vag, sedan.bytt)
    }
  }
  return utanOnodigaFogar(o, vag, fogar, sok)
}

/** Längsta ben i en väg som lämnas ut, se DET SOM RITAS ÄR DET SOM KONTROLLERATS i filhuvudet. */
export const LANGSTA_BEN_M = 10_000

/**
 * Delar varje ben som är längre än `langst` i lika långa delar, med punkter
 * på benets egen linje. Vägen är densamma: bara fler punkter på den. Samma
 * punkter åt vilket håll vägen än går.
 */
export function fortata(vag: ReadonlyArray<Punkt>, langst = LANGSTA_BEN_M): Punkt[] {
  if (vag.length === 0) return []
  const ut: Punkt[] = [vag[0]!]
  for (let i = 0; i + 1 < vag.length; i++) {
    const p = vag[i]!, q = vag[i + 1]!
    const n = Math.ceil(meter(p, q) / langst)
    // Räknas alltid från den sydligaste änden (den västligaste om de ligger lika), så att punkterna blir desamma åt båda håll.
    const fram = p[0] < q[0] || (p[0] === q[0] && p[1] <= q[1])
    const [a, b] = fram ? [p, q] : [q, p]
    for (let k = 1; k < n; k++) {
      const t = (fram ? k : n - k) / n
      ut.push([Number((a[0] + (b[0] - a[0]) * t).toFixed(6)), Number((a[1] + (b[1] - a[1]) * t).toFixed(6))])
    }
    ut.push(q)
  }
  return ut
}

export type Skarvval = {
  /** Klockslaget (Date.now()) då inga fler portar prövas om en väg redan finns. Utan värde prövas alla. */
  slutMs?: number
  /** Klockslaget då inga fler portar prövas alls. Finns ingen väg då är svaret null. Utan värde prövas alla. */
  sistaMs?: number
  /**
   * Uppskattad längd i meter på benet mellan punkten och porten på en sida,
   * eller null när ingen uppskattning finns (då gäller fågelvägen). Avgör i
   * vilken ordning portarna prövas. Vilken väg som vinner avgörs av benens
   * verkliga längd, bland de portar som hinner prövas.
   */
  uppskatta?: (sida: 'a' | 'b', punkt: Punkt, port: Punkt) => number | null
}

/**
 * Vägen mellan två punkter i var sin sträcka, genom den port som ger kortast
 * väg bland de portar som prövas. Null när ingen port ger en väg. Se SÅ
 * VÄLJS PORTEN och TVÅ TIDSGRÄNSER i filhuvudet.
 */
export function sokOverSkarv(o: Overgang, start: Punkt, mal: Punkt, sok: Bensok, val: Skarvval = {}): Punkt[] | null {
  const slutMs = val.slutMs ?? Infinity, sistaMs = val.sistaMs ?? Infinity
  const pa = o.borjarI === 'a' ? start : mal, pb = o.borjarI === 'a' ? mal : start
  const ordnade = o.portar
    .map((p, nr) => ({
      p, nr,
      golv: fagelvag(pa, p) + fagelvag(p, pb),
      trolig: (val.uppskatta?.('a', pa, p) ?? fagelvag(pa, p)) + (val.uppskatta?.('b', pb, p) ?? fagelvag(p, pb)),
    }))
    .sort((x, y) => x.trolig - y.trolig || x.nr - y.nr)
  let bast: { langd: number; benA: Punkt[]; benB: Punkt[] } | null = null
  for (const k of ordnade) {
    const nu = Date.now()
    if (nu > sistaMs || (bast && nu > slutMs)) break
    if (bast && k.golv >= bast.langd) continue
    const benA = sok(o.a, pa, k.p)
    if (!benA || benA.length < 2 || !samma(benA[benA.length - 1], k.p)) continue
    const la = vagMeter(benA)
    if (bast && la + fagelvag(k.p, pb) >= bast.langd) continue
    const benB = sok(o.b, k.p, pb)
    if (!benB || benB.length < 2 || !samma(benB[0], k.p)) continue
    const langd = la + vagMeter(benB)
    if (!bast || langd < bast.langd) bast = { langd, benA, benB }
  }
  if (!bast) return null
  const vag = fogaIhop(o, bast.benA, bast.benB, sok)
  return o.borjarI === 'a' ? vag : vag.slice().reverse()
}
