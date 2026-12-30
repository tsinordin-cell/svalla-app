/**
 * Broar stängda för en sökning (medStangt i landMask.ts) och vägen för en
 * båts höjd räknad vid anropet (hojdsokning.ts).
 *
 * Det som hålls här:
 *  - medStangt ställer tillbaka rastret exakt, också när sökningen kastar.
 *  - Med broarna stängda räknas samma vägar som står i hojdvarianter.json.
 *    Ändras vägsökningens kod så att de blir andra faller testet, och då ska
 *    scripts/bygg-hojdvarianter.ts köras om: fingeravtrycket i filen ser inte
 *    kodändringar.
 *  - En väg med stopp går aldrig under en fast bro som är för låg för båten.
 */
import { describe, it, expect } from 'vitest'
import data from './data/hojdvarianter.json'
import fardiga from './data/precomputed-routes.json'
import { punkterPaNiva } from '../../scripts/bygg-hojdvarianter'
import { BROAR, broarLangsRutt } from './broar'
import { forLagaPaVagen, sokIStorreRuta, stangdFor, stangningsNyckel, tolkaBatHojd, vagEfterHojd, vagForHojd } from './hojdsokning'
import { medStangt, tillstandsavtryck, validatePathLand } from './landMask'
import { findSeaPathWithQuality } from './seaPathfinder'

type Vag = Array<[number, number]>
type Rutt = { id: string; from: { lat: number; lng: number }; to: { lat: number; lng: number }; waypoints?: number[][] }
const STEG = (data as unknown as { rutter: Record<string, Array<{ over: number; vag: number[][] | null }>> }).rutter
const RUTTER = (fardiga as unknown as { routes: Rutt[] }).routes
const rutt = (id: string): Rutt => RUTTER.find(r => r.id === id)!
const under = (v: Vag): string[] => broarLangsRutt(v).map(t => t.bro?.namn ?? 'okänd')
const sok = (r: Rutt): Vag | null => findSeaPathWithQuality(r.from.lat, r.from.lng, r.to.lat, r.to.lng, { utanFardiga: true }).path

describe('medStangt', () => {
  it('ställer tillbaka rastret exakt, också när sökningen kastar', () => {
    const bos = rutt('frihamnen_to_boson')
    const fore = tillstandsavtryck()
    const vagFore = sok(bos)
    const punkter = punkterPaNiva(25.6)
    expect(punkter.length).toBeGreaterThan(1000)

    const inne = medStangt(punkter, () => tillstandsavtryck())
    expect(inne).not.toBe(fore)
    expect(tillstandsavtryck()).toBe(fore)

    expect(() => medStangt(punkter, () => { throw new Error('avbrott') })).toThrow('avbrott')
    expect(tillstandsavtryck()).toBe(fore)

    // Kapsling är ett fel, och felet lämnar inget stängt efter sig.
    expect(() => medStangt(punkter, () => medStangt(punkter, () => 1))).toThrow('kapslas')
    expect(tillstandsavtryck()).toBe(fore)

    // Inga punkter: ingenting rörs.
    expect(medStangt([], () => tillstandsavtryck())).toBe(fore)

    // Och sökningen ger samma väg som före, punkt för punkt.
    medStangt(punkter, () => sok(bos))
    expect(sok(bos)).toEqual(vagFore)
    expect(under(vagFore!)).toContain('Lidingöbroarna')
  })

  it('med broarna upp till 7,4 m stängda räknas samma vägar som står i filen', () => {
    const bos = rutt('frihamnen_to_boson'), gr = rutt('grisslehamn_to_grisslehamn-vastra')
    medStangt(punkterPaNiva(7.4), () => {
      // Den vanliga vägen går under Lidingöbroarna. Med dem stängda går den runt ön.
      const runt = sokIStorreRuta([bos.from.lat, bos.from.lng], [bos.to.lat, bos.to.lng]).path!
      expect(under(runt)).not.toContain('Lidingöbroarna')
      expect(runt).toEqual(STEG[bos.id]!.find(s => s.over === 4.3)!.vag)

      // Två hamnar nära varandra på var sin sida om Singöbron: vägen runt Singö
      // ryms inte i sökningens vanliga ruta. MÄTT 2026-12-30: utan den större
      // rutan sparades "ingen väg" här, fast vägen är 33,6 km.
      expect(sok(gr)).toBeNull()
      const langt = sokIStorreRuta([gr.from.lat, gr.from.lng], [gr.to.lat, gr.to.lng]).path!
      expect(under(langt)).toEqual([])
      expect(langt).toEqual(STEG[gr.id]!.find(s => s.over === 7.4)!.vag)
    })
  }, 120_000)
})

