import { describe, it, expect, vi, afterEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  findOrCreateDM,
  acceptDMRequest,
  declineDMRequest,
  countUnreadMessages,
  deleteMessage,
  markConversationRead,
  leaveConversation,
} from './dm'

type Anrop = { metod: string; args: unknown[] }
type Svar = { data?: unknown; error?: unknown; count?: number | null }

/**
 * Minimal falsk klient. `rpc` svarar med rpcSvar, varje kedja från `from`
 * svarar med nästa post i tabellSvar (eller sista posten om listan tar slut).
 */
function klient(opts: { rpc?: Svar | 'kast'; tabell?: (Svar | 'kast')[] } = {}) {
  const anrop: Anrop[] = []
  const tabellSvar = opts.tabell ?? [{ data: null, error: null }]
  let nasta = 0
  const borttagna: unknown[] = []

  const nyKedja = () => {
    const svar = tabellSvar[Math.min(nasta++, tabellSvar.length - 1)]
    const slut = async () => { if (svar === 'kast') throw new Error('nät'); return svar }
    const kedja: Record<string, unknown> = {}
    for (const m of ['select', 'eq', 'in', 'gt', 'neq', 'limit', 'update', 'delete', 'insert']) {
      kedja[m] = (...args: unknown[]) => { anrop.push({ metod: m, args }); return kedja }
    }
    kedja.maybeSingle = slut
    kedja.then = (ok: (v: unknown) => unknown, fel: (e: unknown) => unknown) => slut().then(ok, fel)
    return kedja
  }

  const supabase = {
    from: (tabell: string) => { anrop.push({ metod: 'from', args: [tabell] }); return nyKedja() },
    rpc: async (namn: string, args: unknown) => {
      anrop.push({ metod: 'rpc', args: [namn, args] })
      if (opts.rpc === 'kast') throw new Error('nät')
      return opts.rpc ?? { data: null, error: null }
    },
    storage: {
      from: (hink: string) => ({
        remove: async (filer: unknown) => { borttagna.push([hink, filer]); return { error: null } },
      }),
    },
  } as unknown as SupabaseClient
  return { supabase, anrop, borttagna }
}

const KONV = '11111111-1111-1111-1111-111111111111'
const ANV = '22222222-2222-2222-2222-222222222222'
const FIL = '33333333-3333-3333-3333-333333333333'

afterEach(() => { vi.unstubAllGlobals() })

describe('findOrCreateDM', () => {
  it('kan inte skriva till sig själv och rör då inte databasen', async () => {
    const { supabase, anrop } = klient()
    expect(await findOrCreateDM(supabase, 'a', 'a')).toBeNull()
    expect(anrop).toHaveLength(0)
  })

  it('använder databasfunktionen starta_dm med mottagaren', async () => {
    const { supabase, anrop } = klient({ rpc: { data: { conv_id: 'k1', conv_status: 'active' }, error: null } })
    expect(await findOrCreateDM(supabase, 'a', 'b')).toEqual({ id: 'k1', status: 'active' })
    expect(anrop).toEqual([{ metod: 'rpc', args: ['starta_dm', { p_mottagare: 'b' }] }])
  })

  it('läser första raden när funktionen svarar med en lista, och förfrågan som standard', async () => {
    const { supabase } = klient({ rpc: { data: [{ conv_id: 'k2' }], error: null } })
    expect(await findOrCreateDM(supabase, 'a', 'b')).toEqual({ id: 'k2', status: 'request' })
  })

  it('null när funktionen inte ger något samtal', async () => {
    expect(await findOrCreateDM(klient({ rpc: { data: [], error: null } }).supabase, 'a', 'b')).toBeNull()
  })

  it('går inte runt ett riktigt stopp (till exempel blockerad) via den gamla vägen', async () => {
    const { supabase, anrop } = klient({ rpc: { data: null, error: { code: 'P0001', message: 'blockerad' } } })
    expect(await findOrCreateDM(supabase, 'a', 'b')).toBeNull()
    expect(anrop.some(x => x.metod === 'from')).toBe(false)
  })

  it('null vid nätfel', async () => {
    expect(await findOrCreateDM(klient({ rpc: 'kast' }).supabase, 'a', 'b')).toBeNull()
  })
})

