import { describe, expect, it } from 'vitest'
import { arLangText, formatForumDate, KALLOR_RE, listtext, radbrytRubrik, utdrag } from './forum-utils'

const bild = '[img:https://exempel.supabase.co/a.jpg]'

describe('arLangText', () => {
  it('fäller inte ihop en vanlig fråga eller en kort fråga med en bild', () => {
    expect(arLangText('Vilken rutt är bäst till Sandhamn? '.repeat(8))).toBe(false)
    expect(arLangText(`Vad är det här för boj?\n${bild}`)).toBe(false)
  })
  it('fäller ihop långa texter, många rader och flera bilder', () => {
    expect(arLangText('a'.repeat(521))).toBe(true)
    expect(arLangText('rad\n'.repeat(16))).toBe(true)
    expect(arLangText(`Se bilderna\n${bild}\n${bild}`)).toBe(true)
  })
})

describe('radbrytRubrik', () => {
  it('håller pilen och tankstrecket kvar på raden före', () => {
    expect(radbrytRubrik('Stockholm → Sandhamn')).toBe('Stockholm\u00A0→ Sandhamn')
    expect(radbrytRubrik('Comfort 32 — välhållen')).toBe('Comfort 32\u00A0— välhållen')
    expect(radbrytRubrik('Vaxholm-Grinda på en dag')).toBe('Vaxholm-Grinda på en dag')
  })
})

describe('utdrag', () => {
  it('visar bara orden', () => {
    expect(utdrag('**Senast utfört (2025):**\n- Ny dyna\n- Nytt segel')).toBe('Senast utfört (2025): Ny dyna Nytt segel')
    expect(utdrag('Se här ![bild](https://svalla.se/a.jpg) [trip:123]\n> @test skrev:\n> citat\n[kartan](https://svalla.se)')).toBe('Se här kartan')
    expect(utdrag('Vaxholm-Grinda, 3 * 4 = 12')).toBe('Vaxholm-Grinda, 3 * 4 = 12')
  })
})

describe('listtext', () => {
  it('visar varken källförteckningen, adresser eller bildkoder', () => {
    expect(listtext('Ja, där finns en gästhamn.\n\n**Källor, lästa 25 december 2026:**\nhttps://www.a.se/b/\nhttps://b.se/c.pdf')).toBe('Ja, där finns en gästhamn.')
    expect(listtext(`Se bilden ${bild} och https://svalla.se/guider`)).toBe('Se bilden och')
  })
  it('känner bara igen en källförteckning som står sist', () => {
    expect(KALLOR_RE.test('**Källa:**\nhttps://a.se\nmer text')).toBe(false)
    expect(KALLOR_RE.test('Källornas krog\nhttps://a.se')).toBe(false)
  })
})

describe('formatForumDate', () => {
  it('skriver året när det inte är i år', () => {
    expect(formatForumDate('2020-04-29T10:00:00Z')).toContain('2020')
    const manader = new Date(); manader.setDate(manader.getDate() - 1)
    expect(formatForumDate(manader.toISOString())).toBe('1 dag sedan')
  })
})
