// Vad som granskas innan det syns i forumet, anmälan av trådar och svar, och borttagning för admin
// (Toms beslut 2026-12-24). Testerna kör de riktiga rutterna. Inget mejl skickas: det fångas upp här.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const s = vi.hoisted(() => ({
  db: null as unknown as ReturnType<typeof import('./forumTestdb').skapaForumdb>,
  vem: null as string | null,
  mejl: [] as { subject: string; html: string }[],
  efter: [] as Promise<unknown>[],
}))
vi.mock('next/cache', () => ({ revalidatePath: () => {} }))
vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => [] }) }))
vi.mock('next/server', async orig => ({
  ...(await orig<typeof import('next/server')>()),
  after: (f: () => Promise<unknown>) => { s.efter.push(f()) },
}))
vi.mock('@vercel/functions', () => ({ dangerouslyDeleteBySrcImage: async () => {} }))
vi.mock('@sentry/nextjs', () => ({ captureException: () => {} }))
vi.mock('@supabase/ssr', () => ({ createServerClient: () => s.db.klient(s.vem) }))
vi.mock('@/lib/logger', () => ({ logger: { error: () => {}, info: () => {}, warn: () => {}, debug: () => {} } }))
vi.mock('@/lib/supabase-server', () => ({
  createServerSupabaseClient: async () => s.db.klient(s.vem), createPublicSupabaseClient: () => s.db.klient(null),
}))
vi.mock('@/lib/supabase-admin', () => ({ getAdminClient: () => s.db.klient('tjanst') }))
vi.mock('@/lib/rateLimit', () => ({ checkRateLimit: async () => true }))
vi.mock('@/lib/indexnow', () => ({ pingaIndexNow: async () => 0 }))
vi.mock('@/lib/push-server', () => ({ sendPushToUsers: async () => {} }))
vi.mock('@/lib/email', () => ({ sendAdminEmail: async (m: { subject: string; html: string }) => { s.mejl.push(m); return { ok: true } } }))

import { skapaForumdb } from './forumTestdb'
import { lankarOchBilder } from './forumRegel'
import { hamtaAnmaltIForumet } from './anmaltIForumet'
import { BORTTAGEN_TEXT } from './forumBorttagen'
import { POST as nyTrad } from '@/app/api/forum/threads/route'
import { POST as nyttSvar } from '@/app/api/forum/posts/route'
import { PATCH as andraTrad } from '@/app/api/forum/threads/[id]/route'
import { PATCH as andraSvar } from '@/app/api/forum/posts/[id]/route'
import { PATCH as andraAnnons } from '@/app/api/forum/threads/[id]/listing/route'
import { PATCH as andraBilder } from '@/app/api/forum/threads/[id]/listing-images/route'
import { PATCH as granska } from '@/app/api/admin/forum/route'
import { POST as anmal } from '@/app/api/report/route'
import { POST as anmalAnnons } from '@/app/api/forum/threads/[id]/report/route'

const id = (n: number, vad = 'a') => `${vad.repeat(8)}-0000-4000-8000-${String(n).padStart(12, '0')}`
const NY = '22222222-2222-4222-8222-222222222222', VAN = '33333333-3333-4333-8333-333333333333'
const TYST = '44444444-4444-4444-8444-444444444444', CHEF = '55555555-5555-4555-8555-555555555555'
const TRAD = id(1), NYS_TRAD = id(2), NYS_ANNONS = id(3), VANS_SVAR = id(1, 'b'), NYS_SVAR = id(4, 'b'), KOAT = id(5, 'b')
const BILD = 'https://x.supabase.co/storage/v1/object/public/forum-images/a.jpg'
const sedan = (dagar: number) => new Date(Date.now() - dagar * 86_400_000 - 1000).toISOString()

