/**
 * Vad som granskas innan det syns i forumet (Toms beslut 2026-12-24). Gäller nya trådar, svar och
 * annonser, och ändringar av dem.
 *
 *  - Vanliga inlägg publiceras direkt, också från den som är ny.
 *  - Hatord och uppmaningar till våld eller självskada (lib/moderation.ts) granskas alltid.
 *  - Länkar och bilder granskas tills personen har tre inlägg som fått stå kvar i minst ett dygn.
 *
 * Dygnet behövs: när vanliga inlägg syns direkt hade annars tre "hej" på en minut räckt för att få
 * lägga ut länkar. Förut räknades bara de senaste 30 dagarna, så trogna användare hamnade i kön igen.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { arAllvarligtInnehall } from './moderation'

type Db = Pick<SupabaseClient, 'from'>
/** Allt som syns av ett inlägg: texterna, och annonsens bilder. */
export interface Innehall { texter: Array<string | null | undefined>; bilder?: string[] }

const INLAGG_FORST = 3
const DYGN = 24 * 60 * 60 * 1000

// Skrivna med stor första bokstav är de här aldrig början på en svensk mening
const ANDELSER = ['com', 'net', 'org', 'biz', 'eu', 'io', 'xyz', 'ru', 'cn', 'uk', 'dk', 'fi']
// "Fin hamn.Se upp för grundet" är ingen länk, "hamn.se" är det
const ORDLIKA = ['se', 'nu', 'no', 'de', 'me', 'to', 'fr', 'nl', 'pl', 'es', 'ee', 'lv', 'lt', 'ax', 'co', 'cc', 'tv', 'ly', 'gl', 'gg', 'info', 'app', 'dev', 'shop', 'store', 'online', 'site', 'top', 'club', 'live', 'link', 'click']
const stor = (o: string) => o[0]!.toUpperCase() + o.slice(1)
const TOPP = [...ANDELSER.flatMap(a => [a, stor(a), a.toUpperCase()]), ...ORDLIKA.flatMap(a => [a, a.toUpperCase()])].join('|')

const MED_HTTP = /(?:https?:\/\/|www\.)[^\s\]]+/gi
/** Utan https: spam.com, spam.com/x och okänd.andelse/x */
const UTAN_HTTP = new RegExp(`(?:[\\p{L}\\p{N}-]+\\.)+(?:(?:${TOPP})(?![\\p{L}\\p{N}-])(?:/[^\\s\\]]*)?|\\p{L}{2,}/[^\\s\\]]+)`, 'gu')
const BILD = /\[img:[^\]]*\]?/gi

/** Länkarna och bilderna i innehållet, så att en ändring kan jämföras med det som redan stod där. */
export function lankarOchBilder({ texter, bilder = [] }: Innehall): Set<string> {
  const ut = new Set(bilder)
  for (const text of texter) {
    if (!text) continue
    // Osynliga tecken och breda bokstäver är vanliga sätt att dölja en länk
    const t = text.normalize('NFKC').replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '')
    for (const re of [MED_HTTP, UTAN_HTTP, BILD]) {
      for (const [m] of t.matchAll(re)) ut.add(m.toLowerCase().replace(/[.,;:!?)"']+$/, ''))
    }
  }
  return ut
}

/** Allt som syns av en loppisannons. */
export function annonsInnehall(titel: string, text: string, ld: Record<string, unknown> | null | undefined): Innehall {
  const str = (v: unknown) => (typeof v === 'string' ? v : null)
  const specs = Array.isArray(ld?.specs) ? (ld.specs as Array<{ label?: unknown; value?: unknown }>) : []
  return {
    texter: [titel, text, str(ld?.location), str(ld?.external_link), ...specs.flatMap(s => [str(s?.label), str(s?.value)])],
    bilder: Array.isArray(ld?.images) ? (ld.images as unknown[]).filter((b): b is string => typeof b === 'string') : [],
  }
}

/**
 * Har personen tre inlägg som stått kvar i ett dygn? Räknas utan bortre gräns i tiden. Borttagna
 * inlägg räknas inte. Går det inte att räkna blir svaret nej: då granskas länken.
 */
async function arKand(db: Db, vem: string): Promise<boolean> {
  try {
    const fore = new Date(Date.now() - DYGN).toISOString()
    const [tradar, svar] = await Promise.all([
      db.from('forum_threads').select('id', { count: 'exact', head: true })
        .eq('user_id', vem).eq('in_spam_queue', false).lte('created_at', fore),
      db.from('forum_posts').select('id', { count: 'exact', head: true })
        .eq('user_id', vem).eq('in_spam_queue', false).eq('is_deleted', false).lte('created_at', fore),
    ])
    return (tradar.count ?? 0) + (svar.count ?? 0) >= INLAGG_FORST
  } catch {
    return false
  }
}

/** Ska det nya inlägget vänta i kön? */
export async function skaGranskas(db: Db, vem: string, nytt: Innehall): Promise<boolean> {
  if (arAllvarligtInnehall(...nytt.texter)) return true
  return lankarOchBilder(nytt).size > 0 && !(await arKand(db, vem))
}

/**
 * Samma regel när någon ändrar sitt inlägg. Ett publicerat inlägg kan ha svar och göms därför inte:
 * ändringen sparas inte, och texten säger varför. Det som redan stod där får stå kvar.
 */
export async function stoppadAndring(db: Db, vem: string, nytt: Innehall, gammalt: Innehall): Promise<string | null> {
  if (arAllvarligtInnehall(...nytt.texter)) return ANDRING_STOPPAD
  const fanns = lankarOchBilder(gammalt)
  const tillagt = [...lankarOchBilder(nytt)].some(x => !fanns.has(x))
  return tillagt && !(await arKand(db, vem)) ? ANDRING_LANK : null
}

export const ANDRING_STOPPAD = 'Ändringen är inte sparad. Texten innehåller ord som vi granskar först. Formulera om den, eller skriv ett nytt inlägg så granskas det.'
export const ANDRING_LANK = 'Ändringen är inte sparad. Nya länkar och bilder från nya användare granskas först. Ta bort länken eller bilden, eller lägg den i ett nytt inlägg så granskas det.'
