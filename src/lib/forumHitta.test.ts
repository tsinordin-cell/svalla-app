// Forumets sökning mot en påhittad databas som svarar som PostgREST på or() och ilike.
import { beforeEach, describe, expect, it, vi } from 'vitest'

type Rad = Record<string, unknown>
const s = vi.hoisted(() => ({ tabeller: {} as Record<string, Record<string, unknown>[]>, fel: false }))
vi.mock('@/lib/supabase-server', () => ({ createPublicSupabaseClient: () => klient() }))
vi.mock('./supabase-server', () => ({ createPublicSupabaseClient: () => klient() }))

function klient() {
  const ilike = (v: unknown, m: string) => new RegExp(`^${m.replace(/%/g, '.*').replace(/_/g, '.')}$`, 'is').test(String(v))
  return {
    from: (tabell: string) => {
      const villkor: ((r: Rad) => boolean)[] = []
      let grans = Infinity, bara = false
      const b: Record<string, unknown> = {
        select: (_: string, o?: { head?: boolean }) => { bara = !!o?.head; return b },
        eq: (k: string, v: unknown) => { villkor.push(r => r[k] === v); return b },
        neq: (k: string, v: unknown) => { villkor.push(r => r[k] !== v); return b },
        in: (k: string, v: unknown[]) => { villkor.push(r => v.includes(r[k])); return b },
        or: (q: string) => {
          const delar = q.split(',').map(x => /^(\w+)\.ilike\.(.+)$/.exec(x)!)
          villkor.push(r => delar.some(([, k, m]) => ilike(r[k!], m!))); return b
        },
        order: () => b,
        limit: (n: number) => { grans = n; return b },
        then: (ok: (v: unknown) => unknown) => {
          if (s.fel) return Promise.resolve({ data: null, count: null, error: { code: '57014', message: 'timeout' } }).then(ok)
          const rader = (s.tabeller[tabell] ?? []).filter(r => villkor.every(v => v(r))).slice(0, grans)
          return Promise.resolve({ data: bara ? null : rader, count: rader.length, error: null }).then(ok)
        },
      }
      return b
    },
  }
}

import { hittaIForumet } from './forumHitta'

const VI = '00000000-c0c0-4a00-b000-000000000001'
const trad = (id: string, title: string, o: Rad = {}): Rad => ({
  id, title, category_id: 'segling', body: 'Text i frågan', user_id: VI, last_reply_user_id: VI, island_slug: null, in_spam_queue: false, is_solved: false, is_locked: false, reply_count: 1, ...o,
})
const svar = (thread_id: string, body: string, o: Rad = {}): Rad => ({ id: `s-${thread_id}`, thread_id, body, in_spam_queue: false, is_deleted: false, ...o })
const sok = (q: string, liknande = false) => hittaIForumet(klient() as never, q, liknande)

beforeEach(() => {
  s.fel = false
  s.tabeller = {
    forum_threads: [
      trad('ankra', 'Ankra vid Möja: vad gäller?'),
      trad('hamn', 'Vad kostar en helg i Sandhamns gästhamn?', { user_id: 'u1' }),
      trad('dold', 'Ankra vid Möja i smyg', { in_spam_queue: true }),
      trad('annons', 'Ankare säljes på Möja', { category_id: 'loppis', user_id: 'u1' }),
    ],
    forum_posts: [svar('ankra', 'Munkhamnen är en naturhamn.\n\n**Källor, lästa:**\nhttps://exempel.se/a'), svar('hamn', 'Borttaget om Munkhamnen', { is_deleted: true })],
    users: [{ id: VI, username: 'Svalla' }, { id: 'u1', username: 'tom' }],
  }
})

describe('hittaIForumet', () => {
  it('hittar frågan fast orden är böjda, visar ön och säger att svaret är vårt', async () => {
    const r = await sok('ankring moja')
    expect(r.narmast).toBe(false)
    expect(r.oar).toEqual(['moja'])
    expect(r.results.map(t => t.id)).toContain('ankra')
    expect(r.results.map(t => t.id)).not.toContain('dold')
    expect(r.results.find(t => t.id === 'ankra')).toMatchObject({ author: 'Svalla', startinlagg: true, svarFranOss: true, reply_count: 1 })
  })
  it('söker i svaren, men inte i borttagna svar och inte i källornas adresser', async () => {
    expect((await sok('munkhamnen')).results.map(t => t.id)).toEqual(['ankra'])
    expect((await sok('munkhamnen')).results[0]?.excerpt.text).toContain('Munkhamnen')
    expect((await sok('munkhamnen')).results[0]?.excerpt.text).not.toContain('exempel.se')
  })
  it('ett stavfel hittar ändå rätt', async () => {
    expect((await sok('sandhamm')).results.map(t => t.id)).toEqual(['hamn'])
  })
  it('säger när ingen fråga har alla orden', async () => {
    const r = await sok('ankra motorstopp')
    expect(r.narmast).toBe(true)
    expect(r.results[0]?.id).toBe('ankra')
  })
  it('ett ord i rubriken räcker för att visa det som ligger närmast', async () => {
    const r = await sok('gästhamn göteborg elstolpe')
    expect(r.narmast).toBe(true)
    expect(r.results.map(t => t.id)).toEqual(['hamn'])
  })
  it('liknande frågor: aldrig annonser och aldrig en annan ö', async () => {
    expect((await sok('Var kan man ankra vid Möja?', true)).results.map(t => t.id)).toEqual(['ankra'])
    expect((await sok('Vad kostar gästhamnen på Utö?', true)).results).toEqual([])
  })
  it('liknande frågor: orden ska stå i rubriken, inte bara nämnas i ett svar', async () => {
    s.tabeller.forum_posts!.push(svar('hamn', 'Ta med ankare och lina när det blåser.'))
    expect((await sok('Vilket ankare och vilken lina?', true)).results.map(t => t.id)).not.toContain('hamn')
    expect((await sok('ankare lina')).results.map(t => t.id)).toContain('hamn')
  })
  it('databasfel kastas och blir aldrig "inga träffar"', async () => {
    s.fel = true
    await expect(sok('möja')).rejects.toThrow('Databasfel')
  })
})
