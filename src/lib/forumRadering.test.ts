// Den som raderade en tråd fick "ok" fast den låg kvar, och granskningskön visade aldrig andras
// inlägg (2026-12-24). Testerna kör de riktiga rutterna mot en databas med produktionens regler.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const s = vi.hoisted(() => ({
  db: null as unknown as ReturnType<typeof import('./forumTestdb').skapaForumdb>,
  vem: null as string | null,
  sidor: [] as string[],
  bildcache: [] as string[],
  rapport: [] as string[],
  efter: [] as Promise<unknown>[],
}))

vi.mock('next/cache', () => ({ revalidatePath: (p: string) => { s.sidor.push(p) } }))
vi.mock('next/server', async orig => ({
  ...(await orig<typeof import('next/server')>()),
  after: (f: () => Promise<unknown>) => { s.efter.push(f()) },
}))
vi.mock('@vercel/functions', () => ({ dangerouslyDeleteBySrcImage: async (u: string) => { s.bildcache.push(u) } }))
vi.mock('@sentry/nextjs', () => ({ captureException: (_e: unknown, o: { tags: { steg: string } }) => { s.rapport.push(o.tags.steg) } }))
vi.mock('@/lib/logger', () => ({ logger: { error: () => {}, info: () => {}, warn: () => {}, debug: () => {} } }))
vi.mock('@/lib/push-server', () => ({ sendPushToUsers: async () => {} }))
vi.mock('@/lib/supabase-server', () => ({ createServerSupabaseClient: async () => s.db.klient(s.vem) }))
vi.mock('@/lib/supabase-admin', () => ({ getAdminClient: () => s.db.klient('tjanst') }))

import { skapaForumdb } from './forumTestdb'
import { egnaBilder } from './forumRadering'
import { BORTTAGEN_TEXT, TOMD_TRAD, arTomd, tradrubrik } from './forumBorttagen'
import { DELETE as raderaTrad } from '@/app/api/forum/threads/[id]/route'
import { DELETE as raderaSvar } from '@/app/api/forum/posts/[id]/route'
import { PATCH as granska } from '@/app/api/admin/forum/route'

const A = '11111111-1111-4111-8111-111111111111' // skrev trådarna
const B = '22222222-2222-4222-8222-222222222222' // svarar
const CHEF = '33333333-3333-4333-8333-333333333333'
const TOM_TRAD = 'aaaaaaaa-0000-4000-8000-000000000001'
const BESVARAD = 'aaaaaaaa-0000-4000-8000-000000000002'
const ANNONS = 'aaaaaaaa-0000-4000-8000-000000000003'
const KOAD = 'aaaaaaaa-0000-4000-8000-000000000004'
const SVAR_B = 'bbbbbbbb-0000-4000-8000-000000000001'
const SVAR_A = 'bbbbbbbb-0000-4000-8000-000000000002'
const KOAT_SVAR = 'bbbbbbbb-0000-4000-8000-000000000003'
const bild = (vem: string, fil: string) => `https://x.supabase.co/storage/v1/object/public/forum-images/${vem}/${fil}`

const trad = (id: string, over: Record<string, unknown> = {}) => ({
  id, user_id: A, category_id: 'segling', title: 'En rubrik', body: 'En text i tråden', listing_data: null, island_slug: null,
  in_spam_queue: false, is_locked: false, is_solved: false, best_post_id: null, reply_count: 0,
  created_at: '2026-12-01T10:00:00+00:00', last_reply_at: '2026-12-01T10:00:00+00:00', last_reply_user_id: null, ...over,
})
const svar = (id: string, thread_id: string, over: Record<string, unknown> = {}) => ({
  id, thread_id, user_id: B, body: 'Ett svar', is_deleted: false, in_spam_queue: false, created_at: '2026-12-02T10:00:00+00:00', ...over,
})

