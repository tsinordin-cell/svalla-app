// Kategorimenyn på /upptack (2026-11-28).
//
// Knappen "Alla kategorier" fick z-index 2 i d1a10326 så att den ligger över
// regionraden i Safari. Det skapar ett lager. Panelens egna z-index 1000
// gäller bara inuti det lagret, så menyn målades som lager 2: under kartans
// rutor (400) och under listan på mobil (500). Klicket öppnade ändå menyn
// (pilen vände upp, siffran satt kvar) men rutan syntes inte.
// Rubriken ska vara lagret menyn hör till, över de lagren.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const KALLA = readFileSync(join(__dirname, '../app/upptack/UpptackExplorer.tsx'), 'utf8')

function regel(selektor: string): string {
  const start = KALLA.indexOf(selektor)
  expect(start, selektor).toBeGreaterThan(-1)
  const fran = KALLA.indexOf('{', start)
  const till = KALLA.indexOf('}', fran)
  return KALLA.slice(fran + 1, till)
}

function zIndex(block: string): number {
  const m = block.match(/z-index:\s*(\d+)/)
  expect(m, block).not.toBeNull()
  return Number(m?.[1])
}

describe('kategorimenyn på upptack', () => {
  // Glas (2026-12-16): sök, kategorier och region flyter i ett eget lager
  // (.upx-topp) ovanpå kartan. Kategorimenyn och regionmenyn hör till det.
  it('rubrikens lager ligger över kartan och listan', () => {
    const topp = regel('.upx-topp {')
    expect(topp).toMatch(/position:\s*absolute/)
    const toppZ = zIndex(topp)
    const lista = zIndex(regel('.upx-list {'))
    expect(lista).toBe(500)
    expect(toppZ).toBeGreaterThan(lista)
    // Kartans rutor ligger på 400. Attributionen är 500 och ska finnas kvar,
    // men den sitter i nederkanten och delar inte yta med menyn.
    expect(toppZ).toBeGreaterThan(400)
    expect(regel('.upx-attr {')).toMatch(/z-index:\s*500/)
    expect(KALLA).toContain('© OpenStreetMap')
  })

  it('kategoriknappen ligger utanför den rullande chipsraden, så att menyn inte klipps', () => {
    const knapp = KALLA.indexOf('<FilterDropdown')
    const rad = KALLA.indexOf('<div className="upx-chipsrad"')
    expect(knapp).toBeGreaterThan(-1)
    expect(rad).toBeGreaterThan(knapp)
    expect(regel('.upx-chips {')).toMatch(/overflow-x:\s*auto/)
  })
})
