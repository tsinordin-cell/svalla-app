import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bearerArHemlighet, cronBehorig, hemlighetStammer } from './cronAuth'

const req = (h: Record<string, string>) => new Request('https://svalla.se/api/email/cron', { headers: h })
const HAR = dirname(fileURLToPath(import.meta.url))

describe('hemlighetStammer', () => {
  it('lika strängar stämmer, olika gör det inte', () => {
    expect(hemlighetStammer('hemligt', 'hemligt')).toBe(true)
    expect(hemlighetStammer('aaaa', 'bbbb')).toBe(false)
  })
  it('olika längd kastar inte och nekas', () => {
    expect(hemlighetStammer('kort', 'mycket-längre-hemlighet')).toBe(false)
    expect(hemlighetStammer('hemligt-extra', 'hemligt')).toBe(false)
    expect(hemlighetStammer('', 'x')).toBe(false)
  })
})

describe('bearerArHemlighet', () => {
  it('kräver exakt Bearer och hemligheten', () => {
    expect(bearerArHemlighet('Bearer hemligt', 'hemligt')).toBe(true)
    expect(bearerArHemlighet('hemligt', 'hemligt')).toBe(false)
    expect(bearerArHemlighet('Bearer fel', 'hemligt')).toBe(false)
    expect(bearerArHemlighet('Bearer hemligt ', 'hemligt')).toBe(false)
    expect(bearerArHemlighet('bearer hemligt', 'hemligt')).toBe(false)
  })
  it('utan secret släpps inget in', () => {
    expect(bearerArHemlighet('Bearer x', undefined)).toBe(false)
    expect(bearerArHemlighet('Bearer x', '')).toBe(false)
    expect(bearerArHemlighet(null, 'x')).toBe(false)
  })
})

describe('cronBehorig', () => {
  it('med CRON_SECRET räcker inte User-Agent', () => {
    expect(cronBehorig(req({ 'user-agent': 'vercel-cron/1.0' }), 'hemligt')).toBe(false)
  })
  it('med CRON_SECRET släpps rätt Bearer in', () => {
    expect(cronBehorig(req({ authorization: 'Bearer hemligt' }), 'hemligt')).toBe(true)
    expect(cronBehorig(req({ authorization: 'Bearer fel' }), 'hemligt')).toBe(false)
    expect(cronBehorig(req({ authorization: 'Bearer hemligt-extra' }), 'hemligt')).toBe(false)
  })
  // Tom sträng och inte undefined: undefined triggar standardvärdet
  // process.env.CRON_SECRET, som är satt i Vercels byggmiljö.
  it('utan CRON_SECRET: gamla beteendet (User-Agent) ligger kvar', () => {
    expect(cronBehorig(req({ 'user-agent': 'vercel-cron/1.0' }), '')).toBe(true)
    expect(cronBehorig(req({}), '')).toBe(false)
  })
})

describe('hemliga rutter jämför Bearer tidsäkert', () => {
  const medHjalp = [
    'app/api/admin/enrich-places/route.ts',
    'app/api/admin/newsletter/send/route.ts',
    'app/api/admin/refresh-place-photos/route.ts',
    'app/api/admin/komprimera-platsbilder/route.ts',
    'app/api/backfill-routes/route.ts',
    'app/api/email/welcome/route.ts',
    'app/api/push/dag-launch/route.ts',
    'app/api/push/weekly-digest/route.ts',
    'app/api/push/wrapped-notify/route.ts',
    'app/api/seo/index-bulk/route.ts',
  ]

  it('hjälparen själv använder timingSafeEqual', () => {
    const kod = readFileSync(join(HAR, 'cronAuth.ts'), 'utf8')
    expect(kod).toContain('timingSafeEqual')
    expect(kod).not.toMatch(/===\s*`Bearer/)
  })

  it('varje listad rutt anropar bearerArHemlighet', () => {
    for (const rel of medHjalp) {
      const kod = readFileSync(join(HAR, '..', rel), 'utf8')
      expect(kod, rel).toContain('bearerArHemlighet')
      expect(kod, rel).not.toMatch(/!==\s*`Bearer/)
    }
  })
})
