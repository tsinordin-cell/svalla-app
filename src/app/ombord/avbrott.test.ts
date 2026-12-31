import { describe, expect, it, vi } from 'vitest'
import { flyttaIhop, mitten } from './fardplan'

/** En spelare som telefonen kan stoppa. Under ett samtal säger den nej till att spela. */
class Spelare {
  static alla: Spelare[] = []
  static samtal = false
  paused = true; ended = false; currentTime = 0; muted = false; duration = 30; src = ''; hordes = 0
  private lyss: Record<string, Array<() => void>> = {}
  constructor() { Spelare.alla.push(this) }
  addEventListener(n: string, f: () => void) { (this.lyss[n] ??= []).push(f) }
  removeEventListener(n: string, f: () => void) { this.lyss[n] = (this.lyss[n] ?? []).filter(x => x !== f) }
  private sag(n: string) { for (const f of [...(this.lyss[n] ?? [])]) f() }
  play() {
    if (Spelare.samtal) return Promise.reject(new Error('samtal'))
    this.paused = false
    if (!this.muted) this.hordes++
    this.sag('playing')
    return Promise.resolve()
  }
  pause() { if (!this.paused) { this.paused = true; this.sag('pause') } }
}
const vanta = (ms: number) => new Promise(r => setTimeout(r, ms))

describe('när telefonen stoppar ljudet', () => {
  it('är tyst när hörlurarna åker ur, men fortsätter efter ett samtal', async () => {
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('Audio', Spelare)
    vi.stubGlobal('localStorage', { getItem: () => 'av', setItem() {}, removeItem() {} })
    vi.stubGlobal('requestAnimationFrame', () => 0)
    vi.stubGlobal('cancelAnimationFrame', () => {})
    const { las, tyst } = await import('./rost')
    const spela = async () => {
      const svar: string[] = []
      las({ nyckel: 'sv-kastell-ut', rader: ['a'], sprak: 'sv', ljud: true, vidMening() {}, klar: () => svar.push('klar'), stoppad: () => svar.push('stoppad') })
      await vanta(20)
      const a = Spelare.alla.at(-1)!
      a.currentTime = 8; a.hordes = 0
      return { a, svar }
    }
    const lurar = await spela()
    lurar.a.pause()
    await vanta(3300)
    expect([lurar.svar, lurar.a.hordes, lurar.a.paused, lurar.a.muted]).toEqual([['stoppad'], 0, true, false])

    const ringer = await spela()
    Spelare.samtal = true
    ringer.a.pause()
    await vanta(3300)
    Spelare.samtal = false
    await vanta(1700)
    expect([ringer.svar, ringer.a.hordes, ringer.a.paused]).toEqual([[], 1, false])
    tyst()
  }, 15_000)
})

describe('lyssna ihop när båten inte är där klockan tror', () => {
  it('flyttar bara hela minuter, och aldrig när telefonerna kan komma fram till olika svar', () => {
    expect([0, 1.4, -1.4, 1.6, -5.5].map(flyttaIhop)).toEqual([0, 0, 0, 0, 0])
    expect([1.7, 2.3, -5.1, -12].map(flyttaIhop)).toEqual([2, 2, -5, -12])
  })
  it('låter inte en konstig position flytta tiden', () => {
    expect(mitten([-0.1, 9, 0])).toBe(0)
    expect(mitten([])).toBe(0)
  })
})
