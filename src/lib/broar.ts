/**
 * Broarna en rutt går under.
 *
 * VARFÖR: planeraren ska aldrig tiga om en bro. MÄTT 2026-12-29: 1 062 av de
 * 3 063 färdigräknade rutterna går under minst en bro, på 14 ställen, och på
 * tio av dem sa planeraren ingenting: bara broar över en passage i
 * farbara-passager.json fanns med. En segelbåt fick en rutt under Västerbron
 * eller Lidingöbron utan ett ord.
 *
 * HUR: ruttens linje korsas med kartans brodelar
 * (broar-i-kartan.json för varje kuststräcka, byggd av
 * scripts/bygg-broar-ur-kartan.ts för allt vatten i sträckans raster där en
 * bro kan finnas). En del som är knuten till en bro i sträckans
 * broregister.json ger den bron. En del som inte är
 * knuten ger en träff utan bro: planeraren säger då att bron saknas i
 * registret och att höjden inte är känd. Så syns också en bro som ingen har
 * lagt in, på vilken rutt som helst.
 *
 * Det som räknas är att linjen korsar brodelen. En rutt som slutar vid en
 * brygga intill bron, eller går förbi brofästet, får ingen träff.
 *
 * LUFTLEDNINGAR (2026-12-31): en kraftledning över vattnet stoppar en mast
 * på samma sätt som en fast bro. MÄTT samma dag: 564 av de 3 063
 * färdigräknade rutterna går under en ledning, nio olika ledningar, och
 * planeraren sa ingenting om dem. Sträckans ledningar (ledningar.json) läses
 * därför här och räknas som fasta broar: samma träffar, samma rader, samma
 * höjdval. De skiljs ut med fältet ledning, så att raden säger ledning och
 * inte bro. Filen är inte komplett (se filens huvud), och ingenting här
 * säger att en väg är fri från ledningar.
 */
import { kuststrackor, type Kuststracka } from './kuststrackor'

export type Bro = {
  namn: string
  /** En punkt på varje brodel i kartan som hör till bron. */
  vid: number[][]
  /** Läst segelfri höjd i meter, annars null. Har sjökortet flera tal vid bron står det lägsta här. */
  segelfriHojdM: number | null
  /** Ingen källa för höjden är läst. Planeraren säger det rakt ut. */
  hojdOkand: boolean
  /** En mening som visas på brons rad, till exempel att bron har två öppningar med olika höjd. */
  anmarkning?: string
  /** Bron öppnas: höjden gäller stängd bro, och raden säger när och hur den öppnas. */
  oppningsbarBro?: { namn: string; oppettider: string; kontakt: string }
  /** Passagen i farbara-passager.json som redan bär brons uppgifter. */
  passage?: string
  /** En luftledning över vattnet, inte en bro. Räknas som en fast bro i allt utom orden. */
  ledning?: true
  kalla: string
}

/** En luftledning i sträckans ledningar.json. linjer: sträckningen över vattnet, [lat, lng, lat, lng, ...] per spann. */
export type Ledning = { namn: string; linjer: number[][]; segelfriHojdM: number | null; hojdOkand: boolean; anmarkning?: string; kalla: string }

/** En brodel i kartan: k = slag, s = underslag, b = brons plats i sträckans register, p = [lat, lng, lat, lng, ...]. */
export type Brodel = { k: string; s?: string; b?: number; p: number[] }

/** En sträckas broar och ledningar: kartans brodelar över sträckans vatten, sträckans register och luftledningarna över vattnet. */
export type Brofil = { karta: string; delar: Brodel[]; register: Bro[]; ledningar: Ledning[] }

// ─── EN FIL PER KUSTSTRÄCKA (2026-12-31) ─────────────────────────────────────
// Varje sträcka har sina brodelar, sitt register och sina trånga sund (broar
// och passager i kuststrackor.ts). Brodelarna och registret är
// byggda med scripts/bygg-broar-ur-kartan.ts ur samma kartrutor. Här slås de
// ihop för sträckorna i listan. I överlappet mellan två sträckor står samma
// brodel i båda filerna, punkt för punkt lika, och tas med en gång. De två
// filerna är inte lika där: en del tas med när den ligger intill vatten i
// sträckans raster, och rutnäten ligger inte kant i kant (MÄTT 2026-12-31:
// 13 delar i båda, 13 bara söderut, 1 bara i Stockholms). En rutt kan sökas
// i vilken av kartorna som helst, så båda filernas delar gäller. Är delen
// knuten till en bro i den ena filen gäller den bron.

