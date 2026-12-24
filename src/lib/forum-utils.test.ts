import { describe, expect, it } from 'vitest'
import { arLangText } from './forum-utils'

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
