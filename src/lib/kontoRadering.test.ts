import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@sentry/nextjs', () => ({
  captureException: vi.fn(),
}))
vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}))

import * as Sentry from '@sentry/nextjs'
import { logger } from '@/lib/logger'
import {
  epostAdresser,
  mejlloggAldreAn,
  raderaPublikaBilder,
  raderaPostHogPerson,
  raderingsbekraftelse,
  rapporteraRaderingsfel,
  rensaGammalMejllogg,
  stadaPersonuppgifter,
  taBortEgnaFiler,
  type RaderingsDb,
} from './kontoRadering'

const ID = '11111111-1111-4111-8111-111111111111'

interface Rad {
  tabell: string
  kolumn: string
  varde: string
}
interface Andring extends Rad {
  rad: Record<string, unknown>
}
interface Bort {
  hink: string
  sokvagar: string[]
}

function db(opts: {
  filer?: { hink: string; sokvag: string }[]
  felTabell?: string
  felHinkLista?: string
  felHinkBort?: string
  bidrag?: { id: string; epost: string }[]
  saknas?: string
} = {}) {
  const raderingar: Rad[] = []
  const andringar: Andring[] = []
  const borttag: Bort[] = []
  const listor: { hink: string; mapp: string; offset: number }[] = []
  const filer = opts.filer ?? []
  const klient: RaderingsDb = {
    from(tabell: string) {
      const fel = (kolumn: string) =>
        opts.felTabell === tabell && kolumn === 'user_id'
          ? { message: `${tabell} nere` }
          : opts.saknas === tabell
            ? { message: `Could not find the table 'public.${tabell}' in the schema cache` }
            : null
      return {
        delete: () => ({
          eq: async (kolumn: string, varde: string) => {
            const error = fel(kolumn)
            if (error && opts.felTabell === tabell) return { error }
            if (error && opts.saknas === tabell) return { error }
            raderingar.push({ tabell, kolumn, varde })
            return { error: null }
          },
        }),
        update: (rad: Record<string, unknown>) => ({
          eq: async (kolumn: string, varde: string) => {
            const error = fel(kolumn)
            if (error) return { error }
            andringar.push({ tabell, kolumn, varde, rad })
            return { error: null }
          },
        }),
        select: () => ({
          eq: async (kolumn: string, varde: string) => {
            const error = fel(kolumn)
            if (error && opts.saknas === tabell) return { data: null, error }
            const data = (opts.bidrag ?? [])
              .filter(b => tabell === 'agar_bidrag' && kolumn === 'epost' && b.epost === varde)
              .map(b => ({ id: b.id }))
            return { data, error: null }
          },
        }),
      }
    },
    storage: {
      from(hink: string) {
        return {
          list: async (mapp: string, listOpts?: { limit?: number; offset?: number }) => {
            listor.push({ hink, mapp, offset: listOpts?.offset ?? 0 })
            if (opts.felHinkLista === hink) return { data: null, error: { message: 'lista nere' } }
            const limit = listOpts?.limit ?? 100
            const offset = listOpts?.offset ?? 0
            const prefix = `${mapp}/`
            const namn = filer
              .filter(f => f.hink === hink && f.sokvag.startsWith(prefix))
              .map(f => f.sokvag.slice(prefix.length))
              .filter(n => n && !n.includes('/'))
            const sida = namn.slice(offset, offset + limit)
            return { data: sida.map(name => ({ name })), error: null }
          },
          remove: async (sokvagar: string[]) => {
            if (opts.felHinkBort === hink) return { error: { message: 'bort nere' } }
            borttag.push({ hink, sokvagar })
            return { error: null }
          },
        }
      },
    },
  }
  return { klient, raderingar, andringar, borttag, listor }
}

beforeEach(() => {
  vi.mocked(Sentry.captureException).mockClear()
  vi.mocked(logger.error).mockClear()
  vi.stubEnv('POSTHOG_PERSONAL_API_KEY', '')
  vi.stubEnv('POSTHOG_PROJECT_ID', '')
})

describe('epostAdresser', () => {
  it('ger gemener, och båda formerna när de skiljer sig', () => {
    expect(epostAdresser('  Ada@Svalla.se ')).toEqual(['Ada@Svalla.se', 'ada@svalla.se'])
    expect(epostAdresser('ada@svalla.se')).toEqual(['ada@svalla.se'])
    expect(epostAdresser('  ')).toEqual([])
    expect(epostAdresser(null)).toEqual([])
  })
})

