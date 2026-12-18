import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/supabase-admin'
import { checkRateLimit } from '@/lib/rateLimit'
import { klientIp } from '@/lib/klientIp'
import { arHandelse, arUuid } from '@/lib/agarBidrag'

/**
 * POST /api/agare/handelse { placeId, handelse }
 *
 * Räknar vad som händer när en ägare kommer från vårt mejl: rutan visades,
 * formuläret öppnades. ("skickad" skrivs av /api/agare/bidrag/skicka, inte
 * härifrån, så den siffran går inte att blåsa upp utifrån.)
 * Ingen kaka och ingen personuppgift sparas: bara plats, händelse och tid.
 */
export async function POST(request: Request) {
  if (!(await checkRateLimit(`agare-handelse:${klientIp(request)}`, 30, 10 * 60 * 1000))) {
    return NextResponse.json({ ok: false }, { status: 429 })
  }
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }
  const { placeId, handelse } = body
  if (!arUuid(placeId) || !arHandelse(handelse) || handelse === 'skickad') {
    return NextResponse.json({ ok: false }, { status: 400 })
  }
  const { error } = await getAdminClient().from('agar_handelser').insert({ place_id: placeId, handelse })
  if (error) return NextResponse.json({ ok: false }, { status: 500 })
  return NextResponse.json({ ok: true })
}