beforeEach(() => {
  Object.assign(s, { vem: A, sidor: [], bildcache: [], rapport: [], efter: [] })
  vi.useFakeTimers({ toFake: ['setTimeout'] })
  s.db = skapaForumdb({
    users: [{ id: A, username: 'anna å' }, { id: B, username: 'bo' }, { id: CHEF, username: 'chef' }],
    forum_threads: [
      trad(TOM_TRAD, { body: `Text [img:${bild(A, '1-a.jpg')}] och [img:${bild(B, '9-b.jpg')}]` }),
      trad(BESVARAD, { reply_count: 2, last_reply_user_id: A, last_reply_at: '2026-12-03T10:00:00+00:00', island_slug: 'uto' }),
      trad(ANNONS, { category_id: 'loppis', listing_data: { price: 100, location: 'Utö', images: [bild(A, '2-a.png'), bild(A, '3-a.png')] } }),
      trad(KOAD, { user_id: B, in_spam_queue: true, body: `Köad text [img:${bild(B, '9-b.jpg')}]` }),
    ],
    forum_posts: [
      svar(SVAR_B, BESVARAD),
      svar(SVAR_A, BESVARAD, { user_id: A, created_at: '2026-12-03T10:00:00+00:00' }),
      svar(KOAT_SVAR, BESVARAD, { in_spam_queue: true, body: 'Köat svar', created_at: '2026-12-04T10:00:00+00:00' }),
    ],
    loppis_saves: [{ user_id: B, thread_id: ANNONS }],
    forum_subscriptions: [],
    notifications: [
      { id: 'cccccccc-0000-4000-8000-000000000001', user_id: A, actor_id: B, type: 'listing_saved', reference_id: ANNONS },
      { id: 'cccccccc-0000-4000-8000-000000000002', user_id: A, actor_id: B, type: 'message', reference_id: ANNONS },
    ],
  }, [CHEF])
  for (const f of [`${A}/1-a.jpg`, `${A}/2-a.png`, `${A}/3-a.png`, `${B}/9-b.jpg`]) s.db.lagring.filer.add(f)
})

/** Kör rutten klart, även väntetiderna mellan försöken. */
async function kor(lofte: Promise<Response>) {
  await vi.runAllTimersAsync()
  const res = await lofte
  await Promise.all(s.efter)
  return { status: res.status, svar: await res.json() }
}
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const req = new NextRequest('https://svalla.se/x', { method: 'DELETE' })
const bortTrad = (id: string) => kor(raderaTrad(req, ctx(id)))
const bortSvar = (id: string) => kor(raderaSvar(req, ctx(id)))
const ko = (kropp: unknown) => kor(granska(new NextRequest('https://svalla.se/api/admin/forum', { method: 'PATCH', body: JSON.stringify(kropp) })))
const enTrad = (id: string) => s.db.rader('forum_threads').find(t => t.id === id)
const ettSvar = (id: string) => s.db.rader('forum_posts').find(p => p.id === id)

describe('felet: databasen nekar tyst', () => {
  it('användarens och adminens egen klient raderar 0 rader utan att få något fel', async () => {
    for (const vem of [A, CHEF]) {
      const { data, error } = await s.db.klient(vem).from('forum_threads').delete().eq('id', TOM_TRAD).select('id') as { data: unknown[]; error: unknown }
      expect([data.length, error]).toEqual([0, null])
    }
    const { data } = await s.db.klient(CHEF).from('forum_threads').select('id').eq('in_spam_queue', true) as unknown as { data: unknown[] }
    expect(data).toHaveLength(0)
    expect(enTrad(TOM_TRAD)).toBeTruthy()
  })
})

