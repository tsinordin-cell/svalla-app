import { describe, expect, it } from 'vitest'
import { arLacktLosenord, LACKT_LOSENORD_TEXT } from './lacktLosenord'

const SUPABASE_TEXT = 'Password is known to be weak and easy to guess, please choose a different one.'

describe('lacktLosenord', () => {
  it('känner igen Supabase-felet för läckt lösenord', () => {
    expect(arLacktLosenord({ code: 'weak_password', message: SUPABASE_TEXT, reasons: ['pwned'] })).toBe(true)
    expect(arLacktLosenord({ message: SUPABASE_TEXT })).toBe(true)
    expect(arLacktLosenord({ message: 'x', reasons: ['length', 'pwned'] })).toBe(true)
  })

  it('blandar inte ihop med andra fel', () => {
    expect(arLacktLosenord(null)).toBe(false)
    expect(arLacktLosenord({ message: 'Password should be at least 8 characters.', reasons: ['length'] })).toBe(false)
    expect(arLacktLosenord({ message: 'Invalid login credentials' })).toBe(false)
    expect(arLacktLosenord({ message: 'User already registered' })).toBe(false)
  })

  it('texten är på svenska och nämner inte längd', () => {
    expect(LACKT_LOSENORD_TEXT).toMatch(/Välj ett annat lösenord/)
    expect(LACKT_LOSENORD_TEXT).not.toMatch(/tecken/)
  })
})