describe('stadaPersonuppgifter', () => {
  it('tar bort mejllogg och prenumeration på konto och adress, och bilderna i användarens mappar', async () => {
    const k = db({
      filer: [
        { hink: 'forum-images', sokvag: `${ID}/a.jpg` },
        { hink: 'forum-images', sokvag: `${ID}/b.jpg` },
        { hink: 'forum-images', sokvag: 'annan/c.jpg' },
      ],
    })
    const fel: string[] = []
    await stadaPersonuppgifter(k.klient, ID, 'Ada@Svalla.se', steg => fel.push(steg))
    expect(fel).toEqual([])
    expect(k.raderingar).toEqual([
      { tabell: 'email_log', kolumn: 'user_id', varde: ID },
      { tabell: 'email_log', kolumn: 'email', varde: 'Ada@Svalla.se' },
      { tabell: 'email_log', kolumn: 'email', varde: 'ada@svalla.se' },
      { tabell: 'email_subscribers', kolumn: 'user_id', varde: ID },
      { tabell: 'email_subscribers', kolumn: 'email', varde: 'Ada@Svalla.se' },
      { tabell: 'email_subscribers', kolumn: 'email', varde: 'ada@svalla.se' },
      { tabell: 'partner_inquiries', kolumn: 'email', varde: 'Ada@Svalla.se' },
      { tabell: 'partner_inquiries', kolumn: 'email', varde: 'ada@svalla.se' },
      { tabell: 'business_leads', kolumn: 'contact_email', varde: 'Ada@Svalla.se' },
      { tabell: 'business_leads', kolumn: 'contact_email', varde: 'ada@svalla.se' },
      { tabell: 'reports', kolumn: 'reporter_id', varde: ID },
      { tabell: 'trip_tags', kolumn: 'tagged_user_id', varde: ID },
      { tabell: 'push_log', kolumn: 'target_user_id', varde: ID },
    ])
    const statistik = k.andringar.find(a => a.tabell === 'analytics_events')
    expect(statistik?.rad).toEqual({
      user_id: null, session_id: null, user_agent: null, referer: null, props: {},
    })
    expect(k.andringar).toContainEqual({
      tabell: 'place_photos', kolumn: 'uploaded_by', varde: ID, rad: { uploaded_by: null, credit: null },
    })
    expect(k.andringar).toContainEqual({
      tabell: 'site_feedback', kolumn: 'user_id', varde: ID, rad: { user_id: null },
    })
    expect(k.andringar).toContainEqual({
      tabell: 'route_feedback', kolumn: 'user_id', varde: ID, rad: { user_id: null },
    })
    expect(k.borttag).toEqual([
      { hink: 'forum-images', sokvagar: [`${ID}/a.jpg`, `${ID}/b.jpg`] },
    ])
  })

  it('hoppar över adressraderingen när kontot saknar e-post', async () => {
    const k = db()
    await stadaPersonuppgifter(k.klient, ID, undefined, () => {})
    expect(k.raderingar.some(r => r.kolumn === 'email' || r.kolumn === 'contact_email')).toBe(false)
    expect(k.raderingar).toContainEqual({ tabell: 'email_log', kolumn: 'user_id', varde: ID })
    expect(k.raderingar).toContainEqual({ tabell: 'reports', kolumn: 'reporter_id', varde: ID })
    expect(k.raderingar).toContainEqual({ tabell: 'push_log', kolumn: 'target_user_id', varde: ID })
  })

  it('listar fler än en sida och tar bort alla filer', async () => {
    const filer = Array.from({ length: 1001 }, (_, i) => ({
      hink: 'forum-images',
      sokvag: `${ID}/f${i}.jpg`,
    }))
    const k = db({ filer })
    await stadaPersonuppgifter(k.klient, ID, null, () => {})
    const forumListor = k.listor.filter(l => l.hink === 'forum-images')
    expect(forumListor.map(l => l.offset)).toEqual([0, 1000])
    const sokvagar = k.borttag.filter(b => b.hink === 'forum-images').flatMap(b => b.sokvagar)
    expect(sokvagar).toHaveLength(1001)
    expect(sokvagar[0]).toBe(`${ID}/f0.jpg`)
    expect(sokvagar[1000]).toBe(`${ID}/f1000.jpg`)
  })

  it('fortsätter med nästa steg när ett steg fallerar, och rapporterar felet', async () => {
    const k = db({ felTabell: 'email_log', felHinkLista: 'forum-images' })
    const fel: string[] = []
    await stadaPersonuppgifter(k.klient, ID, 'a@b.se', (steg) => fel.push(steg))
    expect(fel).toEqual(['email_log', 'forum-images'])
    expect(k.raderingar.some(r => r.tabell === 'email_subscribers')).toBe(true)
    expect(k.raderingar.some(r => r.tabell === 'email_log' && r.kolumn === 'email')).toBe(true)
    // Hinken trip-images finns inte och ska inte listas.
    expect(k.listor.some(l => l.hink === 'trip-images')).toBe(false)
  })

  it('kastar inte om felrapporten själv kastar', async () => {
    const k = db({ felTabell: 'email_subscribers' })
    await expect(stadaPersonuppgifter(k.klient, ID, 'a@b.se', () => {
      throw new Error('sentry nere')
    })).resolves.toBeUndefined()
    expect(k.borttag.some(b => b.hink === 'forum-images')).toBe(false)
    expect(k.listor.some(l => l.hink === 'forum-images')).toBe(true)
  })

  it('raderar inte lagring för ett id som inte är ett konto-id', async () => {
    const k = db({ filer: [{ hink: 'forum-images', sokvag: 'inte-ett-id/a.jpg' }] })
    const fel: string[] = []
    await stadaPersonuppgifter(k.klient, 'inte-ett-id', 'a@b.se', steg => fel.push(steg))
    expect(fel).toEqual(['lagring'])
    expect(k.listor).toEqual([])
    expect(k.raderingar.some(r => r.tabell === 'email_log')).toBe(true)
  })

  it('rapporterar ett misslyckat borttag utan att tappa mejlstädningen', async () => {
    const k = db({
      filer: [{ hink: 'forum-images', sokvag: `${ID}/a.jpg` }],
      felHinkBort: 'forum-images',
    })
    const fel: string[] = []
    await stadaPersonuppgifter(k.klient, ID, 'a@b.se', steg => fel.push(steg))
    expect(fel).toEqual(['forum-images'])
    expect(k.raderingar.some(r => r.tabell === 'email_subscribers')).toBe(true)
  })
})

