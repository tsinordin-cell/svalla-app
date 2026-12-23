/**
 * När användaren lämnar /guide ska röstläget ta slut direkt.
 * iOS Safari ger ofta bara visibilitychange innan sidan fryses, så
 * pagehide räcker inte. Lyssna inte på blur: mikrofonfrågan och
 * vanliga tryck på sidan ska inte avsluta samtalet.
 */

export type RostLivscykelDokument = {
  visibilityState: string
  hidden?: boolean
  addEventListener: (typ: string, lyssnare: EventListener) => void
  removeEventListener: (typ: string, lyssnare: EventListener) => void
}

export type RostLivscykelFonster = {
  addEventListener: (typ: string, lyssnare: EventListener) => void
  removeEventListener: (typ: string, lyssnare: EventListener) => void
}

export type RostLivscykelMal = {
  dokument: RostLivscykelDokument
  fonster: RostLivscykelFonster
}

export function sidanArDold(dokument: { visibilityState?: string; hidden?: boolean }): boolean {
  return dokument.visibilityState === 'hidden' || dokument.hidden === true
}

function standardMal(): RostLivscykelMal | null {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null
  return { dokument: document, fonster: window }
}

/** Anropar onLamna när fliken, appen eller sidan lämnas. Returnerar avregistrering. */
export function lyssnaNarSidanLamnas(
  onLamna: () => void,
  mal: RostLivscykelMal | null = standardMal(),
): () => void {
  if (!mal) return () => {}

  const vidDold = () => {
    if (sidanArDold(mal.dokument)) onLamna()
  }
  const vidLamna = () => {
    onLamna()
  }

  mal.dokument.addEventListener('visibilitychange', vidDold)
  mal.dokument.addEventListener('freeze', vidLamna)
  mal.fonster.addEventListener('pagehide', vidLamna)

  return () => {
    mal.dokument.removeEventListener('visibilitychange', vidDold)
    mal.dokument.removeEventListener('freeze', vidLamna)
    mal.fonster.removeEventListener('pagehide', vidLamna)
  }
}
