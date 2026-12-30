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
 *  - De fyra reglerna överst i hojdsokning.ts, var och en med fallet som en
 *    oberoende granskning hittade 2026-12-30.
 */
import { describe, it, expect } from 'vitest'
import data from './data/hojdvarianter.json'
import fardiga from './data/precomputed-routes.json'
import { punkterPaNiva } from '../../scripts/bygg-hojdvarianter'
import { BROAR, broarLangsRutt } from './broar'
import { forLagaPaVagen, okandaPaVagen, sokIStorreRuta, stangdFor, stangdaPunkter, stangningsNyckel, strackbok, tolkaBatHojd, vagEfterHojd, vagForHojd, type Hojdval } from './hojdsokning'
import { medStangt, tillstandsavtryck, validatePathLand } from './landMask'
import { findSeaPathWithQuality } from './seaPathfinder'
import { beraknaViaRutt, haversineKm, type Sjovag, type ViaKvalitet } from './viaRutt'

type Vag = Array<[number, number]>
type Rutt = { id: string; from: { lat: number; lng: number }; to: { lat: number; lng: number }; waypoints?: number[][] }
const STEG = (data as unknown as { rutter: Record<string, Array<{ over: number; vag: number[][] | null }>> }).rutter
const RUTTER = (fardiga as unknown as { routes: Rutt[] }).routes
const rutt = (id: string): Rutt => RUTTER.find(r => r.id === id)!
const under = (v: Vag): string[] => broarLangsRutt(v).map(t => t.bro?.namn ?? 'okänd')
const sok = (r: Rutt): Vag | null => findSeaPathWithQuality(r.from.lat, r.from.lng, r.to.lat, r.to.lng, { utanFardiga: true }).path
const andar = (r: Rutt): Vag => [[r.from.lat, r.from.lng], [r.to.lat, r.to.lng]]

