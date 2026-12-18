import { describe, it, expect } from 'vitest'
import { strommaSvar } from './strom'

async function lasAllt(res: Response): Promise<{ text: string; tidForstaByte: number }> {
  const start = Date.now()
  const reader = res.body!.getReader()
  const dec = new TextDecoder()
  let text = ''
  let tidForstaByte = -1
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (tidForstaByte < 0) tidForstaByte = Date.now() - start
    text += dec.decode(value, { stream: true })
  }
  return { text, tidForstaByte }
}

const svar = { text: 'Hej på dig.', followUps: ['A?'], planData: null, transitData: null, platskort: [] }

describe('strommaSvar (Toms iPhone 2026-12-13: tyst anslutning i 20 s tappades)', () => {
  it('skickar första byten direkt och håller liv medan arbetet pågår', async () => {
    const res = strommaSvar(() => new Promise(r => setTimeout(() => r(svar), 120)), { hjartslagMs: 30, ordPausMs: 0 })
    expect(res.headers.get('content-type')).toContain('text/event-stream')
    const { text, tidForstaByte } = await lasAllt(res)
    expect(tidForstaByte).toBeLessThan(60)
    expect((text.match(/: tänker/g) ?? []).length).toBeGreaterThanOrEqual(3)
    expect(text).toContain('data: {"t":"Hej "}')
    expect(text).toContain('"done":true')
    expect(text).toContain('"followUps":["A?"]')
  })

  it('skickar en felhändelse i stället för att bryta anslutningen', async () => {
    const res = strommaSvar(() => Promise.reject(new Error('anthropic')), { hjartslagMs: 30, ordPausMs: 0 })
    const { text } = await lasAllt(res)
    expect(text).toContain('data: {"fel":"anthropic"}')
    expect(text).not.toContain('"done":true')
  })
})
