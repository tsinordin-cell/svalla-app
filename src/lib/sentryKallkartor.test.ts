import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSentryBuildPluginManager } from '@sentry/bundler-plugin-core'
import {
  kallkartDevtool,
  kallkartLage,
  kallkartRad,
  kartorForDel,
  kartorUtanforFunktionerna,
  rensaKallvag,
  sentryPluginInstallningar,
  utanNyckel,
} from './sentryKallkartor'

// Låtsasvärden. Ingen riktig nyckel får någonsin stå i en testfil.
const NYCKEL = 'sntrys_lats-nyckel-for-test'
const PA = { SENTRY_AUTH_TOKEN: NYCKEL, SENTRY_PROJECT: 'provprojekt', VERCEL_ENV: 'production' }

describe('kallkartLage', () => {
  it('är av när inget är satt, och säger vad som saknas', () => {
    expect(kallkartLage({})).toEqual({
      pa: false,
      saknas: ['SENTRY_AUTH_TOKEN', 'SENTRY_PROJECT', 'VERCEL_ENV=production'],
    })
  })

  it('är av i förhandsversioner även med nyckel och projekt', () => {
    expect(kallkartLage({ ...PA, VERCEL_ENV: 'preview' })).toEqual({ pa: false, saknas: ['VERCEL_ENV=production'] })
  })

  it('är av med nyckel men utan projekt', () => {
    expect(kallkartLage({ ...PA, SENTRY_PROJECT: '  ' })).toEqual({ pa: false, saknas: ['SENTRY_PROJECT'] })
  })

  it('är på i produktion med nyckel och projekt, organisationen är frivillig', () => {
    expect(kallkartLage(PA)).toEqual({ pa: true, projekt: 'provprojekt', org: undefined, server: false })
    expect(kallkartLage({ ...PA, SENTRY_ORG: ' svalla ' })).toEqual({ pa: true, projekt: 'provprojekt', org: 'svalla', server: false })
  })

  it('serverdelen får kartor bara när den begärs uttryckligen', () => {
    const utan = kallkartLage(PA)
    const med = kallkartLage({ ...PA, SENTRY_KALLKARTOR_SERVER: '1' })
    const fel = kallkartLage({ ...PA, SENTRY_KALLKARTOR_SERVER: 'ja' })
    if (!utan.pa || !med.pa || !fel.pa) throw new Error('läget ska vara på')
    expect([kartorForDel(utan, false), kartorForDel(utan, true)]).toEqual([true, false])
    expect([kartorForDel(med, false), kartorForDel(med, true)]).toEqual([true, true])
    expect(kartorForDel(fel, true)).toBe(false)
  })
})

describe('kallkartRad', () => {
  it('nämner aldrig nyckelns värde', () => {
    const pa = kallkartRad(kallkartLage(PA))
    const av = kallkartRad(kallkartLage({ SENTRY_AUTH_TOKEN: NYCKEL }))
    expect(pa).toBe('[källkartor] PÅ (bara webbläsardelen): kartorna laddas upp till Sentry-projektet provprojekt.')
    expect(kallkartRad(kallkartLage({ ...PA, SENTRY_KALLKARTOR_SERVER: '1' }))).toContain('webbläsardelen, serverdelen och middleware')
    expect(av).toBe('[källkartor] av, bygget är som vanligt. Saknas: SENTRY_PROJECT, VERCEL_ENV=production.')
    expect(pa + av).not.toContain(NYCKEL)
  })
})

describe('utanNyckel', () => {
  it('döljer den givna nyckeln och allt som ser ut som en Sentry-nyckel', () => {
    const text = `401 för ${NYCKEL}, även sntryu_abc123DEF och sntrys_eyJpYXQiOjE3.xyz_-=`
    const ut = utanNyckel(text, NYCKEL)
    expect(ut).not.toContain('sntry')
    expect(ut).toContain('[nyckeln dold]')
  })

  it('rör inte texten när nyckeln är tom', () => {
    expect(utanNyckel('vanligt fel', '')).toBe('vanligt fel')
  })
})

describe('rensaKallvag och kallkartDevtool', () => {
  it('tar bort webpacks förled', () => {
    expect(rensaKallvag('webpack://_N_E/src/app/page.tsx')).toBe('src/app/page.tsx')
    expect(rensaKallvag('webpack://annat/x.ts')).toBe('annat/x.ts')
    expect(rensaKallvag('src/lib/a.ts')).toBe('src/lib/a.ts')
  })

  it('ger webbläsardelen en karta utan hänvisning i kodfilen', () => {
    expect(kallkartDevtool(true)).toBe('source-map')
    expect(kallkartDevtool(false)).toBe('hidden-source-map')
  })
})

