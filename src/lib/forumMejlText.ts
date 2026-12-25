/**
 * Texten och länkarna i mejlet om ett nytt svar i forumet (2026-12-25). Ren kod utan databas.
 *
 * Svaret, namnet och rubriken kommer från användare, och mallen tolkas som markdown som blir HTML.
 * Därför görs varje tecken som betyder något där till en HTML-kod: texten ser likadan ut i mejlet
 * men kan aldrig bli en länk, en tagg eller en variabel.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { utdrag } from './forum-utils'

const SAJT = 'https://svalla.se'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Användartext som är säker i mejlets markdown, HTML och variabler. */
export function mejlsaker(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
    .replace(/[&<>"'*_`[\](){}|\\:#]/g, t => `&#${t.charCodeAt(0)};`)
}

/** Kapar vid ett ord, aldrig mitt i ett tecken. */
export function kapa(text: string, max: number): string {
  const tecken = [...text]
  if (tecken.length <= max) return text
  const del = tecken.slice(0, max - 1).join('')
  const ord = del.lastIndexOf(' ')
  return `${(ord > max * 0.6 ? del.slice(0, ord) : del).replace(/[\s.,:;!?-]+$/, '')}…`
}

/** Så långt att det ryms på fyra rader, så att knappen syns utan att skrolla (mätt mot Gmail på en stor iPhone 2026-12-25). */
const UTDRAG_MAX = 130

const LISTRAD = /^\s*(?:[-*•]|\d{1,2}[.)])\s+/
// "t.ex. Utö" och "S. Anna" är inte slutet på en mening.
const MENINGSSLUT = /(?<!(?:^|[\s(])(?:t\.ex|bl\.a|m\.fl|f\.d|s\.k|ca|kl|nr|resp|tel|St|S:t|\p{L})\.)(?<=[.!?…]["”)]?)\s+(?=["”(]?\p{Lu})/u

/** Kapar hellre vid ett kommatecken än mitt i en tanke. */
function kapaVidKomma(text: string): string {
  const kort = kapa(text, UTDRAG_MAX)
  const komma = kort.lastIndexOf(', ')
  return komma > UTDRAG_MAX * 0.6 ? `${kort.slice(0, komma)}…` : kort
}

/** Hela meningar så länge de ryms. Blir det för lite att gå på fylls det på med början av nästa. */
function forstaMeningarna(text: string): string {
  let ut = ''
  for (const mening of text.split(MENINGSSLUT)) {
    const med = ut ? `${ut} ${mening}` : mening
    if ([...med].length > UTDRAG_MAX) return ut.length >= 60 ? ut : kapaVidKomma(med)
    ut = med
  }
  return ut
}

/**
 * Början av svaret, i hela meningar när det går. Slutar före en lista, så att punkterna aldrig trycks
 * ihop till löptext. Är svaret bara en lista visas första punkten. Citat, bilder och turer följer inte
 * med, och en adress skrivs aldrig ut.
 */
export function kortSvar(body: string): string {
  const stad = (t: string) => utdrag(t.replace(LISTRAD, '')).replace(/\b(?:https?:\/\/|www\.)\S+/gi, '(länk)').replace(/\s+/g, ' ').trim()
  // Rad för rad, utan citat, rena bildrader och tomrader. En rubrik visas bara om det inte finns annat.
  const alla = body.split('\n').map(r => ({ text: stad(r), lista: LISTRAD.test(r), rubrik: /^\s*#{1,6}\s/.test(r) })).filter(r => r.text)
  const rader = alla.some(r => !r.rubrik) ? alla.filter(r => !r.rubrik) : alla
  const punkt = rader.findIndex(r => r.lista)
  const fore = punkt < 0 ? rader : rader.slice(0, punkt)
  // "Det här går att luta sig mot:" säger inget utan listan den pekar på.
  if (punkt > 0 && fore.length > 1 && fore.at(-1)!.text.endsWith(':')) fore.pop()

  const text = fore.map(r => r.text).join(' ')
  if (text && !(punkt > 0 && text.endsWith(':'))) {
    return /^(?:\(länk\)[\s.,]*)+$/.test(text) ? 'Svaret är en länk. Öppna det för att se.' : forstaMeningarna(text)
  }
  if (punkt < 0) return 'Svaret är en bild eller en tur. Öppna det för att se.'
  const forsta = [text, rader[punkt]!.text].filter(Boolean).join(' ')
  const kort = forstaMeningarna(forsta)
  return rader.length > punkt + 1 && !kort.endsWith('…') ? `${kort.replace(/[\s.,:;-]+$/, '')}…` : kort
}

export type Roll = 'fraga' | 'annons' | 'foljer'

/** Variablerna till emails/18_forum_svar.md. */
export function svarsmejlVariabler(o: { namn: string; rubrik: string; svar: string; roll: Roll; lank: string }) {
  const rubrik = o.rubrik.replace(/\s+/g, ' ').trim()
  return {
    namn: mejlsaker(o.namn),
    initial: mejlsaker(([...o.namn][0] ?? '?').toLocaleUpperCase('sv-SE')),
    rubrik: mejlsaker(kapa(rubrik, 120)),
    // Ämnesraden är vanlig text och ska inte ha HTML-koder. Måsvingar kan annars läsas som en variabel.
    amne: `${o.namn} svarade: ${kapa(rubrik, 70)}`.replace(/[{}]/g, ''),
    utdrag: mejlsaker(kortSvar(o.svar)),
    vad: { fraga: 'svarade i din diskussion', annons: 'svarade på din annons', foljer: 'svarade i en diskussion du följer' }[o.roll],
    skal: { fraga: 'du startade diskussionen', annons: 'det är din annons', foljer: 'du följer diskussionen' }[o.roll],
    lank: o.lank,
  }
}

type Syfte = 'sedd' | 'stang'
function kod(syfte: Syfte, user: string, trad: string, nyckel: string): string {
  return createHmac('sha256', nyckel).update(`forummejl:v1:${syfte}:${user}:${trad}`.toLowerCase()).digest('base64url')
}

/** Samma nyckel som avregistreringen. Koden gäller bara en person, en diskussion och ett syfte. */
export function kodStammer(syfte: Syfte, user: unknown, trad: unknown, given: unknown): boolean {
  if (typeof user !== 'string' || typeof trad !== 'string' || typeof given !== 'string') return false
  if (!UUID.test(user) || !UUID.test(trad)) return false
  return [process.env.UNSUBSCRIBE_SECRET, process.env.UNSUBSCRIBE_SECRET_PREVIOUS].some(n => {
    if (!n) return false
    const a = Buffer.from(kod(syfte, user, trad, n)), b = Buffer.from(given)
    return a.length === b.length && timingSafeEqual(a, b)
  })
}

/** Rakt till svaret. m säger att det är mejlet som öppnats, så att nästa svar får ge ett nytt mejl även utan inloggning. */
export function lasLank(user: string, trad: { id: string; category_id: string }, svarId: string, nyckel: string): string {
  return `${SAJT}/forum/${encodeURIComponent(trad.category_id)}/${trad.id}?m=${user}.${kod('sedd', user, trad.id, nyckel)}#post-${svarId}`
}

export function stangLank(user: string, trad: string, nyckel: string): string {
  return `${SAJT}/api/forum/mejl?u=${user}&d=${trad}&k=${kod('stang', user, trad, nyckel)}`
}

/** Personen bakom ?m= i länken, om koden gäller just den här diskussionen. */
export function personUrLank(m: unknown, trad: string): string | null {
  const [user, k] = typeof m === 'string' ? m.split('.') : []
  return kodStammer('sedd', user, trad, k) ? user! : null
}
