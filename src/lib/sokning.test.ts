import { describe, it, expect, afterEach } from 'vitest'
import { DEPARTURES } from './planner-client'
import { findRasterPath, sokProv, vagIRastervatten } from './landMask'

/**
 * SNABBARE SÖKNING (2026-12-29), se landMask.ts.
 *
 * Sökningen tar tre genvägar i fritt vatten: den hoppar över steg som aldrig
 * ligger i en billigaste väg (gallringen), den hoppar över proven mot land
 * och påslagen där kartan över fritt vatten säger att de inte behövs, och den
 * söker mot målet med en uppskattning av avståndet. Ingen av dem får ändra
 * vad den billigaste vägen kostar. Här räknas samma sträcka med var och en
 * avstängd (sokProv i landMask.ts), och kostnaden ska vara densamma på
 * enheten, i båda sökningarna (med långa steg och med bara de åtta).
 *
 * Vad varje prov fångar, prövat 2026-12-29 genom att ändra koden:
 *   - utan gallring: en gallring som stryker för mycket.
 *   - utan fritt vatten: ett fritt vatten som börjar för nära land
 *     (FRITT_STEG 1 i stället för 2), och en karta som bara räknar land som
 *     hinder och glömmer strandkanter, mittlinjer och avgifter. Det senare
 *     fångas bara av sträckorna genom sunden.
 *   - utan uppskattning: en sökning som slutar för tidigt (vid första
 *     träffen, med en uppskattning som är 30 procent för hög).
 *
 * MÄTT 2026-12-29 på var 13:e färdigräknad rutt, 236 stycken: samma kostnad
 * och samma linje med och utan gallring i alla. Mot sökningen som fanns förut
 * (flyttal, varje ruta behandlades en gång), på 77 rutter och 154 sökningar:
 * den nya var aldrig mer än 0,24 rutor dyrare, vilket är avrundningen, och i
 * 11 sökningar 1,2 till 4,1 rutor billigare.
 */
const hamn = (id: string): [number, number] => {
  const d = DEPARTURES.find(x => x.id === id)
  if (!d) throw new Error(`hamnen ${id} finns inte i planner-client.ts`)
  return [d.lat, d.lng]
}

type Brytare = 'utanGallring' | 'utanFritt' | 'utanUppskattning'
const stang = () => { sokProv.utanGallring = false; sokProv.utanFritt = false; sokProv.utanUppskattning = false }

/** Kostnaden i de två sökningarna (åtta steg, långa steg) och linjen, med en genväg avstängd eller ingen. */
function sok(fran: string, till: string, brytare?: Brytare): { kostnad: number[]; vag: Array<[number, number]> | null } {
  const a = hamn(fran), b = hamn(till)
  stang()
  if (brytare) sokProv[brytare] = true
  const vag = findRasterPath(a[0], a[1], b[0], b[1], undefined, { exaktaAndar: true })
  const kostnad = [...sokProv.kostnad]
  stang()
  return { kostnad, vag }
}

afterEach(stang)

// Trångt (Smådalarö till Dalarö), genom sund med mittlinje och avgift
// (Saltsjöbaden till Gustavsberg genom Farstavikens inlopp, Nacka strand till
// Saltsjöbaden), skärgård (Finnhamn till Nämdö, Ingmarsö till Ornö) och öppet
// hav (Huvudskär till Svenska Högarna). Sunden behövs: utan dem märker provet
// inte en karta över fritt vatten som glömt mittlinjerna och avgifterna.
const PAR: Array<[string, string]> = [
  ['smadalaroe', 'dalaroe'],
  ['saltsjobaden', 'gustavsberg'],
  ['nacka-strand', 'saltsjobaden'],
  ['finnhamn', 'namdo'],
  ['ingmarso', 'orno'],
  ['huvudskar', 'svenska-hogarna'],
]

describe('genvägarna i fritt vatten ändrar inte vad vägen kostar', () => {
  for (const [fran, till] of PAR) {
    it(`${fran} till ${till}: samma kostnad utan gallring och utan fritt vatten`, () => {
      const vanlig = sok(fran, till)
      expect(vanlig.vag).not.toBeNull()
      expect(vanlig.kostnad[0]).toBeGreaterThan(0)
      expect(vanlig.kostnad[1]).toBeGreaterThan(0)
      // Med långa steg är varje väg med åtta steg också tillåten.
      expect(vanlig.kostnad[1]).toBeLessThanOrEqual(vanlig.kostnad[0]!)
      expect(vagIRastervatten(vanlig.vag!).ok).toBe(true)
      expect(sok(fran, till, 'utanGallring').kostnad).toEqual(vanlig.kostnad)
      expect(sok(fran, till, 'utanFritt').kostnad).toEqual(vanlig.kostnad)
    }, 120_000)
  }
})

describe('sökningen hittar den billigaste vägen', () => {
  // Utan uppskattning går sökningen i ren kostnadsordning genom hela rutan,
  // så bara korta sträckor prövas här. MÄTT 2026-12-29: alla 212
  // färdigräknade hamnpar som ligger högst 10 km isär ger samma kostnad.
  for (const [fran, till] of [['smadalaroe', 'dalaroe'], ['grinda', 'gallno'], ['sandhamn', 'bullero']] as const) {
    it(`${fran} till ${till}: samma kostnad utan uppskattning`, () => {
      const vanlig = sok(fran, till)
      expect(vanlig.kostnad[0]).toBeGreaterThan(0)
      expect(sok(fran, till, 'utanUppskattning').kostnad).toEqual(vanlig.kostnad)
    }, 120_000)
  }
})

describe('sökningen är densamma varje gång', () => {
  it('samma sträcka två gånger ger samma linje och samma kostnad', () => {
    const ett = sok('finnhamn', 'namdo')
    // En annan sträcka emellan, så att buffertarna har använts till annat.
    sok('smadalaroe', 'dalaroe')
    const tva = sok('finnhamn', 'namdo')
    expect(tva.vag).toEqual(ett.vag)
    expect(tva.kostnad).toEqual(ett.kostnad)
  }, 60_000)

  it('kostnaden nollställs när en sträcka saknar väg', () => {
    sok('finnhamn', 'namdo')
    // Mitt på land, långt från vatten: ingen väg, och förra sökningens kostnad får inte stå kvar.
    stang()
    expect(findRasterPath(59.60, 16.0, 59.61, 16.0)).toBeNull()
    expect(sokProv.kostnad).toEqual([-1, -1])
  })
})
