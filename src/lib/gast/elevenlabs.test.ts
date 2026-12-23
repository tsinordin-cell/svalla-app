import { afterEach, describe, expect, it, vi } from 'vitest'
import { elevenlabsLage, hamtaSignedUrl, talaMedElevenlabs } from './elevenlabs'

describe('gast elevenlabs', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('är okonfigurerad utan båda nycklarna', () => {
    vi.stubEnv('ELEVENLABS_API_KEY', '')
    vi.stubEnv('ELEVENLABS_AGENT_ID', 'agent_123')
    expect(elevenlabsLage().konfigurerad).toBe(false)
  })

  it('hämtar signed url utan att returnera api-nyckeln', async () => {
    vi.stubEnv('ELEVENLABS_API_KEY', 'server-hemlighet')
    vi.stubEnv('ELEVENLABS_AGENT_ID', 'agent_123')
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({
      signed_url: 'wss://api.elevenlabs.io/v1/convai/conversation?agent_id=agent_123&conversation_signature=abc',
    }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const svar = await hamtaSignedUrl()
    expect(svar).toEqual({
      signedUrl: 'wss://api.elevenlabs.io/v1/convai/conversation?agent_id=agent_123&conversation_signature=abc',
    })
    expect(fetchMock).toHaveBeenCalledOnce()
    const url = String(fetchMock.mock.calls[0]?.[0] ?? '')
    const init = fetchMock.mock.calls[0]?.[1]
    expect(url).toContain('agent_id=agent_123')
    expect(JSON.stringify(svar)).not.toContain('server-hemlighet')
    const headers = (init?.headers ?? {}) as Record<string, string>
    expect(headers['xi-api-key']).toBe('server-hemlighet')
  })

  it('läser upp utan att lämna ut api-nyckeln', async () => {
    vi.stubEnv('ELEVENLABS_API_KEY', 'server-hemlighet')
    vi.stubEnv('ELEVENLABS_VOICE_ID', 'rost_1')
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(new Uint8Array([1, 2, 3]), {
      status: 200,
      headers: { 'content-type': 'audio/mpeg' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    const svar = await talaMedElevenlabs('Hej från Möja')
    expect('ljud' in svar).toBe(true)
    expect(JSON.stringify(svar)).not.toContain('server-hemlighet')
    const url = String(fetchMock.mock.calls[0]?.[0] ?? '')
    expect(url).toContain('/v1/text-to-speech/rost_1')
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined
    const headers = (init?.headers ?? {}) as Record<string, string>
    expect(headers['xi-api-key']).toBe('server-hemlighet')
  })
})
