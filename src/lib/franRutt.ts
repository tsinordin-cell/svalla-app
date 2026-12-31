/**
 * Tillbaka dit man kom ifrån, på ö- och platssidor.
 *
 * 2026-12-13 (Tom): "När man trycker på någon ö sida eller på en plats, så
 * kan man inte trycka sig tillbaka till rutten som man skapat."
 * 2026-12-14 (Tom): "När jag klickar på en ö här, så finns det inget sätt att
 * komma tillbaka" (Öar-fliken), och sedan "Rätta alla först": varje väg in
 * till en ö- eller platssida ska ha en pil tillbaka som säger var man kom
 * ifrån ("‹ Öar", "‹ Rutten", "‹ Sök", "‹ Utforska" ...) och tar en tillbaka
 * till samma ställe.
 *
 * Hur det fungerar: när man trycker på en länk till en ö (/o/slug) eller en
 * plats (/upptack/id) minns vi sidan man stod på i sessionStorage (bara den
 * här fliken, inget sparas på servern): adressen, hur långt ner man var och
 * vad sidan heter. Ö- och platssidan visar då pilen. Sidorna förblir
 * statiska; allt sker i webbläsaren.
 *
 * Pilen syns bara när man verkligen kom från den sidan: antingen var sidan
 * innan i fliken just den (första visningen), eller så står man på samma
 * historikpost som när man kom dit (t.ex. tillbaka från en plats på ön).
 * Kom man hit på annat sätt (direktlänk, utifrån) visar sidan sin vanliga
 * reservpil i stället.
 */
import { lasLagrat, sparaLagrat } from './lagring'

const LISTA = 'svalla:bakat'
const SKROLL = 'svalla:rutt-skroll'
const SIDOR = 'svalla:sidor'
/** Ett tryck räknas bara medan sidan man tryckte till laddar. */
const FARSK_MS = 10 * 60 * 1000
/** Hur länge vi minns var man kom ifrån (för tillbaka-steg i historiken). */
const MAX_ALDER_MS = 12 * 60 * 60 * 1000
const MAX_ANTAL = 40
/** Längre sidnamn än så blir "Tillbaka", så att pilen inte tar över bilden. */
const MAX_TEXT = 20

export type FranRutt = {
  /** Adressen man kom ifrån, t.ex. /planera/abc?via=1,2 eller /rutter?vy=oar */
  tillbaka: string
  /** Sidan man gick till, t.ex. /o/fjaderholmarna */
  mal: string
  /** Hur långt ner på sidan man var */
  y: number
  /** Vad pilen säger, t.ex. "Rutten", "Öar", "Sök", "Ornö" */
  etikett: string
  /** På dator skrollar ruttsidans panel (.rv-ark) i stället för sidan */
  ark?: number
  t: number
  /**
   * Märke på historikposten man landade på. Sätts första gången sidan visas.
   * Står man på den posten ligger sidan man kom ifrån direkt bakom, och då
   * räcker ett steg bakåt: den visas direkt, utan att laddas om.
   */
  post?: string
}

type Historik = { state: unknown; length: number; back: () => void; replaceState: (s: unknown, t: string) => void }

/** Ö- och platssidor: här visas pilen tillbaka. */
export function arMal(path: string): boolean {
  return /^\/o\/[^/]+\/?$/.test(path) || /^\/upptack\/[^/]+\/?$/.test(path)
}

/** Vad pilen ska säga när man kom från den här sidan. */
export function etikettFor(path: string, search = '', rubrik?: string | null): string {
  const vy = new URLSearchParams(search).get('vy')
  if (path === '/planera/ny' || path.startsWith('/planera/ny/')) return 'Planera'
  if (/^\/planera\/[^/]+/.test(path)) return 'Rutten'
  if (path === '/planera') return 'Planera'
  if (path === '/rutter') return vy === 'oar' ? 'Öar' : vy === 'farjor' ? 'Färjor' : 'Rutter'
  if (path === '/oar' || path.startsWith('/oar/')) return 'Öar'
  if (path === '/sok') return 'Sök'
  if (path === '/upptack') return 'Utforska'
  if (path === '/karta') return 'Kartan'
  if (path === '/feed') return 'Flödet'
  if (path === '/guide') return 'Thorkel'
  if (path === '/') return 'Start'
  // Öns undersidor heter som sina flikar på ösidan ("Restauranger", "Boende" ...).
  const del = /^\/o\/[^/]+\/([^/]+)\/?$/.exec(path)?.[1]
  if (del && SEKTION[del]) return SEKTION[del]!
  const r = (rubrik ?? '').replace(/\s+/g, ' ').trim()
  if (r && r.length <= MAX_TEXT) return r
  return 'Tillbaka'
}

