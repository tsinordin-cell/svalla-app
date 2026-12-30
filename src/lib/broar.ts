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
 * (src/lib/data/broar-i-kartan.json, byggd av scripts/bygg-broar-ur-kartan.ts
 * för allt vatten i rastret där en bro kan finnas). En del som är knuten till
 * en bro i src/lib/data/broregister.json ger den bron. En del som inte är
 * knuten ger en träff utan bro: planeraren säger då att bron saknas i
 * registret och att höjden inte är känd. Så syns också en bro som ingen har
 * lagt in, på vilken rutt som helst.
 *
 * Det som räknas är att linjen korsar brodelen. En rutt som slutar vid en
 * brygga intill bron, eller går förbi brofästet, får ingen träff.
 */
import karta from './data/broar-i-kartan.json'
import register from './data/broregister.json'
import passager from './data/farbara-passager.json'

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
  kalla: string
}

export const BROAR: Bro[] = (register as { broar: Bro[] }).broar

const OPPNAS_I_PASSAGE = new Set(
  (passager as unknown as { passager: Array<{ namn: string; oppningsbarBro?: unknown }> }).passager
    .filter(p => p.oppningsbarBro).map(p => p.namn),
)

/**
 * En fast bro: den öppnas inte, så en båt som är högre än bron kommer inte
 * förbi. En bro som öppnas stoppar ingen, och stängs därför aldrig för en rutt.
 * Uppgiften om att bron öppnas står på bron eller på passagen som bär den.
 */
export function arFastBro(bro: Bro): boolean {
  return !bro.oppningsbarBro && !(bro.passage && OPPNAS_I_PASSAGE.has(bro.passage))
}

/** Varje brodel i kartan som en linje: [lat, lng, lat, lng, ...], och bron den hör till (null om den saknas i registret). */
export function brodelar(): Array<{ bro: Bro | null; p: number[] }> {
  return DELAR.map(d => ({ bro: d.b === undefined ? null : BROAR[d.b]!, p: d.p }))
}

export type Brotraff = {
  /** Bron ur registret, eller null för en bro i kartan som saknas där. */
  bro: Bro | null
  /** Där rutten korsar bron. */
  lat: number
  lng: number
}

type Del = { k: string; s?: string; b?: number; p: number[] }
const DELAR = (karta as { delar: Del[] }).delar

/** Rutnätets storlek i grader. En ruta är cirka 1,1 km gånger 0,6 km. */
const NAT = 0.01
/** Träffar på okända broar närmare varandra än så här räknas som samma bro, i meter. */
const SAMMA_BRO_M = 150

/** Varje sträcka av en brodel: [lat1, lng1, lat2, lng2, delens nummer]. */
let strackor: Float64Array | null = null
let nat: Map<number, number[]> | null = null
const nyckel = (gx: number, gy: number): number => gx * 100_000 + gy

function index(): { strackor: Float64Array; nat: Map<number, number[]> } {
  if (strackor && nat) return { strackor, nat }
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
  return { strackor: s, nat: n }
}

const meter = (aLat: number, aLng: number, bLat: number, bLng: number): number =>
  Math.hypot((bLat - aLat) * 111_320, (bLng - aLng) * 111_320 * Math.cos((aLat * Math.PI) / 180))

/**
 * Broarna rutten går under, i den ordning rutten når dem. Varje bro ur
 * registret en gång. Broar som saknas i registret en gång per ställe.
 */
export function broarLangsRutt(path: Array<[number, number]> | null): Brotraff[] {
  if (!path || path.length < 2) return []
  const { strackor: s, nat: n } = index()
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
      const b = DELAR[del]!.b
      const bro = b === undefined ? null : BROAR[b]!
      const lat = aLat + (bLat - aLat) * t, lng = aLng + (bLng - aLng) * t
      const finns = bro
        ? traffar.some(x => x.bro === bro)
        : traffar.some(x => x.bro === null && meter(x.lat, x.lng, lat, lng) < SAMMA_BRO_M)
      if (!finns) traffar.push({ bro, lat, lng })
    }
  }
  return traffar
}