/** VAN har tre svar från i går. TYST har tre från förra året. NY har bara färska inlägg. */
beforeEach(() => {
  const trad = (n: number, over: Record<string, unknown> = {}) => ({
    id: id(n), user_id: VAN, category_id: 'segling', title: 'Var ankrar ni?', body: 'En text i tråden', listing_data: null, island_slug: null,
    in_spam_queue: false, is_locked: false, is_solved: false, best_post_id: null, reply_count: 0, created_at: sedan(400), ...over,
  })
  const svar = (n: number, user_id: string, dagar: number, over: Record<string, unknown> = {}) => ({
    id: id(n, 'b'), thread_id: TRAD, user_id, body: 'Ett svar', is_deleted: false, in_spam_queue: false, created_at: sedan(dagar), ...over,
  })
  Object.assign(s, { vem: NY, mejl: [], efter: [] })
  s.db = skapaForumdb({
    users: [[NY, 'nykomling'], [VAN, 'van'], [TYST, 'tyst'], [CHEF, 'chef']].map(([i, username]) => ({ id: i, username })),
    forum_threads: [
      trad(1, { user_id: CHEF }), trad(2, { user_id: NY, created_at: sedan(0), body: 'Läs mer på https://godkand.se/sida' }),
      trad(3, { user_id: NY, created_at: sedan(0), category_id: 'loppis', listing_data: { price: 100, status: 'aktiv', images: [BILD], specs: [] } }),
    ],
    forum_posts: [
      svar(1, VAN, 1), svar(2, VAN, 1), svar(3, VAN, 1), svar(4, NY, 0), svar(5, NY, 0, { body: 'Köat svar', in_spam_queue: true }),
      svar(6, TYST, 400), svar(7, TYST, 380), svar(8, TYST, 370),
    ],
    forum_subscriptions: [], notifications: [], reports: [],
  }, [CHEF], { baraServernSkriver: true })
})

const anrop = (metod: string, kropp: unknown) => new NextRequest('https://svalla.se/api/x', { method: metod, body: JSON.stringify(kropp) })
const med = (i: string) => ({ params: Promise.resolve({ id: i }) })
const rad = (tabell: string, i: string) => s.db.rader(tabell).find(r => r.id === i)
const klart = async () => { await Promise.all(s.efter) }
const svara = async (vem: string, body: string) => { s.vem = vem; return (await (await nyttSvar(anrop('POST', { threadId: TRAD, body }))).json()).in_spam_queue }
const starta = async (vem: string, title: string, body: string, mer = {}) => {
  s.vem = vem; return (await (await nyTrad(anrop('POST', { categoryId: 'segling', title, body, ...mer }))).json()).in_spam_queue
}
const annons = { categoryId: 'loppis', listingData: { price: 100, images: [BILD] } }

