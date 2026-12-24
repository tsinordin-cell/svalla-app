import { beforeEach, describe, expect, it, vi } from 'vitest'

type Svar = { data?: unknown[] | null; count?: number | null; error?: { code: string; message: string } | null }
const s = vi.hoisted(() => ({ fragor: [] as { tabell: string; filter: unknown[][] }[], svara: (_: { tabell: string; filter: unknown[][] }) => ({}) as unknown }))

vi.mock('@/lib/supabase-server', () => ({
  createPublicSupabaseClient: () => ({
    from: (tabell: string) => {
      const fraga = { tabell, filter: [] as unknown[][] }
      s.fragor.push(fraga)
      const b: Record<string, unknown> = { then: (ok: (v: unknown) => unknown, fel: (e: unknown) => unknown) => Promise.resolve(s.svara(fraga)).then(ok, fel) }
      for (const m of ['select', 'eq', 'neq', 'in', 'order', 'limit']) b[m] = (...a: unknown[]) => { fraga.filter.push([m, ...a]); return b }
      return b
    },
  }),
}))

import { antalSvar, antalTradar, getForumStart } from './forumStart'

const START = '00000000-c0c0-4a00-b000-000000000001'
const har = (f: { filter: unknown[][] }, ...a: unknown[]) => f.filter.some(x => JSON.stringify(x) === JSON.stringify(a))

beforeEach(() => { s.fragor.length = 0 })

describe('forumets startsida', () => {
  it('delar upp fästa och senaste, räknar synliga svar och märker startinlägg', async () => {
    s.svara = (f): Svar => {
      if (f.tabell === 'users') return { data: [{ id: 'u1', username: 'tom', avatar: 'x.jpg' }, { id: START, username: 'andersw', avatar: null }], error: null }
      if (f.tabell === 'forum_posts') return { count: har(f, 'eq', 'thread_id', 'a') ? 3 : 0, error: null }
      return har(f, 'eq', 'is_pinned', true)
        ? { data: [{ id: 'a', category_id: 'segling', title: 'Fäst', user_id: 'u1' }], error: null }
        : { data: [{ id: 'b', category_id: 'fiske', title: 'Ny', user_id: START }, { id: 'c', category_id: 'fiske', title: 'Raderat konto', user_id: null }], error: null }
    }
    const { fasta, senaste } = await getForumStart()
    expect(fasta).toEqual([{ id: 'a', kategori: 'segling', titel: 'Fäst', svar: 3, namn: 'tom', bild: 'x.jpg', startinlagg: false }])
    expect(senaste.map(t => [t.id, t.svar, t.namn, t.startinlagg])).toEqual([['b', 0, 'andersw', true], ['c', 0, null, false]])
    // null i .in() fäller hela frågan
    expect(s.fragor.find(f => f.tabell === 'users')?.filter).toContainEqual(['in', 'id', ['u1', START]])
    for (const f of s.fragor.filter(f => f.tabell === 'forum_threads')) {
      expect(har(f, 'eq', 'in_spam_queue', false)).toBe(true)
      expect(har(f, 'neq', 'category_id', 'loppis')).toBe(true)
    }
    for (const f of s.fragor.filter(f => f.tabell === 'forum_posts')) {
      expect(har(f, 'eq', 'in_spam_queue', false) && har(f, 'eq', 'is_deleted', false)).toBe(true)
    }
  })

  it('utan trådar: två tomma listor och inga fler frågor', async () => {
    s.svara = (): Svar => ({ data: [], error: null })
    expect(await getForumStart()).toEqual({ fasta: [], senaste: [] })
    expect(s.fragor).toHaveLength(2)
  })

  it('databasfel kastas, så att en tom sida aldrig cachas', async () => {
    s.svara = (): Svar => ({ data: null, error: { code: '57014', message: 'timeout' } })
    await expect(getForumStart()).rejects.toThrow('Databasfel')
  })

  it('skriver antal på svenska', () => {
    expect([0, 1, 4].map(antalSvar)).toEqual(['Inga svar än', '1 svar', '4 svar'])
    expect([0, 1, 9].map(antalTradar)).toEqual(['Inga trådar än', '1 tråd', '9 trådar'])
  })
})
