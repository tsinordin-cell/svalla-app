import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { inloggningsMal, sakerReturvag } from './sakerRetur'

describe('sakerReturvag', () => {
  it('godtar interna sökvägar, även med query', () => {
    expect(sakerReturvag('/admin')).toBe('/admin')
    expect(sakerReturvag('/admin/users')).toBe('/admin/users')
    expect(sakerReturvag('/team')).toBe('/team')
    expect(sakerReturvag('/feed?flik=foljer')).toBe('/feed?flik=foljer')
    expect(sakerReturvag('/o/sandhamn')).toBe('/o/sandhamn')
    expect(sakerReturvag('/')).toBe('/')
  })

  it('stoppar protokollrelativ adress och bakstreck', () => {
    expect(sakerReturvag('//evil.com')).toBe('/feed')
    expect(sakerReturvag('//evil.com/feed')).toBe('/feed')
    expect(sakerReturvag('/\\evil.com')).toBe('/feed')
    expect(sakerReturvag('/\\\\evil.com')).toBe('/feed')
    expect(sakerReturvag('https://evil.com/feed')).toBe('/feed')
    expect(sakerReturvag('evil.com')).toBe('/feed')
  })

  it('tomt eller okänt blir flödet', () => {
    expect(sakerReturvag(null)).toBe('/feed')
    expect(sakerReturvag(undefined)).toBe('/feed')
    expect(sakerReturvag('')).toBe('/feed')
  })
})

describe('inloggningsMal', () => {
  it('läser returnTo och faller tillbaka på next', () => {
    expect(inloggningsMal('/sparade', '/admin')).toBe('/sparade')
    expect(inloggningsMal(null, '/admin')).toBe('/admin')
    expect(inloggningsMal(undefined, '/team')).toBe('/team')
    expect(inloggningsMal(null, null)).toBe('/feed')
  })

  it('en satt men ogiltig returnTo används inte som språngbräda till next', () => {
    expect(inloggningsMal('//evil.com', '/admin')).toBe('/feed')
    expect(inloggningsMal('/\\evil.com', '/team')).toBe('/feed')
    expect(inloggningsMal('', '/admin')).toBe('/feed')
  })

  it('next med bakstreck eller dubbelt snedstreck blir flödet', () => {
    expect(inloggningsMal(null, '/\\evil.com')).toBe('/feed')
    expect(inloggningsMal(null, '//evil.com')).toBe('/feed')
  })

  it('inloggningssidan använder kontrollen', () => {
    const kod = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../app/logga-in/page.tsx'), 'utf8')
    expect(kod).toContain('inloggningsMal(')
    expect(kod).not.toContain(".startsWith('//')")
  })
})
