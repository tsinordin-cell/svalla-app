/**
 * Kostnadsvakt för Thorkel (2026-12-13).
 *
 * Krediterna hos Anthropic tog slut 2026-12-12 utan att någon märkte det. Nu räknas varje svars
 * kostnad ihop per månad i tabellen thorkel_kostnad, och två saker blir kort på /team:
 * - när månadens kostnad passerar GRANS_KR (en gång per månad),
 * - när Anthropic svarar att krediterna är slut (en gång per dygn).
 *
 * Vakten får aldrig stoppa ett svar: alla fel loggas och sväljs.
 */
import type { SupabaseClient } from '@supabase/supabase-js'

/** Gränsen Tom och Claude kom överens om 2026-12-13. */
export const GRANS_KR = 600
/** Växelkursen Tom använder för Svallas kostnader. */
export const KR_PER_USD = 10.23
/** Tom, som äger uppgifterna (regel 2026-11-23: allt läggs på Tom). */
const TOM = '9520b990-4818-45aa-88bc-c21081fdb05a'

/** USD per miljon token: [in, ut]. Cacheläsning kostar 0,1 av in, cacheskrivning 1,25. Ur Anthropics prislista (claude-api, 2026-12). */
export const PRISER: Record<string, [number, number]> = {
  'claude-haiku-4-5-20251001': [1, 5],
  'claude-haiku-5-5': [0.1, 0.5],
  'claude-sonnet-5-5': [2, 10],
  'claude-opus-5-5': [4, 20],
}

export type Anvandning = {
  input_tokens: number
  output_tokens: number
  cache_read_input_tokens: number
  cache_creation_input_tokens: number
}

export function kostnadUsd(modell: string, a: Anvandning): number {
  const [pin, put] = PRISER[modell] ?? [NaN, NaN]
  return (a.input_tokens * pin + a.cache_read_input_tokens * pin * 0.1 + a.cache_creation_input_tokens * pin * 1.25 + a.output_tokens * put) / 1e6
}

/** "2026-12" i svensk tid. */
export function manadNu(nu = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit' }).format(nu).slice(0, 7)
}

export function arKreditFel(body: string): boolean {
  return /credit balance is too low/i.test(body)
}

type Logg = { error: (omr: string, msg: string, data?: Record<string, unknown>) => void }

/** Lägger till ett svars kostnad och skapar ett kort första gången månaden passerar gränsen. */
export async function raknaKostnad(service: SupabaseClient, modell: string, a: Anvandning, logg: Logg): Promise<void> {
  try {
    const usd = kostnadUsd(modell, a)
    if (!Number.isFinite(usd) || usd <= 0) return
    const manad = manadNu()
    const { data, error } = await service.rpc('thorkel_kostnad_lagg_till', { p_manad: manad, p_usd: usd, p_grans_usd: GRANS_KR / KR_PER_USD })
    if (error) { logg.error('thorkel-kostnad', 'rpc misslyckades', { error: error.message }); return }
    const rad = Array.isArray(data) ? data[0] : data
    if (!rad?.passerade) return
    const kr = Math.round(Number(rad.usd) * KR_PER_USD)
    await service.from('team_tasks').insert({
      title: `Thorkel har kostat ${kr} kr i ${manad}`,
      description: `Thorkels API-kostnad hos Anthropic har passerat ${GRANS_KR} kr den här månaden (${kr} kr, modell ${modell}). Kolla saldot på console.anthropic.com så att krediterna inte tar slut, och om trafiken eller modellen ska ändras.\n\nSkapat automatiskt av src/lib/thorkel/kostnadsvakt.ts.`,
      status: 'todo',
      priority: 'high',
      created_by: TOM,
      assignee_id: TOM,
    })
  } catch (e) {
    logg.error('thorkel-kostnad', 'vakten föll', { error: e instanceof Error ? e.message : String(e) })
  }
}

/** Skapar ett kort när krediterna är slut, högst ett öppet åt gången. */
export async function varnaKreditSlut(service: SupabaseClient, logg: Logg): Promise<void> {
  try {
    const titel = 'Thorkel svarar inte: krediterna hos Anthropic är slut'
    const { data: oppna } = await service.from('team_tasks').select('id').eq('title', titel).neq('status', 'done').limit(1)
    if (oppna && oppna.length > 0) return
    await service.from('team_tasks').insert({
      title: titel,
      description: 'Anthropic svarade "credit balance is too low" när en användare frågade Thorkel. Fyll på under Plans & Billing på console.anthropic.com.\n\nSkapat automatiskt av src/lib/thorkel/kostnadsvakt.ts.',
      status: 'todo',
      priority: 'high',
      created_by: TOM,
      assignee_id: TOM,
    })
  } catch (e) {
    logg.error('thorkel-kostnad', 'kreditvarningen föll', { error: e instanceof Error ? e.message : String(e) })
  }
}