describe('acceptDMRequest och declineDMRequest', () => {
  it('anropar rätt funktion med samtalets id', async () => {
    const a = klient({ rpc: { error: null } })
    expect(await acceptDMRequest(a.supabase, KONV)).toBe(true)
    expect(a.anrop[0]).toEqual({ metod: 'rpc', args: ['accept_dm_request', { p_conv_id: KONV }] })

    const d = klient({ rpc: { error: null } })
    expect(await declineDMRequest(d.supabase, KONV)).toBe(true)
    expect(d.anrop[0]).toEqual({ metod: 'rpc', args: ['decline_dm_request', { p_conv_id: KONV }] })
  })

  it('false vid fel', async () => {
    expect(await acceptDMRequest(klient({ rpc: { error: { message: 'x' } } }).supabase, KONV)).toBe(false)
    expect(await declineDMRequest(klient({ rpc: { error: { message: 'x' } } }).supabase, KONV)).toBe(false)
  })
})

describe('countUnreadMessages', () => {
  it('0 utan samtal', async () => {
    expect(await countUnreadMessages(klient({ tabell: [{ data: [] }] }).supabase, ANV)).toBe(0)
  })

  it('summerar olästa över alla samtal och räknar inte egna meddelanden', async () => {
    const { supabase, anrop } = klient({
      tabell: [
        { data: [
          { conversation_id: 'k1', last_read_at: '2026-11-01T00:00:00Z' },
          { conversation_id: 'k2', last_read_at: '2026-11-02T00:00:00Z' },
        ] },
        { count: 3 },
        { count: null },
      ],
    })
    expect(await countUnreadMessages(supabase, ANV)).toBe(3)
    const neq = anrop.filter(x => x.metod === 'neq')
    expect(neq).toHaveLength(2)
    expect(neq.every(x => x.args[0] === 'user_id' && x.args[1] === ANV)).toBe(true)
  })

  it('0 vid nätfel', async () => {
    expect(await countUnreadMessages(klient({ tabell: ['kast'] }).supabase, ANV)).toBe(0)
  })
})

describe('deleteMessage', () => {
  it('false när inget meddelande togs bort (inte ditt eller redan borta)', async () => {
    const { supabase, borttagna } = klient({ tabell: [{ count: 0, error: null }] })
    expect(await deleteMessage(supabase, 'm1', `${KONV}/${ANV}/${FIL}.jpg`)).toBe(false)
    expect(borttagna).toHaveLength(0)
  })

  it('tar bort bilden i den privata hinken när meddelandet togs bort', async () => {
    const { supabase, borttagna } = klient({ tabell: [{ count: 1, error: null }] })
    const sokvag = `${KONV}/${ANV}/${FIL}.jpg`
    expect(await deleteMessage(supabase, 'm1', sokvag)).toBe(true)
    expect(borttagna).toEqual([['dm-bilder', [sokvag]]])
  })

  it('rör inte lagringen för en gammal publik länk', async () => {
    const { supabase, borttagna } = klient({ tabell: [{ count: 1, error: null }] })
    expect(await deleteMessage(supabase, 'm1', 'https://exempel.se/bild.jpg')).toBe(true)
    expect(borttagna).toHaveLength(0)
  })
})

describe('markConversationRead', () => {
  it('uppdaterar bara den egna deltagarraden i just det samtalet', async () => {
    const { supabase, anrop } = klient({ tabell: [{ error: null }] })
    await markConversationRead(supabase, ANV, KONV)
    expect(anrop[0]).toEqual({ metod: 'from', args: ['conversation_participants'] })
    expect(anrop.filter(x => x.metod === 'eq').map(x => x.args)).toEqual([
      ['user_id', ANV],
      ['conversation_id', KONV],
    ])
  })
})

describe('leaveConversation', () => {
  it('skickar samtalets id till servern och svarar med om det gick', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    expect(await leaveConversation(KONV)).toBe(true)
    expect(fetchMock).toHaveBeenCalledWith('/api/meddelanden/lamna', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ conversationId: KONV }),
    }))
  })

  it('false vid nätfel', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('nät') }))
    expect(await leaveConversation(KONV)).toBe(false)
  })
})