describe('sentryPluginInstallningar', () => {
  const lage = kallkartLage(PA)
  if (!lage.pa) throw new Error('läget ska vara på i testet')

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('serverdelen: laddar upp server-mappen och tar inte bort några kartor', () => {
    const o = sentryPluginInstallningar(lage, { isServer: true, nextRuntime: 'nodejs', dir: '/app' }, NYCKEL)
    expect(o.sourcemaps?.assets).toEqual(['/app/.next/server/**'])
    expect(o.sourcemaps?.ignore).toEqual([])
    expect(o.sourcemaps?.filesToDeleteAfterUpload).toBeUndefined()
  })

  it('webbläsardelen: laddar upp chunks, hoppar över ramverkets filer och tar bort kartorna efteråt', () => {
    const o = sentryPluginInstallningar(lage, { isServer: false, dir: 'C:\\app', distDir: 'ut' }, NYCKEL)
    expect(o.sourcemaps?.assets).toEqual(['C:/app/ut/static/chunks/**'])
    expect(o.sourcemaps?.ignore).toEqual([
      'C:/app/ut/static/chunks/framework-*',
      'C:/app/ut/static/chunks/framework.*',
      'C:/app/ut/static/chunks/polyfills-*',
      'C:/app/ut/static/chunks/webpack-*',
    ])
    expect(o.sourcemaps?.filesToDeleteAfterUpload).toEqual([
      'C:/app/ut/static/**/*.js.map',
      'C:/app/ut/static/**/*.mjs.map',
      'C:/app/ut/static/**/*.cjs.map',
      'C:/app/ut/static/**/*.css.map',
    ])
  })

  it('ett uppladdningsfel blir en varning utan nyckel, inget kastas', () => {
    const varning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const o = sentryPluginInstallningar(lage, { isServer: true, nextRuntime: 'edge', dir: '/app' }, NYCKEL)
    expect(() => o.errorHandler?.(new Error(`401 Unauthorized, token ${NYCKEL}`))).not.toThrow()
    expect(varning).toHaveBeenCalledTimes(1)
    const rad = String(varning.mock.calls[0]?.[0])
    expect(rad).toContain('middleware kunde inte laddas upp')
    expect(rad).toContain('Bygget fortsätter')
    expect(rad).not.toContain(NYCKEL)
  })

  it('varningen har inte med kommandots långa huvudrader', () => {
    const varning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const o = sentryPluginInstallningar(lage, { isServer: true, dir: '/app' }, NYCKEL)
    o.errorHandler?.(new Error('Command --header sentry-trace:abc-def-1 --header baggage:a=b,c=d sourcemaps upload /tmp/x failed with exit code 1'))
    expect(String(varning.mock.calls[0]?.[0])).toContain('Command sourcemaps upload /tmp/x failed with exit code 1')
  })

  it('insticksprogrammet tolkar inställningarna som tänkt, även på Vercel', () => {
    // På Vercel registrerar insticksprogrammet annars en "deploy" och läser
    // commits, även när ingen release skapas (bundler-plugin-core 3.6.1).
    vi.stubEnv('VERCEL', '1')
    vi.stubEnv('VERCEL_GIT_COMMIT_SHA', '0123456789abcdef0123456789abcdef01234567')
    vi.stubEnv('VERCEL_GIT_REPO_OWNER', 'agare')
    vi.stubEnv('VERCEL_GIT_REPO_SLUG', 'repo')
    vi.stubEnv('VERCEL_TARGET_ENV', 'production')
    const o = sentryPluginInstallningar(lage, { isServer: false, dir: '/app' }, NYCKEL)
    const n = createSentryBuildPluginManager(o, { buildTool: 'webpack', loggerPrefix: '[test]' }).normalizedOptions
    expect(n.telemetry).toBe(false)
    expect(n.release.inject).toBe(false)
    expect(n.release.create).toBe(false)
    expect(n.release.finalize).toBe(false)
    expect(n.release.setCommits).toBeFalsy()
    expect(n.release.deploy).toBeFalsy()
    expect(n.project).toBe('provprojekt')
  })
})

describe('kartorUtanforFunktionerna', () => {
  it('pekar på serverns kartor i byggmappen', () => {
    expect(kartorUtanforFunktionerna()).toEqual(['.next/server/**/*.map'])
    expect(kartorUtanforFunktionerna('ut\\bygg')).toEqual(['ut/bygg/server/**/*.map'])
  })
})
