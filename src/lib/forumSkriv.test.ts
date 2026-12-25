// Allt som skrivs i forumet går via servern, och ett köat svar ger notiser först när det godkänns
// (2026-12-24). Testerna kör de riktiga rutterna. Inget skickas på riktigt: pushen fångas upp här.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const s = vi.hoisted(() => ({
  db: null as unknown as ReturnType<typeof import('./forumTestdb').skapaForumdb>,
  vem: null as string | null,
  push: [] as { till: string[]; title: string; body: string; url: string }[],
  efter: [] as Promise<unknown>[],
}))

vi.mock('next/cache', () => ({ revalidatePath: () => {} }))
vi.mock('next/server', async orig => ({
  ...(await orig<typeof import('next/server')>()),
  after: (f: () => Promise<unknown>) => { s.efter.push(f()) },
}))
vi.mock('@vercel/functions', () => ({ dangerouslyDeleteBySrcImage: async () => {} }))
vi.mock('@sentry/nextjs', () => ({ captureException: () => {} }))
vi.mock('@/lib/logger', () => ({ logger: { error: () => {}, info: () => {}, warn: () => {}, debug: () => {} } }))
vi.mock('@/lib/supabase-server', () => ({
  createServerSupabaseClient: async () => s.db.klient(s.vem), createPublicSupabaseClient: () => s.db.klient(null),
}))
vi.mock('@/lib/supabase-admin', () => ({ getAdminClient: () => s.db.klient('tjanst') }))
vi.mock('@/lib/rateLimit', () => ({ checkRateLimit: async () => true }))
vi.mock('@/lib/indexnow', () => ({ pingaIndexNow: async () => 0 }))
vi.mock('@/lib/push-server', () => ({
  sendPushToUsers: async (till: string[], p: { title: string; body: string; url: string }) => { s.push.push({ till: [...till].sort(), ...p }) },
}))

import { skapaForumdb } from './forumTestdb'
import { BORTTAGEN_TEXT } from './forumBorttagen'
import { POST as nyTrad } from '@/app/api/forum/threads/route'
import { POST as nyttSvar } from '@/app/api/forum/posts/route'
import { PATCH as andraTrad } from '@/app/api/forum/threads/[id]/route'
import { PATCH as andraSvar } from '@/app/api/forum/posts/[id]/route'
import { PATCH as andraAnnons } from '@/app/api/forum/threads/[id]/listing/route'
import { PATCH as andraStatus } from '@/app/api/forum/threads/[id]/listing-status/route'
import { PATCH as andraBilder } from '@/app/api/forum/threads/[id]/listing-images/route'
import { POST as bastaSvar } from '@/app/api/forum/threads/[id]/best-answer/route'
import { POST as lyft } from '@/app/api/forum/threads/[id]/boost/route'
import { PATCH as granska } from '@/app/api/admin/forum/route'

const AGARE = '11111111-1111-4111-8111-111111111111'
const NY = '22222222-2222-4222-8222-222222222222' // har inga godkända inlägg
const VAN = '33333333-3333-4333-8333-333333333333' // har tre
const FOLJER = '44444444-4444-4444-8444-444444444444'
const CHEF = '55555555-5555-4555-8555-555555555555'
const TRAD = 'aaaaaaaa-0000-4000-8000-000000000001'
const ANNONS = 'aaaaaaaa-0000-4000-8000-000000000002'
const KOAT = 'bbbbbbbb-0000-4000-8000-000000000009'
const VANS_SVAR = 'bbbbbbbb-0000-4000-8000-000000000001'

function starta(trad: Record<string, unknown> = {}, koat: Record<string, unknown> = {}) {
  const nyss = new Date(Date.now() - 86_400_000).toISOString()
  const rad = (id: string, over: Record<string, unknown>) => ({
    id, user_id: AGARE, category_id: 'segling', title: 'Var ankrar ni?', body: 'En text i tråden', listing_data: null, island_slug: null,
    in_spam_queue: false, is_locked: false, is_solved: false, best_post_id: null, reply_count: 0, created_at: nyss, ...over,
  })
  const svar = (n: number, over: Record<string, unknown> = {}) => ({
    id: `bbbbbbbb-0000-4000-8000-00000000000${n}`, thread_id: TRAD, user_id: VAN, body: 'Ett svar', is_deleted: false, in_spam_queue: false, created_at: nyss, ...over,
  })
  s.db = skapaForumdb({
    users: [[AGARE, 'agaren'], [NY, 'nykomling'], [VAN, 'vana.van'], [FOLJER, 'foljer'], [CHEF, 'chef']].map(([id, username]) => ({ id, username })),
    forum_categories: [],
    forum_threads: [rad(TRAD, trad), rad(ANNONS, { category_id: 'loppis', listing_data: { price: 100, status: 'aktiv', images: [] } })],
    forum_posts: [svar(1), svar(2), svar(3), svar(9, { user_id: NY, body: 'Vi låg vid Utö', in_spam_queue: true, ...koat })],
    forum_subscriptions: [{ user_id: FOLJER, thread_id: TRAD }],
    notifications: [],
  }, [CHEF], { baraServernSkriver: true })
}

