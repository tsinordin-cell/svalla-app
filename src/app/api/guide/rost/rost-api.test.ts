import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/rateLimit', () => ({ checkRateLimit: vi.fn(async () => true) }))
vi.mock('@/lib/supabase-server', () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'user-1' } } }) },
  })),
}))

import { GET as getStatus } from './status/route'
import { GET as getToken } from './token/route'
import { POST as postTal } from './tal/route'
import { checkRateLimit } from '@/lib/rateLimit'
import { createServerSupabaseClient } from '@/lib/supabase-server'

describe('Thorkel röst-API', () => {
  beforeEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.mocked(checkRateLimit).mockResolvedValue(true)
    vi.mocked(createServerSupabaseClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: 'user-1' } } }) },
    } as never)
  })

  it('status avslöjar aldrig nycklar', async () => {
    vi.stubEnv('ELEVENLABS_API_KEY', 'hemlig-nyckel')
    vi.stubEnv('ELEVENLABS_AGENT_ID', '')
    const res = await getStatus()
    const json = await res.json()
    expect(json.elevenlabs).toBe(false)
    expect(json.lage).toBe('forhandsvisning')
    expect(JSON.stringify(json)).not.toContain('hemlig-nyckel')
  })

  it('token kräver inloggning', async () => {
    vi.mocked(createServerSupabaseClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null } }) },
    } as never)
    const res = await getToken(new Request('https://svalla.se/api/guide/rost/token'))
    expect(res.status).toBe(401)
  })

  it('token ger 503 utan nycklar och läcker inte env', async () => {
    vi.stubEnv('ELEVENLABS_API_KEY', '')
    vi.stubEnv('ELEVENLABS_AGENT_ID', '')
    const res = await getToken(new Request('https://svalla.se/api/guide/rost/token'))
    expect(res.status).toBe(503)
    const json = await res.json()
    expect(json.konfigurerad).toBe(false)
    expect(json.lage).toBe('forhandsvisning')
    expect(JSON.stringify(json)).not.toMatch(/xi-api-key|ELEVENLABS_API_KEY=|hemlig/)
  })

  it('tal kräver text och läcker inte nyckeln', async () => {
    vi.stubEnv('ELEVENLABS_API_KEY', '')
    const utanText = await postTal(new Request('https://svalla.se/api/guide/rost/tal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '' }),
    }))
    expect(utanText.status).toBe(400)

    const utanNyckel = await postTal(new Request('https://svalla.se/api/guide/rost/tal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hej från Möja' }),
    }))
    expect(utanNyckel.status).toBe(503)

    vi.stubEnv('ELEVENLABS_API_KEY', 'hemlig-nyckel')
    vi.stubEnv('ELEVENLABS_VOICE_ID', '')
    vi.stubEnv('ELEVENLABS_AGENT_ID', '')
    const saknarRost = await postTal(new Request('https://svalla.se/api/guide/rost/tal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hej från Möja' }),
    }))
    expect(saknarRost.status).toBe(503)
    expect(JSON.stringify(await saknarRost.json())).not.toContain('hemlig-nyckel')
  })
})
