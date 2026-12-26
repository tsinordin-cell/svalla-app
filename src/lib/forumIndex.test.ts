import { describe, expect, it, vi } from 'vitest'
vi.mock('./supabase-server', () => ({ createPublicSupabaseClient: () => { throw new Error('används inte här') } }))
import { lasVidare, oversikt, type IndexTrad } from './forumIndex'

const t = (id: string, title: string, o: Partial<IndexTrad> = {}): IndexTrad => ({
  id, title, category_id: 'segling', island_slug: null, is_solved: false, is_locked: false, reply_count: 1, last_reply_user_id: null, ...o,
})
const ALLA = [
  t('1', 'Kappseglingar i Sandhamn 2027: vilka datum gäller?'),
  t('2', 'Vad kostar en helg i Sandhamns gästhamn?', { category_id: 'hamnar-bryggor' }),
  t('3', 'Havsöring vid Dalarö: vilka regler gäller?', { category_id: 'fiske' }),
  t('4', 'Bottenfärg på ostkusten', { category_id: 'teknik-underhall', reply_count: 0 }),
]

describe('läs vidare', () => {
  it('samma ö först, aldrig frågan man läser, och inget som inte hör ihop', () => {
    const v = lasVidare(ALLA, ALLA[1]!)
    expect(v[0]?.id).toBe('1')
    expect(v.map(x => x.id)).not.toContain('2')
    expect(v.map(x => x.id)).not.toContain('4')
  })
})

describe('översikten', () => {
  it('öarna med flest frågor först, och om någon väntar på svar', () => {
    expect(oversikt(ALLA)).toEqual({ oar: ['sandhamn', 'dalaro'], vantar: true })
    expect(oversikt([t('5', 'Utan svar men löst', { reply_count: 0, is_solved: true })]).vantar).toBe(false)
  })
})