describe('ta bort egen tråd eller annons', () => {
  it('utan svar från andra: tråden och de egna bilderna är borta, andras bild rörs inte', async () => {
    expect(await bortTrad(TOM_TRAD)).toEqual({ status: 200, svar: { ok: true, utfall: 'borta' } })
    expect(enTrad(TOM_TRAD)).toBeUndefined()
    expect(s.db.lagring.filer.has(`${A}/1-a.jpg`)).toBe(false)
    expect(s.db.lagring.filer.has(`${B}/9-b.jpg`)).toBe(true)
    expect(s.sidor).toEqual(expect.arrayContaining(['/forum', '/forum/segling', `/forum/segling/${TOM_TRAD}`, '/u/anna%20%C3%A5']))
    expect(s.bildcache).toEqual([bild(A, '1-a.jpg')])
    expect(s.rapport).toEqual([])
  })

  it('annons utan svar: sparningar och döda notiser följer med, andra notiser ligger kvar', async () => {
    expect((await bortTrad(ANNONS)).svar).toEqual({ ok: true, utfall: 'borta' })
    expect(s.db.rader('loppis_saves')).toHaveLength(0)
    expect(s.db.rader('notifications').map(n => n.type)).toEqual(['message'])
    expect([...s.db.lagring.filer]).toEqual([`${A}/1-a.jpg`, `${B}/9-b.jpg`])
  })

  it('med svar från andra: allt om avsändaren töms och varje svar står kvar', async () => {
    expect((await bortTrad(BESVARAD)).svar).toEqual({ ok: true, utfall: 'tomd' })
    expect(enTrad(BESVARAD)).toMatchObject({ ...TOMD_TRAD, user_id: null, reply_count: 2, category_id: 'segling' })
    expect(ettSvar(SVAR_B)?.body).toBe('Ett svar')
    expect(ettSvar(SVAR_A)?.body).toBe('Ett svar')
    expect(s.sidor).toEqual(expect.arrayContaining(['/forum/o/uto', '/o/uto']))
  })

  it('svar från ett raderat konto eller i granskningskön räknas, borttagna svar gör det inte', async () => {
    const tj = s.db.klient('tjanst')
    await tj.from('forum_posts').update({ is_deleted: true }).eq('id', SVAR_B)
    expect((await bortTrad(BESVARAD)).svar.utfall).toBe('tomd') // det köade svaret finns kvar
    s.vem = A
    await tj.from('forum_threads').update({ user_id: A, title: 'Igen, en rubrik' }).eq('id', BESVARAD)
    await tj.from('forum_posts').update({ is_deleted: true }).eq('id', KOAT_SVAR)
    expect((await bortTrad(BESVARAD)).svar.utfall).toBe('borta')
  })

  it('bild som också ligger i en annan egen tråd eller i ett annat svar rörs inte', async () => {
    const tj = s.db.klient('tjanst')
    await tj.from('forum_threads').update({ body: `Samma bild ${bild(A, '2-a.png')}` }).eq('id', TOM_TRAD)
    await tj.from('forum_posts').update({ body: `[img:${bild(A, '3-a.png')}]` }).eq('id', SVAR_A)
    expect((await bortTrad(ANNONS)).status).toBe(200)
    expect(s.db.lagring.anrop).toEqual([])
  })

  it('ingen kan ta bort någon annans tråd, inte ens en admin den vägen', async () => {
    for (const vem of [B, CHEF]) {
      s.vem = vem
      expect((await bortTrad(TOM_TRAD)).status).toBe(403)
    }
    s.vem = null
    expect((await bortTrad(TOM_TRAD)).status).toBe(401)
    s.vem = A
    expect((await bortTrad(KOAD)).status).toBe(404) // andras köade trådar syns inte ens
    expect(s.db.rader('forum_threads')).toHaveLength(4)
    expect(s.db.lagring.anrop).toEqual([])
  })

  it('går bilderna inte att ta bort är annonsen orörd och personen får veta det', async () => {
    const fore = enTrad(ANNONS)
    s.db.lagring.fel = 3
    const { status, svar: kropp } = await bortTrad(ANNONS)
    expect([status, kropp.ok]).toEqual([503, undefined])
    expect(kropp.error).toBe('Annonsen ligger kvar, för bilderna gick inte att ta bort just nu. Försök igen om en stund.')
    expect(enTrad(ANNONS)).toEqual(fore)
    expect(s.rapport).toEqual(['tråd'])
    expect((await bortTrad(ANNONS)).status).toBe(200) // nästa försök går
  })

  it('ett tillfälligt fel i lagringen märks inte', async () => {
    s.db.lagring.fel = 2
    expect((await bortTrad(ANNONS)).status).toBe(200)
  })

  it('databasfel ger aldrig ok, och texten säger vad som är borta', async () => {
    s.db.fel['forum_threads.delete'] = 2
    expect((await bortTrad(ANNONS)).svar.error).toBe('Bilderna är borta, men annonsen ligger kvar. Tryck på Ta bort en gång till.')
    s.db.fel['forum_posts.select'] = 1
    const lasfel = await bortTrad(BESVARAD)
    expect(lasfel).toEqual({ status: 503, svar: { error: 'Tråden gick inte att ta bort just nu. Den ligger kvar oförändrad. Försök igen om en stund.' } })
    expect(enTrad(BESVARAD)?.title).toBe('En rubrik')
  })
})

describe('ta bort eget svar', () => {
  it('texten skrivs över och räknaren i någon annans tråd stämmer', async () => {
    const tj = s.db.klient('tjanst')
    await tj.from('forum_threads').update({ best_post_id: SVAR_B, is_solved: true }).eq('id', BESVARAD)
    s.vem = B
    expect(await bortSvar(SVAR_B)).toEqual({ status: 200, svar: { ok: true } })
    expect(ettSvar(SVAR_B)).toMatchObject({ is_deleted: true, body: BORTTAGEN_TEXT })
    expect(enTrad(BESVARAD)).toMatchObject({ reply_count: 1, last_reply_user_id: A, best_post_id: null, is_solved: false, title: 'En rubrik' })
  })
  it('någon annans svar går inte att ta bort, och samma svar inte två gånger', async () => {
    expect((await bortSvar(SVAR_B)).status).toBe(403)
    expect((await bortSvar(SVAR_A)).status).toBe(200)
    expect((await bortSvar(SVAR_A)).status).toBe(404)
    expect(ettSvar(SVAR_B)?.is_deleted).toBe(false)
  })
  it('databasfel ger aldrig ok', async () => {
    s.db.fel['forum_posts.update'] = 1
    expect(await bortSvar(SVAR_A)).toEqual({ status: 503, svar: { error: 'Svaret gick inte att ta bort just nu. Det ligger kvar oförändrat. Försök igen om en stund.' } })
  })
})

