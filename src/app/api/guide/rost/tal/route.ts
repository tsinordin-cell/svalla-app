import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rateLimit'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { talaMedElevenlabs } from '@/lib/gast/elevenlabs'
import { talbarText } from '@/lib/thorkel/rost'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const MAX_TECKEN = 1200

/**
 * Läser upp Thorkels svar med ElevenLabs när röstsamtalet inte är igång.
 * Används som reserv om agentsamtalet inte kan starta. Nyckeln stannar på servern.
 */
export async function POST(req: Request) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!(await checkRateLimit(`guide-tal:${user.id}`, 20, 60_000))) {
    return NextResponse.json({ error: 'För många anrop' }, { status: 429 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Ogiltig JSON' }, { status: 400 })
  }
  const text = talbarText(typeof (body as { text?: unknown }).text === 'string' ? (body as { text: string }).text : '')
  if (!text) return NextResponse.json({ error: 'Text saknas' }, { status: 400 })

  if (!process.env.ELEVENLABS_API_KEY?.trim()) {
    return NextResponse.json({
      konfigurerad: false,
      lage: 'forhandsvisning',
    }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }

  const svar = await talaMedElevenlabs(text.slice(0, MAX_TECKEN))
  if ('fel' in svar) {
    return NextResponse.json({ error: svar.fel, lage: 'forhandsvisning' }, { status: svar.status, headers: { 'Cache-Control': 'no-store' } })
  }

  return new NextResponse(svar.ljud, {
    status: 200,
    headers: {
      'Content-Type': svar.typ,
      'Cache-Control': 'no-store',
    },
  })
}