describe('vad som granskas', () => {
  it('vanliga inlägg syns direkt, också från den som är ny', async () => {
    expect(await svara(NY, 'Vi låg i Kyrkviken i natt. Lugnt i sydlig vind.')).toBe(false)
    expect(await starta(NY, 'Bra naturhamn?', 'Vi är nya och undrar var man ligger bäst.')).toBe(false)
  })
  it('länk eller bild från den som är ny granskas, i text och rubrik', async () => {
    for (const t of ['Se https://spam.com', 'Se spam.com', 'www.spam.example', `[img:${BILD}]`, 'spam\u200B.com', 'Köp på Spam.Com!']) expect([t, await svara(NY, t)]).toEqual([t, true])
    expect(await starta(NY, 'Kolla spam.se nu', 'En helt vanlig text om segling')).toBe(true)
  })
  it('den som har tre inlägg sedan minst ett dygn får länka direkt, även efter en lång tystnad', async () => {
    expect(await svara(VAN, 'Se https://smhi.se')).toBe(false)
    expect(await svara(TYST, 'Se https://smhi.se')).toBe(false)
  })
  it('tre snabba inlägg räcker inte för att få länka', async () => {
    for (const t of ['Hej', 'Hej igen', 'Hej hej']) expect(await svara(NY, t)).toBe(false)
    expect(await svara(NY, 'Se https://spam.com')).toBe(true)
  })
  it('borttagna och köade inlägg räknas inte', async () => {
    for (const r of [1, 2]) await s.db.klient('tjanst').from('forum_posts').update({ is_deleted: true }).eq('id', id(r, 'b'))
    expect(await svara(VAN, 'Se https://smhi.se')).toBe(true)
  })
  it('hatord och uppmaningar till våld granskas för alla', async () => {
    for (const vem of [NY, VAN, TYST]) expect(await svara(vem, 'Du borde döda dig')).toBe(true)
  })
  it('går det inte att räkna granskas länken, men vanlig text syns', async () => {
    s.db.fel['forum_posts.select'] = 1
    expect(await svara(VAN, 'Se https://smhi.se')).toBe(true)
    s.db.fel['forum_posts.select'] = 1
    expect(await svara(NY, 'Vanlig text')).toBe(false)
  })
  it('loppisannons: den nyas granskas (den har alltid bild), den vanes syns direkt', async () => {
    expect(await starta(NY, 'Säljer ankare', 'Gott skick', annons)).toBe(true)
    expect(await starta(VAN, 'Säljer ankare', 'Gott skick och bra pris', annons)).toBe(false)
    expect(await starta(VAN, 'Säljer ankare', 'Gott skick och bra pris', { ...annons, listingData: { ...annons.listingData, location: 'Du borde döda dig' } })).toBe(true)
  })
  it('vanlig svenska är ingen länk', () => {
    for (const t of ['Fin hamn.Se upp för grundet.', 'kl. 10.30, ca 2.5 m djupt', 't.ex. bl.a. m.m. s.k. o.s.v.', 'Utö.Nu seglar vi', 'och/eller', '5 km/h', 'Hej @nykomling', '[trip:aaaaaaaa-0000-4000-8000-000000000001]']) {
      expect([t, [...lankarOchBilder({ texter: [t] })]]).toEqual([t, []])
    }
  })
})

describe('ändringar', () => {
  it('den nya kan rätta sin text men inte lägga till en länk eller bild', async () => {
    expect((await andraSvar(anrop('PATCH', { body: 'Rättat svar' }), med(NYS_SVAR))).status).toBe(200)
    for (const body of ['Se spam.com', `[img:${BILD}]`]) {
      const r = await andraSvar(anrop('PATCH', { body }), med(NYS_SVAR))
      expect([r.status, (await r.json()).error.includes('inte sparad')]).toEqual([400, true])
    }
    expect(rad('forum_posts', NYS_SVAR)?.body).toBe('Rättat svar')
  })
  it('en länk som redan är godkänd får stå kvar när texten rättas, men inte bytas ut', async () => {
    const med_ = (body: string) => andraTrad(anrop('PATCH', { title: 'Ny rubrik', body }), med(NYS_TRAD))
    expect((await med_('Mer finns på https://godkand.se/sida.')).status).toBe(200)
    expect((await med_('Mer finns på https://spam.com/sida')).status).toBe(400)
  })
  it('den vane får lägga till en länk', async () => {
    s.vem = VAN
    expect((await andraSvar(anrop('PATCH', { body: 'Se https://smhi.se' }), med(VANS_SVAR))).status).toBe(200)
  })
  it('annonsen: priset får ändras och bilder tas bort, men ny bild eller länk stoppas för den nya', async () => {
    const andra = (listingData: unknown) => andraAnnons(anrop('PATCH', { title: 'Säljer ankare', body: 'Ett ankare i gott skick', listingData }), med(NYS_ANNONS))
    expect((await andra({ price: 50 })).status).toBe(200)
    expect((await andra({ price: 50, external_link: 'https://spam.com' })).status).toBe(400)
    expect((await andra({ price: 50, specs: [{ label: 'Mer', value: 'spam.com' }] })).status).toBe(400)
    expect((await andraBilder(anrop('PATCH', { images: [BILD, 'https://x.supabase.co/ny.jpg'] }), med(NYS_ANNONS))).status).toBe(400)
    expect((await andraBilder(anrop('PATCH', { images: [] }), med(NYS_ANNONS))).status).toBe(200)
  })
})

