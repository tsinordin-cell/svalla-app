// Kontoraderingen går sönder tyst om en tabell eller ett steg faller bort:
// användaren får "ok" men data ligger kvar (granskningen 2026-11-27, kort 1432b8e0).
// Testet låser vad rutten tar bort, att inget rörs utan bekräftelse och att
// auth-användaren raderas sist.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

type Anrop = { tabell: string; metod: string; rad?: unknown; filter: unknown[] }

const s = vi.hoisted(() => ({
  anrop: [] as Anrop[],
  logg: [] as string[],
  user: null as null | { id: string; email: string; identities: { provider: string }[] },
  farsk: false,
  losenordFel: false,
  tillaten: true,
  prenumeration: null as null | { stripe_subscription_id: string; stripe_customer_id: string; status: string },
  stripeFel: false,
  authFel: false,
  meddelanden: [] as { conversation_id: string; attachment_url: string }[],
  samtal: [] as { conversation_id: string }[],
  turer: [] as { id: string }[],
  filer: {} as Record<string, { name: string }[]>,
  lagringFel: '',
  annonser: [] as { id: string }[],
  andrasSvar: {} as Record<string, number>,
  svarFel: false,
  maskFel: false,
  tabellFel: {} as Record<string, string>,
  felrader: [] as string[],
}))

vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => [] }) }))
vi.mock('@/lib/logger', () => ({
  logger: {
    error: (_omrade: string, handelse: string) => { s.felrader.push(handelse) },
    info: (_omrade: string, _handelse: string, extra?: { userId?: string }) => {
      s.logg.push(`info:${extra?.userId ?? ''}`)
    },
    warn: () => {},
    debug: () => {},
  },
}))
vi.mock('@/lib/rateLimit', () => ({ checkRateLimit: async () => s.tillaten }))
vi.mock('@/lib/kontoBekraftelse', async (orig) => ({
  ...(await orig<typeof import('@/lib/kontoBekraftelse')>()),
  farskInloggning: () => s.farsk,
}))
vi.mock('@/lib/kontoRadering', async (orig) => {
  const riktig = await orig<typeof import('@/lib/kontoRadering')>()
  return {
    ...riktig,
    stadaPersonuppgifter: async (_db: unknown, id: string, epost: string | null) => { s.logg.push(`stada:${id}:${epost}`) },
    rapporteraRaderingsfel: (steg: string) => { s.logg.push(`rapport:${steg}`) },
  }
})
vi.mock('@/lib/dmBilderRensning', () => ({
  taBortDmBilder: async (_db: unknown, sokvagar: string[]) => { s.logg.push(`dmbilder:${sokvagar.join(',')}`); return sokvagar.length },
  rensaBilderForRaderadeSamtal: async (_db: unknown, ids: string[]) => { s.logg.push(`samtal:${ids.join(',')}`); return 0 },
}))
vi.mock('stripe', () => ({
  default: class {
    subscriptions = {
      cancel: async (id: string) => {
        s.logg.push(`stripe-cancel:${id}`)
        if (s.stripeFel) throw new Error('stripe nere')
      },
    }
  },
}))
vi.mock('@/lib/supabase-server', () => ({
  createServerSupabaseClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: s.user }, error: s.user ? null : { message: 'ingen session' } }),
      getSession: async () => ({ data: { session: { access_token: 'x' } } }),
      signInWithPassword: async () => ({ error: s.losenordFel ? { message: 'fel' } : null }),
    },
  }),
}))

function svar(steg: Anrop) {
  if (steg.metod === 'update' && steg.tabell === 'forum_threads' && s.maskFel) return { data: null, error: { message: 'nere' } }
  if (steg.metod === 'delete' && s.tabellFel[steg.tabell]) return { data: null, error: { message: s.tabellFel[steg.tabell] } }
  if (steg.metod !== 'select') return { data: null, error: null }
  if (steg.tabell === 'forum_threads') return { data: s.annonser, error: null }
  if (steg.tabell === 'forum_posts') {
    if (s.svarFel) return { count: null, error: { message: 'nere' } }
    const trad = (steg.filter as unknown[][]).find(f => f[1] === 'thread_id')?.[2] as string
    return { count: s.andrasSvar[trad] ?? 0, error: null }
  }
  if (steg.tabell === 'subscriptions') return { data: s.prenumeration, error: null }
  if (steg.tabell === 'messages') return { data: s.meddelanden, error: null }
  if (steg.tabell === 'conversation_participants') return { data: s.samtal, error: null }
  if (steg.tabell === 'trips') return { data: s.turer, error: null }
  return { data: [], error: null }
}

