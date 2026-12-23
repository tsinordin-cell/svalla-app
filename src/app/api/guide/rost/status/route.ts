import { NextResponse } from 'next/server'
import { elevenlabsLage } from '@/lib/gast/elevenlabs'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** Säger om Thorkels röstläge kan använda ElevenLabs. Returnerar aldrig nycklar. */
export async function GET() {
  const lage = elevenlabsLage()
  return NextResponse.json({
    elevenlabs: lage.konfigurerad,
    rostId: lage.harRostId,
    lage: lage.konfigurerad ? 'rost' : 'forhandsvisning',
  }, { headers: { 'Cache-Control': 'no-store' } })
}