describe('det som inte har user_id', () => {
  it('tar bort ägarbidragets bilder och rad när adressen träffar', async () => {
    const bidrag = '77777777-7777-4777-8777-777777777777'
    const k = db({
      bidrag: [{ id: bidrag, epost: 'ada@svalla.se' }],
      filer: [{ hink: 'agar-bidrag', sokvag: `${bidrag}/0.jpg` }],
    })
    const fel: string[] = []
    await stadaPersonuppgifter(k.klient, ID, 'Ada@Svalla.se', steg => fel.push(steg))
    expect(fel).toEqual([])
    expect(k.borttag).toContainEqual({ hink: 'agar-bidrag', sokvagar: [`${bidrag}/0.jpg`] })
    expect(k.raderingar).toContainEqual({ tabell: 'agar_bidrag', kolumn: 'id', varde: bidrag })
  })

  it('en tabell som inte finns är inget fel', async () => {
    const k = db({ saknas: 'business_leads' })
    const fel: string[] = []
    await stadaPersonuppgifter(k.klient, ID, 'a@b.se', steg => fel.push(steg))
    expect(fel).not.toContain('business_leads')
    expect(k.raderingar.some(r => r.tabell === 'business_leads')).toBe(false)
    expect(k.raderingar.some(r => r.tabell === 'email_log')).toBe(true)
  })
})