/** Öns undersidor, med samma namn som flikarna på sidorna. */
const SEKTION: Record<string, string> = {
  restauranger: 'Restauranger',
  boende: 'Boende',
  aktiviteter: 'Aktiviteter',
  hamnar: 'Hamnar',
  'komma-dit': 'Komma dit',
  bad: 'Bad',
  'med-barn': 'Med barn',
  hantverkare: 'Hantverk',
}

const NAMN: Record<string, string> = {
  Rutten: 'Tillbaka till rutten',
  Öar: 'Tillbaka till öarna',
  Sök: 'Tillbaka till sökningen',
  Utforska: 'Tillbaka till Utforska',
  Kartan: 'Tillbaka till kartan',
  Flödet: 'Tillbaka till flödet',
  Thorkel: 'Tillbaka till Thorkel',
  Start: 'Tillbaka till startsidan',
  Tillbaka: 'Tillbaka till sidan innan',
}

/** Pilens text och skärmläsarnamn. */
export function knappText(fran: Pick<FranRutt, 'etikett'>): { text: string; namn: string } {
  const text = fran.etikett || 'Rutten'
  return { text, namn: NAMN[text] ?? `Tillbaka till ${text}` }
}

/** Hur långt ner ruttens panel är skrollad (dator). 0 på andra sidor. */
function arkY(): number {
  try {
    const el = (globalThis as { document?: { querySelector: (s: string) => { scrollTop: number } | null } }).document?.querySelector('.rv-ark')
    return el ? Math.round(el.scrollTop) : 0
  } catch { return 0 }
}

function sidRubrik(): string | null {
  try {
    const d = (globalThis as { document?: { querySelector: (s: string) => { textContent: string | null } | null } }).document
    return d?.querySelector('h1')?.textContent ?? null
  } catch { return null }
}

function lasLista(): FranRutt[] {
  let l: unknown
  try { l = JSON.parse(lasLagrat('session', LISTA) ?? '[]') } catch { return [] /* trasigt värde: som om inget var sparat */ }
  return Array.isArray(l) ? (l as FranRutt[]).filter(e => e && typeof e.tillbaka === 'string' && typeof e.mal === 'string') : []
}

function sparaLista(l: FranRutt[]) {
  sparaLagrat('session', LISTA, JSON.stringify(l.slice(-MAX_ANTAL)))
}

/**
 * Anropas när man trycker på en länk till en ö eller plats (alla sidor, via
 * SidSparare, och Utforskas karta). `etikett` räknas annars ut från sidan.
 */
export function minnsRutten(mal: string, etikett?: string) {
  try {
    const path = window.location.pathname
    const search = window.location.search
    const nu = Date.now()
    const varde: FranRutt = {
      tillbaka: path + search,
      mal,
      y: Math.round(window.scrollY),
      ark: arkY(),
      etikett: etikett ?? etikettFor(path, search, sidRubrik()),
      t: nu,
    }
    const l = lasLista().filter(e => nu - e.t < MAX_ALDER_MS && !(e.mal === mal && !e.post))
    l.push(varde)
    sparaLista(l)
  } catch { /* privat läge m.m.: då visas reservpilen */ }
}

/**
 * Anropas vid varje sidbyte (SidSparare i layouten). Minns sidan innan den
 * som visas nu, så att pilen bara syns när föregående sida i fliken
 * verkligen var den man tryckte från (Tom 2026-12-14).
 */
export function noteraSida(pathname: string) {
  const nu = lasSidor()
  if (nu?.path === pathname) return
  sparaLagrat('session', SIDOR, JSON.stringify({ path: pathname, prev: nu?.path ?? null }))
}

/**
 * Sidan som visas och sidan innan. Ett trasigt värde räknas som inget sparat,
 * så att nästa sidbyte skriver över det. Förut låg det kvar och pilen var
 * borta resten av besöket.
 */
function lasSidor(): { path: string; prev: string | null } | null {
  try {
    const nu = JSON.parse(lasLagrat('session', SIDOR) ?? 'null') as { path?: unknown; prev?: unknown } | null
    if (!nu || typeof nu.path !== 'string') return null
    return { path: nu.path, prev: typeof nu.prev === 'string' ? nu.prev : null }
  } catch {
    return null
  }
}

/** Sidan innan `pathname` i den här fliken, oavsett om sidbytet redan noterats. */
function foregaendeSida(pathname: string): string | null {
  const nu = lasSidor()
  if (!nu) return null
  return decodeURI(nu.path) === decodeURI(pathname) ? nu.prev : nu.path
}

