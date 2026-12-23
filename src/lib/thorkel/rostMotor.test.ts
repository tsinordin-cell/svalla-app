import { afterEach, describe, expect, it, vi } from 'vitest'
import { ROST_TEXT, type Taligenkanning, type TaligenkanningKonstruktor } from './rost'
import {
  ROST_PRATAR_HALL_MS,
  ROST_TANKER_HALL_MS,
  skapaRostMotor,
  type RostSamtal,
  type RostSamtalOpts,
} from './rostMotor'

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

  it('stoppar samtalet direkt med stoppaNu utan att vänta på endSession', async () => {
    let slapp: () => void = () => {}
    const endSession = vi.fn(() => new Promise<void>(resolve => { slapp = resolve }))
    const slappMikrofon = vi.fn()
    const { motor } = nyMotor({
      elevenlabsPa: () => true,
      hamtaToken: async () => ({ ok: true, conversationToken: 'tokentoken' }),
      startaSamtal: async () => ({ endSession }),
      slappMikrofon,
    })

    await motor.vaxla()
    expect(motor.lage().aktiv).toBe(true)
    motor.stoppaNu()
    expect(motor.lage()).toEqual({ aktiv: false, fas: 'vila' })
    expect(slappMikrofon).toHaveBeenCalledTimes(1)
    expect(endSession).toHaveBeenCalledTimes(1)
    slapp()
  })

  it('visar inget fel när samtalet bryts efter att sidan lämnats', async () => {
    let opts: RostSamtalOpts | null = null
    const { motor, fel } = nyMotor({
      elevenlabsPa: () => true,
      hamtaToken: async () => ({ ok: true, conversationToken: 'tokentoken' }),
      startaSamtal: async (o) => {
        opts = o
        return { endSession: async () => {} }
      },
    })

    await motor.vaxla()
    motor.stoppaNu()
    opts!.onError()
    opts!.onDisconnect()
    expect(fel).toEqual([])
    expect(motor.lage()).toEqual({ aktiv: false, fas: 'vila' })
  })

  it('startar inte om webbläsarens lyssning efter stoppaNu', async () => {
    const { motor } = nyMotor()
    await motor.vaxla()
    expect(FejkTal.startRaknare).toBe(1)
    const rec = FejkTal.instanser[0]!
    motor.stoppaNu()
    rec.onend?.()
    expect(FejkTal.startRaknare).toBe(1)
    expect(motor.lage()).toEqual({ aktiv: false, fas: 'vila' })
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

describe('rostMotor stabilt samtalsläge', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  async function startaEleven(fragaThorkel: (text: string) => Promise<string | null> = async () => 'Svar från Thorkel') {
    let opts: RostSamtalOpts | null = null
    const { motor, lagen } = nyMotor({
      elevenlabsPa: () => true,
      hamtaToken: async () => ({ ok: true, conversationToken: 'tokentoken' }),
      startaSamtal: async (o) => {
        opts = o
        return { endSession: async () => {} }
      },
      fragaThorkel,
    })
    await motor.vaxla()
    expect(opts).not.toBeNull()
    return { motor, lagen, opts: opts! }
  }

  it('stannar på Thorkel pratar vid korta listening-blippar', async () => {
    vi.useFakeTimers()
    const { motor, opts } = await startaEleven()
    opts.onModeChange('speaking')
    expect(motor.lage().fas).toBe('pratar')

    opts.onModeChange('listening')
    opts.onModeChange('speaking')
    opts.onModeChange('listening')
    opts.onModeChange('speaking')
    expect(motor.lage().fas).toBe('pratar')

    await vi.advanceTimersByTimeAsync(ROST_PRATAR_HALL_MS - 1)
    expect(motor.lage().fas).toBe('pratar')
  })

  it('går till Lyssnar först när pausen efter talet har hållit i sig', async () => {
    vi.useFakeTimers()
    const { motor, opts } = await startaEleven()
    opts.onModeChange('speaking')
    opts.onModeChange('listening')
    expect(motor.lage().fas).toBe('pratar')

    await vi.advanceTimersByTimeAsync(ROST_PRATAR_HALL_MS)
    expect(motor.lage().fas).toBe('lyssnar')
  })

  it('behåller Thorkel tänker medan verktyget fraga_thorkel körs', async () => {
    vi.useFakeTimers()
    let slapp: (svar: string) => void = () => {}
    const { motor, opts } = await startaEleven(() => new Promise<string>(resolve => { slapp = resolve }))

    const verktyg = opts.fragaThorkel('Vilka öar är bilfria?')
    expect(motor.lage().fas).toBe('tanker')

    opts.onModeChange('listening')
    await vi.advanceTimersByTimeAsync(ROST_TANKER_HALL_MS + 50)
    expect(motor.lage().fas).toBe('tanker')

    slapp('Sandhamn och Möja saknar bilväg.')
    await verktyg
    expect(motor.lage().fas).toBe('tanker')
  })

  it('visar inte Thorkel pratar innan talet faktiskt har börjat', async () => {
    vi.useFakeTimers()
    const { motor, opts } = await startaEleven()
    await opts.fragaThorkel('Var kan jag bada på Möja?')
    expect(motor.lage().fas).toBe('tanker')

    opts.onModeChange('listening')
    expect(motor.lage().fas).toBe('tanker')

    await vi.advanceTimersByTimeAsync(ROST_TANKER_HALL_MS - 1)
    expect(motor.lage().fas).toBe('tanker')

    opts.onModeChange('speaking')
    expect(motor.lage().fas).toBe('pratar')
  })

  it('skriver inte över en påbörjad hälsning med Lyssnar när sessionen är klar', async () => {
    let opts: RostSamtalOpts | null = null
    let slapp: (samtal: RostSamtal) => void = () => {}
    const { motor } = nyMotor({
      elevenlabsPa: () => true,
      hamtaToken: async () => ({ ok: true, conversationToken: 'tokentoken' }),
      startaSamtal: (o) => {
        opts = o
        o.onModeChange('speaking')
        return new Promise<RostSamtal>(resolve => { slapp = resolve })
      },
    })

    const start = motor.vaxla()
    await vi.waitFor(() => expect(opts).not.toBeNull())
    expect(motor.lage().fas).toBe('pratar')
    slapp({ endSession: async () => {} })
    await start
    expect(motor.lage()).toEqual({ aktiv: true, fas: 'pratar' })
  })
})
