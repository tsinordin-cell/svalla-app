import { beforeEach, describe, expect, it, vi } from 'vitest'

const s = vi.hoisted(() => ({
  user: null as null | { id: string },
  tillaten: true,
  utfall: null as unknown,
  kastar: false,
  cacheFel: false,
  anrop: [] as string[],
}))
vi.mock('@sentry/nextjs', () => ({ captureException: (e: Error, k: { tags: { steg: string } }) => { s.anrop.push(`sentry:${k.tags.steg}`) } }))
vi.mock('@/lib/logger', () => ({ logger: { error: () => {} } }))
vi.mock('@/lib/rateLimit', () => ({ checkRateLimit: async () => s.tillaten }))
vi.mock('@/lib/supabase-server', () => ({ createServerSupabaseClient: async () => ({ auth: { getUser: async () => ({ data: { user: s.user } }) } }) }))
vi.mock('@/lib/supabase-admin', () => ({ getAdminClient: () => ({}) }))
vi.mock('next/cache', () => ({ revalidatePath: (p: string) => { s.anrop.push(`sida:${p}`) } }))
vi.mock('@vercel/functions', () => ({ dangerouslyDeleteBySrcImage: async (src: string) => { s.anrop.push(`bildcache:${src}`); if (s.cacheFel) throw new Error('429') } }))
vi.mock('@/lib/taBortProfilbild', () => ({ taBortProfilbild: async (_db: unknown, id: string) => { s.anrop.push(`bort:${id}`); if (s.kastar) throw new Error('nere'); return s.utfall } }))

import { DELETE } from './route'

beforeEach(() => {
  Object.assign(s, { user: { id: 'jag' }, tillaten: true, kastar: false, cacheFel: false, utfall: { filenBorta: true, tidigare: 'https://x/jag.jpg?v=1', anvandarnamn: 'elin' } })
  s.anrop.length = 0
})

describe('DELETE /api/profil/bild', () => {
  it('kräver inloggning och har en gräns, utan att något tas bort', async () => {
    s.user = null
    expect((await DELETE()).status).toBe(401)
    s.user = { id: 'jag' }; s.tillaten = false
    expect((await DELETE()).status).toBe(429)
    expect(s.anrop).toEqual([])
  })
  it('tar bort den inloggades bild och tömmer sidorna och de förminskade kopiorna', async () => {
    const res = await DELETE()
    expect([res.status, await res.json()]).toEqual([200, { ok: true }])
    expect(s.anrop).toEqual(['bort:jag', 'sida:/feed', 'sida:/u/elin', 'bildcache:https://x/jag.jpg?v=1'])
  })
  it('lyckas även när bildcachen inte går att tömma, men det rapporteras', async () => {
    s.cacheFel = true
    expect((await DELETE()).status).toBe(200)
    expect(s.anrop).toContain('sentry:bildcache')
  })
  it('säger att bilden är dold när filen inte gick att radera', async () => {
    s.utfall = { filenBorta: false, tidigare: 'https://x/jag.jpg', anvandarnamn: 'elin', fel: new Error('nere') }
    const res = await DELETE()
    expect(res.status).toBe(502)
    expect(await res.json()).toMatchObject({ doltPaProfilen: true, error: expect.stringContaining('gick inte att radera') })
    expect(s.anrop).toContain('sentry:fil')
    expect(s.anrop.some(a => a.startsWith('bildcache'))).toBe(false)
  })
  it('säger att inget har ändrats när kontot inte gick att spara', async () => {
    s.kastar = true
    const res = await DELETE()
    expect(res.status).toBe(500)
    const svar = await res.json()
    expect(svar.error).toContain('inget har ändrats')
    expect(svar.doltPaProfilen).toBeUndefined()
  })
})
