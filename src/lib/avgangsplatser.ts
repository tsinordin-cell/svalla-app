/**
 * Valbara avgångsplatser i FRÅN-väljaren för Färja och buss (2026-12-28).
 * Bara hållplatser med verifierat ResRobot-id. Vanlig startpunkt och
 * Där jag är nu ligger utanför listan och finns kvar i väljaren.
 *
 * Klienten skickar slug, aldrig stop-id. API:t slår upp id:t här, så att
 * en påhittad hållplats inte kan bli ett ResRobot-anrop.
 */
import {
  ARSTA_BRYGGA_ID,
  ASATTRA_ID,
  CENTRALEN_ID,
  DALARO_ID,
  FURUSUND_ID,
  GOTEBORG_C_ID,
  KARLSKRONA_C_ID,
  NYNASHAMN_ID,
  SALTHOLMEN_ID,
  SLUSSEN_BUSS_ID,
  SOLLENKROKA_BRYGGA_ID,
  STAVSNAS_ID,
  STROMKAJEN_ID,
  VAXHOLM_ID,
} from './transit-stops'

export type Kust = 'stockholm' | 'goteborg' | 'blekinge'

export type Avgangsplats = {
  slug: string
  /** Namnet i väljaren. */
  namn: string
  stopId: string
  /** Trafiklabs hållplatsnamn, för felsökning. */
  stopName: string
  grupp: string
  kust: Kust
}

export const AVGANGSPLATSER: readonly Avgangsplats[] = [
  { slug: 'stromkajen', namn: 'Strömkajen', stopId: STROMKAJEN_ID, stopName: 'Stockholm Strömkajen', grupp: 'Stockholm', kust: 'stockholm' },
  { slug: 'slussen', namn: 'Slussen', stopId: SLUSSEN_BUSS_ID, stopName: 'Slussen bussterminal', grupp: 'Stockholm', kust: 'stockholm' },
  { slug: 'stockholm-c', namn: 'Stockholm C', stopId: CENTRALEN_ID, stopName: 'Stockholm Centralstation', grupp: 'Stockholm', kust: 'stockholm' },
  { slug: 'vaxholm', namn: 'Vaxholm', stopId: VAXHOLM_ID, stopName: 'Vaxholm', grupp: 'Stockholm', kust: 'stockholm' },
  { slug: 'stavsnas', namn: 'Stavsnäs vinterhamn', stopId: STAVSNAS_ID, stopName: 'Stavsnäs vinterhamn', grupp: 'Värmdö', kust: 'stockholm' },
  { slug: 'sollenkroka', namn: 'Sollenkroka brygga', stopId: SOLLENKROKA_BRYGGA_ID, stopName: 'Sollenkroka brygga', grupp: 'Värmdö', kust: 'stockholm' },
  { slug: 'arsta', namn: 'Årsta brygga', stopId: ARSTA_BRYGGA_ID, stopName: 'Årsta brygga', grupp: 'Södra skärgården', kust: 'stockholm' },
  { slug: 'dalaro', namn: 'Dalarö', stopId: DALARO_ID, stopName: 'Dalarö Hotellbryggan', grupp: 'Södra skärgården', kust: 'stockholm' },
  { slug: 'nynashamn', namn: 'Nynäshamn', stopId: NYNASHAMN_ID, stopName: 'Nynäshamn färjeterminal', grupp: 'Södra skärgården', kust: 'stockholm' },
  { slug: 'asattra', namn: 'Åsättra', stopId: ASATTRA_ID, stopName: 'Åsättra (Ljusterö) brygga', grupp: 'Norra skärgården', kust: 'stockholm' },
  { slug: 'furusund', namn: 'Furusund', stopId: FURUSUND_ID, stopName: 'Furusund brygga', grupp: 'Norra skärgården', kust: 'stockholm' },
  { slug: 'saltholmen', namn: 'Saltholmen', stopId: SALTHOLMEN_ID, stopName: 'Göteborg Saltholmen', grupp: 'Göteborg', kust: 'goteborg' },
  { slug: 'goteborg-c', namn: 'Göteborg C', stopId: GOTEBORG_C_ID, stopName: 'Göteborg Centralstation', grupp: 'Göteborg', kust: 'goteborg' },
  { slug: 'karlskrona-c', namn: 'Karlskrona C', stopId: KARLSKRONA_C_ID, stopName: 'Karlskrona Centralstation', grupp: 'Blekinge', kust: 'blekinge' },
]

const PER_SLUG = new Map(AVGANGSPLATSER.map(p => [p.slug, p]))

export function avgangsplats(slug: string | null | undefined): Avgangsplats | null {
  if (!slug) return null
  return PER_SLUG.get(slug.trim().toLowerCase()) ?? null
}

/** Vilken kust öns vanliga startpunkt hör till. Styr vilka knutpunkter som visas. */
export function kustForOrigin(originStopId: string | null | undefined): Kust {
  if (originStopId === SALTHOLMEN_ID || originStopId === GOTEBORG_C_ID) return 'goteborg'
  if (originStopId === KARLSKRONA_C_ID) return 'blekinge'
  return 'stockholm'
}

/**
 * Knutpunkter att visa. Utan vald ö: alla. Med vald ö: samma kust, och inte
 * öns egen brygga (resa från Vaxholm till Vaxholm).
 */
export function avgangsplatserForMal(mal: { destStopId?: string; originStopId?: string } | null | undefined): Avgangsplats[] {
  if (!mal) return [...AVGANGSPLATSER]
  const kust = mal.originStopId ? kustForOrigin(mal.originStopId) : null
  return AVGANGSPLATSER.filter(p => (!kust || p.kust === kust) && p.stopId !== mal.destStopId)
}

