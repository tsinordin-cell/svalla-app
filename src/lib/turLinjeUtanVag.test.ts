/**
 * Felvägarna i turens linje. Egen fil med flit: sträckorna runt en bro ligger
 * i minnet per process (src/lib/hojdsokning.ts), och här ska sökningen runt
 * bron vara den första som frågas.
 *
 * VARFÖR (2026-12-30): turLinje läste bara vägen ur svaret om båtens höjd.
 * Fanns ingen väg runt bron mellan Rindö och Skarpö (3,5 m) hade den lämnat ut
 * den vanliga linjen, under bron, till en delningsbild som inte visar några
 * broar. Tursidan ritar i det läget den vanliga vägen och varnar för bron
 * (turBat.ts), och delningsbilden ritar ingen linje.
 */
import { describe, it, expect, vi } from 'vitest'

/** En ny uppsättning moduler, så att ingen sträcka runt bron ligger i minnet från ett tidigare test. */
async function farsk() {
  vi.resetModules()
  return await import('./turLinje')
}

describe('turens vägar när det inte finns någon väg runt en för låg bro', () => {
  it('steget står kvar utan väg, och segelbåten får ingen linje, när sökningen runt bron inte hittar någon väg', async () => {
    const m = await farsk()
    let fragad = 0
    const linjer = m.raknaTurLinjer('stockholm-sandhamn', () => { fragad++; return { path: null, tidSlut: false } })
    expect(fragad).toBeGreaterThan(0)
    expect(linjer?.steg).toEqual([{ over: 3.5, path: null, km: null, passager: [] }])
    // Den vanliga vägen finns kvar: tursidan ritar den och varnar för bron.
    expect(linjer?.vanlig.path.length).toBeGreaterThan(1)
    expect(m.segelLinje(linjer)).toBeNull()
  })

  it('likadant när sökningen runt bron inte hann klart', async () => {
    const m = await farsk()
    let fragad = 0
    const linjer = m.raknaTurLinjer('stockholm-sandhamn', () => { fragad++; return { path: null, tidSlut: true } })
    expect(fragad).toBeGreaterThan(0)
    expect(linjer?.steg).toEqual([{ over: 3.5, path: null, km: null, passager: [] }])
    expect(m.segelLinje(linjer)).toBeNull()
  })

  it('ger vägen runt bron med den riktiga sökningen', async () => {
    const m = await farsk()
    const linjer = m.raknaTurLinjer('stockholm-sandhamn')
    expect(linjer?.steg.map(s => s.over)).toEqual([3.5])
    expect(m.segelLinje(linjer)).toEqual(linjer?.steg[0]?.path)
  })
})