interface Byggare {
  select: () => Byggare
  delete: () => Byggare
  update: (rad: unknown) => Byggare
  insert: (rad: unknown) => Byggare
  eq: (k: string, v: unknown) => Byggare
  or: (q: string) => Byggare
  in: (k: string, v: unknown) => Byggare
  range: () => Byggare
  not: (k: string, op: string, v: unknown) => Byggare
  order: () => Byggare
  maybeSingle: () => Byggare
  then: (ok: (v: unknown) => unknown, fel?: (e: unknown) => unknown) => Promise<unknown>
}

function byggare(tabell: string): Byggare {
  const steg: Anrop = { tabell, metod: '', filter: [] }
  const b: Byggare = {
    select: () => { if (!steg.metod) steg.metod = 'select'; return b },
    delete: () => { steg.metod = 'delete'; return b },
    update: (rad: unknown) => { steg.metod = 'update'; steg.rad = rad; return b },
    insert: (rad: unknown) => { steg.metod = 'insert'; steg.rad = rad; return b },
    eq: (k: string, v: unknown) => { steg.filter.push(['eq', k, v]); return b },
    or: (q: string) => { steg.filter.push(['or', q]); return b },
    in: (k: string, v: unknown) => { steg.filter.push(['in', k, v]); return b },
    range: () => b,
    not: (k: string, op: string, v: unknown) => { steg.filter.push(['not', k, op, v]); return b },
    order: () => b,
    maybeSingle: () => b,
    then: (ok: (v: unknown) => unknown, fel?: (e: unknown) => unknown) => {
      s.anrop.push(steg)
      s.logg.push(`${steg.metod}:${tabell}`)
      return Promise.resolve(svar(steg)).then(ok, fel)
    },
  }
  return b
}

vi.mock('@/lib/supabase-admin', () => ({
  getAdminClient: () => ({
    from: (tabell: string) => byggare(tabell),
    storage: {
      from: (hink: string) => ({
        list: async (mapp: string) => ({ data: s.filer[`${hink}/${mapp}`] ?? [], error: null }),
        remove: async (sokvagar: string[]) => {
          if (s.lagringFel === hink) return { error: { message: 'lagringen nere' } }
          s.logg.push(`remove:${hink}:${sokvagar.join(',')}`)
          for (const nyckel of Object.keys(s.filer)) {
            const mapp = nyckel.slice(nyckel.indexOf('/') + 1)
            if (nyckel.startsWith(`${hink}/`)) s.filer[nyckel] = s.filer[nyckel]!.filter(f => !sokvagar.includes(mapp ? `${mapp}/${f.name}` : f.name))
          }
          return { error: null }
        },
      }),
    },
    auth: { admin: { deleteUser: async (id: string) => { s.logg.push(`deleteUser:${id}`); return { error: s.authFel ? { message: 'auth nere' } : null } } } },
  }),
}))

import { POST } from './route'

const ID = '11111111-1111-4111-8111-111111111111'
const ANNAN = '22222222-2222-4222-8222-222222222222'
// Sökvägar i dm-bilder är tre uuid:n: samtal/avsändare/fil (lib/dmBilder.ts).
const K1 = '33333333-3333-4333-8333-333333333333'
const K2 = '44444444-4444-4444-8444-444444444444'
const FIL = '55555555-5555-4555-8555-555555555555'

const post = (body: unknown) => POST(new NextRequest('https://svalla.se/api/account/delete', {
  method: 'POST',
  body: typeof body === 'string' ? body : JSON.stringify(body),
}))

// Tabellerna rutten tömmer med user_id. Tas en bort ur rutten ska testet larma.
const TABELLER = [
  'forum_post_likes', 'forum_subscriptions', 'trip_likes', 'trip_comments', 'bookmarks',
  'visited_islands', 'push_subscriptions', 'message_reactions',
  'messages', 'conversation_participants', 'planned_routes', 'notifications', 'loppis_saves',
  'stories', 'story_views', 'check_ins', 'likes', 'comments', 'achievement_events',
  'trip_highlights', 'place_reviews', 'invites',
  'reposts', 'tag_follows', 'club_members', 'event_attendees', 'follow_prefs', 'user_presence',
  'route_metrics', 'route_reports', 'place_saves', 'saved_islands', 'reviews', 'passerade_oar',
  'julkalender_paminnelser', 'trips', 'subscriptions',
]

