import { describe, expect, it } from 'vitest'
import { fast, malNu, nyKlocka } from './klocka'

const MIN = 60_000
describe('båtens klocka', () => {
  it('följer tabellen tills något annat är känt', () => {
    expect(malNu(nyKlocka(0), 10 * MIN)).toBeCloseTo(600)
    expect(malNu(nyKlocka(0, 120), 10 * MIN)).toBeCloseTo(720)
  })
  it('räknar med att en sen båt fortsätter vara sen', () => {
    // Efter 20 minuter har båten bara hunnit det den skulle ha hunnit på 17.
    const k = fast(nyKlocka(0), 20 * MIN, 17 * 60)
    expect(k.takt).toBeLessThan(0.95)
    expect(malNu(k, 30 * MIN)).toBeLessThan(27 * 60)
    expect(malNu(k, 30 * MIN)).toBeGreaterThan(25 * 60)
  })
  it('bryr sig inte om att man tryckte en kvarts minut för tidigt', () => {
    expect(fast(nyKlocka(0), 20 * MIN, 19.75 * 60).takt).toBe(1)
  })
  it('tror inte att båten är långsam för att den låg stilla vid en brygga', () => {
    let k = nyKlocka(0)
    // Tio minuter enligt tabellen, åtta minuter still, sedan enligt tabellen igen. Positionen har några sekunders fel.
    for (let s = 0; s <= 30 * 60; s += 3) k = fast(k, s * 1000, Math.min(s, 600) + Math.max(0, s - 1080) + Math.sin(s) * 9)
    expect(k.takt).toBeGreaterThan(0.97)
  })
  it('drar inga slutsatser de första minuterna och blir aldrig orimlig', () => {
    expect(fast(nyKlocka(0), 2 * MIN, 0).takt).toBe(1)
    expect(fast(nyKlocka(0), 60 * MIN, 25 * 60).takt).toBe(0.8)
  })
})
