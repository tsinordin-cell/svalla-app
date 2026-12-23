/**
 * ElevenLabs-nycklar läses bara på servern.
 * Klienten får en tidsbegränsad signed URL eller conversation token, aldrig API-nyckeln.
 */

export type ElevenLabsLage = {
  konfigurerad: boolean
  harRostId: boolean
}

export function elevenlabsLage(): ElevenLabsLage {
  const nyckel = process.env.ELEVENLABS_API_KEY?.trim()
  const agent = process.env.ELEVENLABS_AGENT_ID?.trim()
  return {
    konfigurerad: !!(nyckel && agent),
    harRostId: !!process.env.ELEVENLABS_VOICE_ID?.trim(),
  }
}

export function elevenlabsVoiceId(): string | null {
  const v = process.env.ELEVENLABS_VOICE_ID?.trim()
  return v || null
}

async function elevenlabsGet(path: string): Promise<{ ok: true; json: unknown } | { ok: false; status: number; fel: string }> {
  const nyckel = process.env.ELEVENLABS_API_KEY?.trim()
  const agent = process.env.ELEVENLABS_AGENT_ID?.trim()
  if (!nyckel || !agent) {
    return { ok: false, status: 503, fel: 'ElevenLabs är inte konfigurerat' }
  }

  const url = new URL(`https://api.elevenlabs.io${path}`)
  url.searchParams.set('agent_id', agent)

  const res = await fetch(url, {
    method: 'GET',
    headers: { 'xi-api-key': nyckel },
    cache: 'no-store',
  })

  if (!res.ok) {
    return { ok: false, status: 502, fel: 'ElevenLabs svarade inte' }
  }
  return { ok: true, json: await res.json() }
}

export async function hamtaSignedUrl(): Promise<{ signedUrl: string } | { fel: string; status: number }> {
  const svar = await elevenlabsGet('/v1/convai/conversation/get-signed-url')
  if (!svar.ok) return { fel: svar.fel, status: svar.status }
  const signed = (svar.json as { signed_url?: unknown }).signed_url
  if (typeof signed !== 'string' || !signed.startsWith('wss://')) {
    return { fel: 'Ogiltigt svar från ElevenLabs', status: 502 }
  }
  return { signedUrl: signed }
}

export async function hamtaConversationToken(): Promise<{ token: string } | { fel: string; status: number }> {
  const svar = await elevenlabsGet('/v1/convai/conversation/token')
  if (!svar.ok) return { fel: svar.fel, status: svar.status }
  const token = (svar.json as { token?: unknown }).token
  if (typeof token !== 'string' || token.length < 8) {
    return { fel: 'Ogiltigt svar från ElevenLabs', status: 502 }
  }
  return { token }
}

/**
 * Rösten till uppläsning. ELEVENLABS_VOICE_ID vinner. Saknas den läses
 * agentens egen röst, så samma tre värden som /gast räcker.
 */
export async function hamtaTillgangligRostId(): Promise<string | null> {
  const direkt = elevenlabsVoiceId()
  if (direkt) return direkt

  const nyckel = process.env.ELEVENLABS_API_KEY?.trim()
  const agent = process.env.ELEVENLABS_AGENT_ID?.trim()
  if (!nyckel || !agent) return null

  const res = await fetch(`https://api.elevenlabs.io/v1/convai/agents/${encodeURIComponent(agent)}`, {
    method: 'GET',
    headers: { 'xi-api-key': nyckel },
    cache: 'no-store',
  })
  if (!res.ok) return null
  const json = await res.json() as { conversation_config?: { tts?: { voice_id?: unknown } } }
  const id = json.conversation_config?.tts?.voice_id
  return typeof id === 'string' && id.trim() ? id.trim() : null
}

/** Läser upp text med ElevenLabs. API-nyckeln stannar på servern. */
export async function talaMedElevenlabs(text: string): Promise<
  { ljud: ArrayBuffer; typ: string } | { fel: string; status: number }
> {
  const nyckel = process.env.ELEVENLABS_API_KEY?.trim()
  if (!nyckel) return { fel: 'ElevenLabs är inte konfigurerat', status: 503 }

  const rost = await hamtaTillgangligRostId()
  if (!rost) return { fel: 'Röst saknas', status: 503 }

  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(rost)}`, {
    method: 'POST',
    headers: {
      'xi-api-key': nyckel,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }),
    cache: 'no-store',
  })
  if (!res.ok) return { fel: 'ElevenLabs svarade inte', status: 502 }
  return { ljud: await res.arrayBuffer(), typ: 'audio/mpeg' }
}
