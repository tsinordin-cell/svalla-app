import type { Rad1 } from './sport'
import { MAX_LAG, NAMN_LANGD } from './sport'

/**
 * Res tillsammans (Max 2027-01-02): ett sällskap med var sin telefon i samma grupp. Alla ser vilka som är med, när båten
 * lade ut och hur poängen går. Varje telefon räknar själv och berättar bara om sig själv. Tappar någon nätet fortsätter
 * Thorkel, och poängen kommer när nätet är tillbaka. Inget sparas någon annanstans än i telefonerna.
 */

/** Går via Supabase Realtime, samma som svalla.se. Tom sa ja 2027-01-02. false provar i flikar på samma dator. */
export const GRUPP_VIA_NATET: boolean = true

/** Det en telefon berättar om sig själv. `hej` ber de andra svara, `hejda` betyder att man har lämnat gruppen. */
export type Hen = { tel: string; tur: string; rader: Rad1[]; svarat: string[]; start: number | null; hej?: boolean; hejda?: boolean }
export type Medlem = Hen & { /** När vi hörde av telefonen senast, på vår egen klocka. */ vid: number }

const TECKEN = '23456789abcdefghjkmnpqrstuvwxyz', KOD = /^[2-9a-hjkmnp-z]{6}$/
const slump = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => TECKEN[x % TECKEN.length]).join('')
export const nyKod = () => slump(6)
export const arKod = (x: string | null | undefined): x is string => !!x && KOD.test(x)

export const MAX_TEL = 12
/** Har en telefon varit tyst så här länge väntar ingen på den. Skärmen är nog släckt. I millisekunder. */
export const BORTA = 75_000
/** Så länge väntar facit på att de andra ska svara. */
export const VANTA = 20_000

/** Vem som helst med koden kan skicka vad som helst, så allt kontrolleras innan det visas. */
export function tolka(x: unknown): Hen | null {
  const m = x as Partial<Hen> | null
  if (!m || typeof m !== 'object' || typeof m.tel !== 'string' || !/^[a-z0-9]{8}$/.test(m.tel) || typeof m.tur !== 'string' || m.tur.length > 40) return null
  if (!Array.isArray(m.rader) || m.rader.length > MAX_LAG || !Array.isArray(m.svarat) || m.svarat.length > 60) return null
  if (!m.svarat.every(s => typeof s === 'string' && s.length < 30)) return null
  if (!(m.start === null || (typeof m.start === 'number' && Number.isFinite(m.start)))) return null
  const heltal = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 100
  if (!m.rader.every(r => r && typeof r.id === 'string' && r.id.length < 12 && typeof r.namn === 'string' && heltal(r.poang) && heltal(r.max) && r.poang <= r.max)) return null
  return { tel: m.tel, tur: m.tur, rader: m.rader.map(r => ({ id: r.id, namn: r.namn.slice(0, NAMN_LANGD), poang: r.poang, max: r.max })), svarat: m.svarat, start: m.start, hej: m.hej === true, hejda: m.hejda === true }
}

/** Gruppen efter ett meddelande. */
export function taEmot(grupp: Medlem[], m: Hen, nu: number): Medlem[] {
  if (m.hejda) return grupp.filter(x => x.tel !== m.tel)
  const finns = grupp.some(x => x.tel === m.tel)
  if (!finns && grupp.length >= MAX_TEL - 1) return grupp
  return finns ? grupp.map(x => (x.tel === m.tel ? { ...m, vid: nu } : x)) : [...grupp, { ...m, vid: nu }]
}

/** Vilka som fick poäng, för att kunna visa det en kort stund. Den som är ny i gruppen fick inget just nu. */
export function fick(fore: Medlem[], m: Hen): Array<{ namn: string; plus: number }> {
  const gammal = fore.find(x => x.tel === m.tel)
  if (!gammal) return []
  return m.rader.flatMap(r => { const f = gammal.rader.find(x => x.id === r.id), plus = r.poang - (f?.poang ?? r.poang); return plus > 0 ? [{ namn: r.namn, plus }] : [] })
}

/** Alla i gruppen på en tavla, bäst först. */
export const gemensam = (egna: Rad1[], grupp: Medlem[]): Rad1[] => [...egna, ...grupp.flatMap(m => m.rader)].sort((a, b) => b.poang - a.poang || a.namn.localeCompare(b.namn, 'sv'))

/** De som är med just nu men inte har svarat på frågan. */
export const vantarPa = (grupp: Medlem[], fraga: string, nu: number): Medlem[] => grupp.filter(m => nu - m.vid < BORTA && m.start !== null && !m.svarat.includes(fraga))

/** När båten lade ut, om någon i gruppen har startat samma tur. Den som startade först gäller. */
export function avgick(grupp: Medlem[], tur: string, langd: number, nu: number): number | null {
  const s = grupp.flatMap(m => (m.tur === tur && m.start !== null && nu - m.start > -60_000 && nu - m.start < langd * 1000 ? [m.start] : []))
  return s.length ? Math.min(...s) : null
}

const MINNE = 'ob-grupp'
type Sparad = { kod: string; tur: string; tel: string; vard: boolean; vid: number }
/** Gruppen överlever en omladdning. */
export function sparadGrupp(tur: string, nu = Date.now()): Sparad | null {
  try {
    const x = JSON.parse(localStorage.getItem(MINNE) ?? 'null') as Partial<Sparad> | null
    return x && x.tur === tur && arKod(x.kod) && typeof x.tel === 'string' && typeof x.vid === 'number' && nu - x.vid < 4 * 3_600_000 ? x as Sparad : null
  } catch { return null }
}
export function sparaGrupp(g: Omit<Sparad, 'vid'> | null) { try { if (g) localStorage.setItem(MINNE, JSON.stringify({ ...g, vid: Date.now() })); else localStorage.removeItem(MINNE) } catch { /* privat läge */ } }
export const nyTelefon = () => slump(8)

/** Ledningen mellan telefonerna. */
export type Ledning = { skicka: (m: Hen) => void; stang: () => void }
/** `lage` säger om nätet bär just nu. */
export async function koppla(kod: string, ta: (m: Hen) => void, lage: (uppe: boolean) => void): Promise<Ledning> {
  const in_ = (x: unknown) => { const m = tolka(x); if (m) ta(m) }
  if (!GRUPP_VIA_NATET) {
    // Provet: flikar i samma webbläsare. Inget går ut på nätet.
    const b = new BroadcastChannel(`ombord-${kod}`)
    b.onmessage = e => in_(e.data)
    lage(true)
    return { skicka: m => b.postMessage(m), stang: () => b.close() }
  }
  const { createClient } = await import('@/lib/supabase')
  const klient = createClient(), k = klient.channel(`ombord-${kod}`, { config: { broadcast: { self: false } } })
  let uppe = false
  k.on('broadcast', { event: 'jag' }, p => in_(p.payload)).subscribe(s => { uppe = s === 'SUBSCRIBED'; lage(uppe) })
  // Är nätet nere skickas inget. Nästa livstecken bär med sig allt.
  return { skicka: m => { if (uppe) void k.send({ type: 'broadcast', event: 'jag', payload: m }) }, stang: () => { void klient.removeChannel(k) } }
}
