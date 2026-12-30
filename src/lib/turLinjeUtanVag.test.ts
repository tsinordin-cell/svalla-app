/**
 * Felvägarna i turens linje. Egen fil med flit: sträckorna runt en bro ligger
 * i minnet per process (src/lib/hojdsokning.ts), och här ska sökningen runt
 * bron vara den första som frågas.
 *
 * VARFÖR (2026-12-30): turLinje läste bara vägen ur svaret om båtens höjd.
 * Fanns ingen väg runt bron mellan Rindö och Skarpö (3,5 m) hade den lämnat ut
 * den vanliga linjen, under bron, till en sida som inte visar några broar.
 */
import { describe, it, expect, vi } from 'vitest'

/** En ny uppsättning moduler, så att ingen sträcka runt bron ligger i minnet från ett tidigare test. */
async function farsk() {
  vi.resetModules()
  return (await import('./turLinje')).raknaTurLinje
}

describe('turens linje när det inte finns någon väg runt en för låg bro', () => {
  it('ritar ingen linje när sökningen runt bron inte hittar någon väg', async () => {
    const rakna = await farsk()
    let fragad = 0
    expect(rakna('stockholm-sandhamn', () => { fragad++; return { path: null, tidSlut: false } })).toBeNull()
    expect(fragad).toBeGreaterThan(0)
  })

  it('ritar ingen linje när sökningen runt bron inte hann klart', async () => {
    const rakna = await farsk()
    let fragad = 0
    expect(rakna('stockholm-sandhamn', () => { fragad++; return { path: null, tidSlut: true } })).toBeNull()
    expect(fragad).toBeGreaterThan(0)
  })

  it('ger linjen med den riktiga sökningen', async () => {
    const rakna = await farsk()
    expect(rakna('stockholm-sandhamn')?.length).toBeGreaterThan(1)
  })
})