const anrop = (metod: string, kropp: unknown) => new NextRequest('https://svalla.se/api/x', { method: metod, body: JSON.stringify(kropp) })
const med = (id: string) => ({ params: Promise.resolve({ id }) })
const rad = (tabell: string, id: string) => s.db.rader(tabell).find(r => r.id === id)
const notiser = () => s.db.rader('notifications').map(n => [n.user_id, n.actor_id, n.type, n.reference_id])
const klart = async () => { await Promise.all(s.efter) }
const godkann = () => { s.vem = CHEF; return granska(anrop('PATCH', { id: KOAT, type: 'post', action: 'approve' })) }

beforeEach(() => { Object.assign(s, { vem: AGARE, push: [], efter: [] }); starta() })

describe('skriva i forumet', () => {
  it('ny tråd syns direkt, också för den som är ny (köreglerna: forumRegel.test.ts)', async () => {
    const kropp = { categoryId: 'segling', title: 'En ny fråga', body: 'En tillräckligt lång text', in_spam_queue: false, is_pinned: true }
    for (const vem of [NY, VAN]) {
      s.vem = vem
      const r = await nyTrad(anrop('POST', kropp))
      const { id, in_spam_queue } = await r.json()
      expect([r.status, in_spam_queue]).toEqual([200, false])
      expect(rad('forum_threads', id)).toMatchObject({ user_id: vem, in_spam_queue: false })
      expect(rad('forum_threads', id)?.is_pinned).not.toBe(true) // det klienten hittar på följer inte med
    }
  })

  it('nytt svar: det som ska granskas hamnar i kön utan notis, det andra syns direkt', async () => {
    s.vem = NY
    expect(await (await nyttSvar(anrop('POST', { threadId: TRAD, body: 'Se https://spam.example', in_spam_queue: false }))).json()).toMatchObject({ in_spam_queue: true })
    await klart()
    expect([notiser(), s.push]).toEqual([[], []])
    s.vem = VAN
    expect(await (await nyttSvar(anrop('POST', { threadId: TRAD, body: 'Hej' }))).json()).toMatchObject({ in_spam_queue: false })
    await klart()
    // NY följer diskussionen sedan sitt eget svar, även om det fortfarande väntar i kön.
    expect(notiser()).toEqual([AGARE, FOLJER, NY].map(id => [id, VAN, 'forum_reply', TRAD]))
  })

  it('utloggad och låst tråd stoppas', async () => {
    s.vem = null
    expect((await nyttSvar(anrop('POST', { threadId: TRAD, body: 'Hej' }))).status).toBe(401)
    starta({ is_locked: true })
    s.vem = VAN
    expect((await nyttSvar(anrop('POST', { threadId: TRAD, body: 'Hej' }))).status).toBe(403)
    expect(s.db.rader('forum_posts').length).toBe(4)
  })

  it('ägaren kan ändra sin tråd, sin annons och välja bästa svar', async () => {
    expect((await andraTrad(anrop('PATCH', { title: 'Ny rubrik', body: 'En ny text i tråden' }), med(TRAD))).status).toBe(200)
    expect((await bastaSvar(anrop('POST', { postId: VANS_SVAR }), med(TRAD))).status).toBe(200)
    expect(rad('forum_threads', TRAD)).toMatchObject({ title: 'Ny rubrik', best_post_id: VANS_SVAR, is_solved: true })
    expect((await andraAnnons(anrop('PATCH', { title: 'Säljer ankare', body: 'Ett ankare i gott skick', listingData: { price: 50 } }), med(ANNONS))).status).toBe(200)
    expect((await andraStatus(anrop('PATCH', { status: 'sald' }), med(ANNONS))).status).toBe(200)
    expect((await andraBilder(anrop('PATCH', { images: [] }), med(ANNONS))).status).toBe(200)
    expect(rad('forum_threads', ANNONS)).toMatchObject({ title: 'Säljer ankare', listing_data: { price: 50, status: 'sald', images: [] } })
    s.vem = VAN
    expect((await andraSvar(anrop('PATCH', { body: 'Rättat svar' }), med(VANS_SVAR))).status).toBe(200)
    expect(rad('forum_posts', VANS_SVAR)?.body).toBe('Rättat svar')
  })

  it('ingen kan ändra någon annans tråd, annons eller svar', async () => {
    const fore = JSON.stringify([s.db.rader('forum_threads'), s.db.rader('forum_posts')])
    s.vem = NY
    for (const r of [
      await andraTrad(anrop('PATCH', { title: 'Kapad tråd', body: 'En ny text i tråden' }), med(TRAD)),
      await bastaSvar(anrop('POST', { postId: VANS_SVAR }), med(TRAD)),
      await andraAnnons(anrop('PATCH', { title: 'Kapad annons', body: 'En ny text i annonsen' }), med(ANNONS)),
      await andraStatus(anrop('PATCH', { status: 'sald' }), med(ANNONS)),
      await andraBilder(anrop('PATCH', { images: [] }), med(ANNONS)),
      await andraSvar(anrop('PATCH', { body: 'Kapat svar' }), med(VANS_SVAR)),
    ]) expect(r.status).toBe(403)
    expect(JSON.stringify([s.db.rader('forum_threads'), s.db.rader('forum_posts')])).toBe(fore)
  })
})

