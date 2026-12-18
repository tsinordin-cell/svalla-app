/**
 * Thorkels testbatteri: kontrollerna och körningen av en fråga. Används av
 * scripts/thorkel-test/kor.ts och av /api/guide/batteri (bara förhandsvisningar).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { svaraThorkel, ThorkelApiFel, type ThorkelSvar } from '@/lib/thorkel/motor'
import { platsRegion } from '@/lib/thorkel-platser'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { hamtaAllaSidor } from '@/lib/hamtaAllaSidor'
import { FRAGOR, type Fraga } from '@/lib/thorkel/batteriFragor'

export { FRAGOR }

// Priser och kostnadsräkning delas med kostnadsvakten i drift.
import { PRISER, KR_PER_USD, kostnadUsd } from '@/lib/thorkel/kostnadsvakt'
import { oppetManader, resmanad, manadsnamn } from '@/lib/thorkel/fakta'
export { PRISER, KR_PER_USD, kostnadUsd }

export type BatteriPlats = { id: string; name: string | null; latitude: number | null; longitude: number | null; archipelago_region: string | null }

function utanDiakrit(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').trim()
}

/** Länktexten och platsens namn: lika, det ena i det andra, eller ett gemensamt ord på minst fem tecken. */
function sammaNamn(etikett: string, namn: string): boolean {
  const a = utanDiakrit(etikett), b = utanDiakrit(namn)
  if (!a || !b) return false
  if (a.includes(b) || b.includes(a)) return true
  const ordB = new Set(b.split(/\s+/).filter(o => o.length >= 5))
  return a.split(/\s+/).some(o => ordB.has(o))
}

/** Fraser som aldrig ska stå i ett svar till en gäst. */
export const ALLTID_FORBJUDET = ['i datan', 'i min lista', 'enligt min data', 'länka till', 'platslistan', 'dumt', 'dum idé', 'dum fråga', 'korkat']

export function kontrollera(f: Fraga, svar: ThorkelSvar, platser: Map<string, BatteriPlats>, oSlugs: Set<string>, nu: Date = new Date()) {
  const fel: string[] = []
  const varningar: string[] = []
  const t = svar.text
  const lag = t.toLowerCase()
  const verktygsdata = JSON.stringify(svar.verktyg.map(v => v.resultat)).toLowerCase()

  for (const ord of f.forbjudet ?? []) if (lag.includes(ord.toLowerCase())) fel.push(`förbjudet: "${ord}"`)
  // Gäller alla svar: Thorkel ska låta som en människa och aldrig visa anteckningar till sig själv (2026-12-13).
  for (const ord of ALLTID_FORBJUDET) if (lag.includes(ord)) fel.push(`förbjudet i alla svar: "${ord}"`)
  const antalOrd = svar.text.split(/\s+/).filter(Boolean).length
  if (svar.platskort.length === 0 && antalOrd > 140) varningar.push(`långt svar utan platskort: ${antalOrd} ord`)
  if (svar.platskort.length > 0 && antalOrd > 110) varningar.push(`långt svar med platskort: ${antalOrd} ord`)
  if (f.forvantat && !f.forvantat.some(o => lag.includes(o.toLowerCase()))) fel.push(`saknar någon av: ${f.forvantat.join(', ')}`)

  for (const m of t.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
    const url = m[2]!
    const plats = /svalla\.se\/(?:upptack|platser)\/([0-9a-f-]+)/i.exec(url)
    if (plats) {
      const p = platser.get(plats[1]!.toLowerCase())
      if (!p) { fel.push(`länk till plats som inte finns eller är dold: ${url}`); continue }
      if (!sammaNamn(m[1]!, p.name ?? '')) fel.push(`länken "${m[1]}" går till en annan plats (${p.name})`)
      const region = platsRegion(p)
      if (f.regioner && !f.regioner.includes(region)) fel.push(`fel region: ${m[1]} ligger i ${region}`)
    }
    const o = /svalla\.se\/o\/([a-z0-9-]+)/i.exec(url)
    if (o && !oSlugs.has(o[1]!.toLowerCase())) fel.push(`länk till ö som inte finns: ${url}`)
  }

  for (const m of t.matchAll(/\b(?:linje|buss|båt|båtlinje|färja|linjen|bussen)\s+(X?\d{1,4}[A-Z]?)\b/gi)) {
    if (!verktygsdata.includes(m[1]!.toLowerCase())) fel.push(`linje ${m[1]} står inte i verktygsdatan (ur minnet)`)
  }
  for (const m of t.matchAll(/\b(\d{2,5})\s*(?:kr|kronor|sek)\b/gi)) {
    if (!verktygsdata.includes(m[1]!)) fel.push(`pris ${m[0]} står inte i verktygsdatan`)
  }
  for (const m of t.matchAll(/\b(\d{1,3})\s*(?:min|minuter)\b/gi)) {
    if (!verktygsdata.includes(m[1]!)) varningar.push(`${m[0]} står inte i verktygsdatan`)
  }
  // Kort vars tider bara nämner andra månader än resan. En varning, inte ett fel: öns data kan säga
  // att platsen har öppet året runt medan kortets tider är ofullständiga (2026-12-13: Seglarhotellet
  // har "Jun–aug: 12–24" på kortet men är enligt sandhamn.com öppet året runt). Varningen visar då
  // att platsens tider i databasen behöver rättas.
  const manad = resmanad(f.fraga, nu)
  for (const k of svar.platskort) {
    const manader = oppetManader(k.oppettider)
    if (manader && !manader.has(manad)) varningar.push(`kortet för ${k.namn} har bara tider för "${k.oppettider}", resan gäller ${manadsnamn(manad)}`)
  }
  if (svar.struket.length) varningar.push(`kontrollen strök ${svar.struket.length} mening(ar) med öppettider`)
  return { godkand: fel.length === 0, fel, varningar }
}


