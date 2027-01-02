import type { Riktning, Sprak, Tur } from '../data'
import { baraOarna, LANG_TYST, medSnack, planFor, tystFore } from '../fardplan'
import { turMin } from '../linje'
import { ljudnyckel, type Linje } from '../linjetyp'

/**
 * Thorkel i fickan, för alla turer och språk (2026-12-31). Med låst skärm får sidan inte starta nya ljud,
 * så hela turen måste vara ett enda. Telefonen syr ihop det själv av klippen som redan är hämtade.
 *
 * Det går för att alla klipp är mp3 i samma form: 44,1 kHz, mono, 80 kbit/s. En mp3 är en rad av små ramar på
 * 1152 sampel, och ramar från olika filer kan läggas efter varandra. Tystnaden är ramar med ett brus kring
 * -60 dB: helt tyst ljud räknas inte som ljud, och då får telefonen söva sidan.
 */
export const RAM_SEK = 1152 / 44_100
export const TYSTNAD = '/ombord/ficka/tystnad.mp3'
export const KLOCKLJUD = '/ombord/ficka/klocka.mp3'
/** Avkodaren behöver så här lång tid innan ett klipp hörs, i sekunder. Klippet läggs in så mycket tidigare. */
const INGANG = 1105 / 44_100

/** Ett klipp i spåret. `sek` är när det börjar höras, `langd` hur länge det hörs. Skeppsklockan har inget id. */
export type Stygn = { id: string | null; src: string; sek: number; langd: number }

/** Var allt ligger på turen, efter tidtabellen. `klocka` är hur långt skeppsklockans ljud är, i sekunder. */
export function monster(l: Linje, r: Riktning, t: Tur, s: Sprak, barn: boolean, ringer: boolean, klocka = 2.4, bara = false, nya?: string[]): { stygn: Stygn[]; langd: number } {
  const oar = bara && !barn ? baraOarna(planFor(l, r, t, s), l) : undefined
  const p = oar ? (nya ? oar.filter(([id]) => id === 'hej' || id === 'slut' || nya.includes(id)) : oar) : medSnack(l, r, t, s, barn, nya), stygn: Stygn[] = []
  let fritt = 0
  p.forEach(([id, minut], i) => {
    const egen = barn ? ljudnyckel(l, s, `barn-${id}`, r) : '', f = l.ljud[egen] ?? l.ljud[ljudnyckel(l, s, id, r)]!
    // Utan klocka stämmer inte löftet att den ringer.
    if (id === 'snack-klocka' && !ringer) return
    const start = Math.max(minut * 60, fritt), snack = id.startsWith('snack-')
    // Före en ö ringer den tio sekunder innan. Då hinner man väcka skärmen, och telefonen hinner hitta båten.
    const o = l.klipp.some(k => k.id === id && k.lat !== undefined), lang = !snack && (o || tystFore(p, i, l, r, s, barn) > LANG_TYST)
    const fore = lang && start - 10 >= fritt ? 10 : 2
    if (ringer && i > 0 && !snack && start - fore >= fritt) stygn.push({ id: null, src: KLOCKLJUD, sek: start - fore, langd: Math.min(klocka, fore) })
    stygn.push({ id, src: f.src, sek: start, langd: f.sek })
    fritt = start + f.sek
  })
  return { stygn, langd: Math.max(turMin(t, r, l) * 60, fritt + 5) }
}

const BIT = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]

/** Delar en mp3 i sina ramar. Taggar och den tomma ramen med uppgifter om filen följer inte med. */
export function ramar(b: Uint8Array): Uint8Array[] {
  let i = 0
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) i = 10 + ((b[6]! & 127) << 21 | (b[7]! & 127) << 14 | (b[8]! & 127) << 7 | (b[9]! & 127))
  const ut: Uint8Array[] = []
  while (i + 4 <= b.length) {
    // MPEG 1, lager 3, 44,1 kHz och mono. Allt annat skulle spelas i fel takt.
    if (b[i] !== 0xff || (b[i + 1]! & 0xfe) !== 0xfa || (b[i + 2]! & 0x0c) !== 0 || (b[i + 3]! & 0xc0) !== 0xc0) { if (ut.length) break; i++; continue }
    const kbit = BIT[b[i + 2]! >> 4], langd = kbit ? Math.floor((144_000 * kbit) / 44_100) + ((b[i + 2]! >> 1) & 1) : 0
    if (!langd || i + langd > b.length) break
    const ram = b.subarray(i, i + langd), vid = (b[i + 1]! & 1) ? 21 : 23
    const marke = String.fromCharCode(...ram.subarray(vid, vid + 4))
    if (!(ut.length === 0 && (marke === 'Xing' || marke === 'Info'))) ut.push(ram)
    i += langd
  }
  return ut
}

/** Syr ihop spåret. Svaret är bitarna i ordning, färdiga för en Blob, och var varje klipp hamnade på sekunden när. */
export function sy(m: ReturnType<typeof monster>, filer: Map<string, Uint8Array>): { bitar: Uint8Array[]; stygn: Stygn[]; langd: number } {
  const delat = new Map<string, Uint8Array[]>()
  const ram = (src: string) => {
    const har = delat.get(src) ?? ramar(filer.get(src) ?? new Uint8Array())
    if (!har.length) throw new Error(`inga ramar i ${src}`)
    delat.set(src, har)
    return har
  }
  const tyst = ram(TYSTNAD), bitar: Uint8Array[] = [], stygn: Stygn[] = []
  let n = 0
  const fyll = (till: number) => { for (; n < till; n++) bitar.push(tyst[n % tyst.length]!) }
  for (const s of m.stygn) {
    fyll(Math.round((s.sek - INGANG) / RAM_SEK))
    stygn.push({ ...s, sek: n * RAM_SEK + INGANG })
    // Klockan får klinga ut, men aldrig in i det han säger.
    const klipp = s.id === null ? ram(s.src).slice(0, Math.floor(s.langd / RAM_SEK) - 1) : ram(s.src)
    for (const r of klipp) bitar.push(r)
    n += klipp.length
  }
  fyll(Math.round(m.langd / RAM_SEK))
  return { bitar, stygn, langd: n * RAM_SEK }
}
