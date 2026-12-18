import { describe, expect, it } from 'vitest'
import { HANTVERKARE, visadEpost, type Hantverkare } from './hantverkare-data'

const post = (epost?: string) => ({ epost } as Hantverkare)

describe('visadEpost (GDPR-linjen, alternativ 1)', () => {
  it('visar funktionsadresser', () => {
    expect(visadEpost(post('info@foretag.se'))).toBe('info@foretag.se')
    expect(visadEpost(post('Kontakt@foretag.se'))).toBe('Kontakt@foretag.se')
  })
  it('döljer namngivna adresser och privata brevlådor', () => {
    expect(visadEpost(post('soren@foretag.se'))).toBeUndefined()
    expect(visadEpost(post('info@gmail.com'))).toBeUndefined()
    expect(visadEpost(post('firmanamn@gmail.com'))).toBeUndefined()
    expect(visadEpost(post(undefined))).toBeUndefined()
  })
  it('släpper inte igenom en enda namngiven adress ur registret', () => {
    const visade = HANTVERKARE.map(visadEpost).filter(Boolean) as string[]
    for (const e of visade) expect(e.split('@')[0]).toMatch(/^(info|kontakt|post|order|offert|bokning|kundtjanst|service|office|kontoret|mail|hej|hello)$/i)
  })
})
