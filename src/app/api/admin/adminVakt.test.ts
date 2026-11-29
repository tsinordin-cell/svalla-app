/**
 * Vakt för adminrutterna (2026-11-29).
 *
 * Mellanvaran skyddar bara sidorna under /admin med adminlösenordet, inte
 * /api/admin/*. Varje rutt här måste därför själv neka den som inte är admin
 * (Supabase-inloggning plus is_admin_user) eller inte har CRON_SECRET.
 * Testet läser källkoden och går rött om en ny rutt saknar kontrollen, eller
 * om tjänstenyckeln (getAdminClient) används innan kontrollen har körts.
 */
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROT = __dirname
/** Inloggningen själv och CSRF-token till formuläret är öppna med avsikt. */
const OPPNA = new Set(['auth/route.ts', 'csrf/route.ts'])

function rutter(dir: string): string[] {
  const ut: string[] = []
  for (const namn of readdirSync(dir)) {
    const p = join(dir, namn)
    if (statSync(p).isDirectory()) ut.push(...rutter(p))
    else if (namn === 'route.ts') ut.push(p)
  }
  return ut
}

const alla = rutter(ROT).map(p => ({ fil: relative(ROT, p).split('\\').join('/'), kod: readFileSync(p, 'utf8') }))
const skyddade = alla.filter(r => !OPPNA.has(r.fil))

describe('adminrutterna', () => {
  it('hittar rutterna (testet läser rätt mapp)', () => {
    expect(skyddade.length).toBeGreaterThanOrEqual(10)
  })

  for (const { fil, kod } of skyddade) {
    describe(fil, () => {
      const anvanderCron = kod.includes('process.env.CRON_SECRET')
      const anvanderAdmin = kod.includes('adminRad(')

      it('kräver admin eller CRON_SECRET', () => {
        expect(anvanderCron || anvanderAdmin).toBe(true)
        expect(kod).toMatch(/status:\s*401/)
      })

      if (anvanderAdmin && !anvanderCron) {
        it('nekar inloggade som inte är admin med 403', () => {
          expect(kod).toMatch(/is_admin/)
          expect(kod).toMatch(/status:\s*403/)
        })
      }

      if (anvanderCron) {
        it('nekar när CRON_SECRET saknas i miljön', () => {
          // "!expected ||", "!secret ||" eller "!!process.env.CRON_SECRET &&"
          expect(kod).toMatch(/!\s*(expected|secret)\s*\|\||!!process\.env\.CRON_SECRET\s*&&/)
        })
      }

      it('använder inte tjänstenyckeln före kontrollen', () => {
        const forstaNej = kod.search(/status:\s*401/)
        const tjanst = kod.indexOf('getAdminClient()')
        if (tjanst >= 0) expect(forstaNej).toBeLessThan(tjanst)
      })
    })
  }
})
