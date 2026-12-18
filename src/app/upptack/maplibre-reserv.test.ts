import { describe, it, expect } from 'vitest'
import { reservOmOpenFreeMapFaller, RESERV_KALLA } from './maplibre'

function falskKarta() {
  const lyss: Record<string, Array<(h: Record<string, unknown>) => void>> = {}
  const kallor: Record<string, object> = {}
  const lager: Array<{ id: string; type: string; fore?: string }> = [{ id: 'background', type: 'background' }, { id: 'water', type: 'fill' }]
  return {
    lyss, kallor, lager,
    on: (t: string, fn: (h: Record<string, unknown>) => void) => { (lyss[t] ??= []).push(fn) },
    skicka: (t: string, h: Record<string, unknown> = {}) => lyss[t]?.forEach((f) => f(h)),
    getSource: (id: string) => kallor[id],
    addSource: (id: string, k: object) => { kallor[id] = k },
    getLayer: (id: string) => lager.find((l) => l.id === id),
    addLayer: (l: object, fore?: string) => { lager.push({ ...(l as { id: string; type: string }), fore }) },
    getStyle: () => ({ layers: lager }),
  }
}

describe('reserv när OpenFreeMap faller', () => {
  it('lägger OSM-raster ovanför bakgrunden när huvudkällan felar från start', () => {
    const k = falskKarta(); reservOmOpenFreeMapFaller(k)
    k.skicka('error', { sourceId: 'openmaptiles' })
    expect(k.kallor[RESERV_KALLA]).toBeTruthy()
    expect(k.lager.find((l) => l.id === RESERV_KALLA)?.fore).toBe('water')
  })
  it('gör inget om rutor redan har laddats (enstaka fel)', () => {
    const k = falskKarta(); reservOmOpenFreeMapFaller(k)
    k.skicka('data', { sourceId: 'openmaptiles', dataType: 'source', tile: {} })
    k.skicka('error', { sourceId: 'openmaptiles' })
    expect(k.kallor[RESERV_KALLA]).toBeUndefined()
  })
  it('bryr sig inte om fel från andra källor', () => {
    const k = falskKarta(); reservOmOpenFreeMapFaller(k)
    k.skicka('error', { sourceId: 'platser' })
    expect(k.kallor[RESERV_KALLA]).toBeUndefined()
  })
})