describe('admin tar bort publicerade inlägg', () => {
  const bort = (i: string, type: string, action = 'remove') => granska(anrop('PATCH', { id: i, type, action }))
  it('bara admin, och bara den rad som pekas ut', async () => {
    const fore = JSON.stringify([s.db.rader('forum_threads'), s.db.rader('forum_posts')])
    for (const vem of [NY, VAN, null]) { s.vem = vem; expect((await bort(VANS_SVAR, 'post')).status).toBe(vem ? 403 : 401) }
    expect(JSON.stringify([s.db.rader('forum_threads'), s.db.rader('forum_posts')])).toBe(fore)
    s.vem = CHEF
    expect((await bort(VANS_SVAR, 'post')).status).toBe(200)
    expect(s.db.rader('forum_posts').filter(r => r.is_deleted).map(r => [r.id, r.body])).toEqual([[VANS_SVAR, BORTTAGEN_TEXT]])
    expect(rad('forum_threads', TRAD)?.reply_count).toBe(6)
    expect((await bort(VANS_SVAR, 'post')).status).toBe(404)
  })
  it('en tråd utan svar raderas, och en med andras svar töms', async () => {
    s.vem = CHEF
    expect((await bort(NYS_TRAD, 'thread')).status).toBe(200)
    expect(rad('forum_threads', NYS_TRAD)).toBe(undefined)
    await s.db.klient('tjanst').from('forum_threads').update({ user_id: NY }).eq('id', TRAD)
    expect((await bort(TRAD, 'thread')).status).toBe(200)
    expect(rad('forum_threads', TRAD)).toMatchObject({ title: BORTTAGEN_TEXT, user_id: null })
    expect(rad('forum_posts', VANS_SVAR)?.body).toBe('Ett svar')
    expect((await bort(TRAD, 'thread')).status).toBe(404)
  })
  it('köade inlägg tas inte bort den vägen, och publicerade inte via kön', async () => {
    s.vem = CHEF
    expect((await bort(KOAT, 'post')).status).toBe(404)
    expect((await bort(VANS_SVAR, 'post', 'delete')).status).toBe(404)
    expect((await bort(VANS_SVAR, 'post', 'approve')).status).toBe(404)
    expect(s.db.rader('forum_posts').some(r => r.is_deleted)).toBe(false)
  })
})

