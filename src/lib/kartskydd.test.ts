import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  arOdefinieratIndex,
  arSakertStreck,
  arWebGLFel,
  bevakaKartfel,
  giltigtCentrum,
  kartanSitterKvar,
  streckArHelt,
  streckUttryck,
} from './kartskydd'

describe('giltigtCentrum', () => {
  it('godtar en punkt i skärgården', () => {
    expect(giltigtCentrum(18.37, 59.32)).toBe(true)
  })

  it('avvisar NaN, oändlighet och värden utanför gradnätet', () => {
    expect(giltigtCentrum(Number.NaN, 59)).toBe(false)
    expect(giltigtCentrum(18, Number.POSITIVE_INFINITY)).toBe(false)
    expect(giltigtCentrum(undefined, 59)).toBe(false)
    expect(giltigtCentrum(181, 59)).toBe(false)
    expect(giltigtCentrum(18, 91)).toBe(false)
  })
})

describe('kartanSitterKvar', () => {
  it('kräver en behållare som sitter i sidan', () => {
    expect(kartanSitterKvar(null)).toBe(false)
    expect(kartanSitterKvar({ getContainer: () => ({ isConnected: true }) })).toBe(true)
    expect(kartanSitterKvar({ getContainer: () => ({ isConnected: false }) })).toBe(false)
    expect(kartanSitterKvar({ getContainer: () => { throw new Error('borta') } })).toBe(false)
  })
})

describe('streckdata', () => {
  it('kräver minst två ändliga längder', () => {
    expect(streckArHelt([3, 2])).toBe(true)
    expect(streckArHelt([2, 0])).toBe(true)
    expect(streckArHelt([3])).toBe(false)
    expect(streckArHelt([3, Number.NaN])).toBe(false)
    expect(streckArHelt(undefined)).toBe(false)
  })

  it('bygger ett uttryck som bär med sig talen', () => {
    expect(arSakertStreck(streckUttryck([4, 3]))).toBe(true)
    expect(arSakertStreck([3, 2])).toBe(false)
    expect(arSakertStreck(streckUttryck([Number.NaN, 1]))).toBe(false)
  })
})

describe('kartstilar', () => {
  const filer = ['public/kartstil/svalla.json', 'public/kartstil/svalla-mork.json']

  it('har inget konstant line-dasharray', () => {
    for (const fil of filer) {
      const stil = JSON.parse(readFileSync(fil, 'utf8')) as {
        layers: { id: string; paint?: { 'line-dasharray'?: unknown } }[]
      }
      const streck = stil.layers.filter((lager) => lager.paint?.['line-dasharray'] !== undefined)
      expect(streck.length).toBeGreaterThan(0)
      for (const lager of streck) {
        expect(arSakertStreck(lager.paint?.['line-dasharray']), lager.id).toBe(true)
      }
    }
  })
})

describe('bevakaKartfel', () => {
  it('fångar ritfel när ett fält saknas och släpper andra fel', () => {
    let ras = 0
    const karta = {
      on() {},
      _render() {
        const tal = undefined as unknown as number[]
        return tal[0]
      },
    }
    bevakaKartfel(karta, () => { ras += 1 })
    expect(() => karta._render()).not.toThrow()
    karta._render()
    expect(ras).toBe(1)
    expect(arOdefinieratIndex(new TypeError("Cannot read properties of undefined (reading '0')"))).toBe(true)

    const annat = {
      on() {},
      _render() { throw new Error('annat') },
    }
    bevakaKartfel(annat, () => { ras += 1 })
    expect(() => annat._render()).toThrow('annat')
    expect(ras).toBe(1)
  })

  it('byter läge vid WebGL-fel och kontextförlust, inte vid ett vanligt karfel', () => {
    let ras = 0
    const lyssnare: Record<string, (handelse?: { error?: unknown }) => void> = {}
    const karta = {
      on(typ: string, fn: (handelse?: { error?: unknown }) => void) { lyssnare[typ] = fn },
      _render() {},
    }
    bevakaKartfel(karta, () => { ras += 1 })
    lyssnare.error?.({ error: new Error('Failed to load tile') })
    expect(ras).toBe(0)
    lyssnare.error?.({ error: new Error('{"message":"Failed to initialize WebGL","type":"webglcontextcreationerror"}') })
    lyssnare.webglcontextlost?.()
    expect(ras).toBe(1)
    expect(arWebGLFel(new Error('Failed to initialize WebGL'))).toBe(true)
    expect(arWebGLFel(new Error('Failed to load tile'))).toBe(false)
  })
})