/** Den vanliga vägen genom punkterna, räknad så som /api/route/via gör det, och boken över dess sträckor. */
function vanligVag(punkter: Vag) {
  const bok = strackbok((a, b): Sjovag => {
    const s = findSeaPathWithQuality(a[0], a[1], b[0], b[1])
    return s.path ? { path: s.path, quality: s.quality as ViaKvalitet } : { path: null, quality: 'unavailable' }
  })
  const r = beraknaViaRutt(punkter, bok.berakna, p => !validatePathLand(p).ok)
  if (!r.ok) throw new Error('testets vanliga väg gick inte att räkna')
  return { r, oppen: bok.oppen }
}
/** Vägen för höjden genom punkterna, med den vanliga vägen som underlag. */
function forHojd(punkter: Vag, h: number, extra: Partial<Hojdval> = {}) {
  const { r, oppen } = vanligVag(punkter)
  return vagForHojd(punkter, h, { oppen, hoppade: r.hoppade, ...extra })
}
/** Svaret så som servern bygger det. */
function svarFor(punkter: Vag, h: number, extra: Partial<Hojdval> = {}) {
  const { r, oppen } = vanligVag(punkter)
  return { vanlig: r, svar: vagEfterHojd(punkter, r, h, { oppen, ...extra }) }
}
const kortast = (p: Vag, q: [number, number]): number => Math.min(...p.map(x => haversineKm(x, q))) * 1000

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

  it('en sökning med broarna stängda läser inte kartan över fritt vatten från sökningen före', () => {
    // Servern gör just den här följden: den vanliga vägen först, sedan samma
    // sträcka med broarna stängda, i samma sökruta. MÄTT 2026-12-30 av en
    // oberoende granskning: nollställs inte kartan över fritt vatten inför
    // den stängda sökningen blir svaret "ingen väg" i stället för vägen runt.
    const bos = rutt('frihamnen_to_boson')
    const [a, b] = andar(bos) as [[number, number], [number, number]]
    for (let varv = 0; varv < 2; varv++) {
      expect(under(sok(bos)!)).toContain('Lidingöbroarna')
      const runt = medStangt(punkterPaNiva(7.4), () => findSeaPathWithQuality(a[0], a[1], b[0], b[1], { utanFardiga: true, baraRaster: true }).path)
      expect(runt, `varv ${varv}`).not.toBeNull()
      expect(under(runt!)).not.toContain('Lidingöbroarna')
      expect(runt).toEqual(STEG[bos.id]!.find(s => s.over === 4.3)!.vag)
    }
  }, 60_000)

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
      expect(findSeaPathWithQuality(gr.from.lat, gr.from.lng, gr.to.lat, gr.to.lng, { utanFardiga: true, baraRaster: true }).path).toBeNull()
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
    // Broar som saknas i registret stängs inte i rastret: det spärrade farbart vatten bredvid dem.
    expect(stangdaPunkter(() => false)).toEqual([])
  })

  it('en väg med stopp läggs runt Lidingöbroarna för en segelbåt, och ställer tillbaka rastret', () => {
    const bos = rutt('frihamnen_to_boson'), tran = rutt('frihamnen_to_tranholmen')
    const punkter: Vag = [[bos.from.lat, bos.from.lng], [tran.to.lat, tran.to.lng], [bos.to.lat, bos.to.lng]]
    const fore = tillstandsavtryck()

    // Utan hänsyn till höjden går vägen via stoppet under broarna.
    const { r: vanlig } = vanligVag(punkter)
    expect(forLagaPaVagen(vanlig.path, 14).map(b => b.namn)).toEqual(['Lidingöbroarna'])

    const svar = forHojd(punkter, 14)
    if (svar.utfall !== 'vag') throw new Error(`utfall ${svar.utfall}`)
    expect(forLagaPaVagen(svar.path, 14)).toEqual([])
    expect(under(svar.path)).toEqual([])
    expect(validatePathLand(svar.path).ok).toBe(true)
    // Samma ändar som den vanliga vägen, och stoppet ligger på linjen.
    expect(svar.path[0]).toEqual(vanlig.path[0])
    expect(svar.path[svar.path.length - 1]).toEqual(vanlig.path[vanlig.path.length - 1])
    expect(kortast(svar.path, punkter[1]!)).toBeLessThan(60)
    expect(tillstandsavtryck()).toBe(fore)

    // Sträckan från stoppet till målet går inte under någon stängd bro på den
    // vanliga vägen: den behålls som den är, punkt för punkt.
    const sista = findSeaPathWithQuality(punkter[1]![0], punkter[1]![1], punkter[2]![0], punkter[2]![1]).path!
    expect(forLagaPaVagen(sista, 14)).toEqual([])
    expect(svar.path.slice(-sista.length)).toEqual(sista)

    // En kajak stänger ingen registrerad bro: ingen väg räknas, ruttens vanliga gäller.
    expect(forHojd(punkter, 0.8)).toEqual({ utfall: 'ingen' })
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
        const svar = forHojd(andar(r), over)
        if (steg.vag === null) expect(svar, `${r.id} över ${over}`).toEqual({ utfall: 'ingen' })
        else expect(svar.utfall === 'vag' ? svar.path : svar.utfall, `${r.id} över ${over}`).toEqual(steg.vag)
        prov++
      }
    }
    expect(prov).toBeGreaterThanOrEqual(15)
  }, 240_000)

  it('håller isär höjder som stänger olika broar, också för samma sträcka', () => {
    // En rutt med två olika vägar i filen, för två nivåer. Räknas den högre
    // först får den lägre inte ärva dess väg ur minnet, och tvärtom.
    const r = RUTTER.find(x => { const v = (STEG[x.id] ?? []).filter(s => s.vag); return v.length >= 2 && JSON.stringify(v[0]!.vag) !== JSON.stringify(v[1]!.vag) })!
    expect(r).toBeDefined()
    const [lag, hog] = STEG[r.id]!.filter(s => s.vag) as Array<{ over: number; vag: number[][] }>
    // En båt som är 0,4 m lägre än bron går inte under den (0,5 m till godo), men under nästa bro i ordningen.
    const vag = (over: number) => { const s = forHojd(andar(r), Math.round((over - 0.4) * 10) / 10); return s.utfall === 'vag' ? s.path : s.utfall }
    expect(vag(hog!.over), `${r.id} över ${hog!.over}`).toEqual(hog!.vag)
    expect(vag(lag!.over), `${r.id} över ${lag!.over}`).toEqual(lag!.vag)
    expect(vag(hog!.over)).toEqual(hog!.vag)
  }, 120_000)

  it('säger "ingen väg" när ingen väg finns som båten går under', () => {
    // Gustavsberg ligger bakom Farstabron (22 m). En båt på 25 m kommer inte dit.
    const g = RUTTER.find(r => r.id.endsWith('_to_gustavsberg') && (STEG[r.id] ?? []).some(s => s.over === 22 && s.vag === null))!
    const fore = tillstandsavtryck()
    expect(forHojd(andar(g), 25)).toEqual({ utfall: 'ingen' })
    expect(tillstandsavtryck()).toBe(fore)

    // Grisslehamn till västra hamnen: vägen runt Singö hittas först i den större rutan.
    const gr = rutt('grisslehamn_to_grisslehamn-vastra')
    const runt = forHojd(andar(gr), 14)
    expect(runt.utfall === 'vag' ? runt.path : runt.utfall).toEqual(STEG[gr.id]!.find(s => s.over === 7.4)!.vag)
  }, 120_000)

  // ── De fyra reglerna, var och en med fallet granskningen hittade ──────────

  it('regel 2: ett mål i viken bakom en stängd bro ger "ingen väg", inte en linje som slutar utanför bron', () => {
    // MÄTT 2026-12-30: med Farstabron stängd flyttade sökningen målet 493 m,
    // ut på andra sidan bron, och sidan sa "lagd för en båt som är 22 m hög".
    const nacka = rutt('nacka-strand_to_gustavsberg')
    const fall: Array<[Vag, number]> = [
      [[[nacka.from.lat, nacka.from.lng], [59.3224, 18.3536]], 22],
      [[[rutt('frihamnen_to_boson').from.lat, rutt('frihamnen_to_boson').from.lng], [59.3616, 18.1112]], 14],
    ]
    for (const [punkter, h] of fall) {
      const { vanlig, svar } = svarFor(punkter, h)
      expect(forLagaPaVagen(vanlig.path, h).length, `${punkter[1]} höjd ${h}`).toBeGreaterThan(0)
      // Antingen ingen väg, eller en väg som slutar exakt där den vanliga slutar.
      if (svar.lagdOm) expect(svar.path[svar.path.length - 1]).toEqual(vanlig.path[vanlig.path.length - 1])
      else expect(svar.hojd).toEqual({ batHojdM: h, ingenVag: true })
    }
    // Det första fallet ligger i Farstaviken: dit finns ingen väg för 22 m.
    expect(svarFor(fall[0]![0], 22).svar.lagdOm).toBe(false)
  }, 120_000)

  it('regel 2: en sökning som svarar med andra ändar än den vanliga sträckan godtas inte', () => {
    const bos = rutt('frihamnen_to_boson')
    const runt = STEG[bos.id]!.find(s => s.over === 4.3)!.vag as Vag
    // Samma väg runt Lidingö, men med slutet avkortat: som när ändpunkten har flyttats.
    const avkortad = runt.slice(0, -1)
    expect(forHojd(andar(bos), 14.25, { sok: () => ({ path: avkortad, tidSlut: false }) })).toEqual({ utfall: 'ingen' })
    expect(forHojd(andar(bos), 14.75, { sok: () => ({ path: runt.slice(1), tidSlut: false }) })).toEqual({ utfall: 'ingen' })
  }, 60_000)

  it('regel 2: ett stopp intill en hamn läggs om som hamnen själv, inte "ingen väg"', () => {
    // MÄTT 2026-12-30 av en oberoende granskning: en punkt inom 80 m från
    // en hamn får hamnens färdigräknade rutt, som slutar vid bryggan. När
    // sträckan räknades om från punkten själv fick den andra ändar än den
    // vanliga, och 40 av 40 sådana stopp gav "ingen väg" fast vägen finns.
    const vax = rutt('vaxholm_to_ingmarso'), ing: [number, number] = [vax.to.lat, vax.to.lng]
    const vidare = RUTTER.find(r => r.id.startsWith('ingmarso_to_'))!
    const start: [number, number] = [vax.from.lat, vax.from.lng], mal: [number, number] = [vidare.to.lat, vidare.to.lng]
    const vidHamnen: [number, number] = [ing[0] + 0.0003, ing[1]] // 33 m norr om bryggan
    // Stoppet intill hamnen räknas först: efter hamnen själv låg svaret redan i minnet.
    const intill = svarFor([start, vidHamnen, mal], 14)
    const exakt = svarFor([start, ing, mal], 14)
    expect(forLagaPaVagen(exakt.vanlig.path, 14).length).toBeGreaterThan(0)
    expect(exakt.svar.lagdOm).toBe(true)
    expect(intill.svar.lagdOm).toBe(true)
    expect(intill.svar.path).toEqual(exakt.svar.path)
    expect(forLagaPaVagen(intill.svar.path, 14)).toEqual([])
    // Linjen slutar där den vanliga slutar, och går genom hamnen.
    expect(intill.svar.path[0]).toEqual(intill.vanlig.path[0])
    expect(intill.svar.path[intill.svar.path.length - 1]).toEqual(intill.vanlig.path[intill.vanlig.path.length - 1])
    expect(kortast(intill.svar.path, ing)).toBeLessThan(5)
  }, 120_000)

  it('regel 2: en vanlig sträcka som räknades för en punkt några meter bort fäller inte omräkningen', () => {
    // Sträckminnet i /api/route/via har nyckel på fyra decimaler (11 m), så
    // den vanliga sträckan kan ha en annan punkts ändar. MÄTT 2026-12-30:
    // då gav den andra punkten "ingen väg", och svaret fastnade i minnet.
    const j = RUTTER.find(r => r.id.startsWith('jungfrusund_to_'))!
    const start: [number, number] = [j.from.lat, j.from.lng]
    const p1: [number, number] = [59.30714, 17.79105], p2: [number, number] = [59.30712, 17.79103]
    const forsta = vanligVag([start, p1])
    expect(forLagaPaVagen(forsta.r.path, 3).length).toBeGreaterThan(0)
    // Den andra punkten får den första punktens vanliga sträcka, som ur minnet.
    // Den räknas först, så att svaret inte redan ligger i minnet.
    const b = vagEfterHojd([start, p2], forsta.r, 3, { oppen: () => forsta.oppen(start, p1) })
    expect(b.lagdOm).toBe(true)
    const a = vagEfterHojd([start, p1], forsta.r, 3, { oppen: forsta.oppen })
    expect(a.lagdOm).toBe(true)
    expect(b.path).toEqual(a.path)
  }, 120_000)

  it('regel 3: ett stopp som inte går att nå med bron stängd hoppas inte över', () => {
    // MÄTT 2026-12-30: stoppet ligger i Farstaviken, 0,6 km från starten.
    // Med bron stängd gick det inte att nå, räknades som "samma hamn" och
    // föll bort, och linjen gick 597 m från det.
    const punkter: Vag = [[59.31927, 18.34744], [59.3224, 18.3560], [rutt('nacka-strand_to_gustavsberg').from.lat, rutt('nacka-strand_to_gustavsberg').from.lng]]
    const { vanlig, svar } = svarFor(punkter, 22)
    expect(vanlig.hoppade).toEqual([])
    expect(forLagaPaVagen(vanlig.path, 22).map(b => b.namn)).toContain('Farstabron')
    expect(svar.lagdOm).toBe(false)
    expect(svar.hojd).toEqual({ batHojdM: 22, ingenVag: true })
    expect(svar.path).toBe(vanlig.path)

    // Samma sak när det är målet som inte går att nå: då finns ingen sträcka
    // efter det som kan avslöja saken, och utan regeln slutade linjen vid
    // stoppet före.
    const tillViken: Vag = [punkter[2]!, punkter[0]!, punkter[1]!]
    const mal = svarFor(tillViken, 22)
    expect(mal.vanlig.hoppade).toEqual([])
    expect(forLagaPaVagen(mal.vanlig.path, 22).map(b => b.namn)).toContain('Farstabron')
    expect(mal.svar.lagdOm).toBe(false)
    expect(mal.svar.hojd).toEqual({ batHojdM: 22, ingenVag: true })
  }, 120_000)

  it('regel 1: en omlagd väg under en bro som saknas i registret säger det', () => {
    // MÄTT 2026-12-30: med ett stopp i Djurgårdsbrunnsviken gick den omlagda
    // vägen under en bro som saknas i registret, och sidan sa ändå "lagd för
    // en båt som är 14 m hög".
    const bos = rutt('frihamnen_to_boson')
    const punkter: Vag = [[bos.from.lat, bos.from.lng], [59.3318, 18.1020], [bos.to.lat, bos.to.lng]]
    const { vanlig, svar } = svarFor(punkter, 14)
    expect(okandaPaVagen(vanlig.path)).toBeGreaterThan(0)
    expect(svar.lagdOm).toBe(true)
    expect(forLagaPaVagen(svar.path, 14)).toEqual([])
    expect(svar.hojd).toMatchObject({ okandaBroar: okandaPaVagen(svar.path) })
    expect(okandaPaVagen(svar.path)).toBeGreaterThan(0)
    // Utan sådana broar på vägen är talet noll.
    const tran = rutt('frihamnen_to_tranholmen')
    expect(svarFor([[bos.from.lat, bos.from.lng], [tran.to.lat, tran.to.lng], [bos.to.lat, bos.to.lng]], 14).svar.hojd).toMatchObject({ okandaBroar: 0 })
  }, 120_000)

  // Två skydd täcker det här fallet: regel 4, och kontrollen mot land, som med
  // broarna stängda ser rutorna under bron som land. Tas det ena bort håller det andra.
  it('regel 4: en sökning som svarar med en väg under en stängd bro godtas inte, fast ändarna stämmer', () => {
    const bos = rutt('frihamnen_to_boson')
    const vanligDirekt = vanligVag(andar(bos)).r.path
    expect(forLagaPaVagen(vanligDirekt, 15.5).length).toBeGreaterThan(0)
    expect(forHojd(andar(bos), 15.5, { sok: () => ({ path: vanligDirekt, tidSlut: false }) })).toEqual({ utfall: 'ingen' })
  }, 60_000)

  it('ger upp i tid och säger det, i stället för att svara "ingen väg"', () => {
    const bos = rutt('frihamnen_to_boson'), tran = rutt('frihamnen_to_tranholmen')
    const punkter: Vag = [[bos.from.lat, bos.from.lng], [tran.to.lat, tran.to.lng], [bos.to.lat, bos.to.lng]]
    // Tiden är redan slut: ingen sökning börjar.
    let sokningar = 0
    const sok: Hojdval['sok'] = () => { sokningar++; return { path: null, tidSlut: false } }
    expect(forHojd(punkter, 16.5, { slutMs: Date.now() - 1, sok })).toEqual({ utfall: 'tid' })
    expect(sokningar).toBe(0)
    // Sökningen själv säger att tiden tog slut.
    expect(forHojd(punkter, 16.5, { sok: () => ({ path: null, tidSlut: true }) })).toEqual({ utfall: 'tid' })
    // Och svaret till sidan säger att vägen inte är räknad, med den vanliga vägen kvar.
    const { vanlig, svar } = svarFor(punkter, 16.5, { slutMs: Date.now() - 1 })
    expect(svar).toEqual({ path: vanlig.path, quality: vanlig.quality, lagdOm: false, hojd: { batHojdM: 16.5, ejRaknad: true } })
    // Ett avbrutet försök sparas inte: nästa gång räknas vägen.
    expect(forHojd(punkter, 16.5).utfall).toBe('vag')
    // sokIStorreRuta börjar inte om i en större ruta när tiden är slut.
    const gr = rutt('grisslehamn_to_grisslehamn-vastra')
    const [a, b] = andar(gr) as [[number, number], [number, number]]
    expect(medStangt(punkterPaNiva(7.4), () => sokIStorreRuta(a, b, Date.now() - 1))).toEqual({ path: null, tidSlut: true })
  }, 120_000)

  it('väljer vägen som svaret ska bära: den vanliga, den omlagda, eller den vanliga med besked om att ingen väg finns', () => {
    const b = rutt('frihamnen_to_boson'), t = rutt('frihamnen_to_tranholmen')
    const punkter: Vag = [[b.from.lat, b.from.lng], [t.to.lat, t.to.lng], [b.to.lat, b.to.lng]]

    // Motorbåt, 3 m: går under, svaret är den vanliga vägen och säger inget om höjd.
    const motor = svarFor(punkter, 3)
    expect(motor.svar).toEqual({ path: motor.vanlig.path, quality: motor.vanlig.quality, lagdOm: false, hojd: null })

    // Segelbåt, 14 m: vägen läggs om, och svaret säger vilken bro som undveks.
    const segel = svarFor(punkter, 14).svar
    expect(segel.lagdOm).toBe(true)
    expect(forLagaPaVagen(segel.path, 14)).toEqual([])
    expect(segel.hojd).toMatchObject({ batHojdM: 14, undvikna: [{ namn: 'Lidingöbroarna', segelfriHojdM: 4.3 }] })
    const km = (segel.hojd as { vanligKm: number }).vanligKm
    expect(km).toBeGreaterThan(10); expect(km).toBeLessThan(13)

    // Gustavsberg för 25 m: ingen väg. Den vanliga står kvar, och svaret säger att ingen väg finns.
    const g = svarFor(andar(rutt('nacka-strand_to_gustavsberg')), 25)
    expect(g.svar).toEqual({ path: g.vanlig.path, quality: g.vanlig.quality, lagdOm: false, hojd: { batHojdM: 25, ingenVag: true } })
  }, 60_000)

  it('tar bara emot en rimlig höjd', () => {
    expect(tolkaBatHojd(14)).toBe(14)
    expect(tolkaBatHojd(0.8)).toBe(0.8)
    for (const v of [undefined, null, '14', NaN, Infinity, 0, 0.2, -3, 41, {}, [14]]) expect(tolkaBatHojd(v), String(v)).toBeNull()
  })
})