describe('PostHog', () => {
  it('hoppar över när nyckel eller projekt saknas, och skickar aldrig e-post', async () => {
    vi.stubEnv('POSTHOG_PERSONAL_API_KEY', '')
    vi.stubEnv('POSTHOG_PROJECT_ID', '')
    const hamta = vi.fn(async (_url: string, _init?: RequestInit) => new Response('{}', { status: 200 }))
    await expect(raderaPostHogPerson(ID, process.env, hamta)).resolves.toBe('hoppad')
    const k = db()
    const fel: string[] = []
    await stadaPersonuppgifter(k.klient, ID, 'a@b.se', steg => fel.push(steg))
    expect(fel).not.toContain('posthog')
    expect(hamta).not.toHaveBeenCalled()
  })

  it('anropar PostHog med konto-id när nyckeln finns', async () => {
    const hamta = vi.fn(async (_url: string, _init?: RequestInit) => new Response('{}', { status: 200 }))
    const utfall = await raderaPostHogPerson(ID, {
      POSTHOG_PERSONAL_API_KEY: 'phx_test',
      POSTHOG_PROJECT_ID: '42',
    }, hamta)
    expect(utfall).toBe('skickad')
    expect(hamta).toHaveBeenCalledTimes(1)
    const anrop = hamta.mock.calls[0]
    if (!anrop) throw new Error('saknar posthog-anrop')
    const [url, init] = anrop
    if (!init?.headers) throw new Error('saknar posthog-anrop')
    expect(url).toBe('https://us.posthog.com/api/projects/42/persons/bulk_delete/')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer phx_test')
    expect(JSON.parse(String(init.body))).toEqual({ distinct_ids: [ID] })
    expect(String(init.body)).not.toContain('@')
  })

  it('kastar utan att ta med nyckeln när PostHog svarar fel', async () => {
    const hamta = vi.fn(async () => new Response('hemligt', { status: 401 }))
    await expect(raderaPostHogPerson(ID, {
      POSTHOG_PERSONAL_API_KEY: 'phx_test',
      POSTHOG_PROJECT_ID: '42',
    }, hamta)).rejects.toThrow('posthog svarade 401')
  })
})

describe('mejllogg och bekräftelse', () => {
  it('räknar ett år bakåt och raderar bara äldre rader', async () => {
    const nu = new Date('2026-12-18T12:00:00.000Z')
    expect(mejlloggAldreAn(nu)).toBe('2025-12-18T12:00:00.000Z')
    const lt: string[] = []
    await rensaGammalMejllogg({
      from: () => ({
        delete: () => ({
          lt: async (_kolumn: string, varde: string) => {
            lt.push(varde)
            return { error: null }
          },
        }),
      }),
    }, nu)
    expect(lt).toEqual(['2025-12-18T12:00:00.000Z'])
  })

  it('bekräftelsen har inget tankstreck och lovar inte att allt är borta', () => {
    const brev = raderingsbekraftelse()
    expect(brev.text).not.toMatch(/[\u2012\u2013\u2014\u2015]/)
    expect(brev.text).toContain('[Borttaget av användare]')
    expect(brev.text).toContain('Foton du lagt på en plats')
    expect(brev.text).toContain('Stripe')
    expect(brev.text).not.toMatch(/personliga data har tagits bort/i)
    expect(brev.text.trim().endsWith('Svalla')).toBe(true)
  })
})

describe('rapporteraRaderingsfel', () => {
  it('skickar felet till Sentry och loggen, utan att kasta', () => {
    rapporteraRaderingsfel('email_log', new Error('nere'), ID)
    expect(Sentry.captureException).toHaveBeenCalledTimes(1)
    const anrop = vi.mocked(Sentry.captureException).mock.calls[0]
    if (!anrop) throw new Error('saknar sentry-anrop')
    const [err, kontext] = anrop
    expect(err).toBeInstanceOf(Error)
    expect((err as Error).message).toBe('nere')
    expect(kontext).toMatchObject({ tags: { scope: 'account-delete', steg: 'email_log' }, extra: { userId: ID } })
    expect(logger.error).toHaveBeenCalledWith('account-delete', 'email_log cleanup failed', { e: 'nere', userId: ID })
  })

  it('gör en Error av något som inte redan är ett fel', () => {
    rapporteraRaderingsfel('forum-images', 'strängfel', ID)
    const anrop = vi.mocked(Sentry.captureException).mock.calls[0]
    if (!anrop) throw new Error('saknar sentry-anrop')
    const [err] = anrop
    expect((err as Error).message).toBe('strängfel')
  })
})

/* Efterbildad lagring som svarar som Supabase: högst 100 filer om ingen gräns anges, sökning
   på början av namnet, och fel som ett svar i stället för ett kastat fel. */
