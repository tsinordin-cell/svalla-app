import { monster, sy, TYSTNAD, type Stygn } from './sy'

/** Spåret sparas i telefonens databas, så att det finns kvar utan täckning och om sidan laddas om. */
const oppna = () => new Promise<IDBDatabase>((ja, nej) => {
  const o = indexedDB.open('ob-ficka', 2)
  o.onupgradeneeded = () => {
    // Det gamla provet låg som en färdig fil. Den tar bara plats nu.
    if (o.result.objectStoreNames.contains('spar')) o.result.deleteObjectStore('spar')
    o.result.createObjectStore('spar')
  }
  o.onsuccess = () => ja(o.result)
  o.onerror = () => nej(o.error)
})
const fraga = <T>(r: IDBRequest<T>) => new Promise<T>((ja, nej) => { r.onsuccess = () => ja(r.result); r.onerror = () => nej(r.error) })

export type Spar = { blob: Blob; stygn: Stygn[]; langd: number }
type Sparat = { data: ArrayBuffer; stygn: Stygn[]; langd: number }

/** Två försök: nätet på en brygga hackar. */
async function hamta(src: string): Promise<Uint8Array> {
  for (let n = 0; ; n++) {
    try {
      const svar = await fetch(src)
      if (!svar.ok) throw new Error(`ljud ${svar.status}`)
      return new Uint8Array(await svar.arrayBuffer())
    } catch (e) { if (n === 1) throw e }
  }
}

/**
 * Ger det sparade spåret, eller hämtar turens klipp, syr ihop dem och sparar. Med `baraSparad` hämtas inget.
 * Bara den senaste turen sparas, så att telefonen inte fylls.
 */
export function hamtaSpar(nyckel: string, plan: ReturnType<typeof monster>, baraSparad: boolean, andel: (a: number) => void): Promise<Spar | null> {
  // Startsidan kan redan ha börjat. Då väntar man in den i stället för att hämta allt en gång till.
  if (!baraSparad) senast = nyckel
  const har = pagar.get(nyckel)
  if (har) { har.lyssnar.add(andel); return har.svar }
  if (baraSparad) return hamtaSparet(nyckel, plan, true, andel)
  const lyssnar = new Set([andel]), svar = hamtaSparet(nyckel, plan, false, a => lyssnar.forEach(f => f(a))).finally(() => pagar.delete(nyckel))
  pagar.set(nyckel, { svar, lyssnar })
  return svar
}
/** Gissade startsidan på fel tur ska den hämtningen inte ta nätet från rätt tur, eller skriva över den i telefonen. */
let senast = ''
const pagar = new Map<string, { svar: Promise<Spar | null>; lyssnar: Set<(a: number) => void> }>()

/** Hämtar turen medan telefonen letar efter båten. Den som har bett om att spara surf slipper. */
export function hamtaIForvag(nyckel: string, plan: ReturnType<typeof monster>) {
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
  hamtaSpar(nyckel, plan, false, () => {}).catch(() => {})
}

async function hamtaSparet(nyckel: string, plan: ReturnType<typeof monster>, baraSparad: boolean, andel: (a: number) => void): Promise<Spar | null> {
  const db = await oppna().catch(() => null)
  try {
    const finns = db && await fraga<Sparat | undefined>(db.transaction('spar').objectStore('spar').get(nyckel)).catch(() => undefined)
    if (finns) return { blob: new Blob([finns.data], { type: 'audio/mpeg' }), stygn: finns.stygn, langd: finns.langd }
    if (baraSparad) return null
    const kvar = [...new Set([TYSTNAD, ...plan.stygn.map(s => s.src)])], antal = kvar.length, filer = new Map<string, Uint8Array>()
    const arbeta = async () => {
      for (let f = kvar.shift(); f; f = kvar.shift()) {
        if (senast !== nyckel) throw new Error('en annan tur valdes')
        filer.set(f, await hamta(f))
        andel(filer.size / antal)
      }
    }
    await Promise.all(Array.from({ length: 6 }, arbeta))
    const klart = sy(plan, filer)
    // En timme är över hundra tusen ramar. De läggs i ett enda stycke, annars tar bitarna mer minne än ljudet.
    const data = new Uint8Array(klart.bitar.reduce((n, x) => n + x.length, 0))
    let n = 0
    for (const x of klart.bitar) { data.set(x, n); n += x.length }
    const blob = new Blob([data], { type: 'audio/mpeg' })
    // Går det inte att spara, till exempel i privat läge, spelas det ur minnet så länge sidan är öppen.
    if (db && senast === nyckel) {
      try {
        const lada = db.transaction('spar', 'readwrite').objectStore('spar')
        lada.clear()
        await fraga(lada.put({ data: data.buffer, stygn: klart.stygn, langd: klart.langd } satisfies Sparat, nyckel))
      } catch { /* fullt eller privat läge */ }
    }
    return { blob, stygn: klart.stygn, langd: klart.langd }
  } finally { db?.close() }
}
