import { describe, it, expect } from 'vitest'
import { computeAdminToken, verifyAdminToken } from './adminToken'

describe('adminToken', () => {
  it('ger samma token för samma lösenord, 64 hex-tecken', async () => {
    const a = await computeAdminToken('hemligt-ord')
    const b = await computeAdminToken('hemligt-ord')
    expect(a).toBe(b)
    expect(a).toMatch(/^[0-9a-f]{64}$/)
  })

  it('ger olika token för olika lösenord', async () => {
    expect(await computeAdminToken('ett')).not.toBe(await computeAdminToken('tva'))
  })

  it('godkänner rätt token', async () => {
    const t = await computeAdminToken('hemligt-ord')
    expect(await verifyAdminToken(t, 'hemligt-ord')).toBe(true)
  })

  it('nekar fel token, fel lösenord och tomma värden', async () => {
    const t = await computeAdminToken('hemligt-ord')
    expect(await verifyAdminToken(t, 'annat-ord')).toBe(false)
    expect(await verifyAdminToken(t.slice(0, -1) + (t.endsWith('0') ? '1' : '0'), 'hemligt-ord')).toBe(false)
    expect(await verifyAdminToken(t.slice(0, 10), 'hemligt-ord')).toBe(false)
    expect(await verifyAdminToken('', 'hemligt-ord')).toBe(false)
    expect(await verifyAdminToken(t, '')).toBe(false)
  })
})
