import { describe, it, expect } from 'vitest'
import { hamtaAllaSidor } from './hamtaAllaSidor'

const tabell = Array.from({ length: 2071 }, (_, i) => ({ id: i }))
const fraga = (fran: number, till: number) =>
  Promise.resolve({ data: tabell.slice(fran, Math.min(till + 1, fran + 1000)), error: null })

describe('hamtaAllaSidor', () => {
  it('hämtar alla rader över taket på 1000', async () => {
    const { data } = await hamtaAllaSidor(fraga)
    expect(data).toHaveLength(2071)
    expect(new Set(data!.map((r) => r.id)).size).toBe(2071)
  })
  it('stannar efter en kort sida', async () => {
    let anrop = 0
    await hamtaAllaSidor((f, t) => { anrop++; return Promise.resolve({ data: tabell.slice(0, 5), error: null }) })
    expect(anrop).toBe(1)
  })
  it('skickar vidare fel', async () => {
    const { data, error } = await hamtaAllaSidor(() => Promise.resolve({ data: null, error: { message: 'x' } }))
    expect(data).toBeNull()
    expect(error?.message).toBe('x')
  })
})