const raderingar = () => s.anrop.filter(a => a.metod === 'delete')
const raderadMed = (tabell: string, filter: unknown) =>
  raderingar().some(a => a.tabell === tabell && JSON.stringify(a.filter) === JSON.stringify([filter]))

beforeEach(() => {
  vi.unstubAllGlobals()
  s.anrop.length = 0
  s.logg.length = 0
  s.user = { id: ID, email: 'test@example.com', identities: [{ provider: 'google' }] }
  s.farsk = true
  s.losenordFel = false
  s.tillaten = true
  s.prenumeration = null
  s.stripeFel = false
  s.authFel = false
  s.meddelanden = []
  s.samtal = []
  s.turer = []
  s.filer = {}
  s.lagringFel = ''
  s.annonser = []
  s.andrasSvar = {}
  s.svarFel = false
  s.maskFel = false
  s.tabellFel = {}
  s.felrader.length = 0
  vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_x')
  vi.stubEnv('RESEND_API_KEY', '')
})

describe('/api/account/delete: inget raderas utan bekräftelse', () => {
  it('kräver inloggning', async () => {
    s.user = null
    expect((await post({ confirm: 'RADERA' })).status).toBe(401)
    expect(s.logg).toHaveLength(0)
  })

  it('stoppas av gränsen för antal försök', async () => {
    s.tillaten = false
    expect((await post({ confirm: 'RADERA' })).status).toBe(429)
    expect(s.logg).toHaveLength(0)
  })

  it('kräver texten RADERA', async () => {
    expect((await post({ confirm: 'radera' })).status).toBe(400)
    expect((await post('inte json')).status).toBe(400)
    expect(s.logg).toHaveLength(0)
  })

  it('konto med lösenord och gammal inloggning: fel lösenord stoppar', async () => {
    s.user = { id: ID, email: 'test@example.com', identities: [{ provider: 'email' }] }
    s.farsk = false
    s.losenordFel = true
    expect((await post({ confirm: 'RADERA', password: 'fellosen' })).status).toBe(401)
    expect(s.logg).toHaveLength(0)
  })

  it('gammal inloggning utan lösenord: ber om ny inloggning', async () => {
    s.farsk = false
    const res = await post({ confirm: 'RADERA' })
    expect(res.status).toBe(401)
    expect((await res.json()).kravNyInloggning).toBe(true)
    expect(s.logg).toHaveLength(0)
  })
})

