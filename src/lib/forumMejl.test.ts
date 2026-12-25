// Mejl om svar i forumet (2026-12-25). Inget skickas på riktigt: anropet till mejltjänsten fångas upp.
// Reglerna i databasen (ett mejl tills man varit inne, tak, kö) är provade mot SQL:en i en egen databas.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { skapaForumdb } from './forumTestdb'
import { kodStammer, kortSvar, lasLank, mejlsaker, personUrLank, stangLank, svarsmejlVariabler } from './forumMejlText'
import { mejlaOmSvar, skickaVantande } from './forumMejl'
import { notifieraOmSvar } from './forumNotiser'
import { renderEmail } from './email'

const s = vi.hoisted(() => ({ db: null as unknown as ReturnType<typeof import('./forumTestdb').skapaForumdb> }))
vi.mock('@/lib/supabase-admin', () => ({ getAdminClient: () => s.db.klient('tjanst') }))
vi.mock('./supabase-admin', () => ({ getAdminClient: () => s.db.klient('tjanst') }))
vi.mock('@/lib/push-server', () => ({ sendPushToUsers: async () => {} }))

const AGARE = '11111111-1111-4111-8111-111111111111'
const NY = '22222222-2222-4222-8222-222222222222'
const FOLJER = '44444444-4444-4444-8444-444444444444'
const TRAD = 'aaaaaaaa-0000-4000-8000-000000000001'
const SVAR = 'bbbbbbbb-0000-4000-8000-000000000001'
const trad = { id: TRAD, title: 'Var ankrar ni?', category_id: 'segling', user_id: AGARE as string | null }

let anrop: { namn: string; arg: Record<string, unknown> }[] = []
let mejl: { to: string; subject: string; html: string; headers: Record<string, string> }[] = []
let resultat: Record<string, string> = {}
let tjansten = 200

function starta(over: { svar?: Record<string, unknown>; ko?: unknown[] } = {}) {
  s.db = skapaForumdb({
    users: [{ id: AGARE, username: 'agaren' }, { id: NY, username: 'nykomling' }, { id: FOLJER, username: 'foljer' }],
    forum_threads: [{ ...trad, in_spam_queue: false }],
    forum_posts: [{ id: SVAR, thread_id: TRAD, user_id: NY, body: 'Vi låg bra vid Utö', is_deleted: false, in_spam_queue: false, ...over.svar }],
    forum_subscriptions: [{ user_id: FOLJER, thread_id: TRAD }], notifications: [], user_blocks: [], email_log: [],
  }, [], {
    rpc: (namn, arg) => {
      anrop.push({ namn, arg })
      if (namn === 'forummejl_ko') return over.ko ?? []
      if (namn !== 'forummejl_ta') return null
      const r = resultat[arg.p_user as string] ?? 'skicka'
      return [{ resultat: r, epost: r === 'skicka' ? `${arg.p_user}@exempel.se` : null, logg: 'logg' }]
    },
  })
}
const svara = (o: Partial<Parameters<typeof notifieraOmSvar>[0]> = {}) => notifieraOmSvar({ skribent: NY, text: 'Vi låg bra vid Utö', svarId: SVAR, trad, ...o })
const till = () => mejl.map(m => m.to.split('@')[0])

beforeEach(() => {
  anrop = []; mejl = []; resultat = {}; tjansten = 200
  vi.stubEnv('EMAIL_AUTOMATIK', 'forum_svar'); vi.stubEnv('UNSUBSCRIBE_SECRET', 'provnyckel'); vi.stubEnv('RESEND_API_KEY', 'prov')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', ''); vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '')
  vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
    if (tjansten === 200) mejl.push(JSON.parse(init.body))
    return new Response(JSON.stringify(tjansten === 200 ? { id: 'r1' } : { message: 'gränsen nådd' }), { status: tjansten })
  })
  starta()
})
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

