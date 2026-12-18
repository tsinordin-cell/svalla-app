import { describe, it, expect } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { blockUser, unblockUser, isBlocked, arBlockerad, arRegelstopp } from './blocks'

type Anrop = { metod: string; args: unknown[] }

function anropVid(anrop: Anrop[], index: number): Anrop {
  const rad = anrop[index]
  if (!rad) throw new Error(`saknar anrop ${index}`)
  return rad
}

/** Minimal falsk klient som loggar anropen och svarar med `svar`. */
function klient(svar: { data?: unknown; error?: unknown } | 'kast') {
  const anrop: Anrop[] = []
  const kedja: Record<string, unknown> = {}
  const slut = async () => { if (svar === 'kast') throw new Error('nät'); return svar }
  for (const m of ['upsert', 'delete', 'select', 'eq']) {
    kedja[m] = (...args: unknown[]) => { anrop.push({ metod: m, args }); return kedja }
  }
  kedja.maybeSingle = slut
  kedja.then = (ok: (v: unknown) => unknown, fel: (e: unknown) => unknown) => slut().then(ok, fel)
  const supabase = {
    from: (tabell: string) => { anrop.push({ metod: 'from', args: [tabell] }); return kedja },
    rpc: async (namn: string, args: unknown) => { anrop.push({ metod: 'rpc', args: [namn, args] }); return slut() },
  } as unknown as SupabaseClient
  return { supabase, anrop }
}

describe('blockUser', () => {
  it('kan inte blockera sig själv och rör då inte databasen', async () => {
    const { supabase, anrop } = klient({ error: null })
    expect(await blockUser(supabase, 'a', 'a')).toBe(false)
    expect(anrop).toHaveLength(0)
  })
  it('skriver raden i user_blocks', async () => {
    const { supabase, anrop } = klient({ error: null })
    expect(await blockUser(supabase, 'a', 'b')).toBe(true)
    expect(anrop[0]).toEqual({ metod: 'from', args: ['user_blocks'] })
    expect(anropVid(anrop, 1).args[0]).toEqual({ blocker_id: 'a', blocked_id: 'b' })
  })
  it('svarar false vid databasfel och nätfel', async () => {
    expect(await blockUser(klient({ error: { message: 'x' } }).supabase, 'a', 'b')).toBe(false)
    expect(await blockUser(klient('kast').supabase, 'a', 'b')).toBe(false)
  })
})

describe('unblockUser', () => {
  it('tar bort just den raden', async () => {
    const { supabase, anrop } = klient({ error: null })
    expect(await unblockUser(supabase, 'a', 'b')).toBe(true)
    expect(anrop.map(x => x.metod)).toEqual(['from', 'delete', 'eq', 'eq'])
    expect(anropVid(anrop, 2).args).toEqual(['blocker_id', 'a'])
    expect(anropVid(anrop, 3).args).toEqual(['blocked_id', 'b'])
  })
  it('kan inte avblockera sig själv', async () => {
    expect(await unblockUser(klient({ error: null }).supabase, 'a', 'a')).toBe(false)
  })
})

describe('isBlocked', () => {
  it('true när raden finns, annars false', async () => {
    expect(await isBlocked(klient({ data: { blocker_id: 'a' } }).supabase, 'a', 'b')).toBe(true)
    expect(await isBlocked(klient({ data: null }).supabase, 'a', 'b')).toBe(false)
    expect(await isBlocked(klient('kast').supabase, 'a', 'b')).toBe(false)
  })
})

describe('arBlockerad', () => {
  it('frågar ar_blockerad och godtar bara exakt true', async () => {
    const { supabase, anrop } = klient({ data: true })
    expect(await arBlockerad(supabase, 'a', 'b')).toBe(true)
    expect(anrop[0]).toEqual({ metod: 'rpc', args: ['ar_blockerad', { a: 'a', b: 'b' }] })
    for (const d of [false, null, 'true', 1]) {
      expect(await arBlockerad(klient({ data: d }).supabase, 'a', 'b')).toBe(false)
    }
    expect(await arBlockerad(klient('kast').supabase, 'a', 'b')).toBe(false)
  })
})

describe('arRegelstopp', () => {
  it('känner igen Postgres 42501 och inget annat', () => {
    expect(arRegelstopp({ code: '42501' })).toBe(true)
    expect(arRegelstopp({ code: '23505' })).toBe(false)
    expect(arRegelstopp(null)).toBe(false)
    expect(arRegelstopp(undefined)).toBe(false)
  })
})
