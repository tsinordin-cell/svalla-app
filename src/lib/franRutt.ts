/**
 * Tillbaka till rutten (Tom 2026-12-13: "När man trycker på någon ö sida
 * eller på en plats, så kan man inte trycka sig tillbaka till rutten som man
 * skapat. Det ska gå och göra smidigt.").
 *
 * När man trycker på en ö eller plats i ruttsidans "Längs vägen" minns vi
 * rutten i sessionStorage (bara den här fliken, inget sparas på servern):
 * vilken adress rutten hade (med valda stopp i ?via=), hur långt ner man
 * hade skrollat och vilken sida man gick till. Ö- och platssidan visar då en
 * knapp tillbaka till just den rutten. Sidorna förblir statiska; allt sker i
 * webbläsaren.
 */

const NYCKEL = 'svalla:fran-rutt'
const SKROLL = 'svalla:rutt-skroll'
/** Efter två timmar räknas det inte längre som att man kom från rutten. */
const MAX_ALDER_MS = 2 * 60 * 60 * 1000

export type FranRutt = {
  /** Ruttens adress när man lämnade den, t.ex. /planera/abc?via=1,2 */
  tillbaka: string
  /** Sidan man gick till från rutten, t.ex. /o/fjaderholmarna */
  mal: string
  /** Hur långt ner på ruttsidan man var */
  y: number
  /**
   * Vad knappen heter: "Rutten" (standard) eller "Öar" när man kom från
   * Öar-listan (Tom 2026-12-14: "När jag klickar på en ö här, så finns det
   * inget sätt att komma tillbaka").
   */
  etikett?: 'Rutten' | 'Öar'
  /** På dator skrollar rutans panel (.rv-ark) i stället för sidan */
  ark?: number
  /** Historikens längd precis innan man lämnade rutten (används inte längre) */
  h?: number
  t: number
  /**
   * Märke på historikposten man landade på från rutten. Sätts första gången
   * sidan visas. Står man kvar på den posten ligger rutten direkt bakom den,
   * och då räcker ett steg bakåt: sidan visas direkt, utan att laddas om.
   */
  post?: string
}

type Historik = { state: unknown; length: number; back: () => void; replaceState: (s: unknown, t: string) => void }

/** Hur långt ner ruttens panel är skrollad (dator). 0 på telefon. */
function arkY(): number {
  try {
    const el = (globalThis as { document?: { querySelector: (s: string) => { scrollTop: number } | null } }).document?.querySelector('.rv-ark')
    return el ? Math.round(el.scrollTop) : 0
  } catch { return 0 }
}

/** Anropas när man trycker på en rad i Längs vägen, eller på en ö i Öar-listan. */
export function minnsRutten(mal: string, etikett: 'Rutten' | 'Öar' = 'Rutten') {
  try {
    const varde: FranRutt = {
      tillbaka: window.location.pathname + window.location.search,
      mal,
      y: Math.round(window.scrollY),
      ark: arkY(),
      etikett,
      t: Date.now(),
    }
    sessionStorage.setItem(NYCKEL, JSON.stringify(varde))
  } catch { /* privat läge m.m.: då visas helt enkelt ingen knapp */ }
}

const SIDOR = 'svalla:sidor'

/**
 * Anropas vid varje sidbyte (SidSparare i layouten). Minns sidan innan den
 * som visas nu, så att knappen bara syns när föregående sida i fliken
 * verkligen var rutten (Tom 2026-12-14: den syntes på Ingarö fast han kom dit
 * på annat sätt).
 */
export function noteraSida(pathname: string) {
  try {
    const nu = JSON.parse(sessionStorage.getItem(SIDOR) ?? 'null') as { path: string; prev: string | null } | null
    if (nu?.path === pathname) return
    sessionStorage.setItem(SIDOR, JSON.stringify({ path: pathname, prev: nu?.path ?? null }))
  } catch { /* privat läge */ }
}

