import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setPendingAction, takePendingAction, vantandeTillKonto, KONTO_NYCKEL } from './pendingAction'

// Testerna körs utan webbläsare: ett enkelt localStorage räcker.
const lager = new Map<string, string>()
globalThis.localStorage = {
  getItem: (k: string) => lager.get(k) ?? null,
  setItem: (k: string, v: string) => { lager.set(k, v) },
  removeItem: (k: string) => { lager.delete(k) },
  clear: () => lager.clear(),
  key: () => null,
  length: 0,
} as Storage

function konto(meta: Record<string, unknown> | undefined) {
  const updateUser = vi.fn(async () => ({ error: null }))
  return { user: { user_metadata: meta }, supabase: { auth: { updateUser } }, updateUser }
}

beforeEach(() => lager.clear())

describe('pendingAction i samma webbläsare', () => {
  it('utför en gång och rensar', () => {
    setPendingAction('save_place', 'p1')
    expect(takePendingAction('save_place', 'p1')).toBe(true)
    expect(takePendingAction('save_place', 'p1')).toBe(false)
  })
  it('lämnar en avsikt för något annat orörd', () => {
    setPendingAction('save_place', 'p1')
    expect(takePendingAction('save_place', 'p2')).toBe(false)
    expect(takePendingAction('save_island', 'p1')).toBe(false)
    expect(takePendingAction('save_place', 'p1')).toBe(true)
  })
  it('struntar i en avsikt äldre än 24 timmar', () => {
    lager.set('svalla_pending_action', JSON.stringify({ type: 'save_place', slug: 'p1', at: Date.now() - 25 * 3600_000 }))
    expect(takePendingAction('save_place', 'p1')).toBe(false)
  })
})

describe('avsikten följer med kontot', () => {
  it('vantandeTillKonto ger avsikten när den är färsk, annars inget', () => {
    expect(vantandeTillKonto()).toEqual({})
    setPendingAction('save_island', 'grinda')
    const d = vantandeTillKonto()
    expect(d[KONTO_NYCKEL]).toMatchObject({ type: 'save_island', slug: 'grinda' })
    lager.set('svalla_pending_action', JSON.stringify({ type: 'save_island', slug: 'grinda', at: Date.now() - 25 * 3600_000 }))
    expect(vantandeTillKonto()).toEqual({})
  })

  it('annan webbläsare: tom localStorage, kontots kopia utförs och rensas', () => {
    const k = konto({ [KONTO_NYCKEL]: { type: 'save_place', slug: 'p1', at: Date.now() } })
    expect(takePendingAction('save_place', 'p1', k)).toBe(true)
    expect(k.updateUser).toHaveBeenCalledWith({ data: { [KONTO_NYCKEL]: null } })
  })

  it('samma webbläsare: båda kopiorna rensas, så den inte utförs igen på en annan enhet', () => {
    setPendingAction('save_place', 'p1')
    const k = konto({ [KONTO_NYCKEL]: { type: 'save_place', slug: 'p1', at: Date.now() } })
    expect(takePendingAction('save_place', 'p1', k)).toBe(true)
    expect(k.updateUser).toHaveBeenCalledTimes(1)
    expect(lager.size).toBe(0)
  })

  it('redan sparad (anrop för att städa): kontots kopia rensas också', () => {
    const k = konto({ [KONTO_NYCKEL]: { type: 'save_island', slug: 'grinda', at: Date.now() } })
    takePendingAction('save_island', 'grinda', k)
    expect(k.updateUser).toHaveBeenCalledTimes(1)
  })

  it('kontots kopia för en annan sida: inget utförs, inget rensas', () => {
    const k = konto({ [KONTO_NYCKEL]: { type: 'save_place', slug: 'p2', at: Date.now() } })
    expect(takePendingAction('save_place', 'p1', k)).toBe(false)
    expect(k.updateUser).not.toHaveBeenCalled()
  })

  it('gammal kopia på kontot: utförs inte men rensas', () => {
    const k = konto({ [KONTO_NYCKEL]: { type: 'save_place', slug: 'p1', at: Date.now() - 25 * 3600_000 } })
    expect(takePendingAction('save_place', 'p1', k)).toBe(false)
    expect(k.updateUser).toHaveBeenCalledTimes(1)
  })

  it('rensad kopia (null) och konto utan metadata: inget händer', () => {
    expect(takePendingAction('save_place', 'p1', konto({ [KONTO_NYCKEL]: null }))).toBe(false)
    expect(takePendingAction('save_place', 'p1', konto(undefined))).toBe(false)
    expect(takePendingAction('save_place', 'p1', { user: null })).toBe(false)
  })
})