describe('granskningskön', () => {
  it('admin godkänner andras tråd och svar, och svaret räknas', async () => {
    s.vem = CHEF
    expect((await ko({ id: KOAD, type: 'thread', action: 'approve' })).status).toBe(200)
    expect(enTrad(KOAD)).toMatchObject({ in_spam_queue: false, user_id: B })
    expect((await ko({ id: KOAT_SVAR, type: 'post', action: 'approve' })).status).toBe(200)
    expect(ettSvar(KOAT_SVAR)?.in_spam_queue).toBe(false)
    expect(enTrad(BESVARAD)).toMatchObject({ reply_count: 3, last_reply_user_id: B })
    expect(s.sidor).toContain('/forum/segling')
  })
  it('admin tar bort andras tråd och svar', async () => {
    s.vem = CHEF
    expect((await ko({ id: KOAD, type: 'thread', action: 'delete' })).status).toBe(200)
    expect(enTrad(KOAD)).toBeUndefined()
    expect(s.db.lagring.filer.has(`${B}/9-b.jpg`)).toBe(false)
    expect((await ko({ id: KOAT_SVAR, type: 'post', action: 'delete' })).status).toBe(200)
    expect(ettSvar(KOAT_SVAR)).toMatchObject({ is_deleted: true, in_spam_queue: true })
    expect(enTrad(BESVARAD)?.reply_count).toBe(2)
  })
  it('en vanlig användare når varken kön eller sina egna köade rader härifrån', async () => {
    for (const [vem, kod] of [[A, 403], [B, 403], [null, 401]] as const) {
      s.vem = vem
      for (const action of ['approve', 'delete']) {
        expect((await ko({ id: KOAD, type: 'thread', action })).status).toBe(kod)
        expect((await ko({ id: KOAT_SVAR, type: 'post', action })).status).toBe(kod)
      }
    }
    expect(enTrad(KOAD)?.in_spam_queue).toBe(true)
    expect(ettSvar(KOAT_SVAR)).toMatchObject({ in_spam_queue: true, is_deleted: false })
  })
  it('publicerade inlägg går inte att ta bort genom kön, och en redan hanterad rad ger inget ok', async () => {
    s.vem = CHEF
    expect((await ko({ id: TOM_TRAD, type: 'thread', action: 'delete' })).status).toBe(404)
    expect(enTrad(TOM_TRAD)).toBeTruthy()
    expect((await ko({ id: KOAD, type: 'thread', action: 'approve' })).status).toBe(200)
    expect((await ko({ id: KOAD, type: 'thread', action: 'approve' })).status).toBe(404)
    expect((await ko({ id: KOAD, type: 'annat', action: 'approve' })).status).toBe(400)
  })
  it('databasfel ger aldrig ok', async () => {
    s.vem = CHEF
    s.db.fel['forum_threads.update'] = 1
    expect((await ko({ id: KOAD, type: 'thread', action: 'approve' })).status).toBe(503)
    expect(enTrad(KOAD)?.in_spam_queue).toBe(true)
  })
})

describe('småsaker', () => {
  it('hittar bara egna bilder', () => {
    const text = `[img:${bild(A, '1-a.jpg')}] ${JSON.stringify([bild(B, '2.png')])} https://x/forum-images/${A}/../${B}/3.png`
    expect([...egnaBilder(text, A).keys()]).toEqual(['1-a.jpg'])
    expect(egnaBilder(text, null).size).toBe(0)
  })
  it('besökaren ser en vanlig rubrik på en tömd tråd', () => {
    expect(tradrubrik({ title: BORTTAGEN_TEXT, category_id: 'loppis' })).toBe('Borttagen annons')
    expect(tradrubrik({ title: BORTTAGEN_TEXT, category_id: 'segling' })).toBe('Borttagen tråd')
    expect([tradrubrik({ title: 'Hej hopp' }), arTomd({ title: 'Hej hopp' })]).toEqual(['Hej hopp', false])
    // Databasen kräver 5 till 200 tecken i rubriken och minst 10 i texten.
    expect(BORTTAGEN_TEXT.length).toBeGreaterThanOrEqual(10)
  })
})
