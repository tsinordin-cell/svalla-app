// Tidsgräns och ett omförsök när en Supabase-fråga hänger eller svarar 5xx.
//
// 12 december 2026 hängde en enda REST-fråga från fetchRestaurant i 125 s och
// svarade 504 med HTML, utan Postgres-felkod. supabase-js försöker om 503,
// 520 och nätverksfel inuti samma anrop, men inte en 504. Här får varje
// försök en egen tidsgräns på 10 s, samma AbortSignal.timeout som i
// articles.ts och RegionCategoryPage.
// PGRST116 (ingen rad) och 22P02 (ogiltigt värde) försöks inte om. Anroparen
// kastar fortfarande via kastaVidDatabasfel när båda försöken misslyckas.

/** Samma 10 s som i articles.ts och RegionCategoryPage. */
export const PLATSFRAGA_TIMEOUT_MS = 10_000

const UTAN_OMFORSOK = new Set(['PGRST116', '22P02'])

export type FragaFel = {
  code?: string | null
  message?: string | null
  details?: string | null
  hint?: string | null
  name?: string | null
} | null

export type FragaSvar<T> = {
  data: T | null
  error: FragaFel
  status?: number
  statusText?: string
}

function felKod(fel: FragaFel): string {
  if (!fel || typeof fel.code !== 'string') return ''
  return fel.code.trim()
}

function arAvbrott(fel: Exclude<FragaFel, null>): boolean {
  const text = `${fel.name ?? ''} ${fel.message ?? ''} ${fel.hint ?? ''}`
  return /AbortError|TimeoutError|\bABORT_ERR\b|Request was aborted|operation was aborted/i.test(text)
}

function arGateway(svar: FragaSvar<unknown>): boolean {
  if (typeof svar.status === 'number' && svar.status >= 500) return true
  const text = `${svar.statusText ?? ''} ${svar.error?.message ?? ''}`
  return /gateway|\b502\b|\b503\b|\b504\b|\b520\b|\b522\b|\b524\b/i.test(text)
}

/** Sant för avbrott, 5xx/gateway och fel utan Postgres-kod. Inte för saknad rad. */
function skaOmforsoka(svar: FragaSvar<unknown>): boolean {
  const fel = svar.error
  if (!fel) return false
  const kod = felKod(fel)
  if (UTAN_OMFORSOK.has(kod)) return false
  if (arAvbrott(fel)) return true
  if (arGateway(svar)) return true
  return kod.length === 0
}

function svarFranKast(kastat: unknown): FragaSvar<null> {
  const obj = kastat && typeof kastat === 'object'
    ? kastat as { name?: unknown; message?: unknown; code?: unknown; hint?: unknown }
    : null
  const namn = typeof obj?.name === 'string' ? obj.name : ''
  const meddelande = typeof obj?.message === 'string' ? obj.message : String(kastat)
  const kod = typeof obj?.code === 'string' ? obj.code : ''
  const hint = typeof obj?.hint === 'string' ? obj.hint : ''
  return {
    data: null,
    error: {
      name: namn,
      message: namn ? `${namn}: ${meddelande}` : meddelande,
      code: kod,
      hint,
    },
    status: 0,
    statusText: '',
  }
}

/**
 * Kör frågan högst två gånger. Varje försök får en ny AbortSignal.timeout.
 * Första träffen, eller ett fel som inte är tillfälligt, returneras direkt.
 */
export async function hamtaMedOmforsok<S extends FragaSvar<unknown>>(
  kor: (signal: AbortSignal) => PromiseLike<S>,
  timeoutMs = PLATSFRAGA_TIMEOUT_MS,
): Promise<S> {
  let senaste: S | undefined
  for (let forsok = 0; forsok < 2; forsok += 1) {
    const signal = AbortSignal.timeout(timeoutMs)
    try {
      senaste = await kor(signal)
    } catch (kastat) {
      senaste = svarFranKast(kastat) as S
    }
    if (forsok > 0 || !skaOmforsoka(senaste)) return senaste
  }
  throw new Error('hamtaMedOmforsok: inget svar')
}
