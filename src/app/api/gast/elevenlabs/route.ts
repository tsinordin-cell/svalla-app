import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rateLimit'
import { klientIp } from '@/lib/klientIp'
import { elevenlabsLage, elevenlabsVoiceId, hamtaConversationToken, hamtaSignedUrl } from '@/lib/gast/elevenlabs'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Ger webbläsaren en signed URL och conversation token.
 * ELEVENLABS_API_KEY lämnar aldrig servern.
 */
export async function GET(req: Request) {
  if (!(await checkRateLimit(`gast-elevenlabs:${klientIp(req)}`, 20, 60_000))) {
    return NextResponse.json({ error: 'För många anrop' }, { status: 429 })
  }

  const lage = elevenlabsLage()
  if (!lage.konfigurerad) {
    return NextResponse.json({
      konfigurerad: false,
      lage: 'forhandsvisning',
      fel: 'ElevenLabs är inte konfigurerat. Använd textläget på sidan.',
    }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }

  const [signed, token] = await Promise.all([hamtaSignedUrl(), hamtaConversationToken()])
  if ('fel' in signed && 'fel' in token) {
    return NextResponse.json({ error: signed.fel }, { status: signed.status, headers: { 'Cache-Control': 'no-store' } })
  }

  return NextResponse.json({
    konfigurerad: true,
    signedUrl: 'signedUrl' in signed ? signed.signedUrl : null,
    conversationToken: 'token' in token ? token.token : null,
    voiceId: elevenlabsVoiceId(),
  }, { headers: { 'Cache-Control': 'no-store' } })
}
