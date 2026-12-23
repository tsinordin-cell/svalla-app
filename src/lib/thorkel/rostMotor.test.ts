import { describe, expect, it, vi } from 'vitest'
import { ROST_TEXT, type Taligenkanning, type TaligenkanningKonstruktor } from './rost'
import { skapaRostMotor, type RostSamtal, type RostSamtalOpts } from './rostMotor'

class FejkTal implements Taligenkanning {
  static instanser: FejkTal[] = []
  static startRaknare = 0
  lang = ''
  interimResults = false
  continuous = false
  onresult: Taligenkanning['onresult'] = null
  onend: Taligenkanning['onend'] = null
  onerror: Taligenkanning['onerror'] = null
  start() {
    FejkTal.startRaknare += 1
  }
  stop() {
    this.onend?.()
  }
  constructor() {
    FejkTal.instanser.push(this)
  }
}

function nyMotor(extra: Partial<Parameters<typeof skapaRostMotor>[0]> = {}) {
  FejkTal.instanser = []
  FejkTal.startRaknare = 0
  const fel: string[] = []
  const lagen: Array<{ aktiv: boolean; fas: string }> = []
  const motor = skapaRostMotor({
    elevenlabsPa: () => false,
    hamtaToken: async () => ({ ok: false, fel: 'saknas' }),
    startaSamtal: async () => ({ endSession: async () => {} }),
    fragaThorkel: async () => 'Svar från Thorkel',
    tala: async () => {},
    onFel: text => { fel.push(text) },
    onLage: lage => { lagen.push(lage) },
    hamtaTal: () => FejkTal as unknown as TaligenkanningKonstruktor,
    ...extra,
  })
  return { motor, fel, lagen }
}

describe('rostMotor mikrofon', () => {
  it('stoppar och visar fel när mikrofonen nekas med not-allowed', async () => {
    const { motor, fel } = nyMotor()
    await motor.vaxla()
    expect(FejkTal.startRaknare).toBe(1)
    const rec = FejkTal.instanser[0]!
    rec.onerror?.({ error: 'not-allowed' })
    rec.onend?.()
    expect(fel).toEqual([ROST_TEXT.mikrofonAv])
    expect(motor.lage()).toEqual({ aktiv: false, fas: 'vila' })
    expect(FejkTal.startRaknare).toBe(1)
  })

  it('stoppar och visar fel när mikrofonen nekas med service-not-allowed', async () => {
    const { motor, fel } = nyMotor()
    await motor.vaxla()
    const rec = FejkTal.instanser[0]!
    rec.onerror?.({ error: 'service-not-allowed' })
    rec.onend?.()
    expect(fel).toEqual([ROST_TEXT.mikrofonAv])
    expect(motor.lage().aktiv).toBe(false)
    expect(FejkTal.startRaknare).toBe(1)
  })
})

describe('rostMotor uppkoppling', () => {
  it('startar bara ett samtal vid dubbelklick under uppkoppling', async () => {
    let slapp: (samtal: RostSamtal) => void = () => {}
    const start = vi.fn((_opts: RostSamtalOpts) => new Promise<RostSamtal>(resolve => { slapp = resolve }))
    const endSession = vi.fn(async () => {})
    const { motor } = nyMotor({
      elevenlabsPa: () => true,
      hamtaToken: async () => ({ ok: true, conversationToken: 'tokentoken', signedUrl: null }),
      startaSamtal: start,
    })

    const forsta = motor.vaxla()
    const andra = motor.vaxla()
    await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(1))
    expect(motor.lage().fas).toBe('kopplar')

    slapp({ endSession })
    await forsta
    await andra
    expect(start).toHaveBeenCalledTimes(1)
    expect(motor.lage()).toEqual({ aktiv: true, fas: 'lyssnar' })
  })

  it('stänger sessionen om motorn unmountas mitt under uppkoppling', async () => {
    let slapp: (samtal: RostSamtal) => void = () => {}
    const endSession = vi.fn(async () => {})
    const start = vi.fn((_opts: RostSamtalOpts) => new Promise<RostSamtal>(resolve => { slapp = resolve }))
    const { motor } = nyMotor({
      elevenlabsPa: () => true,
      hamtaToken: async () => ({ ok: true, signedUrl: 'wss://example.test/samtal' }),
      startaSamtal: start,
    })

    const startJobb = motor.vaxla()
    await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(1))
    expect(motor.lage().fas).toBe('kopplar')
    await motor.unmount()
    slapp({ endSession })
    await startJobb
    expect(endSession).toHaveBeenCalledTimes(1)
    expect(motor.lage().aktiv).toBe(false)
  })

  it('städar och stänger samtalet vid onError', async () => {
    let opts: RostSamtalOpts | null = null
    const endSession = vi.fn(async () => {})
    const { motor, fel } = nyMotor({
      elevenlabsPa: () => true,
      hamtaToken: async () => ({ ok: true, conversationToken: 'tokentoken' }),
      startaSamtal: async (o) => {
        opts = o
        return { endSession }
      },
    })

    await motor.vaxla()
    expect(motor.lage().aktiv).toBe(true)
    opts!.onError()
    await vi.waitFor(() => expect(endSession).toHaveBeenCalledTimes(1))
    expect(fel).toEqual([ROST_TEXT.rostFel])
    expect(motor.lage()).toEqual({ aktiv: false, fas: 'vila' })
  })
})