describe('väg för en båts höjd, räknad vid anropet', () => {
  it('stänger fasta broar som båten inte går under, aldrig en bro som öppnas', () => {
    const namn = (h: number): string[] => BROAR.filter(b => stangdFor(b, h)).map(b => b.namn)
    expect(namn(0.8)).toEqual([])
    expect(stangningsNyckel(0.8)).toBe('')
    expect(namn(3).sort()).toEqual(['Drottningholmsbron', 'Lullehovsbron'])
    expect(namn(14)).toContain('Lidingöbroarna')
    for (const oppnas of ['Nockebybron', 'Erikssundsbron', 'Tappströmsbron', 'Danviksbron']) expect(namn(28)).not.toContain(oppnas)
    // Två höjder som stänger samma broar delar nyckel.
    expect(stangningsNyckel(14)).toBe(stangningsNyckel(14.5))
    expect(stangningsNyckel(14)).not.toBe(stangningsNyckel(15))
  })

  it('en väg med stopp läggs runt Lidingöbroarna för en segelbåt, och ställer tillbaka rastret', () => {
    const bos = rutt('frihamnen_to_boson'), tran = rutt('frihamnen_to_tranholmen')
    const punkter: Vag = [[bos.from.lat, bos.from.lng], [tran.to.lat, tran.to.lng], [bos.to.lat, bos.to.lng]]
    const fore = tillstandsavtryck()

    // Utan hänsyn till höjden går vägen via stoppet under broarna.
    const vanlig: Vag = [...sok(tran)!, ...sok({ id: '', from: tran.to, to: bos.to })!]
    expect(forLagaPaVagen(vanlig, 14).map(b => b.namn)).toContain('Lidingöbroarna')

    const svar = vagForHojd(punkter, 14)!
    expect(svar).not.toBeNull()
    expect(forLagaPaVagen(svar.path, 14)).toEqual([])
    expect(under(svar.path)).not.toContain('Lidingöbroarna')
    expect(validatePathLand(svar.path).ok).toBe(true)
    expect(svar.path[0]).toEqual(punkter[0])
    expect(svar.path[svar.path.length - 1]).toEqual(punkter[2])
    expect(tillstandsavtryck()).toBe(fore)

    // En kajak stänger ingen bro: ingen väg räknas här, ruttens vanliga gäller.
    expect(vagForHojd(punkter, 0.8)).toBeNull()
  }, 120_000)

  it('ger för de färdigräknade rutterna samma svar som filen: samma väg, eller ingen', () => {
    // Ett urval rutter per bro som stänger dem, räknade vid anropet för en båt
    // som är precis för hög för bron. Svaret ska vara filens väg för steget.
    let prov = 0
    for (const over of [1.3, 3.5, 4.3, 7.4, 15.2, 18.8, 22]) {
      const urval = RUTTER.filter(r => (STEG[r.id] ?? []).some(s => s.over === over) && (STEG[r.id] ?? []).every(s => s.over <= over)).filter((_, i, a) => i % Math.ceil(a.length / 3) === 0).slice(0, 3)
      expect(urval.length, `nivå ${over}`).toBeGreaterThan(0)
      for (const r of urval) {
        const steg = STEG[r.id]!.find(s => s.over === over)!
        const svar = vagForHojd([[r.from.lat, r.from.lng], [r.to.lat, r.to.lng]], over)
        if (steg.vag === null) expect(svar, `${r.id} över ${over}`).toBeNull()
        else expect(svar?.path, `${r.id} över ${over}`).toEqual(steg.vag)
        prov++
      }
    }
    expect(prov).toBeGreaterThanOrEqual(15)
  }, 240_000)

  it('säger null när ingen väg finns som båten går under', () => {
    // Gustavsberg ligger bakom Farstabron (22 m). En båt på 25 m kommer inte dit.
    const g = RUTTER.find(r => r.id.endsWith('_to_gustavsberg') && (STEG[r.id] ?? []).some(s => s.over === 22 && s.vag === null))!
    const fore = tillstandsavtryck()
    expect(vagForHojd([[g.from.lat, g.from.lng], [g.to.lat, g.to.lng]], 25)).toBeNull()
    expect(tillstandsavtryck()).toBe(fore)

    // Grisslehamn till västra hamnen: vägen runt Singö hittas först i den större rutan.
    const gr = rutt('grisslehamn_to_grisslehamn-vastra')
    const runt = vagForHojd([[gr.from.lat, gr.from.lng], [gr.to.lat, gr.to.lng]], 14)!
    expect(runt.path).toEqual(STEG[gr.id]!.find(s => s.over === 7.4)!.vag)
  }, 120_000)

  it('väljer vägen som svaret ska bära: den vanliga, den omlagda, eller den vanliga med besked om att ingen väg finns', () => {
    const b = rutt('frihamnen_to_boson'), t = rutt('frihamnen_to_tranholmen')
    const punkter: Array<[number, number]> = [[b.from.lat, b.from.lng], [t.to.lat, t.to.lng], [b.to.lat, b.to.lng]]
    const vanlig = [
      ...findSeaPathWithQuality(punkter[0]![0], punkter[0]![1], punkter[1]![0], punkter[1]![1]).path!,
      ...findSeaPathWithQuality(punkter[1]![0], punkter[1]![1], punkter[2]![0], punkter[2]![1]).path!,
    ]
    expect(forLagaPaVagen(vanlig, 14).map(x => x.namn)).toEqual(['Lidingöbroarna'])

    // Motorbåt, 3 m: går under, svaret är den vanliga vägen och säger inget om höjd.
    const motor = vagEfterHojd(punkter, vanlig, 3)
    expect(motor).toEqual({ path: vanlig, lagdOm: false, hojd: null })

    // Segelbåt, 14 m: vägen läggs om, och svaret säger vilken bro som undveks.
    const segel = vagEfterHojd(punkter, vanlig, 14)
    expect(segel.lagdOm).toBe(true)
    expect(forLagaPaVagen(segel.path, 14)).toEqual([])
    expect(segel.hojd).toMatchObject({ batHojdM: 14, undvikna: [{ namn: 'Lidingöbroarna', segelfriHojdM: 4.3 }] })
    const km = (segel.hojd as { vanligKm: number }).vanligKm
    expect(km).toBeGreaterThan(10); expect(km).toBeLessThan(13)

    // Gustavsberg för 25 m: ingen väg. Den vanliga står kvar, och svaret säger att ingen väg finns.
    const g = rutt('nacka-strand_to_gustavsberg')
    const gp: Array<[number, number]> = [[g.from.lat, g.from.lng], [g.to.lat, g.to.lng]]
    const gv = findSeaPathWithQuality(gp[0]![0], gp[0]![1], gp[1]![0], gp[1]![1]).path!
    expect(vagEfterHojd(gp, gv, 25)).toEqual({ path: gv, lagdOm: false, hojd: { batHojdM: 25, ingenVag: true } })
  }, 60_000)

  it('tar bara emot en rimlig höjd', () => {
    expect(tolkaBatHojd(14)).toBe(14)
    expect(tolkaBatHojd(0.8)).toBe(0.8)
    for (const v of [undefined, null, '14', NaN, Infinity, 0, 0.2, -3, 41, {}, [14]]) expect(tolkaBatHojd(v), String(v)).toBeNull()
  })
})
