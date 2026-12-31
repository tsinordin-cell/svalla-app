import { existsSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { attSpara } from './utannat'

const U = 'https://svalla.se'

describe('fickan utan täckning', () => {
  it('sparar sidans egna filer en gång, och inget annat', () => {
    expect(attSpara([
      `${U}/_next/static/chunks/a.js`, `${U}/_next/static/chunks/a.js`, `${U}/_next/static/css/b.css?dpl=1`,
      `${U}/ombord/sv/hej-ut.mp3`, `${U}/api/ping`, `${U}/ombord?_rsc=x`, `${U}/ombord/ficka?l=vrango`, 'https://eu.posthog.com/e/',
    ], U)).toEqual(['/_next/static/chunks/a.js', '/_next/static/css/b.css?dpl=1'])
  })
  it('rör bara sidorna under /ombord/ och låter alltid nätet gå först', () => {
    expect(existsSync('public/ombord/sw.js')).toBe(true)
    const kod = readFileSync('public/ombord/sw.js', 'utf8')
    expect(kod).toContain("'/ombord/ficka'")
    expect(kod.indexOf('fetch(request)')).toBeLessThan(kod.indexOf('caches.open'))
    // Annars skulle en omsparning utan nät kunna ersätta den hela kopian.
    expect(kod).toContain("headers.has('x-ob-spara')")
  })
})

/** Kör sw.js på riktigt, med ett låtsat nät och en låda där sidan och en fil är sparade. */
function korSw(nat: () => Promise<string>) {
  const lyssnar = new Map<string, (e: unknown) => void>(), lada = new Map([['/ombord/ficka', 'sparad sida'], [`${U}/_next/a.js`, 'sparad fil']])
  const caches = { open: async () => ({ match: async (r: string | { url: string }) => lada.get(typeof r === 'string' ? r : r.url) }) }
  const self = { location: { origin: U }, addEventListener: (vad: string, f: (e: unknown) => void) => lyssnar.set(vad, f) }
  new Function('self', 'caches', 'fetch', 'Response', readFileSync('public/ombord/sw.js', 'utf8'))(self, caches, nat, { error: () => 'fel' })
  /** Svaret, eller undefined när sw.js låter webbläsaren sköta det själv. */
  return (url: string, mode = 'cors', huvud: Record<string, string> = {}) => {
    let svar: Promise<unknown> | undefined
    lyssnar.get('fetch')!({ request: { method: 'GET', url: U + url, mode, headers: new Headers(huvud) }, respondWith: (p: Promise<unknown>) => { svar = p } })
    return svar
  }
}

describe('sw.js', () => {
  afterEach(() => vi.useRealTimers())
  it('tar nätet när det svarar', async () => {
    const be = korSw(async () => 'från nätet')
    expect(await be('/ombord/ficka?l=vrango', 'navigate')).toBe('från nätet')
    expect(await be('/_next/a.js')).toBe('från nätet')
  })
  it('lämnar ut det sparade utan nät, och ett ärligt fel för resten', async () => {
    const be = korSw(async () => { throw new Error('inget nät') })
    expect(await be('/ombord/ficka?l=vrango', 'navigate')).toBe('sparad sida')
    expect(await be('/_next/a.js')).toBe('sparad fil')
    expect(await be('/_next/b.js')).toBe('fel')
  })
  it('väntar inte för evigt på ett nät som inte svarar', async () => {
    vi.useFakeTimers()
    const svar = korSw(() => new Promise(() => {}))('/ombord/ficka', 'navigate')
    await vi.advanceTimersByTimeAsync(5000)
    expect(await svar).toBe('sparad sida')
  })
  it('rör inte andra sidor, sidor som data, eller det som ska sparas', () => {
    const be = korSw(async () => 'från nätet')
    expect(be('/ombord/egen', 'navigate')).toBeUndefined()
    expect(be('/ombord/ficka', 'cors', { RSC: '1' })).toBeUndefined()
    expect(be('/ombord/ficka', 'cors', { 'x-ob-spara': '1' })).toBeUndefined()
  })
})
