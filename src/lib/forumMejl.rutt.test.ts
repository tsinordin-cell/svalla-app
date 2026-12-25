// Avstängning, "har varit inne" och valet i Inställningar (2026-12-25), mot de riktiga rutterna.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { skapaForumdb } from './forumTestdb'
import { lasLank, stangLank } from './forumMejlText'
import { GET, POST } from '@/app/api/forum/mejl/route'
import { POST as sedd } from '@/app/api/forum/threads/[id]/sedd/route'
import { POST as mejlval } from '@/app/api/forum/mejlval/route'

const s = vi.hoisted(() => ({ db: null as unknown as ReturnType<typeof import('./forumTestdb').skapaForumdb>, vem: null as string | null }))
vi.mock('@/lib/supabase-admin', () => ({ getAdminClient: () => s.db.klient('tjanst') }))
vi.mock('@/lib/supabase-server', () => ({ createServerSupabaseClient: async () => s.db.klient(s.vem) }))

const JAG = '11111111-1111-4111-8111-111111111111'
const ANNAN = '22222222-2222-4222-8222-222222222222'
const TRAD = 'aaaaaaaa-0000-4000-8000-000000000001'
let anrop: [string, Record<string, unknown>][] = []

beforeEach(() => {
  anrop = []; s.vem = null
  vi.stubEnv('UNSUBSCRIBE_SECRET', 'provnyckel'); vi.stubEnv('EMAIL_AUTOMATIK', 'forum_svar')
  s.db = skapaForumdb({}, [], { rpc: (namn, arg) => { anrop.push([namn, arg]); return null } })
})
afterEach(() => { vi.unstubAllEnvs() })

const lank = () => stangLank(JAG, TRAD, 'provnyckel')
const tryck = (url: string, val?: string) => POST(new NextRequest(url, {
  method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: val ? `val=${val}` : 'List-Unsubscribe=One-Click',
}))

describe('avstängning utan inloggning', () => {
  it('att öppna länken ändrar ingenting', async () => {
    const r = await GET(new NextRequest(lank()))
    expect([r.status, anrop.length]).toEqual([200, 0])
    expect(await r.text()).toContain('Vilka mejl vill du slippa?')
  })
  it.each([
    ['mejlprogrammets knapp', undefined, null, false], ['alla svar', 'alla', null, false], ['den här diskussionen', 'diskussion', TRAD, false],
    ['ångra allt', 'pa-alla', null, true], ['ångra diskussionen', 'pa-diskussion', TRAD, true],
  ])('%s', async (_vad, val, p_thread, p_pa) => {
    expect((await tryck(lank(), val as string | undefined)).status).toBe(200)
    expect(anrop).toEqual([['forummejl_val', { p_user: JAG, p_thread, p_pa }]])
  })
  it('en ändrad länk stänger aldrig av åt någon annan', async () => {
    for (const url of [lank().replace(JAG, ANNAN), lank().slice(0, -3), 'https://svalla.se/api/forum/mejl']) {
      expect((await tryck(url)).status).toBe(400)
      expect((await GET(new NextRequest(url))).status).toBe(400)
    }
    expect(anrop).toEqual([])
  })
})

describe('har varit inne', () => {
  const inne = (m?: string) => sedd(new NextRequest('https://svalla.se/x', { method: 'POST', body: JSON.stringify({ m }) }), { params: Promise.resolve({ id: TRAD }) })
  const m = () => new URL(lasLank(JAG, { id: TRAD, category_id: 'segling' }, TRAD, 'provnyckel')).searchParams.get('m')!
  it('räknas ur mejlets länk utan inloggning, och annars ur inloggningen', async () => {
    expect((await inne(m())).status).toBe(204)
    s.vem = ANNAN
    await inne()
    expect(anrop.map(a => a[1].p_user)).toEqual([JAG, ANNAN])
  })
  it('utloggad, påhittad kod eller avstängt flöde lämnar inget spår', async () => {
    await inne(); await inne(m().replace(JAG, ANNAN))
    vi.stubEnv('EMAIL_AUTOMATIK', '')
    await inne(m())
    expect(anrop).toEqual([])
  })
})

describe('valet i Inställningar', () => {
  const valj = (pa: unknown) => mejlval(new NextRequest('https://svalla.se/x', { method: 'POST', body: JSON.stringify({ pa }) }))
  it('gäller bara den som är inloggad', async () => {
    expect((await valj(false)).status).toBe(401)
    s.vem = JAG
    expect((await valj('nej')).status).toBe(400)
    expect((await valj(false)).status).toBe(200)
    expect(anrop).toEqual([['forummejl_val', { p_user: JAG, p_thread: null, p_pa: false }]])
  })
})
