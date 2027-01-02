import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/supabase-admin'
import { checkRateLimit } from '@/lib/rateLimit'
import { logger } from '@/lib/logger'
import { dagarFore, dagen, jamfor, lasInskick, SPARAS } from '../dagens'

/**
 * Dagens båt: ta emot poängen och svara hur det gick mot de andra. Skrivs bara här, med service-klienten (regel p46).
 * Finns bara i förhandsversioner, som resten av Ombord.
 */
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  if (process.env.VERCEL_ENV === 'production') return NextResponse.json({ error: 'Finns inte' }, { status: 404 })
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'okand'
  // En hel båt kan dela på samma adress, så gränsen är hög.
  if (!(await checkRateLimit(`ombord-dagens:${ip}`, 120, 60_000))) return NextResponse.json({ error: 'För många försök' }, { status: 429 })
  const in_ = lasInskick(await req.json().catch(() => null))
  if (!in_) return NextResponse.json({ error: 'Fel uppgifter' }, { status: 400 })
  const db = getAdminClient(), dag = dagen(new Date())
  // Det första resultatet gäller. Annars kan man spela tills alla är rätt.
  const skrev = await db.from('ombord_dagens').upsert(in_.resultat.map(r => ({ dag, linje: in_.linje, ...r })), { onConflict: 'dag,linje,spelare', ignoreDuplicates: true })
  if (skrev.error) { logger.error('ombord-dagens', 'kunde inte spara', { e: skrev.error.message }); return NextResponse.json({ error: 'Gick inte att spara' }, { status: 500 }) }
  const las = await db.from('ombord_dagens').select('dag, spelare, poang, max').eq('linje', in_.linje).gte('dag', dagarFore(dag, 6)).order('dag', { ascending: false }).limit(1000)
  if (las.error) { logger.error('ombord-dagens', 'kunde inte läsa', { e: las.error.message }); return NextResponse.json({ error: 'Gick inte att läsa' }, { status: 500 }) }
  // Gamla rader tas bort när någon ny kommer. Går det fel nu går det nästa gång.
  const stad = await db.from('ombord_dagens').delete().lt('dag', dagarFore(dag, SPARAS))
  if (stad.error) logger.error('ombord-dagens', 'kunde inte städa', { e: stad.error.message })
  return NextResponse.json(jamfor(las.data, in_.resultat.map(r => r.spelare), dag), { headers: { 'cache-control': 'private, no-store' } })
}
