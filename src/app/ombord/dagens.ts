import { ALLA_TURER } from './linjer'
import type { LinjeId } from './linjetyp'
import { MAX_LAG } from './sport'

/**
 * Dagens båt (Max 2027-01-02, Tom sa ja samma dag): hur gick det mot alla andra som har åkt linjen i dag? Börjar om vid
 * midnatt. Ingen skriver eget namn, så inga personuppgifter sparas och ingen kan skriva något dumt.
 */
export type Resultat = { spelare: string; poang: number; max: number }
export type Plats = { namn: string; poang: number; max: number; jag: boolean }
export type Dagens = { jag: Array<{ namn: string; poang: number; max: number; battre: number }>; antal: number; period: 'dag' | 'vecka'; topp: Plats[] }

/** Av och på för jämförelsen efter resan. Tabellen ombord_dagens skapades 2027-01-02. */
export const DAGENS_PA: boolean = true
/** Färre än så här i dag säger inget. Då jämförs man med de senaste sju dagarna. */
export const FOR_FA = 5
/** Så länge sparas en rad, i dagar. */
export const SPARAS = 8

const HUR = ['Modig', 'Listig', 'Glad', 'Snabb', 'Lugn', 'Pigg', 'Klok', 'Envis', 'Morgontrött', 'Solbränd', 'Blöt', 'Nyfiken', 'Saltstänkt', 'Vaken', 'Kaxig', 'Trygg']
const VEM = ['Ejder', 'Tumlare', 'Krabba', 'Mås', 'Säl', 'Torsk', 'Hummer', 'Tärna', 'Havsörn', 'Strömming', 'Mink', 'Skarv', 'Sjöstjärna', 'Gädda', 'Svan', 'Räka']
/** Ett lottat namn som alltid är detsamma för samma spelare. */
export function lottatNamn(spelare: string): string {
  let h = 5381
  for (const c of spelare) h = (h * 33 + c.charCodeAt(0)) >>> 0
  // Nummer som liknar varandra ska inte ge nästan samma namn.
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0
  h = (h ^ (h >>> 13)) >>> 0
  return `${HUR[h % HUR.length]} ${VEM[(h >>> 8) % VEM.length]}`
}

/** Dagen i Sverige, var servern än står. */
export const dagen = (nu: Date): string => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' }).format(nu)
export const dagarFore = (dag: string, n: number): string => new Date(Date.parse(`${dag}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10)

/** Allt som kommer utifrån kontrolleras. null när något är konstigt. */
export function lasInskick(x: unknown): { linje: LinjeId; resultat: Resultat[] } | null {
  const k = x as { linje?: unknown; resultat?: unknown } | null
  if (!k || typeof k !== 'object' || !ALLA_TURER.some(l => l.id === k.linje) || !Array.isArray(k.resultat) || !k.resultat.length || k.resultat.length > MAX_LAG) return null
  const ut: Resultat[] = []
  for (const r of k.resultat as Array<Partial<Resultat> | null>) {
    if (!r || typeof r.spelare !== 'string' || !/^[a-z0-9]{12,20}$/.test(r.spelare)) return null
    if (!Number.isInteger(r.poang) || !Number.isInteger(r.max) || r.max! < 3 || r.max! > 40 || r.poang! < 0 || r.poang! > r.max!) return null
    ut.push({ spelare: r.spelare, poang: r.poang!, max: r.max! })
  }
  return new Set(ut.map(r => r.spelare)).size === ut.length ? { linje: k.linje as LinjeId, resultat: ut } : null
}

type Rad = Resultat & { dag: string }
/** Alla svarar inte på lika många frågor, så det är andelen rätt som jämförs. Vid lika vinner den som svarade på flest. */
const battreAn = (a: Resultat, b: Resultat): number => b.poang / b.max - a.poang / a.max || b.max - a.max

/** Hur det gick. `rader` är den senaste veckan på linjen, med mina egna. */
export function jamfor(rader: Rad[], mina: string[], dag: string): Dagens {
  const idag = rader.filter(r => r.dag === dag), andra = (x: Rad[]) => x.filter(r => !mina.includes(r.spelare))
  const period = andra(idag).length >= FOR_FA ? 'dag' : 'vecka', bas = period === 'dag' ? idag : rader, motsvar = andra(bas)
  const jag = mina.flatMap(id => { const r = idag.find(x => x.spelare === id); return r ? [{ namn: lottatNamn(id), poang: r.poang, max: r.max, battre: motsvar.filter(x => r.poang / r.max > x.poang / x.max).length }] : [] })
  return { jag, antal: motsvar.length, period, topp: [...bas].sort(battreAn).slice(0, 3).map(r => ({ namn: lottatNamn(r.spelare), poang: r.poang, max: r.max, jag: mina.includes(r.spelare) && r.dag === dag })) }
}

const MINNE = 'ob-dagens'
/** Telefonens nummer för i dag. Nytt varje dag, så att ingen går att följa från en dag till en annan. */
export function dagensTelefon(nu = new Date()): string {
  const dag = dagen(nu), slump = () => Array.from(crypto.getRandomValues(new Uint8Array(14)), x => (x % 36).toString(36)).join('')
  try {
    const [d, id] = (localStorage.getItem(MINNE) ?? '').split(' ')
    if (d === dag && id && /^[a-z0-9]{14}$/.test(id)) return id
    const ny = slump()
    localStorage.setItem(MINNE, `${dag} ${ny}`)
    return ny
  } catch { return slump() }
}