type Samlat = { for: readonly Kuststracka[]; broar: Bro[]; ledningar: Bro[]; delar: Array<{ bro: Bro | null; p: number[] }>; oppnasIPassage: Set<string> }
let _samlat: Samlat | null = null
/** Varje sträcka av en brodel: [lat1, lng1, lat2, lng2, delens nummer]. Räknas om när listan över kuststräckor byts. */
let strackor: Float64Array | null = null
let nat: Map<number, number[]> | null = null

function samlat(): Samlat {
  const lista = kuststrackor()
  if (_samlat && _samlat.for === lista) return _samlat
  const broar: Bro[] = []
  const ledningar: Bro[] = []
  const delar: Samlat['delar'] = []
  const plats = new Map<string, number>()
  const oppnasIPassage = new Set<string>()
  for (const s of lista) {
    for (const p of s.passager()) if (p.oppningsbarBro) oppnasIPassage.add(p.namn)
    const fil = s.broar()
    broar.push(...fil.register)
    for (const d of fil.delar) {
      const bro = d.b === undefined ? null : fil.register[d.b]!
      const nyckel = `${d.k}|${d.p.join(',')}`
      const finns = plats.get(nyckel)
      if (finns === undefined) { plats.set(nyckel, delar.length); delar.push({ bro, p: d.p }) }
      else if (bro && !delar[finns]!.bro) delar[finns] = { bro, p: d.p }
    }
    // En ledning i överlappet mellan två sträckor står i båda filerna med
    // samma namn. Spannen över vatten är inte punkt för punkt lika där,
    // eftersom rutnäten inte ligger kant i kant. Den första filens gäller.
    for (const l of fil.ledningar) {
      if (ledningar.some(x => x.namn === l.namn)) continue
      const ledning: Bro = {
        namn: l.namn,
        vid: l.linjer.map(p => [(p[0]! + p[p.length - 2]!) / 2, (p[1]! + p[p.length - 1]!) / 2]),
        segelfriHojdM: l.segelfriHojdM, hojdOkand: l.hojdOkand,
        ...(l.anmarkning ? { anmarkning: l.anmarkning } : {}),
        ledning: true, kalla: l.kalla,
      }
      ledningar.push(ledning)
      for (const p of l.linjer) delar.push({ bro: ledning, p })
    }
  }
  _samlat = { for: lista, broar, ledningar, delar, oppnasIPassage }
  strackor = null
  nat = null
  return _samlat
}

/** Broarna i registret, för varje sträcka i listan som gäller nu, i listans ordning. */
export function allaBroar(): Bro[] {
  return samlat().broar
}

/** Luftledningarna över vattnet, för varje sträcka i listan som gäller nu. Var och en i samma form som en bro, med ledning satt. */
export function allaLedningar(): Bro[] {
  return samlat().ledningar
}

/** Allt med en höjd som en rutt kan gå under: broarna i registret och luftledningarna. */
export function allaHinder(): Bro[] {
  const s = samlat()
  return [...s.broar, ...s.ledningar]
}

/**
 * Broarna i registret för sträckorna i drift, som listan såg ut när filen
 * lästes in. Kod som ska följa en lista satt med medStrackor använder
 * allaBroar().
 */
export const BROAR: Bro[] = allaBroar()

/**
 * En fast bro: den öppnas inte, så en båt som är högre än bron kommer inte
 * förbi. En bro som öppnas stoppar ingen, och stängs därför aldrig för en rutt.
 * Uppgiften om att bron öppnas står på bron eller på passagen som bär den.
 */
export function arFastBro(bro: Bro): boolean {
  return !bro.oppningsbarBro && !(bro.passage && samlat().oppnasIPassage.has(bro.passage))
}

/** Varje brodel i kartan och varje spann av en luftledning som en linje: [lat, lng, lat, lng, ...], och bron eller ledningen den hör till (null för en bro som saknas i registret). */
export function brodelar(): Array<{ bro: Bro | null; p: number[] }> {
  return samlat().delar
}

export type Brotraff = {
  /** Bron ur registret, eller null för en bro i kartan som saknas där. */
  bro: Bro | null
  /** Där rutten korsar bron. */
  lat: number
  lng: number
}

