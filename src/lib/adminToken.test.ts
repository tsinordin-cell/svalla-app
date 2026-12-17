import { describe, it, expect } from 'vitest'
import { computeAdminToken, verifyAdminToken, ADMIN_TOKEN_MAX_AGE_MS } from './adminToken'

const NU = 1_800_000_000_000

describe('adminToken', () => {
  it('har formen <tid>.<64 hex-tecken> och är stabil för samma tid', async () => {
    const a = await computeAdminToken('hemligt-ord', NU)
    expect(a).toMatch(/^\d+\.[0-9a-f]{64}$/)
    expect(a).toBe(await computeAdminToken('hemligt-ord', NU))
  })

  it('ger olika token för olika lösenord och olika tider', async () => {
    expect(await computeAdminToken('ett', NU)).not.toBe(await computeAdminToken('tva', NU))
    expect(await computeAdminToken('ett', NU)).not.toBe(await computeAdminToken('ett', NU + 1))
  })

  it('godkänner en färsk token', async () => {
    const t = await computeAdminToken('hemligt-ord', NU)
    expect(await verifyAdminToken(t, 'hemligt-ord', NU)).toBe(true)
    expect(await verifyAdminToken(t, 'hemligt-ord', NU + ADMIN_TOKEN_MAX_AGE_MS)).toBe(true)
  })

  it('avvisar en token som är äldre än maxåldern', async () => {
    const t = await computeAdminToken('hemligt-ord', NU)
    expect(await verifyAdminToken(t, 'hemligt-ord', NU + ADMIN_TOKEN_MAX_AGE_MS + 1)).toBe(false)
  })

  it('avvisar ändrad tidsstämpel, framtida tid och gamla kakor utan tid', async () => {
    const t = await computeAdminToken('hemligt-ord', NU)
    const sig = t.split('.')[1]
    if (sig === undefined) throw new Error('token utan signatur')
    expect(await verifyAdminToken(`${NU + 60_000}.${sig}`, 'hemligt-ord', NU + 120_000)).toBe(false)
    const framtid = await computeAdminToken('hemligt-ord', NU + 60 * 60 * 1000)
    expect(await verifyAdminToken(framtid, 'hemligt-ord', NU)).toBe(false)
    expect(await verifyAdminToken(sig, 'hemligt-ord', NU)).toBe(false)
  })

  it('nekar fel lösenord, ändrad signatur och tomma värden', async () => {
    const t = await computeAdminToken('hemligt-ord', NU)
    expect(await verifyAdminToken(t, 'annat-ord', NU)).toBe(false)
    expect(await verifyAdminToken(t.slice(0, -1) + (t.endsWith('0') ? '1' : '0'), 'hemligt-ord', NU)).toBe(false)
    expect(await verifyAdminToken('', 'hemligt-ord', NU)).toBe(false)
    expect(await verifyAdminToken(t, '', NU)).toBe(false)
    expect(await verifyAdminToken('abc.def', 'hemligt-ord', NU)).toBe(false)
  })
})