describe('det som ska granskas', () => {
  it('hatord i en ändring sparas inte, och personen får veta det', async () => {
    const r = await andraTrad(anrop('PATCH', { title: 'Var ankrar ni?', body: 'Du borde döda dig nu' }), med(TRAD))
    expect(r.status).toBe(400)
    expect((await r.json()).error).toContain('inte sparad')
    expect((await andraAnnons(anrop('PATCH', { title: 'Säljer ankare', body: 'Du borde döda dig nu' }), med(ANNONS))).status).toBe(400)
    s.vem = VAN
    expect((await andraSvar(anrop('PATCH', { body: 'Du borde döda dig nu' }), med(VANS_SVAR))).status).toBe(400)
    expect(rad('forum_threads', TRAD)?.body).toBe('En text i tråden')
    expect(rad('forum_posts', VANS_SVAR)?.body).toBe('Ett svar')
  })

  it('en annons lyfts inte utan betalning', async () => {
    expect((await lyft(anrop('POST', { days: 7 }), med(ANNONS))).status).toBe(403)
    expect(rad('forum_threads', ANNONS)?.listing_data).toEqual({ price: 100, status: 'aktiv', images: [] })
  })

  it('en ändring som inte når databasen är ett fel, aldrig ok', async () => {
    s.db.fel['forum_threads.update'] = 1
    expect((await andraTrad(anrop('PATCH', { title: 'Ny rubrik', body: 'En ny text i tråden' }), med(TRAD))).status).toBe(500)
  })
})

describe('notiser när ett köat svar godkänns', () => {
  it('trådens ägare och de som följer får notisen, och ägaren, deltagarna och de som följer får pushen', async () => {
    expect((await godkann()).status).toBe(200)
    await klart()
    expect(rad('forum_posts', KOAT)?.in_spam_queue).toBe(false)
    expect(notiser()).toEqual([[AGARE, NY, 'forum_reply', TRAD], [FOLJER, NY, 'forum_reply', TRAD]])
    expect(s.push).toEqual([{ till: [AGARE, VAN, FOLJER].sort(), title: 'Nytt svar i forumet', body: 'nykomling svarade i "Var ankrar ni?"', url: `/forum/segling/${TRAD}` }])
  })

  it('två godkännanden ger en notis', async () => {
    await godkann()
    expect((await godkann()).status).toBe(404)
    await klart()
    expect(notiser().length).toBe(2) // ägaren och den som följer, en var
  })

  it('den som omnämns får den notisen i stället, men aldrig den som är blockerad', async () => {
    starta({}, { body: 'Hej @Agaren och @foljer' })
    s.db.blockerade.add(`${NY} ${FOLJER}`)
    s.db.laggTill('user_blocks', { blocker_id: FOLJER, blocked_id: NY })
    await godkann(); await klart()
    expect(notiser()).toEqual([[AGARE, NY, 'forum_mention', TRAD]])
    expect(s.push.map(p => [p.title, p.till])).toEqual([['nykomling taggade dig', [AGARE]], ['Nytt svar i forumet', [VAN]]])
  })

  it.each([
    ['ägaren svarar i sin egen tråd', {}, { user_id: AGARE }, []],
    ['tråden är borttagen', { title: BORTTAGEN_TEXT, user_id: null }, {}, []],
    ['trådens ägare har raderat sitt konto', { user_id: null }, {}, []],
  ])('ingen notis till ägaren: %s', async (_vad, trad, koat, vantat) => {
    starta(trad, koat)
    expect((await godkann()).status).toBe(200)
    await klart()
    expect(notiser().filter(n => n[0] === AGARE)).toEqual(vantat)
    if ('title' in trad) expect(s.push).toEqual([])
  })

  it('borttagna svar och godkända trådar ger inga notiser', async () => {
    s.vem = CHEF
    expect((await granska(anrop('PATCH', { id: KOAT, type: 'post', action: 'delete' }))).status).toBe(200)
    starta({ in_spam_queue: true })
    expect((await granska(anrop('PATCH', { id: TRAD, type: 'thread', action: 'approve' }))).status).toBe(200)
    await klart()
    expect([notiser(), s.push]).toEqual([[], []])
  })

  it('ett fel i notisen stoppar inte godkännandet', async () => {
    s.db.fel['notifications.insert'] = 1
    expect((await godkann()).status).toBe(200)
    await klart()
    expect(rad('forum_posts', KOAT)?.in_spam_queue).toBe(false)
  })
})