describe('/api/account/delete: allt tas bort', () => {
  it('tömmer varje tabell, rensar följ och block åt båda håll och raderar users-raden', async () => {
    const res = await post({ confirm: 'RADERA' })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })

    for (const t of TABELLER) expect(raderadMed(t, ['eq', 'user_id', ID]), t).toBe(true)
    expect(raderadMed('follows', ['or', `follower_id.eq.${ID},following_id.eq.${ID}`])).toBe(true)
    expect(raderadMed('user_blocks', ['or', `blocker_id.eq.${ID},blocked_id.eq.${ID}`])).toBe(true)
    expect(raderadMed('users', ['eq', 'id', ID])).toBe(true)
    expect(s.logg).toContain(`stada:${ID}:test@example.com`)
    const info = s.logg.filter(r => r.startsWith('info:'))
    expect(info).toEqual([`info:${ID}`])
    expect(info.join(' ')).not.toContain('@')
  })

  it('tabeller som inte finns ger inga felrader, men riktiga fel syns', async () => {
    const saknas = (t: string) => `Could not find the table 'public.${t}' in the schema cache`
    const INTE_BYGGDA = ['trip_likes', 'trip_comments', 'stories', 'story_views', 'check_ins', 'place_reviews', 'invites', 'reposts', 'club_members', 'event_attendees', 'follow_prefs']
    s.tabellFel = Object.fromEntries(INTE_BYGGDA.map(t => [t, saknas(t)]))
    expect((await post({ confirm: 'RADERA' })).status).toBe(200)
    expect(s.felrader).toEqual([])
    // Ett annat fel på en sådan tabell, och en riktig tabell som inte hittas, ska larma.
    s.tabellFel = { check_ins: 'permission denied', likes: saknas('likes'), comments: 'relation "comments" does not exist' }
    await post({ confirm: 'RADERA' })
    expect(s.felrader.sort()).toEqual(['clear check_ins failed', 'clear comments failed', 'clear likes failed'])
  })

  it('Loppis: obesvarade annonser tas bort, besvarade töms på uppgifter', async () => {
    s.annonser = [{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }]
    s.andrasSvar = { a2: 1 }
    expect((await post({ confirm: 'RADERA' })).status).toBe(200)
    const bort = raderingar().filter(a => a.tabell === 'forum_threads')
    expect(bort.map(a => a.filter)).toEqual([[['eq', 'user_id', ID], ['in', 'id', ['a1', 'a3']]]])
    const mask = s.anrop.find(a => a.metod === 'update' && a.tabell === 'forum_threads')
    expect(mask?.rad).toEqual({ body: '[Borttaget av användare]', title: '[Borttaget av användare]', listing_data: null, island_slug: null, is_locked: true })
    const fraga = s.anrop.find(a => a.metod === 'select' && a.tabell === 'forum_posts')
    expect(fraga?.filter).toContainEqual(['or', `user_id.is.null,user_id.neq.${ID}`])
  })

  it('Loppis: går svaren inte att läsa raderas ingen tråd, men uppgifterna nollas', async () => {
    s.annonser = [{ id: 'a1' }]
    s.svarFel = true
    expect((await post({ confirm: 'RADERA' })).status).toBe(200)
    expect(raderingar().filter(a => a.tabell === 'forum_threads')).toHaveLength(0)
    expect(s.logg).toContain('rapport:loppisannonser')
    expect(s.anrop.find(a => a.metod === 'update' && a.tabell === 'forum_threads')?.rad).toMatchObject({ listing_data: null })
  })

  it('går trådarna inte att tömma stannar raderingen och kontot finns kvar', async () => {
    s.maskFel = true
    expect((await post({ confirm: 'RADERA' })).status).toBe(503)
    expect(s.logg.some(r => r.startsWith('deleteUser'))).toBe(false)
    expect(raderingar().filter(a => a.tabell === 'users' || a.tabell === 'trips')).toHaveLength(0)
    s.maskFel = false
    expect((await post({ confirm: 'RADERA' })).status).toBe(200)
  })

  it('maskerar forumtexterna i stället för att radera trådarna', async () => {
    await post({ confirm: 'RADERA' })
    const maskning = s.anrop.filter(a => a.metod === 'update' && a.tabell.startsWith('forum_'))
    expect(maskning.map(a => a.tabell).sort()).toEqual(['forum_posts', 'forum_threads'])
    for (const a of maskning) {
      expect(a.filter).toEqual([['eq', 'user_id', ID]])
      expect(a.rad).toMatchObject({ body: '[Borttaget av användare]' })
    }
  })

  it('raderar auth-användaren efter all data och loggar bara en hash', async () => {
    await post({ confirm: 'RADERA' })
    const sista = Math.max(...s.logg.map((r, i) => (r.startsWith('delete:') ? i : -1)))
    const auth = s.logg.indexOf(`deleteUser:${ID}`)
    expect(auth).toBeGreaterThan(sista)
    expect(s.logg.filter(r => r.startsWith('deleteUser:'))).toHaveLength(1)

    const logg = s.anrop.find(a => a.tabell === 'account_deletions' && a.metod === 'insert')
    expect(logg).toBeDefined()
    expect(JSON.stringify(logg!.rad)).not.toContain(ID)
    expect((logg!.rad as { user_id_hash: string }).user_id_hash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('tar bort gps och stopp för turerna innan turen själv', async () => {
    const tur = '66666666-6666-4666-8666-666666666666'
    s.turer = [{ id: tur }]
    await post({ confirm: 'RADERA' })
    expect(raderadMed('gps_points', ['eq', 'trip_id', tur])).toBe(true)
    expect(raderadMed('stops', ['eq', 'trip_id', tur])).toBe(true)
    const gps = s.logg.indexOf('delete:gps_points')
    const turen = s.logg.indexOf('delete:trips')
    expect(gps).toBeGreaterThan(-1)
    expect(turen).toBeGreaterThan(gps)
  })

  it('mejlet lovar bara det som blir kvar, och har inget tankstreck', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test')
    const hamta = vi.fn(async (_url: string, _init?: RequestInit) => new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', hamta)
    const res = await post({ confirm: 'RADERA' })
    expect(res.status).toBe(200)
    expect(hamta).toHaveBeenCalledTimes(1)
    const anrop = hamta.mock.calls[0]
    if (!anrop) throw new Error('saknar mejlanrop')
    const init = anrop[1]
    if (!init) throw new Error('saknar mejlanrop')
    const brev = JSON.parse(String(init.body)) as { subject: string; text: string; to: string }
    expect(brev.to).toBe('test@example.com')
    expect(brev.subject).toBe('Ditt Svallakonto har raderats')
    expect(brev.text).not.toMatch(/[\u2012\u2013\u2014\u2015]/)
    expect(brev.text).toContain('[Borttaget av användare]')
    expect(brev.text).toContain('Stripe')
    expect(brev.text).toContain('PostHog')
    expect(brev.text).not.toMatch(/personliga data har tagits bort/i)
    expect(brev.text.trim().endsWith('Svalla')).toBe(true)
  })

  it('tar bort avatar, turbilder och bara användarens egna bilder i meddelanden', async () => {
    s.filer['images/avatars'] = [{ name: `${ID}.jpg` }]
    s.filer['trips/'] = [{ name: `${ID}-1.jpg` }]
    s.meddelanden = [
      { conversation_id: K1, attachment_url: `${K1}/${ID}/${FIL}.jpg` },
      { conversation_id: K1, attachment_url: `${K1}/${ANNAN}/${FIL}.jpg` },
      { conversation_id: K1, attachment_url: `${K2}/${ID}/${FIL}.jpg` },
    ]
    s.samtal = [{ conversation_id: K1 }]

    await post({ confirm: 'RADERA' })
    expect(s.logg).toContain(`remove:images:avatars/${ID}.jpg`)
    expect(s.logg.some(r => r.includes('trip-images'))).toBe(false)
    expect(s.logg).toContain(`remove:trips:${ID}-1.jpg`)
    expect(s.logg).toContain(`dmbilder:${K1}/${ID}/${FIL}.jpg`)
    expect(s.logg).toContain(`samtal:${K1}`)
  })

  it('går en bild inte att ta bort raderas inget annat, och nästa försök blir klart', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 1000 })
    s.filer['images/avatars'] = [{ name: `${ID}.jpg` }]
    s.filer['trips/'] = [{ name: `${ID}-1.jpg` }]
    s.filer[`forum-images/${ID}`] = [{ name: 'a.jpg' }]
    s.prenumeration = { stripe_subscription_id: 'sub_9', stripe_customer_id: 'cus_9', status: 'active' }
    s.lagringFel = 'trips'
    const res = await post({ confirm: 'RADERA' })
    expect(res.status).toBe(503)
    expect((await res.json()).error).toContain('Kontot är inte raderat än')
    expect(s.logg).toContain('rapport:turbilder')
    expect(s.anrop).toEqual([])
    expect(s.logg.some(r => /^(deleteUser|stripe-cancel|stada)/.test(r))).toBe(false)
    expect(s.filer['images/avatars']).toEqual([])
    expect(s.filer['trips/']).toHaveLength(1)

    s.lagringFel = ''
    expect((await post({ confirm: 'RADERA' })).status).toBe(200)
    expect(Object.values(s.filer).flat()).toEqual([])
    expect(s.logg).toContain(`deleteUser:${ID}`)
    vi.useRealTimers()
  })

  it('säger upp en aktiv prenumeration, och ett Stripe-fel stoppar inte raderingen', async () => {
    s.prenumeration = { stripe_subscription_id: 'sub_9', stripe_customer_id: 'cus_9', status: 'active' }
    s.stripeFel = true
    expect((await post({ confirm: 'RADERA' })).status).toBe(200)
    expect(s.logg).toContain('stripe-cancel:sub_9')
    expect(s.logg).toContain(`deleteUser:${ID}`)
  })

  it('svarar med fel om inloggningen inte gick att ta bort, och loggar ingen radering', async () => {
    s.authFel = true
    const res = await post({ confirm: 'RADERA' })
    expect(res.status).toBe(500)
    expect((await res.json()).error).toBeTruthy()
    expect(s.logg).toContain('rapport:auth')
    expect(s.anrop.some(a => a.tabell === 'account_deletions')).toBe(false)
  })

  it('säger inte upp en redan avslutad prenumeration', async () => {
    s.prenumeration = { stripe_subscription_id: 'sub_9', stripe_customer_id: 'cus_9', status: 'canceled' }
    await post({ confirm: 'RADERA' })
    expect(s.logg.some(r => r.startsWith('stripe-cancel:'))).toBe(false)
  })
})
