/**
 * Kuststräckan Landsort till Västervik: underlaget håller ihop, kartan stämmer
 * med kända platser och med Stockholms karta i överlappet, och vägsökningen
 * hittar väg i den (2026-12-31).
 */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import raster from './data/strackor/landsort-vastervik/land-raster.json'
import finmask from './data/strackor/landsort-vastervik/land-finmask.json'
import forbudsrutor from './data/strackor/landsort-vastervik/tilltradesforbud-rutor.json'
import strandmask from './data/strackor/landsort-vastervik/land-strandmask.json'
import omraden from './data/strackor/landsort-vastervik/tilltradesforbud.json'
import { kontrolleraUnderlag, STOCKHOLM } from './landMask'
import { LANDSORT_VASTERVIK, STOCKHOLMS_KUST, kuststrackor, medStrackor, strackaFor, tacker } from './kuststrackor'
import { OMFANG, underlag } from './strackor/landsortVastervik'
import { STRACKANS_MARGINAL, skyddsomradenLangsRutt } from './skyddsomraden'
import { REGISTRET_HAMTAT } from './skyddsomradeText'
import { findSeaPathWithQuality } from './seaPathfinder'
import { DEPARTURES } from './planner-client'

const karta = LANDSORT_VASTERVIK.karta
type Punkt = [number, number]

const HAV: Array<[string, number, number]> = [
  ['öppet hav öster om Landsort', 58.72, 18.0], ['havet utanför Arkösund', 58.45, 17.1], ['havet utanför Västervik', 57.75, 17.0],
  ['Krabbfjärden', 58.78, 17.72], ['havet utanför Oxelösund', 58.62, 17.2], ['Gamlebyviken', 57.8311, 16.516],
  ['Bråvikens yttre del', 58.6, 16.85], ['Slätbaken vid Stegeborg', 58.44, 16.62], ['Skeppsbrofjärden i Västervik', 57.756, 16.66],
]
const LAND: Array<[string, number, number]> = [
  ['Norrköpings centrum', 58.5877, 16.1924], ['Nyköpings centrum', 58.753, 17.008], ['Västerviks centrum', 57.7584, 16.6373],
  ['Söderköping', 58.48, 16.32], ['Valdemarsviks centrum', 58.2025, 16.602], ['Oxelösunds centrum', 58.6705, 17.101],
  ['Kolmården', 58.67, 16.4], ['Vikbolandet', 58.53, 16.7], ['Torö', 58.82, 17.84], ['Öja vid Landsort', 58.755, 17.866],
]
/** Insjöar är land i rastret: bara havet är farbart. */
const INSJO: Array<[string, number, number]> = [['Glan', 58.63, 16.165], ['Yxningen', 58.33, 16.3]]

