import { describe, expect, it } from 'vitest'
import { arPlaneradRutt, visaGlobalaKlockor } from './klockor'

// 2026-10-21: klockorna (hem, meddelanden, notiser) låg ovanpå avståndsbadgen
// i headern på en planerad rutt. Testet låser var de visas och inte.
describe('visaGlobalaKlockor', () => {
  it('visas inte för utloggade', () => {
    expect(visaGlobalaKlockor('/oar', false)).toBe(false)
  })

  it('visas inte på /planera (flikraden), guiden /planera/ny eller en planerad rutt', () => {
    expect(visaGlobalaKlockor('/planera', true)).toBe(false)
    expect(visaGlobalaKlockor('/planera/', true)).toBe(false)
    expect(visaGlobalaKlockor('/planera/ny', true)).toBe(false)
    expect(visaGlobalaKlockor('/planera/ny/', true)).toBe(false)
    expect(visaGlobalaKlockor('/planera/3f2a-1234', true)).toBe(false)
    expect(visaGlobalaKlockor('/planera/3f2a-1234/dela', true)).toBe(false)
  })

  it('döljs på en tursida (dela- och mer-knapparna sitter i hörnet)', () => {
    expect(visaGlobalaKlockor('/tur/2e9ed8ba-58db-4eee-bc35-6b5c3f746e4e', true)).toBe(false)
    expect(visaGlobalaKlockor('/tur/abc/redigera', true)).toBe(false)
    expect(visaGlobalaKlockor('/turer', true)).toBe(true)
  })

  it('döljs på sidor med egna klockor och i meddelanden', () => {
    for (const p of ['/feed', '/rutter', '/platser', '/profil', '/forum', '/u/thomas', '/sok', '/upptack', '/upptack/abc', '/insikter', '/meddelanden', '/meddelanden/42']) {
      expect(visaGlobalaKlockor(p, true), p).toBe(false)
    }
  })

  it('visas på vanliga sidor', () => {
    for (const p of ['/', '/oar', '/o/grinda', '/utflykt', '/logga/manuell', '/min-skargard', '/planerare']) {
      expect(visaGlobalaKlockor(p, true), p).toBe(true)
    }
  })
})

describe('visaGlobalaKlockor på /logga', () => {
  it('döljs på /logga (toppraden har knapparna) men inte på undersidorna', () => {
    expect(visaGlobalaKlockor('/logga', true)).toBe(false)
    expect(visaGlobalaKlockor('/logga/', true)).toBe(false)
    expect(visaGlobalaKlockor('/logga/manuell', true)).toBe(true)
  })
})

describe('arPlaneradRutt', () => {
  it('känner igen bara /planera/<id>', () => {
    expect(arPlaneradRutt('/planera/abc')).toBe(true)
    expect(arPlaneradRutt('/planera')).toBe(false)
    expect(arPlaneradRutt('/planera/ny')).toBe(false)
    expect(arPlaneradRutt('/planerare')).toBe(false)
  })
})
