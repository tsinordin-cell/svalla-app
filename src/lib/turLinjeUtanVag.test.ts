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
import { describe, it, expect, vi, afterEach } from 'vitest'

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

describe('turens vägar: höjden vägen runt räknas för, och kontrollen mot hela kartan', () => {
  // VARFÖR: en granskning 2026-12-30 lät vägen runt alltid räknas för 14 m
  // och tog bort kontrollen av den skarvade vägen, och inget test föll.
  afterEach(() => {
    vi.doUnmock('./hojdsokning')
    vi.doUnmock('./kuststrackor')
    vi.resetModules()
  })

  it('vägen runt en bro räknas för den lägsta båt som inte går under den', async () => {
    vi.resetModules()
    const hojder: number[] = []
    vi.doMock('./hojdsokning', async () => {
      const riktig = await vi.importActual<typeof import('./hojdsokning')>('./hojdsokning')
      return {
        ...riktig,
        vagEfterHojd: (...a: Parameters<typeof riktig.vagEfterHojd>) => { hojder.push(a[2]); return riktig.vagEfterHojd(...a) },
      }
    })
    const m = await import('./turLinje')
    const linjer = m.raknaTurLinjer('stockholm-sandhamn')
    // Bron är 3,5 m: en båt på 3,0 m går under med 0,5 m till godo, en på 3,1 m gör det inte.
    expect(hojder).toEqual([3.1])
    expect(linjer?.steg.map(s => s.over)).toEqual([3.5])
  })

  it('en väg som inte är kontrollerad mot hela kartan lämnas inte ut', async () => {
    vi.resetModules()
    // delvis: kartan täcker inte hela vägen. Vägen går då inte över land så
    // långt vi vet (ok), men den är inte kontrollerad hela sträckan.
    const lage = { delvis: false }
    // turLinje.ts hämtar kontrollen ur registret över kuststräckor.
    vi.doMock('./kuststrackor', async () => {
      const riktig = await vi.importActual<typeof import('./kuststrackor')>('./kuststrackor')
      return {
        ...riktig,
        validatePathLand: (...a: Parameters<typeof riktig.validatePathLand>) => {
          const k = riktig.validatePathLand(...a)
          return lage.delvis ? { ...k, coverage: 'partial' as const } : k
        },
      }
    })
    // Den vanliga vägen: ingen linje alls.
    lage.delvis = true
    const m = await import('./turLinje')
    expect(m.raknaTurLinjer('stockholm-sandhamn')).toBeNull()

    // Vägen runt bron: kartan räcker för den vanliga vägen men inte för den
    // som räknas runt bron. Steget står då kvar utan väg.
    vi.resetModules()
    lage.delvis = false
    const m2 = await import('./turLinje')
    const S = await import('./hojdsokning')
    const linjer = m2.raknaTurLinjer('stockholm-sandhamn', (fran, till, slut) => {
      const svar = S.sokIStorreRuta(fran, till, slut)
      lage.delvis = true
      return svar
    })
    expect(linjer?.vanlig.path.length).toBeGreaterThan(1)
    expect(linjer?.steg).toEqual([{ over: 3.5, path: null, km: null, passager: [] }])
  })
})