describe('underlaget för Landsort till Västervik', () => {
  it('håller för kartans egen kontroll, och rutan är 25 m', () => {
    expect(() => kontrolleraUnderlag(underlag())).not.toThrow()
    expect(raster.format).toBe('land-raster-v1')
    expect(raster.cellLat * 111_320).toBeCloseTo(25, 6)
    const mitt = (raster.bbox.s + raster.bbox.n) / 2
    expect(raster.cellLng * 111_320 * Math.cos((mitt * Math.PI) / 180)).toBeCloseTo(25, 2)
  })

  it('sträckans yta är rastrets, och kartan byggs med den', () => {
    expect(OMFANG).toEqual(raster.bbox)
    expect(karta.omfang).toEqual(raster.bbox)
  })

  it('finmasken är räknad på det här rastret, utan passagezoner', () => {
    const avtryck = (s: string): string => createHash('sha256').update(s).digest('hex').slice(0, 16)
    const meta = (finmask as unknown as { _meta: { raster: string; zoner: string } })._meta
    expect(meta.raster).toBe(avtryck(raster.bits))
    expect(meta.zoner).toBe(avtryck(''))
    expect(finmask.rows).toBe(raster.rows)
    expect(finmask.cols).toBe(raster.cols)
  })

  it('strandmasken är räknad på det här rastret, för de hamnar som ligger i sträckans yta', () => {
    const avtryck = (s: string): string => createHash('sha256').update(s).digest('hex').slice(0, 16)
    const meta = (strandmask as unknown as { _meta: { raster: string; rutor: number } })._meta
    expect(meta.raster).toBe(avtryck(raster.bits))
    expect(strandmask.rows).toBe(raster.rows)
    expect(strandmask.cols).toBe(raster.cols)
    expect(meta.rutor).toBeGreaterThan(100)
  })

  it('Stockholms hamnar i överlappet har vatten vid bryggan också i den här kartan', () => {
    // En rutt från en hamn i överlappet söderut söks i den här kartan. Utan
    // strandmask var hamnrutan land här för Ankarudden och Landsort, och
    // rutten började en bit ut i stället för vid bryggan.
    const iYtan = DEPARTURES.filter(d => d.water !== 'insjo' && tacker(LANDSORT_VASTERVIK, d.lat, d.lng))
    expect(iYtan.map(d => d.id).sort()).toEqual(['ankarudden', 'landsort', 'nattaro', 'nynashamn', 'trosa'])
    for (const d of iYtan) {
      expect(karta.pointOnLand(d.lat, d.lng), d.id).toBe(false)
      expect(karta.ruttensAndpunkt(d.lat, d.lng), d.id).toEqual([d.lat, d.lng])
      expect(STOCKHOLM.ruttensAndpunkt(d.lat, d.lng), d.id).toEqual([d.lat, d.lng])
    }
  })

  it('förbudens rutor hör till rastret, och områdena har namn och gränser', () => {
    expect(forbudsrutor.rows).toBe(raster.rows)
    expect(forbudsrutor.cols).toBe(raster.cols)
    const o = (omraden as unknown as { _meta: { antal: number; hamtad: string }; omraden: Array<{ namn?: string; ringar: unknown[] }> })
    expect(o.omraden.length).toBe(o._meta.antal)
    expect(o.omraden.length).toBeGreaterThan(100)
    for (const x of o.omraden) expect(x.ringar.length).toBeGreaterThan(0)
    const lage = karta.tilltradesforbudLage()
    expect(lage.rutor).toBeGreaterThan(100_000)
    expect(lage.vatten).toBeGreaterThan(100_000)
  })
})

describe('kartan stämmer med kända platser', () => {
  it.each(HAV)('%s är hav', (_namn, lat, lng) => {
    expect(karta.inMaskCoverage(lat, lng)).toBe(true)
    expect(karta.pointOnLand(lat, lng)).toBe(false)
  })
  it.each(LAND)('%s är land', (_namn, lat, lng) => {
    expect(karta.pointOnLand(lat, lng)).toBe(true)
  })
  it.each(INSJO)('insjön %s är land i rastret', (_namn, lat, lng) => {
    expect(karta.pointOnLand(lat, lng)).toBe(true)
  })

  it('stämmer med Stockholms karta i överlappet', () => {
    // MÄTT 2026-12-31 över alla 3,26 miljoner rutor i överlappet: 99,14 % lika.
    // Skillnaderna är strandrutor: de två rutnäten ligger inte kant i kant.
    let lika = 0, alla = 0
    for (let lat = 58.705; lat < 58.945; lat += 0.0011) for (let lng = 17.205; lng < 18.445; lng += 0.0021) {
      alla++
      if (karta.pointOnLand(lat, lng) === STOCKHOLM.pointOnLand(lat, lng)) lika++
    }
    expect(alla).toBeGreaterThan(120_000)
    expect(lika / alla).toBeGreaterThan(0.985)
  })
})

