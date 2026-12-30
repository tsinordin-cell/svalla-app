/**
 * /api/route/via: sjövägen genom valda stopp, och för båtens höjd.
 *
 * Vägsökningen är den riktiga (rastret laddas). Bara gränsen för antal anrop
 * och loggen är utbytta. Reglerna för själva höjdvägen hålls i
 * src/lib/hojdsokning.test.ts: här hålls att anropet använder dem, och att
 * ett anrop utan höjd svarar som förut.
 */
import { describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const s = vi.hoisted(() => ({ tillaten: true }))
vi.mock('@/lib/rateLimit', () => ({ checkRateLimit: async () => s.tillaten }))
vi.mock('@/lib/logger', () => ({ logger: { info: () => {}, warn: () => {}, error: () => {} } }))

import fardiga from '@/lib/data/precomputed-routes.json'
import { broarLangsRutt } from '@/lib/broar'
import { POST } from './route'

type Rutt = { id: string; from: { lat: number; lng: number }; to: { lat: number; lng: number } }
const rutt = (id: string): Rutt => (fardiga as unknown as { routes: Rutt[] }).routes.find(r => r.id === id)!
const bos = rutt('frihamnen_to_boson'), tran = rutt('frihamnen_to_tranholmen')
const BAS = { startLat: bos.from.lat, startLng: bos.from.lng, endLat: bos.to.lat, endLng: bos.to.lng }
const TRANHOLMEN = { lat: tran.to.lat, lng: tran.to.lng }

type Svar = { ok?: boolean; path?: Array<[number, number]>; quality?: string; hojd?: unknown; passager?: Array<{ namn: string; broNamn?: string | null }>; error?: string }
async function anropa(kropp: unknown): Promise<{ status: number; svar: Svar }> {
  const res = await POST(new NextRequest('http://localhost/api/route/via', { method: 'POST', body: JSON.stringify(kropp), headers: { 'content-type': 'application/json' } }))
  return { status: res.status, svar: await res.json() as Svar }
}
const under = (p: Array<[number, number]>): string[] => broarLangsRutt(p).map(t => t.bro?.namn ?? 'okänd')

describe('POST /api/route/via', () => {
  it('nekar ett anrop utan stopp och utan höjd, och ett med för många anrop', async () => {
    expect((await anropa({ ...BAS, via: [] })).status).toBe(400)
    expect((await anropa({ ...BAS, via: [], batHojdM: 'hög' })).status).toBe(400)
    expect((await anropa({ ...BAS, via: [{ lat: 0, lng: 0 }] })).status).toBe(400)
    s.tillaten = false
    expect((await anropa({ ...BAS, via: [TRANHOLMEN] })).status).toBe(429)
    s.tillaten = true
  })

  it('svarar som förut när ingen höjd skickas: vägen går under Lidingöbroarna, och inget sägs om höjd', async () => {
    const { status, svar } = await anropa({ ...BAS, via: [TRANHOLMEN] })
    expect(status).toBe(200)
    expect(svar.ok).toBe(true)
    expect(under(svar.path!)).toContain('Lidingöbroarna')
    expect(svar.hojd).toBeNull()
  })

  it('lägger vägen runt Lidingöbroarna för en segelbåt på 14 m, och säger varför', async () => {
    const utan = (await anropa({ ...BAS, via: [TRANHOLMEN] })).svar
    const { status, svar } = await anropa({ ...BAS, via: [TRANHOLMEN], batHojdM: 14 })
    expect(status).toBe(200)
    expect(under(svar.path!)).toEqual([])
    expect(svar.hojd).toMatchObject({ batHojdM: 14, undvikna: [{ namn: 'Lidingöbroarna', segelfriHojdM: 4.3 }], okandaBroar: 0 })
    // Samma ändar som utan höjd, och raderna i svaret hör till den nya vägen.
    expect(svar.path![0]).toEqual(utan.path![0])
    expect(svar.path![svar.path!.length - 1]).toEqual(utan.path![utan.path!.length - 1])
    expect(svar.passager!.some(p => (p.broNamn ?? p.namn).includes('Lidingöbro'))).toBe(false)
    expect(utan.passager!.some(p => (p.broNamn ?? p.namn).includes('Lidingöbro'))).toBe(true)
  }, 60_000)

  it('låter en motorbåt på 3 m gå under broarna', async () => {
    const { svar } = await anropa({ ...BAS, via: [TRANHOLMEN], batHojdM: 3 })
    expect(under(svar.path!)).toContain('Lidingöbroarna')
    expect(svar.hojd).toBeNull()
  })

  it('räknar den direkta vägen för höjden när inga stopp skickas', async () => {
    const { status, svar } = await anropa({ ...BAS, via: [], batHojdM: 14 })
    expect(status).toBe(200)
    expect(under(svar.path!)).toEqual([])
    expect(svar.hojd).toMatchObject({ batHojdM: 14, undvikna: [{ namn: 'Lidingöbroarna' }] })
  }, 60_000)

  it('visar den vanliga vägen och säger att ingen väg finns, när båten inte kommer fram', async () => {
    const g = rutt('nacka-strand_to_gustavsberg')
    const { svar } = await anropa({ startLat: g.from.lat, startLng: g.from.lng, endLat: g.to.lat, endLng: g.to.lng, via: [], batHojdM: 25 })
    expect(svar.ok).toBe(true)
    expect(under(svar.path!)).toContain('Farstabron')
    expect(svar.hojd).toEqual({ batHojdM: 25, ingenVag: true })
  }, 60_000)
})