function sammaSida(a: string, b: string): boolean {
  try { return decodeURI(a) === decodeURI(b) } catch { return a === b }
}

/** Var man kom ifrån, om man står på sidan man gick till. `markera` märker historikposten. */
function hitta(pathname: string, markera: boolean): FranRutt | null {
  const l = lasLista()
  const nu = Date.now()
  const h = window.history as unknown as Historik
  const markt = (h.state as { svallaFranRutt?: string } | null)?.svallaFranRutt
  // Samma historikpost som när man kom hit (t.ex. tillbaka från en plats på ön).
  if (markt) {
    const e = l.find(x => x.post === markt && sammaSida(x.mal, pathname) && nu - x.t < MAX_ALDER_MS)
    if (e) return e
  }
  // Första visningen efter trycket: sidan innan i fliken ska vara den man tryckte från.
  const fore = foregaendeSida(pathname)
  if (!fore) return null
  for (let i = l.length - 1; i >= 0; i--) {
    const e = l[i]!
    if (e.post || !sammaSida(e.mal, pathname) || nu - e.t > FARSK_MS) continue
    if (!sammaSida(fore, e.tillbaka.split('?')[0]!)) continue
    if (markera) {
      e.post = Math.random().toString(36).slice(2)
      const state = (h.state && typeof h.state === 'object') ? h.state as Record<string, unknown> : {}
      h.replaceState({ ...state, svallaFranRutt: e.post }, '')
      sparaLista(l)
    }
    return e
  }
  return null
}

/** Sant när pilen tillbaka syns på sidan. Ändrar ingenting. */
export function harRuttKnapp(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  try { return hitta(pathname, false) !== null } catch { return false }
}

/** Sidan man kom ifrån, om man står på sidan man gick till från den. */
export function lasFranRutt(pathname: string): FranRutt | null {
  try { return hitta(pathname, true) } catch { return null }
}

/**
 * Går tillbaka. Står man på historikposten man landade på ligger sidan man
 * kom ifrån direkt bakom: då går vi ett steg bakåt, så att den visas direkt
 * och står som man lämnade den. Annars öppnas dess adress.
 */
export function gaTillbakaTillRutten(fran: FranRutt, push: (url: string) => void) {
  try {
    sessionStorage.setItem(SKROLL, JSON.stringify({ path: fran.tillbaka.split('?')[0], y: fran.y, ark: fran.ark ?? 0, t: Date.now() }))
  } catch { /* ignoreras */ }
  const h = window.history as unknown as Historik
  const markt = (h.state as { svallaFranRutt?: string } | null)?.svallaFranRutt
  if (fran.post && markt === fran.post) h.back()
  else push(fran.tillbaka)
}

/** Ruttsidan visas: glöm tryck som aldrig ledde någonstans. */
export function glomRutten() {
  try { sparaLista(lasLista().filter(e => e.post)) } catch { /* ignoreras */ }
}

/** Hur långt ner sidan (y) och ruttens panel (ark, dator) ska stå när man kommer tillbaka. Läses en gång. */
export function tasSkrollForRutt(pathname: string): { y: number; ark: number } | null {
  try {
    const varde = JSON.parse(sessionStorage.getItem(SKROLL) ?? 'null') as { path: string; y: number; ark?: number; t: number } | null
    if (!varde || varde.path !== pathname || Date.now() - varde.t > 60_000) return null
    sessionStorage.removeItem(SKROLL)
    const y = typeof varde.y === 'number' && varde.y > 0 ? varde.y : 0
    const ark = typeof varde.ark === 'number' && varde.ark > 0 ? varde.ark : 0
    return y || ark ? { y, ark } : null
  } catch {
    return null
  }
}

/**
 * Trycket på en länk (hela sajten, från SidSparare): går den till en ö eller
 * plats, minns sidan man står på. Returnerar målet, eller null.
 */
export function noteraKlick(e: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; defaultPrevented?: boolean; target: unknown }): string | null {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null
  const el = e.target as { closest?: (s: string) => unknown } | null
  const a = el?.closest?.('a[href]') as { getAttribute: (n: string) => string | null; target?: string; hasAttribute?: (n: string) => boolean } | null
  if (!a) return null
  if (a.target && a.target !== '_self') return null
  if (a.hasAttribute?.('download')) return null
  const href = a.getAttribute('href')
  if (!href) return null
  let url: URL
  try { url = new URL(href, window.location.href) } catch { return null }
  if (url.origin !== new URL(window.location.href).origin) return null
  if (!arMal(url.pathname) || sammaSida(url.pathname, window.location.pathname)) return null
  minnsRutten(url.pathname)
  return url.pathname
}
