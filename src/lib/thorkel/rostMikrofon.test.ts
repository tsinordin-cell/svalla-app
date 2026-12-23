import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  bevakaRostMikrofon,
  rostMikrofonAntal,
  slappRostMikrofon,
  slutaBevakaRostMikrofon,
  type RostMediaDevices,
} from './rostMikrofon'

function fejkSpar() {
  const lyss = new Set<() => void>()
  const spar = {
    readyState: 'live' as MediaStreamTrackState,
    stop: vi.fn(() => {
      spar.readyState = 'ended'
      for (const fn of lyss) fn()
    }),
    addEventListener: (_typ: string, fn: () => void) => { lyss.add(fn) },
  }
  return spar
}

function fejkStrom(spar = fejkSpar()) {
  return {
    getTracks: () => [spar],
    spar,
  }
}

afterEach(() => {
  slutaBevakaRostMikrofon()
})

describe('rostMikrofon', () => {
  it('sparar strömmen från getUserMedia och stoppar spåren synkront', async () => {
    const strom = fejkStrom()
    const devices: RostMediaDevices = {
      getUserMedia: vi.fn(async () => strom as unknown as MediaStream),
    }

    bevakaRostMikrofon(devices)
    const hamtad = await devices.getUserMedia({ audio: true })
    expect(hamtad).toBe(strom)
    expect(rostMikrofonAntal()).toBe(1)

    slappRostMikrofon()
    expect(strom.spar.stop).toHaveBeenCalledTimes(1)
    expect(strom.spar.readyState).toBe('ended')
    expect(rostMikrofonAntal()).toBe(0)
  })

  it('stoppar flera strömmar, till exempel förfrågan och själva samtalet', async () => {
    const forsta = fejkStrom()
    const andra = fejkStrom()
    const ko = [forsta, andra]
    const devices: RostMediaDevices = {
      getUserMedia: vi.fn(async () => ko.shift() as unknown as MediaStream),
    }

    bevakaRostMikrofon(devices)
    await devices.getUserMedia({ audio: true })
    await devices.getUserMedia({ audio: true })
    expect(rostMikrofonAntal()).toBe(2)

    slappRostMikrofon()
    expect(forsta.spar.stop).toHaveBeenCalledTimes(1)
    expect(andra.spar.stop).toHaveBeenCalledTimes(1)
  })

  it('stoppar en ström som blir klar efter att sidan redan lämnats', async () => {
    const strom = fejkStrom()
    const devices: RostMediaDevices = {
      getUserMedia: vi.fn(async () => strom as unknown as MediaStream),
    }
    vi.stubGlobal('document', { visibilityState: 'hidden', hidden: true })

    bevakaRostMikrofon(devices)
    await devices.getUserMedia({ audio: true })
    expect(strom.spar.stop).toHaveBeenCalledTimes(1)
    expect(rostMikrofonAntal()).toBe(0)
    vi.unstubAllGlobals()
  })

  it('lämnar tillbaka originalet efter slutaBevaka', async () => {
    const original = vi.fn(async () => fejkStrom() as unknown as MediaStream)
    const devices: RostMediaDevices = { getUserMedia: original }

    bevakaRostMikrofon(devices)
    expect(devices.getUserMedia).not.toBe(original)
    slutaBevakaRostMikrofon()
    expect(devices.getUserMedia).toBe(original)
  })
})