describe('vägsökningen i Landsort till Västervik', () => {
  const km = (v: Punkt[]): number => {
    let s = 0
    for (let i = 1; i < v.length; i++) s += Math.hypot((v[i]![0] - v[i - 1]![0]) * 111.32, (v[i]![1] - v[i - 1]![1]) * 111.32 * Math.cos((v[i]![0] * Math.PI) / 180))
    return s
  }
  const VASTERVIK: Punkt = [57.756, 16.66]
  const RUTTER: Array<[string, Punkt, Punkt, number, number]> = [
    ['Landsort till Västervik', [58.72, 18.0], VASTERVIK, 135, 150],
    ['Krabbfjärden till havet utanför Oxelösund', [58.78, 17.72], [58.62, 17.2], 34, 42],
    ['Bråviken till Slätbaken', [58.6, 16.85], [58.44, 16.62], 34, 42],
    ['Slätbaken till Västervik', [58.44, 16.62], VASTERVIK, 90, 104],
  ]
  it.each(RUTTER)('%s: en väg i vatten, utanför skyddsområdena', (_namn, a, b, minst, hogst) => {
    const vag = karta.findRasterPath(a[0], a[1], b[0], b[1], undefined, { exaktaAndar: true })
    expect(vag).not.toBeNull()
    expect(karta.validatePathLand(vag!).ok).toBe(true)
    expect(karta.vagIRastervatten(vag!).ok).toBe(true)
    expect(vag!.filter(p => karta.iTilltradesforbud(p[0], p[1]))).toEqual([])
    expect(km(vag!)).toBeGreaterThan(minst)
    expect(km(vag!)).toBeLessThan(hogst)
    // Samma väg åt andra hållet.
    const bak = karta.findRasterPath(b[0], b[1], a[0], a[1], undefined, { exaktaAndar: true })
    expect(bak!.slice().reverse()).toEqual(vag)
  })

  it('Gamlebyviken nås inte från havet än: sundet vid Västervik är smalare än två rutor', () => {
    // Öppnas som passage med mittlinje och belägg när sträckans hamnar läggs in.
    expect(karta.findRasterPath(VASTERVIK[0], VASTERVIK[1], 57.8311, 16.516, undefined, { exaktaAndar: true })).toBeNull()
  })
})

