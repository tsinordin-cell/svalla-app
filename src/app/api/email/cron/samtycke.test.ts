/**
 * Säsongs-, väder- och dag 7-mejlen går bara till adresser med samtycke (2026-12-15).
 *
 * Samtycke = bekräftad, inte avregistrerad rad i email_subscribers. Ett konto
 * med e-post räcker inte. Testet kör hela cron-hanteraren med en falsk databas
 * och kontrollerar vilka adresser sendEmail fick på 1 april (säsongsöppning),
 * en torsdag i juni med bra väder (vädermejl) och 1 oktober (säsongsslut).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const skickat: Array<{ template: string; to: string }> = []

vi.mock('@/lib/cronAuth', () => ({ cronBehorig: () => true }))
vi.mock('@/lib/email', () => ({
  sendEmail: vi.fn(async (o: { template: string; to: string }) => {
    skickat.push({ template: o.template, to: o.to })
    return { ok: true, id: 'x' }
  }),
}))
vi.mock('./floden', () => ({ korAvstangdaFloden: async () => ({}) }))
vi.mock('./engagemang', () => ({ hamtaEngagemang: async () => ({ uppdaterade: 0, errors: 0 }) }))
vi.mock('@/lib/turbildStadning', () => ({ stadaTurbilder: async () => ({}) }))
vi.mock('@/lib/smhi', () => ({
  hamtaSmhi: async () => [{}],
  // Bra helgväder: lördag 5 och söndag 6 juni 2027.
  dygnsPrognos: () => [
    { datum: '2027-06-05T12:00:00', tempMax: 24, nederbordsrisk: 10, vindMax: 4 },
    { datum: '2027-06-06T12:00:00', tempMax: 22, nederbordsrisk: 10, vindMax: 4 },
  ],
}))

// Kontot "utan" har inget samtycke, "med" har det, "pren" är bara prenumerant.
const DATA: Record<string, Array<Record<string, unknown>>> = {
  users: [
    { id: 'u1', email: 'utan@exempel.se', username: 'utan' },
    { id: 'u2', email: 'Med@exempel.se', username: 'med' },
  ],
  email_subscribers: [
    { email: 'med@exempel.se', confirmed: true, unsubscribed: false },
    { email: 'pren@exempel.se', confirmed: true, unsubscribed: false },
    { email: 'avreg@exempel.se', confirmed: true, unsubscribed: true },
    { email: 'obekr@exempel.se', confirmed: false, unsubscribed: false },
  ],
  trips: [
    { user_id: 'u1', distance: 10 },
    { user_id: 'u2', distance: 10 },
  ],
}

function fraga(tabell: string) {
  let rader = [...(DATA[tabell] ?? [])]
  const q = {
    select: () => q,
    eq: (k: string, v: unknown) => { rader = rader.filter(r => !(k in r) || r[k] === v); return q },
    not: () => q, gte: () => q, lte: () => q, in: () => q, is: () => q, limit: () => q,
    insert: () => Promise.resolve({ data: null, error: null }),
    then: (ok: (v: { data: unknown; error: null }) => unknown) =>
      Promise.resolve({ data: tabell === 'users' || tabell === 'email_subscribers' || tabell === 'trips' ? rader : [], error: null }).then(ok),
  }
  return q
}
vi.mock('@/lib/supabase-admin', () => ({ getAdminClient: () => ({ from: fraga }) }))

async function kor(datum: string) {
  vi.setSystemTime(new Date(datum))
  skickat.length = 0
  const { GET } = await import('./route')
  await GET(new Request('https://svalla.se/api/email/cron'))
  return skickat
}

describe('säsongs- och vädermejl kräver samtycke', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }) })
  afterEach(() => { vi.useRealTimers() })

  it('säsongsöppningen 1 april går inte till konton utan samtycke', async () => {
    const ut = (await kor('2027-04-01T09:00:00Z')).filter(s => s.template === 'season_open').map(s => s.to).sort()
    expect(ut).toEqual(['med@exempel.se', 'pren@exempel.se'])
  })

  it('vädermejlet går inte till konton utan samtycke', async () => {
    const ut = (await kor('2027-06-03T09:00:00Z')).filter(s => s.template === 'weather_tip').map(s => s.to).sort()
    expect(ut).toEqual(['med@exempel.se', 'pren@exempel.se'])
  })

  it('dag 7-mejlet går inte till konton utan samtycke', async () => {
    const ut = (await kor('2027-03-10T09:00:00Z')).filter(s => s.template === 'day7').map(s => s.to).sort()
    expect(ut).toEqual(['med@exempel.se', 'pren@exempel.se'])
  })

  it('säsongsslutet 1 oktober går bara till konton med tur och samtycke', async () => {
    const ut = (await kor('2027-10-01T09:00:00Z')).filter(s => s.template === 'season_close').map(s => s.to)
    expect(ut).toEqual(['Med@exempel.se'])
  })
})
