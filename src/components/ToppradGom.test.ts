import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const css = readFileSync('src/app/globals.css', 'utf8')
const block = css.slice(css.indexOf('/* TOPPLUFT START'), css.indexOf('/* TOPPLUFT SLUT */'))
const kod = readFileSync('src/components/ToppradGom.tsx', 'utf8')

/**
 * Hemskärmsappen, skrollad (Tom 2026-12-25, Flöde: "blått däruppe, när det ska vara fullscreen").
 * De tre reglerna hör ihop: utan bodyns ljusa färg blir klockan vit mot ljus sida, och utan den
 * extra flytten syns den gömda toppraden bakom klockan.
 */
describe('bandet bakom klockan när sidan är skrollad', () => {
  it('bandet, klockans färg och den gömda raden byts tillsammans', () => {
    expect(block).toMatch(/:has\(\.app-topbar--forbi\) \.statusrad \{ transform: translateY\(-100%\); \}/)
    expect(block).toMatch(/:not\(\[data-theme="dark"\]\):has\(\.app-topbar--forbi\):not\(:has\(\.helskarm-mork\)\) body \{ background: var\(--bg\); \}/)
    expect(block).toMatch(/\.app-topbar--gomd \{ transform: translateY\(calc\(-100% - env\(safe-area-inset-top, 0px\)\)\); \}/)
  })
  it('gäller bara i hemskärmsappen på iOS 26 och senare: äldre iOS har alltid vit klocka', () => {
    expect(css.replace(block, '')).not.toContain('app-topbar--forbi')
    const fore = block.slice(0, block.indexOf('.app-topbar--forbi'))
    expect(fore.lastIndexOf('@supports (anchor-name: --a)')).toBeGreaterThan(fore.lastIndexOf('@media (display-mode: standalone)'))
  })
  it('klassen sätts av skrollen och tas bort när raden lämnar sidan', () => {
    expect(kod).toContain("classList.toggle('app-topbar--forbi'")
    expect(kod).toContain("classList.remove('app-topbar--forbi')")
  })
})
