import { describe, it, expect } from 'vitest'
import { islandsAlongRoute, sjoledFor } from './islandsAlongRoute'
import { findSeaPath } from './seaPathfinder'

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