describe('sträckan är inte i drift än', () => {
  it('underlaget läses först när sträckan används: ingen av filerna importeras när modulerna laddas', () => {
    // MÄTT 2026-12-31 (require.cache i en egen process): efter en rutt i
    // Stockholm är ingen av sträckans filer läst, efter en rutt i söder alla tre.
    // Här hålls att ingen lägger tillbaka en import överst i filen.
    for (const fil of ['src/lib/strackor/landsortVastervik.ts', 'src/lib/kuststrackor.ts', 'src/lib/skarvben.ts', 'src/lib/skarv.ts', 'src/lib/seaPathfinder.ts']) {
      const kod = readFileSync(join(process.cwd(), fil), 'utf8')
      const importer = kod.split('\n').filter(rad => /^import .*strackor\/.*\.json'/.test(rad))
      expect(importer.filter(rad => !rad.includes('strackor/skarvar.json')), fil).toEqual([])
    }
  })

  it('en andra sträcka tas inte i drift förrän varje fil väljer karta genom registret', () => {
    // De här filerna läser Stockholms karta direkt ur landMask. Med en sträcka
    // är det samma sak som registret. Med två skulle en väg i den nya
    // sträckan kontrolleras mot Stockholms karta. Läggs en sträcka till i
    // STRACKOR ska listan här vara tom först.
    const filer: string[] = []
    const ga = (mapp: string): void => {
      for (const post of readdirSync(mapp, { withFileTypes: true })) {
        const full = join(mapp, post.name)
        if (post.isDirectory()) ga(full)
        else if (/\.tsx?$/.test(post.name) && !/\.test\.tsx?$/.test(post.name)) filer.push(full)
      }
    }
    ga(join(process.cwd(), 'src'))
    // Registret, sträckornas egna moduler och kartan själv får läsa landMask.
    const far = /src\/lib\/(kuststrackor|landMask|provkarta)\.ts$|src\/lib\/strackor\//
    const direkt = filer.filter(f => !far.test(f) && readFileSync(f, 'utf8').split('\n').some(rad => /^import (?!type ).*from '(@\/lib|\.|\.\.)\/landMask'/.test(rad)))
    const namn = direkt.map(f => f.slice(process.cwd().length + 1)).sort()
    // Tom sedan 2026-12-31: API-lagret hämtar kartfunktionerna ur registret.
    expect(namn).toEqual([])
    // Samma sak för kartans datafiler: bara kartan, registret och sträckornas
    // moduler läser dem. Annars får en rutt i en annan sträcka Stockholms data.
    const lasare = (data: RegExp): string[] => filer
      .filter(f => !far.test(f) && readFileSync(f, 'utf8').split('\n').some(rad => /^import |require\(/.test(rad) && data.test(rad)))
      .map(f => f.slice(process.cwd().length + 1)).sort()
    expect(lasare(/data\/(land-raster|land-finmask|land-strandmask|passagezoner|tilltradesforbud|tilltradesforbud-rutor|kanda-grund)\.json|data\/strackor\/[a-z-]+\//)).toEqual([])
  })

  it('en andra sträcka tas inte i drift förrän broar och passager längs en rutt finns per sträcka', () => {
    // Broarna en rutt går under hittas i kartans brodelar (broar.ts), och
    // raderna om trånga sund i passagefilen (farbaraPassager.ts). Båda filerna
    // gäller Stockholms karta. En rutt i en annan sträcka hade gått under en
    // bro utan att planeraren sa något. Läggs en sträcka till i STRACKOR ska
    // listan här vara tom först.
    const filer: string[] = []
    const ga = (mapp: string): void => {
      for (const post of readdirSync(mapp, { withFileTypes: true })) {
        const full = join(mapp, post.name)
        if (post.isDirectory()) ga(full)
        else if (/\.tsx?$/.test(post.name) && !/\.test\.tsx?$/.test(post.name)) filer.push(full)
      }
    }
    ga(join(process.cwd(), 'src'))
    const far = /src\/lib\/(kuststrackor|landMask)\.ts$|src\/lib\/strackor\//
    const kvar = filer
      .filter(f => !far.test(f) && readFileSync(f, 'utf8').split('\n').some(rad => /^import |require\(/.test(rad) && /data\/(broar-i-kartan|farbara-passager)\.json/.test(rad)))
      .map(f => f.slice(process.cwd().length + 1)).sort()
    if (kuststrackor().length > 1) expect(kvar).toEqual([])
    else expect(kvar).toEqual(['src/lib/broar.ts', 'src/lib/farbaraPassager.ts'])
  })

  it('produktionens lista har bara Stockholm', () => {
    expect(kuststrackor().map(s => s.id)).toEqual(['stockholm'])
  })

  it('med sträckan i listan väljs den för punkter söder om Stockholms karta, och Stockholm för överlappet', () => {
    medStrackor([STOCKHOLMS_KUST, LANDSORT_VASTERVIK], () => {
      expect(strackaFor(58.45, 17.1, 57.75, 17.0).id).toBe('landsort-vastervik')
      expect(strackaFor(58.78, 17.72, 58.9, 17.95).id).toBe('stockholm')
      expect(strackaFor(58.78, 17.72, 58.45, 17.1).id).toBe('landsort-vastervik')
      expect(tacker(LANDSORT_VASTERVIK, 58.78, 17.72) && tacker(STOCKHOLMS_KUST, 58.78, 17.72)).toBe(true)
      const r = findSeaPathWithQuality(58.6, 16.85, 58.44, 16.62, { utanFardiga: true })
      expect(r.quality).toBe('grid')
    })
  })
})

describe('skyddsområdena som planeraren visar, per sträcka', () => {
  // VARFÖR: till 2026-12-31 lästes områdena bara ur Stockholms fil. En rutt
  // söderut hade rundat ett fågelskyddsområde utan att planeraren sa varför.
  const fil = LANDSORT_VASTERVIK.skyddsomraden()
  const sthlm = STOCKHOLMS_KUST.skyddsomraden()

  it('sträckan har sina områden med gränser, hämtade samma dag som planeraren säger', () => {
    expect(fil.omraden.length).toBe(231)
    expect(fil._meta.hamtad).toBe(REGISTRET_HAMTAT)
    expect(sthlm._meta.hamtad).toBe(REGISTRET_HAMTAT)
    // Filen med gränser och filen med spärrade rutor är byggda ur samma områden, samma dag.
    const rutor = (underlag().forbud as unknown as { _meta: { antal_omraden: number; hamtad: string } })._meta
    expect(rutor.antal_omraden).toBe(fil.omraden.length)
    expect(rutor.hamtad).toBe(fil._meta.hamtad)
  })

  it('inget område når längre utanför sin sträckas yta än marginalen som avgör när filen läses', () => {
    for (const s of [STOCKHOLMS_KUST, LANDSORT_VASTERVIK]) {
      const y = s.omfang
      for (const o of s.skyddsomraden().omraden) {
        const ut = Math.max(y.s - o.ram[0]!, o.ram[2]! - y.n, (y.w - o.ram[1]!) / 2, (o.ram[3]! - y.e) / 2)
        expect(ut, `${s.id}: ${o.namn}`).toBeLessThan(STRACKANS_MARGINAL / 2)
      }
    }
  })

  it('områdena i överlappet står likadant i båda filerna, och visas en gång', () => {
    const iSthlm = new Map(sthlm.omraden.map(o => [o.id, o]))
    const bada = fil.omraden.filter(o => iSthlm.has(o.id))
    expect(bada.length).toBe(20)
    for (const o of bada) expect(o, o.namn).toEqual(iSthlm.get(o.id))
    // En väg förbi Nåttarö, i överlappet: samma svar med en sträcka som med två.
    const vag: Punkt[] = [[58.86, 18.05], [58.9, 18.16], [58.94, 18.2]]
    const ensam = skyddsomradenLangsRutt(vag)
    expect(ensam.length).toBeGreaterThan(0)
    expect(medStrackor([STOCKHOLMS_KUST, LANDSORT_VASTERVIK], () => skyddsomradenLangsRutt(vag))).toEqual(ensam)
    expect(medStrackor([LANDSORT_VASTERVIK, STOCKHOLMS_KUST], () => skyddsomradenLangsRutt(vag))).toEqual(ensam)
    // Det är registrets id som avgör att det är samma område, inte att raderna
    // råkar vara lika: samma id med ett annat namn i den andra filen ger ingen ny rad.
    const andraNamn = { ...LANDSORT_VASTERVIK, skyddsomraden: () => ({ _meta: fil._meta, omraden: bada.map(o => ({ ...o, namn: `${o.namn} (söder)` })) }) }
    expect(medStrackor([STOCKHOLMS_KUST, andraNamn], () => skyddsomradenLangsRutt(vag))).toEqual(ensam)
  })

  it('en väg genom ett område söder om Stockholms karta får det först när sträckan står i listan', () => {
    const o = fil.omraden.find(x => !sthlm.omraden.some(y => y.id === x.id) && x.ram[2]! < 58.6)!
    const lat = (o.ram[0]! + o.ram[2]!) / 2
    const vag: Punkt[] = [[lat, o.ram[1]! - 0.01], [lat, o.ram[3]! + 0.01]]
    expect(skyddsomradenLangsRutt(vag).map(x => x.namn)).not.toContain(o.namn)
    const med = medStrackor([STOCKHOLMS_KUST, LANDSORT_VASTERVIK], () => skyddsomradenLangsRutt(vag))
    expect(med.some(x => x.namn.split(' och ').includes(o.namn))).toBe(true)
  })

  it('en väg långt från sträckan läser inte dess fil', () => {
    let last = 0
    const prov = { ...LANDSORT_VASTERVIK, skyddsomraden: () => { last++; return fil } }
    medStrackor([STOCKHOLMS_KUST, prov], () => {
      skyddsomradenLangsRutt([[59.9, 18.9], [60.1, 19.0]])
      expect(last).toBe(0)
      // På sträckans breddgrad men långt öster om den, mot Gotland.
      skyddsomradenLangsRutt([[58.6, 19.2], [58.5, 19.4]])
      expect(last).toBe(0)
      skyddsomradenLangsRutt([[58.6, 17.2], [58.5, 17.0]])
      expect(last).toBe(1)
    })
  })
})