export function grupperadeAvgangsplatser(mal: { destStopId?: string; originStopId?: string } | null | undefined): { grupp: string; platser: Avgangsplats[] }[] {
  const ut: { grupp: string; platser: Avgangsplats[] }[] = []
  for (const p of avgangsplatserForMal(mal)) {
    const sista = ut[ut.length - 1]
    if (sista && sista.grupp === p.grupp) sista.platser.push(p)
    else ut.push({ grupp: p.grupp, platser: [p] })
  }
  return ut
}

export type FranVal =
  | { slag: 'hamn' }
  | { slag: 'position' }
  | { slag: 'plats'; plats: Avgangsplats }

/** Tolkar `fran` i adress eller API. Tomt och `hamn` är öns vanliga startpunkt. */
export function tolkaFran(raw: string | null | undefined): FranVal | 'ogiltig' {
  const v = raw?.trim().toLowerCase() ?? ''
  if (!v || v === 'hamn') return { slag: 'hamn' }
  if (v === 'position') return { slag: 'position' }
  const plats = avgangsplats(v)
  return plats ? { slag: 'plats', plats } : 'ogiltig'
}

export type Ursprung = { stopId: string; stopName: string }

/** Hållplatsen resan ska räknas från. Position hanteras separat med lat/lng. */
export function ursprungFor(
  cfg: { originStopId: string; originStopName: string },
  fran: FranVal,
): Ursprung {
  if (fran.slag === 'plats') return { stopId: fran.plats.stopId, stopName: fran.plats.namn }
  return { stopId: cfg.originStopId, stopName: cfg.originStopName }
}

/** Adressen till resesidan. Vanlig startpunkt lämnar `fran` borta, som förut. */
export function kollektivResaHref(opts: {
  slug: string
  dag: string
  idag: string | null
  fran: string
}): string {
  const q = new URLSearchParams({ till: opts.slug })
  if (opts.dag && opts.idag && opts.dag !== opts.idag) q.set('datum', opts.dag)
  if (opts.fran === 'position') q.set('fran', 'position')
  else if (opts.fran !== 'hamn' && avgangsplats(opts.fran)) q.set('fran', opts.fran)
  return `/planera/kollektivt?${q}`
}

/** Synliga texter i FRÅN-väljaren. Inga tankstreck. */
export const FRAN_VANLIG = 'Vanlig startpunkt'
export const FRAN_POSITION = 'Där jag är nu'
export const FRAN_SOK_PLATSHALLARE = 'Sök startpunkt'
export const FRAN_TOM_SOK = 'Ingen startpunkt matchar sökningen'
export const FRAN_RENSA = 'Rensa sökningen'

/**
 * Gemener utan diakriter, så att stavsnas hittar Stavsnäs vinterhamn
 * och arsta hittar Årsta brygga. Bara lokal jämförelse, inget nätanrop.
 */
export function vikFranSok(text: string): string {
  return text.trim().toLocaleLowerCase('sv-SE').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ')
}

export function franTextMatchar(haystack: string, q: string): boolean {
  const n = vikFranSok(q)
  if (!n) return true
  return vikFranSok(haystack).includes(n)
}

export type FranGenvag = { slag: 'hamn' | 'position'; varde: 'hamn' | 'position'; namn: string }

export type FranLista = {
  genvagar: FranGenvag[]
  grupper: { grupp: string; platser: Avgangsplats[] }[]
  tom: boolean
}

export type FranRad =
  | { slag: 'hamn' | 'position'; varde: 'hamn' | 'position'; namn: string }
  | { slag: 'plats'; varde: string; namn: string; grupp: string }

function knutpunktMatchar(p: Avgangsplats, q: string): boolean {
  return franTextMatchar(p.namn, q) || franTextMatchar(p.grupp, q) || franTextMatchar(p.stopName, q)
}

/**
 * Listan i FRÅN-väljaren. Utan söktext: Vanlig startpunkt och Där jag är nu
 * överst, sedan kustfiltrerade knutpunkter utan öns egen brygga.
 * Med söktext filtreras både genvägar och knutpunkter lokalt.
 */
export function filtreraFranLista(
  mal: { destStopId?: string; originStopId?: string } | null | undefined,
  q: string,
  hamnEtikett: string,
): FranLista {
  const genvagar: FranGenvag[] = []
  if (franTextMatchar(hamnEtikett, q) || franTextMatchar(FRAN_VANLIG, q)) {
    genvagar.push({ slag: 'hamn', varde: 'hamn', namn: hamnEtikett })
  }
  if (franTextMatchar(FRAN_POSITION, q)) {
    genvagar.push({ slag: 'position', varde: 'position', namn: FRAN_POSITION })
  }
  const grupper: { grupp: string; platser: Avgangsplats[] }[] = []
  for (const g of grupperadeAvgangsplatser(mal)) {
    const platser = vikFranSok(q) ? g.platser.filter(p => knutpunktMatchar(p, q)) : g.platser
    if (platser.length > 0) grupper.push({ grupp: g.grupp, platser })
  }
  return { genvagar, grupper, tom: genvagar.length === 0 && grupper.length === 0 }
}

/** Samma rader som listan, i den ordning piltangenterna går. */
export function plattaFranLista(lista: FranLista): FranRad[] {
  const ut: FranRad[] = lista.genvagar.map(g => ({ slag: g.slag, varde: g.varde, namn: g.namn }))
  for (const g of lista.grupper) {
    for (const p of g.platser) ut.push({ slag: 'plats', varde: p.slug, namn: p.namn, grupp: g.grupp })
  }
  return ut
}
