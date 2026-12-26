/**
 * pendingAction — minns vad en utloggad besökare försökte göra, så att det
 * blir gjort när hon kommer tillbaka inloggad.
 *
 * Bakgrund (2026-09-28, appgenomgången): "Spara ön" och "Jag har varit här"
 * skickade utloggade till inloggningen och tillbaka till ön, men själva
 * handlingen försvann på vägen. Besökaren fick klicka en gång till, om hon
 * kom ihåg varför hon skapade konto. Nu sparas avsikten här innan omdirigeringen
 * och utförs av knappen vid nästa laddning.
 *
 * localStorage, inte sessionStorage: vid registrering med e-postbekräftelse
 * kommer användaren tillbaka i en ny flik. Giltig i 24 timmar; äldre poster
 * ignoreras och rensas, så ett gammalt klick aldrig utför något oväntat.
 *
 * Följer med kontot (2026-12-26, Toms ja): localStorage finns bara i webbläsaren
 * där besökaren tryckte. Öppnas bekräftelsemejlet i en annan (kontot skapat i
 * appen, mejlet öppnas i Safari eller i mejlappens egen webbläsare) kom hon
 * tillbaka inloggad men utan att något sparades. Därför skickas avsikten med
 * när kontot skapas (vantandeTillKonto, i signUp:s data) och knapparna läser
 * den därifrån också. Båda kopiorna rensas när avsikten utförs eller redan är
 * gjord, så den aldrig utförs två gånger.
 */

const KEY = 'svalla_pending_action'
const MAX_AGE_MS = 24 * 60 * 60 * 1000

export type PendingAction = {
  /** mark_route_visited: slug är ruttens id, inte en ö. save_place: slug är platsens id (restaurants.id). */
  type: 'save_island' | 'mark_visited' | 'mark_route_visited' | 'save_place'
  slug: string
  at: number
}

export function setPendingAction(type: PendingAction['type'], slug: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ type, slug, at: Date.now() } satisfies PendingAction))
  } catch {
    /* privat läge eller fullt lager — då blir det som förut: ett klick till */
  }
}

/** Fältet i kontots user_metadata där avsikten följer med vid registrering. */
export const KONTO_NYCKEL = 'svalla_vantande'

function farsk(p: Partial<PendingAction> | null | undefined): p is PendingAction {
  return !!p && typeof p.type === 'string' && typeof p.slug === 'string'
    && typeof p.at === 'number' && Date.now() - p.at < MAX_AGE_MS
}

/**
 * Data att lägga i signUp:s options.data, så att avsikten följer med kontot.
 * Tomt objekt om webbläsaren inte har någon färsk avsikt.
 */
export function vantandeTillKonto(): Record<string, PendingAction> {
  try {
    const raw = localStorage.getItem(KEY)
    const p = raw ? (JSON.parse(raw) as Partial<PendingAction>) : null
    return farsk(p) ? { [KONTO_NYCKEL]: { type: p.type, slug: p.slug, at: p.at } } : {}
  } catch {
    return {}
  }
}

/** Det knapparna redan har efter getUser: användaren och klienten som kan rensa kontots kopia. */
export type Konto = {
  user?: { user_metadata?: Record<string, unknown> } | null
  supabase?: { auth: { updateUser: (attrs: { data: Record<string, unknown> }) => unknown } }
}

function rensaKonto(konto: Konto | undefined): void {
  try {
    const r = konto?.supabase?.auth.updateUser({ data: { [KONTO_NYCKEL]: null } })
    if (r && typeof (r as Promise<unknown>).catch === 'function') (r as Promise<unknown>).catch(() => {})
  } catch { /* rensningen är städning; avsikten är redan tagen */ }
}

/**
 * Returnerar och rensar avsikten om den matchar typ och ö och inte är för gammal.
 * Med konto läses även kopian som följde med registreringen, och båda rensas.
 */
export function takePendingAction(type: PendingAction['type'], slug: string, konto?: Konto): boolean {
  let traff = false
  let svar = false
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<PendingAction>
      if (p.type === type && p.slug === slug) {
        localStorage.removeItem(KEY)
        traff = true
        svar = farsk(p)
      }
    }
  } catch { /* privat läge: kontots kopia nedan gäller ändå */ }

  const kopia = konto?.user?.user_metadata?.[KONTO_NYCKEL] as Partial<PendingAction> | null | undefined
  if (kopia && kopia.type === type && kopia.slug === slug) {
    rensaKonto(konto)
    if (!traff) { traff = true; svar = farsk(kopia) }
  }
  return traff && svar
}
