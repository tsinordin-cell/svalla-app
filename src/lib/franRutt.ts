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

/** Anropas när man trycker på en rad i Längs vägen. */
export function minnsRutten(mal: string) {
  try {
    const varde: FranRutt = {
      tillbaka: window.location.pathname + window.location.search,
      mal,
      y: Math.round(window.scrollY),
      t: Date.now(),
    }
    sessionStorage.setItem(NYCKEL, JSON.stringify(varde))
  } catch { /* privat läge m.m.: då visas helt enkelt ingen knapp */ }
}

/** Rutten man kom ifrån, om man står på sidan man gick till från den. */
export function lasFranRutt(pathname: string): FranRutt | null {
  try {
    const varde = JSON.parse(sessionStorage.getItem(NYCKEL) ?? 'null') as FranRutt | null
    if (!varde || typeof varde.tillbaka !== 'string' || !varde.tillbaka.startsWith('/planera/')) return null
    if (decodeURI(varde.mal) !== decodeURI(pathname)) return null
    if (Date.now() - varde.t > MAX_ALDER_MS) return null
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
    sessionStorage.setItem(SKROLL, JSON.stringify({ path: fran.tillbaka.split('?')[0], y: fran.y, t: Date.now() }))
    sessionStorage.removeItem(NYCKEL)
  } catch { /* ignoreras */ }
  const h = window.history as unknown as Historik
  const markt = (h.state as { svallaFranRutt?: string } | null)?.svallaFranRutt
  if (fran.post && markt === fran.post) h.back()
  else push(fran.tillbaka)
}

/** Ruttsidan: hur långt ner man ska hamna när man kommer tillbaka. */
export function tasSkrollForRutt(pathname: string): number | null {
  try {
    const varde = JSON.parse(sessionStorage.getItem(SKROLL) ?? 'null') as { path: string; y: number; t: number } | null
    if (!varde || varde.path !== pathname || Date.now() - varde.t > 60_000) return null
    sessionStorage.removeItem(SKROLL)
    return typeof varde.y === 'number' && varde.y > 0 ? varde.y : null
  } catch {
    return null
  }
}
