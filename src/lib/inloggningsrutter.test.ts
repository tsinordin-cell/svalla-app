import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { kraverInloggning, prefetchFor, SKYDDADE } from './inloggningsrutter'

// revision 2026-10-02: middleware.ts kan inte importera listan i dag, så testet
// läser filen som text och fäller bygget (prebuild kör vitest) om de skiljer sig.
const MIDDLEWARE = readFileSync(fileURLToPath(new URL('../middleware.ts', import.meta.url)), 'utf8')

describe('speglar src/middleware.ts', () => {
  it('PROTECTED_ROUTES har samma sökvägar som SKYDDADE', () => {
    const block = /const PROTECTED_ROUTES\s*=\s*\[([\s\S]*?)\]/.exec(MIDDLEWARE)?.[1]
    expect(block, 'PROTECTED_ROUTES hittades inte i middleware.ts').toBeTruthy()
    const rutter = [...(block ?? '').matchAll(/'([^']*)'/g)].map(m => m[1])
    expect([...rutter].sort()).toEqual([...SKYDDADE].sort())
  })
  it('samma matchning: exakt sökväg eller undersida', () => {
    expect(MIDDLEWARE).toContain("pathname === route || pathname.startsWith(route + '/')")
  })
  it('inga undantag som gör en skyddad sida publik (Planera är helt publik sedan 2026-12-17)', () => {
    expect(MIDDLEWARE).not.toMatch(/if \([^\n]+\) \{\s*isProtected = false/)
  })
  it('/planera förnyar sessionen men omdirigerar aldrig', () => {
    expect(MIDDLEWARE).toContain("const fornyUtanKrav = pathname === '/planera'")
    expect(MIDDLEWARE).toContain('if (!authenticated && fornyUtanKrav) return supabaseResponse')
  })
})

// revision 2026-10-02: listan ska ge samma svar som middleware.
describe('kraverInloggning', () => {
  it('skyddade sidor, även med query, hash och undersidor', () => {
    for (const h of ['/feed', '/feed?flik=foljer', '/profil', '/profil/installningar', '/logga',
      '/logga/manuell?plats=x', '/sparade', '/spara', '/meddelanden',
      '/meddelanden/ny?to=1', '/notiser#topp', '/min-skargard', '/check-in?place_id=1',
      '/loppis/sparat', '/loppis/mina-annonser', '/onboarding']) {
      expect(kraverInloggning(h), h).toBe(true)
    }
  })
  it('publika sidor, även de som börjar med samma bokstäver', () => {
    for (const h of ['/', '/logga-in', '/logga-in?returnTo=%2Ffeed', '/planera-tur', '/planera', '/planera?satt=farja', '/planera/ny', '/planera/kollektivt?till=grinda',
      '/planera/0b9c4f3e-1a2b-4c5d-8e9f-0123456789ab', '/sparad', '/loppis', '/upptack', '/rutter',
      '/forum/ny-trad', '/feedback', 'https://svalla.se/feed', '#feed']) {
      expect(kraverInloggning(h), h).toBe(false)
    }
  })
  it('prefetchFor: false för skyddade, annars Next standard (undefined)', () => {
    expect(prefetchFor('/feed')).toBe(false)
    expect(prefetchFor('/planera')).toBeUndefined()
    expect(prefetchFor('/planera/ny')).toBeUndefined()
    expect(prefetchFor('/upptack')).toBeUndefined()
  })
})
