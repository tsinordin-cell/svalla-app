import { describe, expect, it } from 'vitest'
import { slapp, tarRorelsen } from './dragbartArk'

describe('panelen på ruttsidan', () => {
  it('drag neråt i startläget tar vi, uppåt skrollar telefonen', () => {
    expect(tarRorelsen('start', false, 0, 6)).toBe(true)
    expect(tarRorelsen('start', false, 0, -6)).toBe(false)
  })
  it('en skrollad sida skrollas alltid av telefonen', () => {
    expect(tarRorelsen('start', true, 0, 6)).toBe(false)
  })
  it('rörelser i sidled rörs inte', () => {
    expect(tarRorelsen('start', false, 9, 3)).toBe(false)
  })
  it('från helkartan tar vi båda hållen', () => {
    expect(tarRorelsen('karta', false, 0, -6)).toBe(true)
    expect(tarRorelsen('karta', false, 0, 6)).toBe(true)
  })
  it('svep avgör före läget, annars närmaste steg', () => {
    expect(slapp(20, 200, 0.8)).toBe('karta')
    expect(slapp(180, 200, -0.8)).toBe('start')
    expect(slapp(120, 200, 0)).toBe('karta')
    expect(slapp(80, 200, 0)).toBe('start')
  })
})
