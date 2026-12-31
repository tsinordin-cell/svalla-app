import { afterEach, describe, expect, it, vi } from 'vitest'
import { klang, KLOCKA_MS, klockanPa, meningNu, sattKlockan, vack } from './rost'

/** En ljudyta som bara räknar tonerna. */
function ljudyta(state: string) {
  const toner: number[] = []
  const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }
  vi.stubGlobal('AudioContext', class {
    state = state; currentTime = 0; destination = {}
    resume() { return Promise.resolve() }
    createOscillator() { return { frequency: { value: 0 }, connect: (x: unknown) => x, start: () => toner.push(1), stop() {} } }
    createGain() { return { gain: param, connect: (x: unknown) => x } }
  })
  return toner
}

describe('skeppsklockan', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('slår två sekunder före, och varken låter eller får Thorkel att vänta när den är avstängd', () => {
    const minne = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => minne.get(k) ?? null, setItem: (k: string, v: string) => void minne.set(k, v), removeItem: (k: string) => void minne.delete(k) })
    const toner = ljudyta('running')
    vack()
    expect(klockanPa()).toBe(true)
    expect(klang()).toBe(KLOCKA_MS)
    expect(toner.length).toBeGreaterThan(0)
    sattKlockan(false)
    toner.length = 0
    expect([klockanPa(), klang(), toner.length]).toEqual([false, 0, 0])
    sattKlockan(true)
    expect(klang()).toBe(KLOCKA_MS)
    // Telefonen vibrerar bara när klockan ringer, och bara där det går.
    const vibrate = vi.fn()
    vi.stubGlobal('navigator', { vibrate })
    klang()
    sattKlockan(false)
    klang()
    expect(vibrate).toHaveBeenCalledTimes(1)
  })
})

describe('texten', () => {
  it('byts när meningen börjar, aldrig mer än en tiondels sekund ifrån', () => {
    const tider = [0.05, 3.2, 7.41]
    expect([0, 3.1, 3.2, 7.3, 7.41, 60].map(s => meningNu(tider, s))).toEqual([0, 0, 1, 1, 2, 2])
  })
})