/** Rutnätets storlek i grader. En ruta är cirka 1,1 km gånger 0,6 km. */
const NAT = 0.01
/** Träffar på okända broar närmare varandra än så här räknas som samma bro, i meter. */
const SAMMA_BRO_M = 150

const nyckel = (gx: number, gy: number): number => gx * 100_000 + gy

function index(): { strackor: Float64Array; nat: Map<number, number[]>; delar: Samlat['delar'] } {
  const DELAR = samlat().delar
  if (strackor && nat) return { strackor, nat, delar: DELAR }
  let antal = 0
  for (const d of DELAR) antal += d.p.length / 2 - 1
  const s = new Float64Array(antal * 5), n = new Map<number, number[]>()
  let i = 0
  DELAR.forEach((d, nr) => {
    for (let j = 0; j + 3 < d.p.length; j += 2) {
      const lat1 = d.p[j]!, lng1 = d.p[j + 1]!, lat2 = d.p[j + 2]!, lng2 = d.p[j + 3]!
      s.set([lat1, lng1, lat2, lng2, nr], i * 5)
      for (let gx = Math.floor(Math.min(lng1, lng2) / NAT); gx <= Math.floor(Math.max(lng1, lng2) / NAT); gx++) {
        for (let gy = Math.floor(Math.min(lat1, lat2) / NAT); gy <= Math.floor(Math.max(lat1, lat2) / NAT); gy++) {
          const k = nyckel(gx, gy), l = n.get(k)
          if (l) l.push(i)
          else n.set(k, [i])
        }
      }
      i++
    }
  })
  strackor = s
  nat = n
  return { strackor: s, nat: n, delar: DELAR }
}

const meter = (aLat: number, aLng: number, bLat: number, bLng: number): number =>
  Math.hypot((bLat - aLat) * 111_320, (bLng - aLng) * 111_320 * Math.cos((aLat * Math.PI) / 180))

/**
 * Broarna och luftledningarna rutten går under, i den ordning rutten når
 * dem. Varje bro ur registret och varje ledning en gång. Broar som saknas i
 * registret en gång per ställe.
 */
export function broarLangsRutt(path: Array<[number, number]> | null): Brotraff[] {
  if (!path || path.length < 2) return []
  const { strackor: s, nat: n, delar } = index()
  const traffar: Brotraff[] = []
  for (let i = 0; i + 1 < path.length; i++) {
    const [aLat, aLng] = path[i]!, [bLat, bLng] = path[i + 1]!
    // Räknat direkt i grader: om två sträckor korsar varandra, och var, ändras
    // inte av att longituden är hoptryckt mot latituden.
    const rx = bLng - aLng, ry = bLat - aLat
    const provade = new Set<number>()
    const pa: Array<{ t: number; del: number }> = []
    for (let gx = Math.floor(Math.min(aLng, bLng) / NAT); gx <= Math.floor(Math.max(aLng, bLng) / NAT); gx++) {
      for (let gy = Math.floor(Math.min(aLat, bLat) / NAT); gy <= Math.floor(Math.max(aLat, bLat) / NAT); gy++) {
        for (const j of n.get(nyckel(gx, gy)) ?? []) {
          if (provade.has(j)) continue
          provade.add(j)
          const cx = s[j * 5 + 1]! - aLng, cy = s[j * 5]! - aLat
          const sx = s[j * 5 + 3]! - s[j * 5 + 1]!, sy = s[j * 5 + 2]! - s[j * 5]!
          const det = rx * sy - ry * sx
          if (det === 0) continue
          const t = (cx * sy - cy * sx) / det, u = (cx * ry - cy * rx) / det
          if (t >= 0 && t <= 1 && u >= 0 && u <= 1) pa.push({ t, del: s[j * 5 + 4]! })
        }
      }
    }
    pa.sort((x, y) => x.t - y.t)
    for (const { t, del } of pa) {
      const bro = delar[del]!.bro
      const lat = aLat + (bLat - aLat) * t, lng = aLng + (bLng - aLng) * t
      const finns = bro
        ? traffar.some(x => x.bro === bro)
        : traffar.some(x => x.bro === null && meter(x.lat, x.lng, lat, lng) < SAMMA_BRO_M)
      if (!finns) traffar.push({ bro, lat, lng })
    }
  }
  return traffar
}
