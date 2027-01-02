/**
 * /api/route/calculate: sjövägen mellan två punkter, och skälet när ingen finns.
 *
 * Vägsökningen och kartan är de riktiga (rastret laddas). Bara gränsen för
 * antal anrop och loggen är utbytta, och inget anrop har ett rutt-id, så
 * databasen rörs inte.
 *
 * VARFÖR (2026-12-31): filen hade inget test. När kartfunktionerna flyttades
 * från landMask till registret över kuststräckor fanns inget som höll att
 * svaren var desamma. Varje skäl i UnavailableReason som går att få fram med
 * ett anrop prövas här, och att samma anrop en gång till svarar likadant ur
 * minnet.
 */
import { describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const s = vi.hoisted(() => ({ tillaten: true }))
vi.mock('@/lib/rateLimit', () => ({ checkRateLimit: async () => s.tillaten }))
vi.mock('@/lib/logger', () => ({ logger: { info: () => {}, warn: () => {}, error: () => {} } }))

import { DEPARTURES } from '@/lib/planner-client'
import { STOCKHOLM } from '@/lib/landMask'
import { POST } from './route'

type Punkt = [number, number]
type Svar = {
  path: Punkt[] | null; quality: string; reason?: string | null; source: string; validated: boolean
  skyddsomraden?: unknown[]; passager?: unknown[]; error?: string
}
const hamn = (id: string): Punkt => { const d = DEPARTURES.find(x => x.id === id)!; return [d.lat, d.lng] }
async function anropa(a: Punkt, b: Punkt): Promise<{ status: number; svar: Svar }> {
  const res = await POST(new NextRequest('http://localhost/api/route/calculate', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ startLat: a[0], startLng: a[1], endLat: b[0], endLng: b[1] }),
  }))
  return { status: res.status, svar: await res.json() as Svar }
}
/** Svaret utan det som skiljer en ny beräkning från ett svar ur minnet. */
const karna = (x: Svar) => ({ path: x.path, quality: x.quality, reason: x.reason ?? null, validated: x.validated, skyddsomraden: x.skyddsomraden, passager: x.passager })

const SANDHAMN = hamn('sandhamn'), VAXHOLM = hamn('vaxholm')
// På land norr om Vallentuna, flera kilometer från farbart vatten.
const PA_LAND: Punkt = [59.85, 18.3]
// Vid Ålstäket på Värmdö, och i Sandemar: vatten som kartan skär av från havet.
const AVSKILT: Punkt = [59.227, 18.543], AVSKILT_2: Punkt = [59.097, 18.273]

describe('POST /api/route/calculate', () => {
  it('nekar ogiltiga koordinater och för många anrop', async () => {
    const res = await POST(new NextRequest('http://localhost/api/route/calculate', { method: 'POST', body: JSON.stringify({ startLat: 'x', startLng: 1, endLat: 2, endLng: 3 }), headers: { 'content-type': 'application/json' } }))
    expect(res.status).toBe(400)
    s.tillaten = false
    expect((await anropa(SANDHAMN, VAXHOLM)).status).toBe(429)
    s.tillaten = true
  })

  it('en färdigräknad rutt svarar kontrollerad, med vägen från hamn till hamn', async () => {
    const { status, svar } = await anropa(SANDHAMN, VAXHOLM)
    expect(status).toBe(200)
    expect(svar).toMatchObject({ quality: 'precomputed', source: 'precomputed', validated: true })
    expect(svar.path!.length).toBeGreaterThan(10)
    expect(Array.isArray(svar.skyddsomraden)).toBe(true)
  })

  it('en punkt som inte är en hamn söks i rutnätet, och vägen börjar och slutar i punkterna', async () => {
    const a: Punkt = [59.34, 18.78], b: Punkt = [59.36, 18.84]
    const { svar } = await anropa(a, b)
    expect(svar).toMatchObject({ quality: 'grid', source: 'computed', validated: true })
    expect(svar.path![0]).toEqual(a)
    expect(svar.path![svar.path!.length - 1]).toEqual(b)
    expect(STOCKHOLM.validatePathLand(svar.path!)).toEqual({ ok: true, coverage: 'full' })
  })

  it('säger varför ingen rutt finns', async () => {
    const skal = async (a: Punkt, b: Punkt) => {
      const { svar } = await anropa(a, b)
      expect(svar.path).toBeNull()
      expect(svar.quality).toBe('unavailable')
      return svar.reason
    }
    expect(await skal(SANDHAMN, [SANDHAMN[0] + 0.0005, SANDHAMN[1]])).toBe('same_harbour')
    expect(await skal([56.0, 16.5], SANDHAMN)).toBe('outside_coverage')
    expect(await skal(SANDHAMN, [56.0, 16.5])).toBe('outside_coverage')
    expect(await skal(hamn('tullinge-segelsallskap'), VAXHOLM)).toBe('landlocked')
    expect(await skal(hamn('sigtuna'), VAXHOLM)).toBe('lock_required')
    expect(await skal(PA_LAND, VAXHOLM)).toBe('harbour_not_in_water')
    expect(await skal(VAXHOLM, PA_LAND)).toBe('harbour_not_in_water')
    expect(await skal(AVSKILT, SANDHAMN)).toBe('disconnected_water')
    expect(await skal(SANDHAMN, AVSKILT_2)).toBe('disconnected_water')
  })

  it('samma anrop en gång till svarar likadant ur minnet, också skälet', async () => {
    for (const [a, b] of [[SANDHAMN, VAXHOLM], [[59.34, 18.78], [59.36, 18.84]], [hamn('sigtuna'), VAXHOLM], [PA_LAND, VAXHOLM], [AVSKILT, SANDHAMN]] as Array<[Punkt, Punkt]>) {
      const forsta = (await anropa(a, b)).svar
      const andra = (await anropa(a, b)).svar
      expect(andra.source).toBe('cache')
      expect(karna(andra)).toEqual(karna(forsta))
    }
  })
})
