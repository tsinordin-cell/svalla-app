import { beforeEach, describe, expect, it, vi } from 'vitest'
import { avbrutenResa, glomResa, nyligenHort, sparaHort, sparaResa } from './minne'

const NU = 1_800_000_000_000, MIN = 60_000
const resa = { l: 'vaxholm', r: 'ut', t: '55', s: 'sv', barn: false, satt: 'gps', fran: NU, horda: ['hej', 'gata'] } as const

describe('det telefonen minns', () => {
  const minne = new Map<string, string>()
  beforeEach(() => {
    minne.clear()
    vi.stubGlobal('localStorage', { getItem: (k: string) => minne.get(k) ?? null, setItem: (k: string, v: string) => void minne.set(k, v), removeItem: (k: string) => void minne.delete(k) })
  })
  it('fortsätter resan om sidan laddas om, men inte nästa dag', () => {
    sparaResa({ ...resa, horda: [...resa.horda] }, NU)
    expect(avbrutenResa(NU + 5 * MIN)?.horda).toEqual(['hej', 'gata'])
    expect(avbrutenResa(NU + 100 * MIN)).toBeNull()
    glomResa()
    expect(avbrutenResa(NU + 5 * MIN)).toBeNull()
  })
  it('börjar hellre om än kraschar när det sparade är trasigt', () => {
    for (const x of ['{', 'null', '[]', '{"vid":1}', JSON.stringify({ ...resa, vid: NU, horda: [1] }), JSON.stringify({ ...resa, vid: NU, s: 'fr' }), JSON.stringify({ ...resa, vid: NU, l: 'finnsinte' }), JSON.stringify({ ...resa, vid: NU, t: '999' })]) {
      minne.set('ob-resa', x)
      expect(avbrutenResa(NU + MIN)).toBeNull()
    }
  })
  it('minns vad man hörde på vägen ut i några dagar, per linje', () => {
    sparaHort('sandhamn', ['berghamn'], NU)
    sparaHort('vrango', ['aspero'], NU)
    expect(nyligenHort('sandhamn', NU + 60 * MIN)).toEqual(['berghamn'])
    expect(nyligenHort('vaxholm', NU)).toEqual([])
    expect(nyligenHort('sandhamn', NU + 5 * 86_400_000)).toEqual([])
  })
})
