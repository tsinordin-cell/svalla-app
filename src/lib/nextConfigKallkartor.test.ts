import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants'

/**
 * next.config.ts i de två lägena (kort 8c8b1227). De tre första fallen kommer ur den
 * oberoende granskningen 2026-12-24. Nyckeln här är påhittad.
 */
const NYCKEL = 'sntrys_lats-nyckel-for-test'
// Det enda läget med källkartor får lägga till. Övriga nycklar i next.config.ts är fria att ändra.
const TILLAGG = ['experimental', 'outputFileTracingExcludes', 'compiler', 'webpack']
const VERSION = '/x/next/dist/build|15.5.29|{"webpack":true}'
const VERSION_SOM_AV = '/x/next/dist/build|15.5.29|{"webpack":false}'
const BEROENDE_SOM_AV = { defaultWebpack: [] }

type Delconfig = { devtool: unknown; plugins: Array<{ apply?: unknown }>; cache?: Record<string, unknown> }
type Laddad = (fas: string) => Record<string, unknown> & {
  webpack?: (c: Delconfig, o: { dev: boolean; isServer: boolean; nextRuntime?: string; dir: string }) => Delconfig
  compiler?: { runAfterProductionCompile?: (m: { projectDir: string; distDir: string }) => Promise<void> }
}

async function ladda(): Promise<Laddad> {
  vi.resetModules()
  return (await import('../../next.config')).default as unknown as Laddad
}

function av() {
  vi.stubEnv('SENTRY_AUTH_TOKEN', '')
  vi.stubEnv('SENTRY_PROJECT', '')
  vi.stubEnv('VERCEL_ENV', 'preview')
}

function pa(extra: Record<string, string> = {}) {
  // Testerna ska inte hänga på att sentry-cli är installerad: programmet körs aldrig här,
  // det räcker att sökvägen pekar på en fil som går att köra.
  vi.stubEnv('SENTRY_BINARY_PATH', process.execPath)
  vi.stubEnv('SENTRY_AUTH_TOKEN', `  ${NYCKEL}  `)
  vi.stubEnv('SENTRY_PROJECT', 'provprojekt')
  vi.stubEnv('SENTRY_ORG', '')
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('SENTRY_KALLKARTOR_SERVER', '')
  for (const [k, v] of Object.entries(extra)) vi.stubEnv(k, v)
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.doUnmock('./sentryKallkartor')
  delete process.env.SVALLA_KALLKARTRAD_SKRIVEN
})

describe('next.config.ts, källkartor av', () => {
  it('ger samma config som förut: samma objekt varje gång, ingen webpack-funktion, en rad i loggen', async () => {
    av()
    const logg = vi.spyOn(console, 'log').mockImplementation(() => {})
    const config = await ladda()
    const a = config(PHASE_PRODUCTION_BUILD)
    expect(config(PHASE_PRODUCTION_BUILD)).toBe(a)
    expect(config(PHASE_DEVELOPMENT_SERVER)).toBe(a)
    // Blir den här raden röd har nextConfig fått en egen webpack-funktion. Då skriver läget med
    // källkartor över den, och anpassaCache räknar fel. Läs kommentaren vid medKallkartor i
    // next.config.ts innan testet ändras.
    expect('webpack' in a).toBe(false)
    expect(a.compiler === undefined || !('runAfterProductionCompile' in (a.compiler as object))).toBe(true)
    expect(logg).toHaveBeenCalledTimes(1)
    expect(String(logg.mock.calls[0]?.[0])).toContain('[källkartor] av')
  })
})

