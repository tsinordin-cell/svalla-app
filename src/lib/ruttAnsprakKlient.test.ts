import { describe, it, expect } from 'vitest'
import { nyckelFranUrl, ansprakRetur } from './ruttAnsprakKlient'

const giltig = 'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-AbCd' // samma teckenuppsättning som nyAnsprakNyckel() (base64url)

describe('nyckelFranUrl', () => {
  it('tar emot en base64url-nyckel', () => {
    expect(nyckelFranUrl(giltig)).toBe(giltig)
  })
  it('avvisar tomt, null och för korta värden', () => {
    expect(nyckelFranUrl(null)).toBeNull()
    expect(nyckelFranUrl(undefined)).toBeNull()
    expect(nyckelFranUrl('')).toBeNull()
    expect(nyckelFranUrl('kort')).toBeNull()
  })
  it('avvisar tecken som inte hör till base64url', () => {
    expect(nyckelFranUrl(giltig + '/')).toBeNull()
    expect(nyckelFranUrl('<script>alert(1)</script>xxxxxxx')).toBeNull()
    expect(nyckelFranUrl(giltig + '&claim=0')).toBeNull()
  })
  it('avvisar för långa värden', () => {
    expect(nyckelFranUrl('a'.repeat(201))).toBeNull()
  })
})

describe('ansprakRetur', () => {
  it('lägger nyckeln i returlänken', () => {
    expect(ansprakRetur('r1', giltig)).toBe(`/planera/r1?claim=1&k=${giltig}`)
  })
  it('utan nyckel blir länken som förut', () => {
    expect(ansprakRetur('r1', null)).toBe('/planera/r1?claim=1')
    expect(ansprakRetur('r1', 'inte/giltig')).toBe('/planera/r1?claim=1')
  })
})