describe('vem som får mejlet', () => {
  it('den som startade och den som följer, aldrig den som svarade', async () => {
    await svara()
    expect(till()).toEqual([AGARE, FOLJER])
    mejl = []
    await svara({ skribent: FOLJER })
    expect(till()).toEqual([AGARE])
  })

  it('inget går ut när flödet är avstängt eller nyckeln för avstängning saknas', async () => {
    vi.stubEnv('EMAIL_AUTOMATIK', 'manadsbrev')
    await svara()
    expect(anrop).toEqual([])
    vi.stubEnv('EMAIL_AUTOMATIK', 'forum_svar'); vi.stubEnv('UNSUBSCRIBE_SECRET', '')
    const fel = vi.spyOn(console, 'error').mockImplementation(() => {})
    await svara()
    expect([anrop, mejl]).toEqual([[], []])
    fel.mockRestore()
  })

  it.each([[AGARE, NY], [NY, AGARE]])('blockering åt båda håll stoppar mejl och notis', async (blocker_id, blocked_id) => {
    s.db.laggTill('user_blocks', { blocker_id, blocked_id })
    await svara()
    expect(till()).toEqual([FOLJER])
    expect(s.db.rader('notifications').map(n => n.user_id)).toEqual([FOLJER])
  })

  it('går blockeringarna inte att läsa skickas inget mejl', async () => {
    s.db.fel['user_blocks.select'] = 1
    await svara()
    expect(mejl).toEqual([])
  })

  it('databasen säger nej: inget mejl. Svallas startkonton får aldrig något', async () => {
    resultat = { [AGARE]: 'redan', [FOLJER]: 'vantar' }
    await svara()
    expect(mejl).toEqual([])
    await mejlaOmSvar(s.db.klient('tjanst') as never, ['00000000-c0c0-4a00-b000-000000000001'], { svarId: SVAR, text: 'x', namn: 'x', trad })
    expect(mejl).toEqual([])
  })

  it('mejltjänsten säger nej: svaret läggs i kön', async () => {
    tjansten = 429
    const fel = vi.spyOn(console, 'error').mockImplementation(() => {})
    await svara()
    expect(anrop.filter(a => a.namn === 'forummejl_misslyckades').map(a => a.arg.p_post)).toEqual([SVAR, SVAR])
    fel.mockRestore()
  })
})

describe('det som fick vänta', () => {
  const ko = [{ user_id: AGARE, thread_id: TRAD, post_id: SVAR }]
  const kor = () => skickaVantande(s.db.klient('tjanst') as never)
  it('skickas dagen efter', async () => {
    starta({ ko })
    expect(await kor()).toEqual({ sent: 1, errors: 0 })
    expect(till()).toEqual([AGARE])
  })
  it.each([['borttaget', { is_deleted: true }], ['i granskningskön', { in_spam_queue: true }], ['av ett raderat konto', { user_id: null }]])('ett svar %s skickas aldrig', async (_v, svar) => {
    starta({ ko, svar })
    expect(await kor()).toEqual({ sent: 0, errors: 0 })
    expect([mejl.length, anrop.at(-1)?.namn]).toEqual([0, 'forummejl_slapp'])
  })
  it('gör ingenting när flödet är avstängt', async () => {
    vi.stubEnv('EMAIL_AUTOMATIK', '')
    expect((await kor()).skipped).toBe('avstängt')
    expect(anrop).toEqual([])
  })
})

