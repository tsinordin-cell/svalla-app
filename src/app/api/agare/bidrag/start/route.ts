import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/supabase-admin'
import { checkRateLimit } from '@/lib/rateLimit'
import { klientIp } from '@/lib/klientIp'
import { AGAR_BUCKET, arUuid, bildSokvag, MAX_BILDER } from '@/lib/agarBidrag'

/**
 * POST /api/agare/bidrag/start { placeId, antal }
 *
 * Skapar ett utkast och delar ut en signerad uppladdningslänk per bild.
 * Bilderna går direkt från webbläsaren till den privata bucketen, inte
 * genom servern (Vercel tar högst 4,5 MB per anrop, och telefonbilder är
 * större än så). Bucketen tar bara JPEG upp till 5 MB.
 */
export async function POST(request: Request) {
  if (!(await checkRateLimit(`agare-bidrag:${klientIp(request)}`, 5, 60 * 60 * 1000))) {
    return NextResponse.json({ error: 'För många försök. Prova igen om en stund.' }, { status: 429 })
  }
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Ogiltig förfrågan' }, { status: 400 })
  }
  const { placeId } = body
  const antal = typeof body.antal === 'number' ? Math.floor(body.antal) : 0
  if (!arUuid(placeId) || antal < 0 || antal > MAX_BILDER) {
    return NextResponse.json({ error: 'Ogiltig förfrågan' }, { status: 400 })
  }

  const db = getAdminClient()
  const { data: plats } = await db.from('restaurants').select('id').eq('id', placeId).is('hidden_at', null).maybeSingle()
  if (!plats) return NextResponse.json({ error: 'Platsen finns inte' }, { status: 404 })

  const { data: rad, error } = await db.from('agar_bidrag').insert({ place_id: placeId }).select('id').single()
  if (error || !rad) {
    console.error('[agare/bidrag/start]', error)
    return NextResponse.json({ error: 'Kunde inte starta. Prova igen.' }, { status: 500 })
  }

  const uppladdningar: { path: string; token: string }[] = []
  for (let i = 0; i < antal; i++) {
    const path = bildSokvag(rad.id, i)
    const { data, error: e } = await db.storage.from(AGAR_BUCKET).createSignedUploadUrl(path)
    if (e || !data) {
      console.error('[agare/bidrag/start] signed url', e)
      return NextResponse.json({ error: 'Kunde inte förbereda uppladdningen. Prova igen.' }, { status: 500 })
    }
    uppladdningar.push({ path: data.path, token: data.token })
  }
  return NextResponse.json({ id: rad.id, uppladdningar })
}