/** Sidan innan `pathname` i den här fliken, oavsett om sidbytet redan noterats. */
function foregaendeSida(pathname: string): string | null {
  const nu = JSON.parse(sessionStorage.getItem(SIDOR) ?? 'null') as { path: string; prev: string | null } | null
  if (!nu) return null
  return decodeURI(nu.path) === decodeURI(pathname) ? nu.prev : nu.path
}

/** Sidor man kan få en tillbaka-knapp till: en rutt, Öar-fliken i Planera och sidan Öar. */
export function giltigtUrsprung(tillbaka: string): boolean {
  return tillbaka.startsWith('/planera/') || tillbaka === '/rutter?vy=oar' || tillbaka === '/oar'
}

/** Knappens text och skärmläsarnamn. */
export function knappText(fran: FranRutt): { text: string; namn: string } {
  return fran.etikett === 'Öar'
    ? { text: 'Öar', namn: 'Tillbaka till öarna' }
    : { text: 'Rutten', namn: 'Tillbaka till rutten' }
}

function lasGiltig(pathname: string): FranRutt | null {
  const varde = JSON.parse(sessionStorage.getItem(NYCKEL) ?? 'null') as FranRutt | null
  if (!varde || typeof varde.tillbaka !== 'string' || !giltigtUrsprung(varde.tillbaka)) return null
  if (decodeURI(varde.mal) !== decodeURI(pathname)) return null
  if (Date.now() - varde.t > MAX_ALDER_MS) return null
  // Bara när sidan innan var just den rutten. Kom man hit på annat sätt,
  // eller har gått vidare och tillbaka, syns ingen knapp.
  const fore = foregaendeSida(pathname)
  if (!fore || decodeURI(fore) !== decodeURI(varde.tillbaka.split('?')[0]!)) return null
  return varde
}

/**
 * Sant när knappen "Tillbaka till rutten" syns på sidan. Ändrar ingenting.
 * Rutorna i underkanten (notiser, hemskärm) väntar då till nästa sida, så att
 * de inte lägger sig över knappen (Tom 2026-12-14).
 */
export function harRuttKnapp(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  try { return lasGiltig(pathname) !== null } catch { return false }
}

/** Rutten man kom ifrån, om man står på sidan man gick till från den. */
export function lasFranRutt(pathname: string): FranRutt | null {
  try {
    const varde = lasGiltig(pathname)
    if (!varde) return null
    // Första visningen efter trycket: märk den här historikposten.
    if (!varde.post) {
      const h = window.history as unknown as Historik
      varde.post = Math.random().toString(36).slice(2)
      const nu = (h.state && typeof h.state === 'object') ? h.state as Record<string, unknown> : {}
      h.replaceState({ ...nu, svallaFranRutt: varde.post }, '')
      sessionStorage.setItem(NYCKEL, JSON.stringify(varde))
    }
    return varde
  } catch {
    return null
  }
}

/**
 * Går tillbaka till rutten. Står man på historikposten man landade på från
 * rutten ligger rutten direkt bakom: då går vi ett steg bakåt, så att den
 * visas direkt och står som man lämnade den. Annars öppnas ruttens adress.
 */
export function gaTillbakaTillRutten(fran: FranRutt, push: (url: string) => void) {
  try {
    sessionStorage.setItem(SKROLL, JSON.stringify({ path: fran.tillbaka.split('?')[0], y: fran.y, ark: fran.ark ?? 0, t: Date.now() }))
    sessionStorage.removeItem(NYCKEL)
  } catch { /* ignoreras */ }
  const h = window.history as unknown as Historik
  const markt = (h.state as { svallaFranRutt?: string } | null)?.svallaFranRutt
  if (fran.post && markt === fran.post) h.back()
  else push(fran.tillbaka)
}

/** Ruttsidan visas: glöm ett gammalt tryck, så att det inte ger en knapp senare. */
export function glomRutten() {
  try { sessionStorage.removeItem(NYCKEL) } catch { /* ignoreras */ }
}

/** Ruttsidan: hur långt ner sidan (y) och panelen (ark, dator) ska stå när man kommer tillbaka. */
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
