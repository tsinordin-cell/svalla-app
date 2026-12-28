import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const revalidatePath = vi.hoisted(() => vi.fn())
vi.mock('next/cache', () => ({ revalidatePath: (p: string) => revalidatePath(p) }))
const logg = vi.hoisted(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }))
vi.mock('@/lib/logger', () => ({ logger: logg }))

import { GET } from './route'

const anrop = (auth?: string) => new Request('https://svalla.se/api/cron/datumbyte', {
  headers: auth ? { authorization: auth } : {},
})

beforeEach(() => { revalidatePath.mockClear(); Object.values(logg).forEach(f => f.mockClear()); process.env.CRON_SECRET = 'provhemlighet' })
afterEach(() => { vi.useRealTimers(); delete process.env.CRON_SECRET })

describe('/api/cron/datumbyte', () => {
  it('nekar utan rätt hemlighet och bygger inte om något', async () => {
    const svar = await GET(anrop('Bearer fel'))
    expect(svar.status).toBe(401)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('gör ingenting när CRON_SECRET saknas', async () => {
    delete process.env.CRON_SECRET
    const svar = await GET(anrop())
    expect(svar.status).toBe(503)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('körningen 23.05 UTC 31 december bygger om nyårsguiden och tar igen byten från dagen före', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-31T23:05:00Z'))
    const svar = await GET(anrop('Bearer provhemlighet'))
    const kropp = await svar.json()
    expect(kropp.dag).toBe('2027-01-01')
    expect(revalidatePath.mock.calls.map(c => c[0])).toEqual([
      '/guider/nyar-skargarden', '/guider/weekendresa-host-havet', '/guider/romantisk-skargard',
    ])
  })

  it('körningen 23.05 UTC 1 januari bygger om de guider som byter 2 januari', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2027-01-01T23:05:00Z'))
    await GET(anrop('Bearer provhemlighet'))
    expect(revalidatePath.mock.calls.map(c => c[0]).sort()).toEqual([
      '/guider/aspo-sturko-guide', '/guider/host-blekinge-skargard', '/guider/nyar-skargarden',
    ])
  })

  it('en vanlig dag utan byten bygger inte om något', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2027-02-10T23:05:00Z'))
    await GET(anrop('Bearer provhemlighet'))
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('skriver en loggrad varje körning, utan nyckeln', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-30T23:05:00Z'))
    await GET(anrop('Bearer provhemlighet'))
    expect(logg.info).toHaveBeenCalledWith('datumbyte', 'Körd', {
      dag: '2026-12-31', antal: 3, sidor: ['/guider/nyar-skargarden', '/guider/weekendresa-host-havet', '/guider/romantisk-skargard'],
    })

    await GET(anrop('Bearer fel'))
    expect(logg.warn).toHaveBeenCalledWith('datumbyte', expect.stringContaining('Nekad'), { dag: '2026-12-31', antal: 0, sidor: [] })

    delete process.env.CRON_SECRET
    await GET(anrop())
    expect(logg.error).toHaveBeenCalledWith('datumbyte', expect.stringContaining('CRON_SECRET saknas'), { dag: '2026-12-31', antal: 0, sidor: [] })

    const allt = JSON.stringify([logg.info.mock.calls, logg.warn.mock.calls, logg.error.mock.calls])
    expect(allt).not.toContain('provhemlighet')
  })
})
