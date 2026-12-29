import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { lasFarger, ljushet, MORK_GRANS } from './klockyta'

const css = readFileSync('src/app/globals.css', 'utf8')
const block = css.slice(css.indexOf('/* TOPPLUFT START'), css.indexOf('/* TOPPLUFT SLUT */'))
const styrning = readFileSync('src/lib/klockstyrning.ts', 'utf8')

describe('hur ljus en yta är', () => {
  it('Svallas ytor hamnar på rätt sida om gränsen', () => {
    for (const mork of ['rgb(19, 32, 47)', 'rgb(30, 92, 130)', 'rgb(10, 123, 140)']) expect(ljushet(mork)!).toBeLessThan(MORK_GRANS)
    for (const ljus of ['rgb(239, 231, 214)', 'rgb(249, 241, 231)', 'rgb(255, 255, 255)']) expect(ljushet(ljus)!).toBeGreaterThan(0.85)
  })
  it('en toning räknas som snittet av sina färger', () => {
    expect(ljushet('rgba(0, 0, 0, 0)', 'linear-gradient(90deg, rgb(19, 32, 47) 0%, rgb(30, 92, 130) 100%)')!).toBeLessThan(0.3)
  })
  it('genomskinliga ytor är ingen yta', () => {
    expect(ljushet('rgba(0, 0, 0, 0)')).toBeNull()
    expect(ljushet('rgba(255, 255, 255, 0.3)')).toBeNull()
    expect(ljushet('rgba(0, 0, 0, 0)', 'linear-gradient(rgba(0, 0, 0, 0.7), rgba(0, 0, 0, 0))')).toBeNull()
  })
  it('en bild säger inget, då gäller färgen under den', () => {
    expect(ljushet('rgb(255, 255, 255)', 'url("https://svalla.se/rgb(0,0,0).jpg")')).toBeCloseTo(1)
  })
  it('läser color(srgb …), som color-mix() blir, och hoppar över färgrymder den inte kan', () => {
    expect(lasFarger('color(srgb 1 0.5 0 / 0.92)')).toEqual([{ r: 255, g: 127.5, b: 0, a: 0.92 }])
    expect(lasFarger('color(display-p3 1 0 0)')).toEqual([])
    expect(lasFarger('none')).toEqual([])
  })
})

/** Hemskärmsappen (Tom 2026-12-25, Flöde: "blått däruppe, när det ska vara fullscreen"). */
describe('ytan bakom telefonens klocka', () => {
  it('en enda mekanism: inga särskilda klasser per sida', () => {
    expect(css).not.toMatch(/statusrad--undan|app-topbar--forbi|u-statusrad|helskarm-mork/)
  })
  it('gäller bara hemskärmsappen på iOS 26 och senare: äldre iOS har alltid vit klocka', () => {
    expect(styrning).toMatch(/arNyaHemskarmsappen = \(\) => window\.matchMedia\('\(display-mode: standalone\)'\)\.matches && CSS\.supports\('anchor-name: --a'\)/)
    expect(styrning).toContain('if (!arNyaHemskarmsappen()) return undefined')
    expect(readFileSync('src/components/ToppradGom.tsx', 'utf8')).toContain('const klocka = nyApp && stor ?')
    const fore = block.slice(0, block.indexOf('.statusrad { background: transparent; }'))
    expect(fore).toContain('@supports (anchor-name: --a)')
    expect(css.replace(block, '')).toMatch(/\.statusrad \{[^}]*background: #1a2f45 linear-gradient/)
  })
  it('den gömda toppraden flyttas förbi klockan, annars syns den där', () => {
    expect(block).toMatch(/\.app-topbar--gomd \{ transform: translateY\(calc\(-100% - env\(safe-area-inset-top, 0px\)\)\); \}/)
  })
  it('kartsidorna har inget band, och färgen från förra sidan släpps där', () => {
    expect(css).toContain('body:has(.upptack-shell) .statusrad { display: none; }')
    expect(css).toContain('body:has(.rv-grid) .statusrad { display: none; }')
    expect(styrning).toMatch(/if \(!hojd\) \{[\s\S]{0,260}removeProperty\('background-color'\) \}\s+return/)
  })
  it('allt återställs vid sidbyte', () => {
    expect(styrning).toContain("band.style.background = ''; band.style.position = ''; body.style.removeProperty('background-color')")
    expect(readFileSync('src/components/Statusrad.tsx', 'utf8')).toMatch(/useEffect\(\(\) => \(ref\.current \? styrKlockan\(ref\.current\) : undefined\), \[path\]\)/)
  })
})
