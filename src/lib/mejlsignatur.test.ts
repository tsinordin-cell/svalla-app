import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Bilderna i public/mejl används inte av sajten, bara av mejlsignaturerna.
 * De ser därför oanvända ut, men tas de bort blir bilderna trasiga i alla
 * mejl som redan är skickade.
 */
describe('mejlsignaturens bilder', () => {
  it.each(['svalla-logga.png', 'instagram.png', 'facebook.png', 'linkedin.png'])('%s finns kvar', (fil) => {
    const vag = join(process.cwd(), 'public', 'mejl', fil)
    expect(existsSync(vag)).toBe(true)
    expect(readFileSync(vag).subarray(1, 4).toString()).toBe('PNG')
  })

  it('får visas inne i webbmejl', () => {
    const config = readFileSync(join(process.cwd(), 'next.config.ts'), 'utf8')
    expect(config).toMatch(/source: '\/mejl\/:path\*',\s+headers: \[\{ key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' \}\]/)
  })
})
