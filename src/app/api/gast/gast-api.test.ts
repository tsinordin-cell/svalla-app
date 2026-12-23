import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/rateLimit', () => ({ checkRateLimit: vi.fn(async () => true) }))
vi.mock('@/lib/gast/motor', () => ({
  hamtaKontext: vi.fn(async () => ({
    lat: 59.3289,
    lng: 18.0786,
    platsEtikett: 'Strömkajen, Stockholm',
    gpsKalla: 'forval',
    tidIso: '2026-07-15T10:00:00.000Z',
    tidText: 'onsdag 15.07.2026 klockan 12.00',
    tidsfonster: 'lunch',
    vader: { kalla: 'saknas', tempC: null, vindMs: null, vindFranGrader: null, vindFranText: null, symbolText: null },
  })),
  besvaraFraga: vi.fn(async () => ({
    svar: 'Jag hittar ingen verifierad plats i Svallas data som matchar frågan.',
    lage: 'sok',
    platser: [],
    oppenPlats: null,
    rutt: null,
    tidtabell: null,
    kontext: {},
    saknadeUppgifter: [],
  })),
  hamtaPlatsKort: vi.fn(async () => ({ plats: null, fel: null })),
}))
vi.mock('@/lib/gast/tidtabell', () => ({
  hamtaGastTidtabell: vi.fn(async (o: string) => ({
    oSlug: o, oNamn: null, destination: null, ursprung: null, fel: null, turer: [], saknas: true, skal: 'Svalla har ingen tidtabellskoppling för den ön.',
  })),
}))

import { GET as getStatus } from './status/route'
import { GET as getKontext } from './kontext/route'
import { POST as postFraga } from './fraga/route'
import { GET as getPlats } from './plats/route'
import { GET as getTidtabell } from './tidtabell/route'
import { GET as getEleven } from './elevenlabs/route'
import { checkRateLimit } from '@/lib/rateLimit'

describe('gast API', () => {
  beforeEach(() => {
    vi.unstubAllEnvs()
    vi.mocked(checkRateLimit).mockResolvedValue(true)
  })

  it('status avslöjar aldrig nycklar', async () => {
    vi.stubEnv('ELEVENLABS_API_KEY', 'hemlig-nyckel')
    vi.stubEnv('ELEVENLABS_AGENT_ID', '')
    const res = await getStatus()
    const json = await res.json()
    expect(json.elevenlabs).toBe(false)
    expect(JSON.stringify(json)).not.toContain('hemlig-nyckel')
  })

  it('kontext avvisar koordinater utanför Norden', async () => {
    const res = await getKontext(new Request('https://svalla.se/api/gast/kontext?lat=10&lng=18'))
    expect(res.status).toBe(400)
  })

  it('fråga kräver text och giltiga koordinater', async () => {
    const tom = await postFraga(new Request('https://svalla.se/api/gast/fraga', {
      method: 'POST',
      body: JSON.stringify({ fraga: '' }),
    }))
    expect(tom.status).toBe(400)

    const ok = await postFraga(new Request('https://svalla.se/api/gast/fraga', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fraga: 'lunch', lat: 59.33, lng: 18.08 }),
    }))
    expect(ok.status).toBe(200)
  })

  it('plats och tidtabell validerar id', async () => {
    expect((await getPlats(new Request('https://svalla.se/api/gast/plats?id='))).status).toBe(400)
    expect((await getPlats(new Request('https://svalla.se/api/gast/plats?id=saknas'))).status).toBe(404)
    expect((await getTidtabell(new Request('https://svalla.se/api/gast/tidtabell?o=sand hamn'))).status).toBe(400)
  })

  it('elevenlabs-endpoint ger 503 utan nycklar och läcker inte env', async () => {
    vi.stubEnv('ELEVENLABS_API_KEY', '')
    vi.stubEnv('ELEVENLABS_AGENT_ID', '')
    const res = await getEleven(new Request('https://svalla.se/api/gast/elevenlabs'))
    expect(res.status).toBe(503)
    const json = await res.json()
    expect(json.konfigurerad).toBe(false)
    expect(JSON.stringify(json)).not.toMatch(/xi-api-key|ELEVENLABS_API_KEY=/)
  })
})
