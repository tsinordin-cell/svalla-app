import { afterEach, describe, expect, it, vi } from 'vitest'
import { elevenlabsLage, hamtaSignedUrl } from './elevenlabs'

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
})