describe('anmäla i forumet', () => {
  const skicka = async (vem: string | null, targetType: string, targetId: string, note?: string) => {
    s.vem = vem
    const r = await anmal(anrop('POST', { targetType, targetId, reason: 'spam', note }))
    return [r.status, await r.json()] as const
  }
  const visa = () => hamtaAnmaltIForumet(s.db.klient('tjanst') as never, s.db.rader('reports') as never)

  it('ett svar: anmälan pekar ut exakt det svaret och admin får ett mejl', async () => {
    expect((await skicka(NY, 'forum_post', VANS_SVAR, 'Ser ut som reklam'))[0]).toBe(200)
    await klart()
    const [a] = s.db.rader('reports')
    expect(a).toMatchObject({ target_type: 'forum_thread', target_id: TRAD, reporter_id: NY, note: `[svar:${VANS_SVAR}] Ser ut som reklam` })
    expect([s.mejl.length, s.mejl[0]?.html.includes('Forumsvar'), s.mejl[0]?.html.includes('Ser ut som reklam')]).toEqual([1, true, true])
    expect((await visa()).get(a!.id as string)).toEqual({
      text: 'Ser ut som reklam', etikett: 'Forumsvar', inlagg: [{ id: VANS_SVAR, vad: 'Svar', namn: 'van', utdrag: 'Ett svar', href: `/forum/segling/${TRAD}#post-${VANS_SVAR}` }],
    })
  })
  it('mejlet och kortet i moderationen säger samma sak: tråd, svar eller annons', async () => {
    const typ = (n: number) => s.mejl[n]?.html.match(/Typ:<\/td><td><strong>(.*?)<\/strong>/)?.[1]
    await skicka(NY, 'forum_post', VANS_SVAR)
    await klart()
    expect([typ(0), [...(await visa()).values()][0]?.etikett]).toEqual(['Forumsvar', 'Forumsvar'])
    await skicka(VAN, 'forum_thread', TRAD)
    await klart()
    expect([typ(1), [...(await visa()).values()][1]?.etikett]).toEqual(['Forumtråd', 'Forumtråd'])
    await skicka(NY, 'forum_thread', TRAD)
    expect([...(await visa()).values()][0]?.etikett).toBe('Forumtråd och forumsvar')
  })
  it('flera svar i samma tråd, och tråden själv, ryms i samma anmälan', async () => {
    await skicka(NY, 'forum_thread', TRAD, 'Tråden först')
    await skicka(NY, 'forum_post', VANS_SVAR, 'Och svaret')
    expect((await skicka(NY, 'forum_post', id(6, 'b')))[0]).toBe(200)
    expect((await skicka(NY, 'forum_post', VANS_SVAR))[1]).toMatchObject({ already: true })
    expect((await skicka(NY, 'forum_thread', TRAD))[1]).toMatchObject({ already: true })
    await klart()
    expect([s.db.rader('reports').length, s.mejl.length]).toEqual([1, 3])
    const v = [...(await visa()).values()][0]!
    expect(v.inlagg.map(i => [i.vad, i.id])).toEqual([['Tråd', TRAD], ['Svar', VANS_SVAR], ['Svar', id(6, 'b')]])
    expect(v.text).toContain('Tråden först')
    expect(v.text).toContain('Och svaret')
    expect(v.text.includes('[')).toBe(false)
  })
  it('eget, köat, borttaget och påhittat går inte att anmäla, och utloggad stoppas', async () => {
    expect((await skicka(VAN, 'forum_post', VANS_SVAR))[0]).toBe(400)
    expect((await skicka(CHEF, 'forum_thread', TRAD))[0]).toBe(400)
    expect((await skicka(VAN, 'forum_post', KOAT))[0]).toBe(404)
    expect((await skicka(VAN, 'forum_post', id(99, 'b')))[0]).toBe(404)
    expect((await skicka(null, 'forum_post', VANS_SVAR))[0]).toBe(401)
    expect([s.db.rader('reports'), s.mejl]).toEqual([[], []])
  })
  it('ett svar som inte hör till tråden visas inte, och ett borttaget visas som borttaget', async () => {
    await skicka(NY, 'forum_thread', TRAD, `[svar:${KOAT}] påhittat`)
    expect(s.db.rader('reports')[0]?.note).toBe('påhittat')
    await s.db.klient('tjanst').from('forum_posts').update({ is_deleted: true, body: BORTTAGEN_TEXT }).eq('id', VANS_SVAR)
    const ut = await hamtaAnmaltIForumet(s.db.klient('tjanst') as never, [{ id: 'x', target_id: NYS_TRAD, note: `[svar:${VANS_SVAR}]` }, { id: 'y', target_id: TRAD, note: `[svar:${VANS_SVAR}]` }])
    expect([ut.get('x')?.inlagg, ut.get('y')?.inlagg.map(i => [i.utdrag, i.href])]).toEqual([[], [['Redan borttaget', null]]])
  })
  it('loppisannonser: anmälan sparas och ger nu samma mejl', async () => {
    s.vem = VAN
    expect((await anmalAnnons(anrop('POST', { reason: 'spam', note: 'Bluff' }), med(NYS_ANNONS))).status).toBe(200)
    expect(await (await anmalAnnons(anrop('POST', { reason: 'spam' }), med(NYS_ANNONS))).json()).toMatchObject({ alreadyReported: true })
    await klart()
    expect([s.db.rader('reports').length, s.mejl.length]).toEqual([1, 1])
    expect([s.mejl[0]?.html.includes('Loppisannons'), [...(await visa()).values()][0]?.etikett]).toEqual([true, 'Loppisannons'])
  })
})
