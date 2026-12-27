import { describe, it, expect } from 'vitest'
import { islandsAlongRoute, sjoledFor } from './islandsAlongRoute'
import { findSeaPath } from './seaPathfinder'
import { DEPARTURES, hamnMedId } from './planner-client'
import tidigare from './data/hamnar-tidigare-lagen.json'
import fardiga from './data/precomputed-routes.json'

// Öar mätta mot sjöleden med 2 km-gränsen (2026-12-13).
describe('islandsAlongRoute med sjöled', () => {
  it('Strömkajen → Möja: Vindö borta, Tynningö kvar (leden går längs dess strand), målet Möja kvar', () => {
    const path = findSeaPath(59.3238, 18.0776, 59.404027, 18.874767)
    const namn = islandsAlongRoute(59.3238, 18.0776, 59.404027, 18.874767, { path }).map(o => o.name)
    expect(namn).toContain('Möja')
    expect(namn).not.toContain('Vindö')
    expect(namn).toContain('Tynningö')
  })

  it('ingen ö ligger mer än 2 km från leden', () => {
    const path = findSeaPath(59.352, 18.118, 59.2552, 18.4777)
    for (const o of islandsAlongRoute(59.352, 18.118, 59.2552, 18.4777, { path })) {
      expect(o.distKm).toBeLessThanOrEqual(2)
    }
  })

  it('målön klipps inte bort när listan är full (Strömkajen → Sandhamn)', () => {
    const path = findSeaPath(59.3289, 18.0761, 59.2879, 18.9108)
    const oar = islandsAlongRoute(59.3289, 18.0761, 59.2879, 18.9108, { path })
    expect(oar.length).toBeLessThanOrEqual(8)
    expect(oar.map(o => o.name)).toContain('Sandhamn')
  })

  // 2026-12-27: hamnarna flyttades till sina bryggor. På stora öar ligger
  // bryggan utanför den klippta strandlinjen (Linanäs 4,6 km från närmaste
  // strandpunkt för Ljusterö), och målön föll bort: Ljusterö saknades på 42 av
  // 56 rutter dit, och Singö, Ingarö och Mörkö stod kvar utan att räknas som
  // mål. Testerna ovan har egna koordinater och såg det inte. Här prövas
  // planerarens egna hamnar, alla som har en ösida.
  it('målhamnens ö är alltid målö, från Strömkajen till varje hamn med ösida', () => {
    // Vägarna läses ur de färdigräknade rutterna: en sökning till en hamn i
    // Mälaren letar igenom hela skärgården innan den ger upp.
    type Rutt = { from: { name: string }; to: { name: string }; waypoints: Array<[number, number]> }
    const rutter = (fardiga as unknown as { routes: Rutt[] }).routes
    const start = hamnMedId('stromkajen')!
    const fel: string[] = []
    let provade = 0
    for (const mal of DEPARTURES) {
      if (mal.id === start.id) continue
      const dit = rutter.find(r => r.from.name === start.name && r.to.name === mal.name)?.waypoints
      const hem = dit ? null : rutter.find(r => r.from.name === mal.name && r.to.name === start.name)?.waypoints
      const path = dit ?? (hem ? [...hem].reverse() : null)
      if (!path || path.length < 2) continue
      const egen = islandsAlongRoute(mal.lat + 0.01, mal.lng, mal.lat, mal.lng, { path: [[mal.lat + 0.01, mal.lng], [mal.lat, mal.lng]], limit: 99 })
        .some(o => o.name === mal.name)
      if (!egen) continue // hamnen har ingen ösida med samma namn
      provade++
      const o = islandsAlongRoute(start.lat, start.lng, mal.lat, mal.lng, { path }).find(x => x.name === mal.name)
      if (!o) fel.push(`${mal.id}: ön saknas`)
      else if (o.distKm !== 0 || o.t !== 1) fel.push(`${mal.id}: med, men inte som mål`)
    }
    expect(provade).toBeGreaterThanOrEqual(30)
    expect(fel).toEqual([])
  })

  it('en sparad rutt med hamnens gamla koordinat får också sin målö (Ljusterö, Vaxholm)', () => {
    const gamla = (tidigare as unknown as { hamnar: Record<string, Array<[number, number]>> }).hamnar
    const start = hamnMedId('stromkajen')!
    for (const id of ['ljustero', 'vaxholm']) {
      const [lat, lng] = gamla[id]![0]!
      const path = findSeaPath(start.lat, start.lng, lat, lng)
      const o = islandsAlongRoute(start.lat, start.lng, lat, lng, { path }).find(x => x.name === hamnMedId(id)!.name)
      expect(o, id).toBeDefined()
      expect(o!.t, id).toBe(1)
    }
  })

  it('utan sjöled gäller det gamla sättet (rät linje, 5 km)', () => {
    const oar = islandsAlongRoute(59.3238, 18.0776, 59.404027, 18.874767)
    expect(oar.map(o => o.name)).toContain('Vindö')
  })

  it('sjoledFor: sparad led först, rät linje när rakna är false', () => {
    const r = { start_lat: 1, start_lng: 2, end_lat: 3, end_lng: 4 }
    expect(sjoledFor({ ...r, cached_path: [[1, 2], [2, 3], [3, 4]] })).toHaveLength(3)
    expect(sjoledFor({ ...r, cached_path: null }, { rakna: false })).toEqual([[1, 2], [3, 4]])
  })
})