describe('next.config.ts, källkartor på', () => {
  it('next dev rörs inte', async () => {
    pa()
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const a = (await ladda())(PHASE_DEVELOPMENT_SERVER)
    const c: Delconfig = { devtool: 'eval-source-map', plugins: [], cache: { version: VERSION } }
    expect(a.webpack?.(c, { dev: true, isServer: false, dir: '/app' })).toBe(c)
    expect(c).toEqual({ devtool: 'eval-source-map', plugins: [], cache: { version: VERSION } })
  })

  it('standardläget: server och middleware byggs som förut, webbläsardelen får kartor och ett insticksprogram', async () => {
    av()
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const utan = (await ladda())(PHASE_PRODUCTION_BUILD)
    vi.restoreAllMocks()
    delete process.env.SVALLA_KALLKARTRAD_SKRIVEN

    pa()
    const logg = vi.spyOn(console, 'log').mockImplementation(() => {})
    const a = (await ladda())(PHASE_PRODUCTION_BUILD)
    // Inget annat än de fyra tilläggen skiljer från läget av.
    expect(Object.keys(a).filter(k => !(k in utan))).toEqual(TILLAGG.filter(k => !(k in utan)))
    expect(Object.keys(utan).filter(k => !(k in a))).toEqual([])
    for (const k of Object.keys(utan).filter(n => !TILLAGG.includes(n))) expect(JSON.stringify(a[k])).toBe(JSON.stringify(utan[k]))
    expect((a.experimental as { webpackBuildWorker?: boolean }).webpackBuildWorker).toBe(true)
    expect((a.outputFileTracingExcludes as Record<string, string[]>)['*']).toContain('.next/server/**/*.map')
    expect(String(logg.mock.calls[0]?.[0])).toBe('[källkartor] PÅ (bara webbläsardelen): kartorna laddas upp till Sentry-projektet provprojekt.')
    // Nyckeln ligger inte i det Next sparar av configen.
    expect(JSON.stringify(a)).not.toContain('lats-nyckel')

    for (const nextRuntime of ['nodejs', 'edge']) {
      const s: Delconfig = { devtool: false, plugins: [], cache: { version: VERSION, buildDependencies: { config: ['next.config.ts'] } } }
      expect(a.webpack?.(s, { dev: false, isServer: true, nextRuntime, dir: '/app' })).toBe(s)
      // Samma cache som när läget är av: versionen utan webpack-flaggan, och utan next.config som byggberoende.
      expect(s).toEqual({ devtool: false, plugins: [], cache: { version: VERSION_SOM_AV, buildDependencies: BEROENDE_SOM_AV } })
    }

    const k: Delconfig = { devtool: false, plugins: [], cache: { version: VERSION, buildDependencies: { config: ['next.config.ts'] } } }
    a.webpack?.(k, { dev: false, isServer: false, dir: '/app' })
    expect(k.devtool).toBe('hidden-source-map')
    expect(k.plugins).toHaveLength(1)
    expect(typeof k.plugins[0]?.apply).toBe('function')
    expect(k.cache).toEqual({ version: `${VERSION}|kallkartor`, buildDependencies: { config: ['next.config.ts'] } })
  })

  it('serverläget: även server och middleware får kartor, och en egen cacheversion', async () => {
    pa({ SENTRY_KALLKARTOR_SERVER: '1' })
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const a = (await ladda())(PHASE_PRODUCTION_BUILD)
    const s: Delconfig = { devtool: false, plugins: [], cache: { version: VERSION } }
    a.webpack?.(s, { dev: false, isServer: true, nextRuntime: 'nodejs', dir: '/app' })
    expect(s.devtool).toBe('source-map')
    expect(s.plugins).toHaveLength(1)
    expect(s.cache).toEqual({ version: `${VERSION}|kallkartor` })
  })

  it('går sentry-cli inte att köra byggs delen som när läget är av, med en varning i stället för ett fällt bygge', async () => {
    pa({ SENTRY_BINARY_PATH: path.join(os.tmpdir(), 'finns-inte', 'sentry-cli') })
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const varning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const a = (await ladda())(PHASE_PRODUCTION_BUILD)
    const k: Delconfig = { devtool: false, plugins: [], cache: { version: VERSION, buildDependencies: { config: ['next.config.ts'] } } }
    expect(a.webpack?.(k, { dev: false, isServer: false, dir: '/app' })).toBe(k)
    // Ingen karta och inget insticksprogram. Cachen märks som ett bygge utan kartor: sparades det
    // under kartornas version skulle senare byggen sakna kartor utan att någon märkte det.
    expect(k).toEqual({ devtool: false, plugins: [], cache: { version: VERSION_SOM_AV, buildDependencies: BEROENDE_SOM_AV } })
    expect(varning).toHaveBeenCalledTimes(1)
    expect(String(varning.mock.calls[0]?.[0])).toBe(
      '[källkartor] VARNING: webbläsardelen byggs utan källkartor, insticksprogrammet gick inte att starta. sentry-cli finns inte eller går inte att köra.',
    )
  })

  it('ett fel som råkar innehålla nyckeln skrivs utan den', async () => {
    pa()
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const varning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.doMock('./sentryKallkartor', async importOriginal => ({
      ...(await importOriginal<typeof import('./sentryKallkartor')>()),
      cliGarAttKora: () => {
        throw new Error(`gick inte med ${NYCKEL} i kommandot`)
      },
    }))
    const a = (await ladda())(PHASE_PRODUCTION_BUILD)
    const k: Delconfig = { devtool: false, plugins: [] }
    expect(() => a.webpack?.(k, { dev: false, isServer: false, dir: '/app' })).not.toThrow()
    expect(k).toEqual({ devtool: false, plugins: [] })
    const rad = String(varning.mock.calls[0]?.[0])
    expect(rad).toContain('gick inte med [nyckeln dold] i kommandot')
    expect(rad).not.toContain('lats-nyckel')
  })

  it('kroken efter kompileringen tar bort kartorna under static och skriver antalet', async () => {
    pa()
    const logg = vi.spyOn(console, 'log').mockImplementation(() => {})
    const a = (await ladda())(PHASE_PRODUCTION_BUILD)
    const rot = fs.mkdtempSync(path.join(os.tmpdir(), 'kallkartor-krok-'))
    try {
      for (const f of ['.next/static/chunks/a.js', '.next/static/chunks/a.js.map', '.next/static/css/s.css.map', '.next/server/app/page.js.map']) {
        fs.mkdirSync(path.dirname(path.join(rot, f)), { recursive: true })
        fs.writeFileSync(path.join(rot, f), 'x')
      }
      // Next anger byggmappen som hel sökväg. Båda formerna ska fungera.
      await a.compiler?.runAfterProductionCompile?.({ projectDir: rot, distDir: path.join(rot, '.next') })
      expect(fs.existsSync(path.join(rot, '.next/static/chunks/a.js'))).toBe(true)
      expect(fs.existsSync(path.join(rot, '.next/static/chunks/a.js.map'))).toBe(false)
      expect(fs.existsSync(path.join(rot, '.next/static/css/s.css.map'))).toBe(false)
      // Serverns kartor rörs inte här, de hålls utanför funktionerna på annat sätt.
      expect(fs.existsSync(path.join(rot, '.next/server/app/page.js.map'))).toBe(true)
      expect(String(logg.mock.calls.at(-1)?.[0])).toBe('[källkartor] Städat efter kompileringen: 2 källkartor låg kvar under static och togs bort. 0 ligger kvar.')
      await a.compiler?.runAfterProductionCompile?.({ projectDir: rot, distDir: '.next' })
      expect(String(logg.mock.calls.at(-1)?.[0])).toContain('0 källkartor låg kvar')
    } finally {
      fs.rmSync(rot, { recursive: true, force: true })
    }
  })
})