describe('innehållet', () => {
  it('namn, rubrik, de första raderna, knapp till svaret och egen avstängning', async () => {
    await svara()
    const m = mejl[0]!
    expect(m.subject).toBe('nykomling svarade: Var ankrar ni?')
    for (const t of ['nykomling', 'svarade i din diskussion', 'Vi låg bra vid Utö', `#post-${SVAR}`, 'Stäng av de här mejlen', 'du startade diskussionen']) expect(m.html).toContain(t)
    expect(m.html).not.toMatch(/\{\{|:::|api\/email\/unsubscribe/)
    expect(m.headers['List-Unsubscribe']).toBe(`<${stangLank(AGARE, TRAD, 'provnyckel')}>`)
    expect(m.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
    expect(mejl[1]!.html).toContain('svarade i en diskussion du följer')
  })

  it('text från användare blir aldrig taggar, länkar, block eller variabler', () => {
    const elakt = '<a href="https://ond.example">Klicka</a> [här](https://ond.example) **x** {{avreg_url}}\n:::knapp\n[Logga in](https://ond.example)\n:::'
    const r = renderEmail('forum_svar', svarsmejlVariabler({ namn: 'namn', rubrik: elakt, svar: elakt, roll: 'fraga', lank: 'https://svalla.se/forum' }), { lank: 'https://svalla.se/x', skal: 'x' })
    const adresser = [...r.html!.matchAll(/href="([^"]+)"/g)].map(m => m[1])
    expect(adresser).toEqual(['https://svalla.se/forum', 'https://svalla.se/x'])
    expect(r.html).not.toMatch(/ond\.example"|<a href="https:\/\/ond/)
    expect(r.html).not.toContain('https://svalla.se/notiser')
  })

  it('kortar vid ett ord, döljer adresser och klarar ett svar som bara är en bild', () => {
    expect(kortSvar('Se https://ond.example/x och www.b.se')).toBe('Se (länk) och (länk)')
    expect(kortSvar('![bild](https://x.se/a.jpg)')).toContain('en bild eller en tur')
    expect(kortSvar('> gammalt citat\nNytt svar')).toBe('Nytt svar')
    const lang = kortSvar('ankarplats '.repeat(60))
    expect(lang.length).toBeLessThanOrEqual(130)
    expect(lang.endsWith('ankarplats…')).toBe(true)
    expect(mejlsaker('a & b')).toBe('a &#38; b')
  })

  it('visar de första meningarna och slutar före en lista', () => {
    const lista = '- **Sjökortet:** ha den senaste versionen ombord.\n- **Ankarlinan:** släpp ut mer.'
    expect(kortSvar(`Vi låg bra vid Utö i juli. Botten är lera.\n\nDet här ska du ha med:\n\n${lista}\n\nLycka till!`)).toBe('Vi låg bra vid Utö i juli. Botten är lera.')
    expect(kortSvar(lista)).toBe('Sjökortet: ha den senaste versionen ombord…')
    expect(kortSvar('Ta med:\n1. Flytväst\n2. Sjökort')).toBe('Ta med: Flytväst…')
    expect(kortSvar('Ta med:\n- Flytväst')).toBe('Ta med: Flytväst')
    expect(kortSvar('Ja!')).toBe('Ja!')
  })

  it('kapar bara mitt i en mening när de hela meningarna säger för lite', () => {
    const lang = 'Vi har inte hittat någon källa från en myndighet eller hamn som anger djup, botten och vindskydd vik för vik, och ett fel råd kan bli farligt.'
    expect(kortSvar(`Vi pekar inte ut någon vik. ${lang}`)).toBe('Vi pekar inte ut någon vik. Vi har inte hittat någon källa från en myndighet eller hamn som anger djup…')
    expect(kortSvar(`Vi ankrade norr om Möja två nätter i somras och låg helt lugnt. ${lang}`)).toBe('Vi ankrade norr om Möja två nätter i somras och låg helt lugnt.')
    // Förkortningen är ingen meningsslut: utdraget slutar aldrig med "t.ex."
    expect(kortSvar(`Prova en annan hamn i närheten när det blåser mer än väntat från söder, t.ex. Utö eller Nåttarö eller någon av bryggorna vid Ornö som ligger i lä.`)).toBe('Prova en annan hamn i närheten när det blåser mer än väntat från söder, t.ex. Utö eller Nåttarö eller någon av bryggorna vid…')
  })

  it('säger vad svaret är när det inte har någon egen text', () => {
    expect(kortSvar('https://svalla.se/o/uto')).toBe('Svaret är en länk. Öppna det för att se.')
    expect(kortSvar('![bild](https://x.se/a.jpg)\nSå här såg det ut.')).toBe('Så här såg det ut.')
    expect(kortSvar('> bara ett citat')).toContain('Öppna det för att se')
  })
})

describe('koderna i länkarna', () => {
  it('gäller en person, en diskussion och ett syfte', () => {
    const m = new URL(lasLank(AGARE, trad, SVAR, 'provnyckel')).searchParams.get('m')!
    expect(personUrLank(m, TRAD)).toBe(AGARE)
    expect(personUrLank(m, SVAR)).toBeNull()
    expect(personUrLank(m.replace(AGARE, FOLJER), TRAD)).toBeNull()
    const k = new URL(stangLank(AGARE, TRAD, 'provnyckel')).searchParams.get('k')
    expect(kodStammer('stang', AGARE, TRAD, k)).toBe(true)
    expect(kodStammer('sedd', AGARE, TRAD, k)).toBe(false)
    for (const x of [undefined, '', 'x', 7]) expect(personUrLank(x, TRAD)).toBeNull()
    vi.stubEnv('UNSUBSCRIBE_SECRET', 'ny'); vi.stubEnv('UNSUBSCRIBE_SECRET_PREVIOUS', 'provnyckel')
    expect(kodStammer('stang', AGARE, TRAD, k)).toBe(true)
  })
})
