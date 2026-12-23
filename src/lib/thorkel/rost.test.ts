import { describe, expect, it } from 'vitest'
import { arMikrofonNekad, lasGuideStrom, rostLageText, rostTexterUtanStreck, talbarText, THORKEL_ROST_PROMPT, ROST_TEXT } from './rost'

describe('talbarText', () => {
  it('tar bort länkar, fetstil och adresser', () => {
    expect(talbarText('Åk till **Sandhamn**. Se [platssidan](https://svalla.se/upptack/abc).'))
      .toBe('Åk till Sandhamn. Se platssidan.')
  })

  it('lämnar vanlig text orörd', () => {
    expect(talbarText('Möja ligger still i kväll.')).toBe('Möja ligger still i kväll.')
  })
})

describe('arMikrofonNekad', () => {
  it('känner igen nekad och blockerad mikrofon', () => {
    expect(arMikrofonNekad('not-allowed')).toBe(true)
    expect(arMikrofonNekad('service-not-allowed')).toBe(true)
    expect(arMikrofonNekad('no-speech')).toBe(false)
    expect(arMikrofonNekad(undefined)).toBe(false)
  })
})

describe('röstcopy', () => {
  it('saknar tankstreck', () => {
    expect(rostTexterUtanStreck()).toBe(true)
    expect(ROST_TEXT.knapp).toBe('Prata med Thorkel')
    expect(ROST_TEXT.skriv).toBe('Skriv i stället')
    expect(rostLageText('lyssnar')).toBe('Lyssnar')
    expect(rostLageText('pratar')).toBe('Thorkel pratar')
    expect(THORKEL_ROST_PROMPT).toContain('fraga_thorkel')
  })
})

describe('lasGuideStrom', () => {
  it('samlar text, följdfrågor och platskort', async () => {
    const body = [
      ': tänker',
      '',
      'data: {"t":"Hej "}',
      '',
      'data: {"t":"på dig."}',
      '',
      'data: {"done":true,"followUps":["Nästa?"],"planData":null,"transitData":null,"platskort":[{"id":"1","namn":"Krogen"}]}',
      '',
    ].join('\n')
    const res = new Response(body, { headers: { 'content-type': 'text/event-stream' } })
    const svar = await lasGuideStrom(res)
    expect(svar.content).toBe('Hej på dig.')
    expect(svar.followUps).toEqual(['Nästa?'])
    expect(svar.platskort).toEqual([{ id: '1', namn: 'Krogen' }])
    expect(svar.fel).toBeUndefined()
  })

  it('läser felhändelsen', async () => {
    const res = new Response('data: {"fel":"anthropic"}\n\n', { headers: { 'content-type': 'text/event-stream' } })
    const svar = await lasGuideStrom(res)
    expect(svar.fel).toBe('anthropic')
  })
})