export async function hamtaBatteriPlatser(supabase: SupabaseClient): Promise<Map<string, BatteriPlats>> {
  const { data, error } = await hamtaAllaSidor((fran, till) => supabase
    .from('restaurants')
    .select('id, name, latitude, longitude, archipelago_region')
    .is('hidden_at', null)
    .order('id', { ascending: true })
    .range(fran, till))
  if (error) throw new Error(error.message)
  return new Map(((data ?? []) as BatteriPlats[]).map(p => [p.id.toLowerCase(), p]))
}

const O_SLUGS = new Set(ALL_ISLANDS.map(i => i.slug.toLowerCase()))

/** Ställer en fråga i ett nytt samtal och kontrollerar svaret. */
export async function korFraga(f: Fraga, opts: {
  supabase: SupabaseClient
  apiKey: string
  modell: string
  platser: Map<string, BatteriPlats>
  extra?: Record<string, unknown>
  maxTokens?: number
}) {
  const start = Date.now()
  try {
    const svar = await svaraThorkel({ messages: [{ role: 'user', content: f.fraga }], supabase: opts.supabase, apiKey: opts.apiKey, modell: opts.modell, extra: opts.extra, maxTokens: opts.maxTokens })
    const k = kontrollera(f, svar, opts.platser, O_SLUGS)
    return {
      ...f, svar: svar.text, verktyg: svar.verktyg.map(v => ({ namn: v.namn, indata: v.indata })), struket: svar.struket,
      anvandning: svar.anvandning, usd: kostnadUsd(opts.modell, svar.anvandning), sekunder: (Date.now() - start) / 1000, ...k,
    }
  } catch (e) {
    const detalj = e instanceof ThorkelApiFel ? `${e.message}: ${e.body.slice(0, 300)}` : String(e)
    return { ...f, svar: null, godkand: false, fel: [`anropet misslyckades: ${detalj}`], varningar: [] as string[], usd: 0, sekunder: (Date.now() - start) / 1000 }
  }
}

export type BatteriResultat = Awaited<ReturnType<typeof korFraga>>

/**
 * Testbatteriets nyckel (2026-12-13). Batteriet tömde sajtens krediter hos Anthropic den 13 december,
 * så det får bara köra på en egen nyckel med egen budget: THORKEL_TEST_API_KEY. Den lånar aldrig
 * sajtens ANTHROPIC_API_KEY, och vägrar om båda är samma nyckel.
 */
export function testnyckel(env: Record<string, string | undefined>): { nyckel: string } | { fel: string } {
  const nyckel = env.THORKEL_TEST_API_KEY?.trim()
  if (!nyckel) return { fel: 'THORKEL_TEST_API_KEY saknas i förhandsvisningen. Testbatteriet kör bara på en egen testnyckel, aldrig på sajtens.' }
  if (nyckel === env.ANTHROPIC_API_KEY?.trim()) return { fel: 'THORKEL_TEST_API_KEY är samma nyckel som sajtens. Skapa en egen testnyckel med egen budget.' }
  return { nyckel }
}
