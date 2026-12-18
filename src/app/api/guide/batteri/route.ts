export const dynamic = 'force-dynamic'
export const maxDuration = 300

import { NextRequest, NextResponse } from 'next/server'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import { STANDARDMODELL } from '@/lib/thorkel/motor'
import { FRAGOR, PRISER, korFraga, hamtaBatteriPlatser, testnyckel } from '@/lib/thorkel/batteri'

/**
 * Kör Thorkels testbatteri på en förhandsvisning (2026-12-12).
 *
 * Varför här: testerna behöver en Anthropic-nyckel, och den finns bara hos Vercel.
 * Körs batteriet på förhandsvisningen lämnar nyckeln aldrig Vercel. Sedan 2026-12-13 bara
 * testnyckeln THORKEL_TEST_API_KEY (egen budget), aldrig sajtens nyckel: se testnyckel().
 *
 * Bara förhandsvisningar: i produktion (svalla.se) svarar routen 404, eftersom varje anrop
 * kostar pengar. Förhandsvisningarna kräver inloggning hos Vercel (ssoProtection), så
 * bara teamet når den.
 *
 *   GET /api/guide/batteri?fragor=v1,v2,v3&modell=claude-haiku-4-5-20251001
 *
 * Högst sex frågor per anrop; de körs samtidigt. Läser bara, ändrar ingenting.
 */
export async function GET(req: NextRequest) {
  if (process.env.VERCEL_ENV !== 'preview') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  const nyckel = testnyckel(process.env)
  if ('fel' in nyckel) return NextResponse.json({ error: nyckel.fel }, { status: 503 })
  const apiKey = nyckel.nyckel

  const p = req.nextUrl.searchParams
  const modell = p.get('modell') ?? STANDARDMODELL
  if (!(modell in PRISER)) return NextResponse.json({ error: `Okänd modell. Tillåtna: ${Object.keys(PRISER).join(', ')}` }, { status: 400 })
  const ids = (p.get('fragor') ?? '').split(',').map(s => s.trim()).filter(Boolean)
  const fragor = FRAGOR.filter(f => ids.includes(f.id))
  if (fragor.length === 0 || fragor.length > 6) {
    return NextResponse.json({ error: 'Ange 1 till 6 frågor', fragor: FRAGOR.map(f => f.id) }, { status: 400 })
  }
  const extra = p.get('extra') ? JSON.parse(p.get('extra')!) as Record<string, unknown> : undefined
  const maxTokens = p.get('max_tokens') ? Number(p.get('max_tokens')) : undefined

  const supabase = createPublicSupabaseClient()
  const platser = await hamtaBatteriPlatser(supabase)
  const resultat = await Promise.all(fragor.map(f => korFraga(f, { supabase, apiKey, modell, platser, extra, maxTokens })))
  return NextResponse.json({ modell, resultat })
}