describe('publika bilder vid kontoradering', () => {
  const EGEN = '11111111-1111-4111-8111-111111111111'
  const ANNAN = '22222222-2222-4222-8222-222222222222'
  function lagring(start: string[]) {
    const kvar = new Set(start)
    const lage = { kvar, fel: (_sokvagar: string[] | null): string | null => null, blind: false }
    const db = { storage: { from: (hink: string) => ({
      list: async (mapp: string, val?: { limit?: number; offset?: number; search?: string }) => {
        const nej = lage.fel(null)
        if (nej) return { data: null, error: { message: nej } }
        const forled = `${hink}/${mapp ? `${mapp}/` : ''}`
        const namn = [...kvar].filter(f => f.startsWith(forled)).map(f => f.slice(forled.length)).filter(n => !n.includes('/') && n.startsWith(val?.search ?? ''))
        return { data: namn.slice(val?.offset ?? 0, (val?.offset ?? 0) + (val?.limit ?? 100)).map(name => ({ name })), error: null }
      },
      remove: async (sokvagar: string[]) => {
        const nej = lage.fel(sokvagar)
        if (nej) return { error: { message: nej } }
        if (!lage.blind) for (const p of sokvagar) kvar.delete(`${hink}/${p}`)
        return { error: null }
      },
    }) } } as unknown as RaderingsDb
    return { db, lage }
  }
  const andras = [`images/avatars/${ANNAN}.jpg`, `images/avatars/x-${EGEN}.jpg`, 'images/places/a.jpg', `trips/${ANNAN}-1.jpg`, `forum-images/${ANNAN}/a.jpg`]
  const turer = (n: number) => Array.from({ length: n }, (_, i) => `trips/${EGEN}-${i}.jpg`)
  const utanVantan = async () => {}

  it('tar bort alla personens bilder, även fler än 100 och fler än 1000 turbilder, men ingen annans', async () => {
    for (const antal of [101, 2300]) {
      const { db, lage } = lagring([...andras, ...turer(antal), `images/avatars/${EGEN}.jpg`, `images/avatars/${EGEN}.png`, `forum-images/${EGEN}/a.jpg`])
      expect(await raderaPublikaBilder(db, EGEN, vi.fn(), utanVantan)).toEqual([])
      expect([...lage.kvar].sort()).toEqual([...andras].sort())
    }
  })
  it('ett fel halvvägs märks, och nästa försök gör klart resten', async () => {
    const { db, lage } = lagring([...andras, ...turer(2300), `forum-images/${EGEN}/a.jpg`])
    let turanrop = 0
    lage.fel = s => (s?.[0]?.startsWith(`${EGEN}-`) && ++turanrop > 1 ? 'lagringen nere' : null)
    const vidFel = vi.fn()
    expect(await raderaPublikaBilder(db, EGEN, vidFel, utanVantan)).toEqual(['turbilder'])
    expect(vidFel).toHaveBeenCalledTimes(1)
    expect([...lage.kvar].filter(f => f.startsWith(`trips/${EGEN}`))).toHaveLength(1300)
    expect(lage.kvar.has(`forum-images/${EGEN}/a.jpg`)).toBe(false)
    lage.fel = () => null
    expect(await raderaPublikaBilder(db, EGEN, vidFel, utanVantan)).toEqual([])
    expect([...lage.kvar].sort()).toEqual([...andras].sort())
  })
  it('ett tillfälligt fel klaras utan att personen märker något', async () => {
    const { db, lage } = lagring([...andras, ...turer(3)])
    let n = 0
    lage.fel = () => (++n === 1 ? 'tillfälligt' : null)
    const vidFel = vi.fn()
    expect(await raderaPublikaBilder(db, EGEN, vidFel, utanVantan)).toEqual([])
    expect(vidFel).not.toHaveBeenCalled()
    expect([...lage.kvar].sort()).toEqual([...andras].sort())
  })
  it('säger till när lagringen svarar ja men filerna ligger kvar', async () => {
    const { db, lage } = lagring(turer(2))
    lage.blind = true
    await expect(taBortEgnaFiler(db, 'trips', '', EGEN)).rejects.toThrow('ligger kvar')
  })
  it('rör inget utan ett giltigt konto-id', async () => {
    for (const id of ['', '%', EGEN.slice(0, 8)]) {
      const { db, lage } = lagring([...andras, ...turer(2)])
      expect(await raderaPublikaBilder(db, id, vi.fn(), utanVantan)).toHaveLength(3)
      expect(lage.kvar.size).toBe(andras.length + 2)
    }
  })
})
