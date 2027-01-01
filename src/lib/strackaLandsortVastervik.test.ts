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
import { allaBroar, arFastBro, broarLangsRutt, brodelar, type Bro } from './broar'
import { stangningsNyckel } from './hojdsokning'
import { allaPassager, broarSomPassager, passagerLangsRutt, tillKlient, type Passage } from './farbaraPassager'
import fardiga from './data/precomputed-routes.json'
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

  it('broar och trånga sund längs en rutt läses bara genom registret, så att ingen sträcka blir utan', () => {
    // Till 2026-12-31 lästes brodelarna, broregistret och passagefilen direkt,
    // och de gällde bara Stockholms karta: en rutt i en annan sträcka hade
    // gått under en bro, eller genom ett trångt sund, utan att planeraren sa
    // något. Ingen fil utanför registret får läsa någon av filerna direkt.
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
    const lasare = (data: RegExp): string[] => filer
      .filter(f => !far.test(f) && readFileSync(f, 'utf8').split('\n').some(rad => /^import |require\(/.test(rad) && data.test(rad)))
      .map(f => f.slice(process.cwd().length + 1)).sort()
    expect(filer.length).toBeGreaterThan(500)
    expect(lasare(/data\/(broar-i-kartan|broregister|farbara-passager)\.json/)).toEqual([])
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

describe('broarna en rutt går under, per sträcka', () => {
  // VARFÖR: till 2026-12-31 fanns kartans brodelar bara för Stockholm. En
  // rutt söderut hade gått under en bro utan att planeraren sa något.
  const BADA = [STOCKHOLMS_KUST, LANDSORT_VASTERVIK]
  const syd = LANDSORT_VASTERVIK.broar(), sthlm = STOCKHOLMS_KUST.broar()
  const nyckel = (d: { k: string; p: number[] }) => `${d.k}|${d.p.join(',')}`
  const iOverlappet = (d: { p: number[] }) => tacker(STOCKHOLMS_KUST, d.p[0]!, d.p[1]!)
  // En bro långt söder om Stockholms karta som inte står i registret: sjökortet
  // har brosymbolen vid Långholmen (58,6266 N, 17,0181 O) men inget tal.
  const del = syd.delar.find(d => d.k === 'track' && d.p[0]! > 58.62 && d.p[0]! < 58.63 && d.p[1]! > 17.01)!
  /** En kort linje tvärs över delens mitt. */
  const tvars = (d: { p: number[] }): Punkt[] => {
    const i = Math.floor(d.p.length / 4) * 2
    const [la1, ln1, la2, ln2] = [d.p[i - 2]!, d.p[i - 1]!, d.p[i]!, d.p[i + 1]!]
    const mLat = (la1 + la2) / 2, mLng = (ln1 + ln2) / 2
    const dLat = la2 - la1, dLng = (ln2 - ln1) * Math.cos((mLat * Math.PI) / 180)
    const l = Math.hypot(dLat, dLng), k = 0.0005
    return [[mLat - (dLng / l) * k, mLng + ((dLat / l) * k) / Math.cos((mLat * Math.PI) / 180)], [mLat + (dLng / l) * k, mLng - ((dLat / l) * k) / Math.cos((mLat * Math.PI) / 180)]]
  }

  it('sträckans brodelar är lästa ur samma kartversion som Stockholms och ligger i sträckans yta', () => {
    // Faller testet: kör scripts/bygg-broar-ur-kartan.ts --stracka=landsort-vastervik.
    expect(syd.karta).toBe(sthlm.karta)
    expect(syd.delar.length).toBe(104)
    for (const d of syd.delar) {
      expect(d.p.length % 2).toBe(0)
      let inne = false
      for (let i = 0; i < d.p.length; i += 2) if (tacker(LANDSORT_VASTERVIK, d.p[i]!, d.p[i + 1]!)) inne = true
      expect(inne, nyckel(d)).toBe(true)
      if (d.b !== undefined) expect(syd.register[d.b], nyckel(d)).toBeDefined()
    }
  })

  it('registrets broar har läst höjd, ligger utanför Stockholms yta och sitter på en brodel', () => {
    // LÄST 2026-12-31 i Sjöfartsverkets sjökort (kartvisaren Fyren) och på
    // Sjöfartsverkets brosidor. Ett tal här ändras bara av den som har läst
    // källan igen: citatet och läsdatumet står i brons kalla.
    expect(Object.fromEntries(syd.register.map(b => [b.namn, b.segelfriHojdM]))).toEqual({
      'Kardonbron': 2.9,
      'Händelöbron': 2.5,
      'Bron mellan Djursö och Yxnö': 3.6,
      'Bron över Lagnöströmmen': 15.7,
      'Bron vid Finnkroken': 4.5,
      'Bron mellan Ängelholm och Torrön': 5,
      'Bron vid Skeppsgården': 3,
      'Bron över Askösundet': 2.5,
      'Bjursundsbron': 15,
      'Klaffbron över Stegeholms kanal': 1.8,
    })
    // De två som öppnas är klaffbroarna hos Sjöfartsverket. Inga klockslag: de står hos kommunen.
    expect(syd.register.filter(b => b.oppningsbarBro).map(b => b.namn)).toEqual(['Händelöbron', 'Klaffbron över Stegeholms kanal'])
    expect(syd.register.filter(b => !arFastBro(b)).map(b => b.namn)).toEqual(['Händelöbron', 'Klaffbron över Stegeholms kanal'])
    for (const b of syd.register.filter(x => x.oppningsbarBro)) {
      expect(`${b.oppningsbarBro!.oppettider} ${b.oppningsbarBro!.kontakt}`, b.namn).not.toMatch(/\d{1,2}[.:]\d{2}/)
      expect(b.kalla, b.namn).toMatch(/sjofartsverket\.se\/sv\/tjanster\/kanaler-slussar-broar\//)
    }
    // MÄTT 2026-12-31: 20 av kartans 104 brodelar hör till de tio broarna.
    expect(syd.delar.filter(d => d.b !== undefined).length).toBe(20)
    for (const b of syd.register) {
      expect(b.kalla, b.namn).toMatch(/läst 2026-\d\d-\d\d/)
      expect(b.kalla, b.namn).toMatch(new RegExp(`"\\(${String(b.segelfriHojdM).replace('.', '\\.')}\\)"`))
      if (b.anmarkning) expect(b.anmarkning, b.namn).toMatch(/^[A-ZÅÄÖ].*\.$/)
      expect(b.namn.length, b.namn).toBeGreaterThan(2)
      expect(b.kalla.length, b.namn).toBeGreaterThan(20)
      // Ingen bro står utan höjd: går talet inte att läsa stannar bron utanför registret, och raden säger att höjden är okänd.
      expect(b.hojdOkand, b.namn).toBe(false)
      expect(typeof b.segelfriHojdM, b.namn).toBe('number')
      for (const q of b.vid) expect(tacker(STOCKHOLMS_KUST, q[0]!, q[1]!), b.namn).toBe(false)
      expect(syd.delar.some(d => d.b === syd.register.indexOf(b)), b.namn).toBe(true)
    }
    expect(new Set([...sthlm.register, ...syd.register].map(b => b.namn)).size).toBe(sthlm.register.length + syd.register.length)
  })

  it('i överlappet tas en brodel som står i båda filerna med en gång', () => {
    const iSthlm = new Set(sthlm.delar.map(nyckel))
    const gemensamma = syd.delar.filter(d => iSthlm.has(nyckel(d)))
    // MÄTT 2026-12-31: 13 delar står i båda filerna, alla i överlappet.
    expect(gemensamma.length).toBe(13)
    for (const d of gemensamma) expect(iOverlappet(d), nyckel(d)).toBe(true)
    // Luftledningarnas spann står i samma lista (ledningar.test.ts). Ledningen över Rumpsaxvikar står i båda filerna och tas med en gång.
    const spann = (f: typeof sthlm): number => f.ledningar.reduce((n, l) => n + l.linjer.length, 0)
    const iBada = sthlm.ledningar.filter(l => syd.ledningar.some(x => x.namn === l.namn))
    expect(iBada.map(l => l.namn)).toEqual(['Luftledningen över Rumpsaxvikar'])
    expect(brodelar().length).toBe(sthlm.delar.length + spann(sthlm))
    const tillsammans = sthlm.delar.length + syd.delar.length - gemensamma.length + spann(sthlm) + spann(syd)
    medStrackor(BADA, () => expect(brodelar().length).toBe(tillsammans - syd.ledningar.find(l => l.namn === iBada[0]!.namn)!.linjer.length))
    medStrackor([LANDSORT_VASTERVIK, STOCKHOLMS_KUST], () => expect(brodelar().length).toBe(tillsammans - iBada[0]!.linjer.length))
    expect(brodelar().length).toBe(sthlm.delar.length + spann(sthlm))
  })

  it('en del som är knuten till en bro i den ena filen ger den bron, i vilken ordning sträckorna än står', () => {
    const knuten = sthlm.delar.find(d => d.b !== undefined)!
    const bro = sthlm.register[knuten.b!]!
    const kopia = { ...LANDSORT_VASTERVIK, broar: () => ({ karta: syd.karta, delar: [{ k: knuten.k, p: knuten.p }], register: [] as Bro[], ledningar: [] }) }
    for (const lista of [[STOCKHOLMS_KUST, kopia], [kopia, STOCKHOLMS_KUST]]) {
      medStrackor(lista, () => {
        const traffar = brodelar().filter(d => d.p === knuten.p || d.p.join(',') === knuten.p.join(','))
        expect(traffar.length).toBe(1)
        expect(traffar[0]!.bro).toBe(bro)
      })
    }
  })

  it('en rutt under en bro söderut får en rad först när sträckan står i listan, och bron ur registret när den finns där', () => {
    const vag = tvars(del)
    expect(broarLangsRutt(vag)).toEqual([])
    medStrackor(BADA, () => {
      const traffar = broarLangsRutt(vag)
      expect(traffar.length).toBe(1)
      // Bron står inte i registret: raden säger att bron saknas och att höjden inte är känd.
      expect(traffar[0]!.bro).toBeNull()
      expect(Math.abs(traffar[0]!.lat - (vag[0]![0] + vag[1]![0]) / 2)).toBeLessThan(0.0005)
    })
    const bro: Bro = { namn: 'Provbron', vid: [[del.p[0]!, del.p[1]!]], segelfriHojdM: 3, hojdOkand: false, kalla: 'Prov, inte en riktig bro.' }
    const medBro = { ...LANDSORT_VASTERVIK, broar: () => ({ karta: syd.karta, delar: syd.delar.map(d => (d === del ? { ...d, b: 0 } : d)), register: [bro], ledningar: [] }) }
    medStrackor([STOCKHOLMS_KUST, medBro], () => {
      expect(broarLangsRutt(vag).map(t => t.bro)).toEqual([bro])
      expect(allaBroar()).toContain(bro)
      expect(allaBroar().length).toBe(sthlm.register.length + 1)
      expect(arFastBro(bro)).toBe(true)
      // Höjdvalet följer samma lista: en båt på 5 m går inte under provbron på 3 m.
      expect(stangningsNyckel(5).split('|')).toContain('Provbron')
    })
    expect(allaBroar()).not.toContain(bro)
    expect(stangningsNyckel(5).split('|')).not.toContain('Provbron')
    expect(broarLangsRutt(vag)).toEqual([])
  })

  it('en rutt under Bjursundsbron får bron med sin lästa höjd, och höjdvalet stänger den för en högre båt', () => {
    const bjursund = syd.register.find(b => b.namn === 'Bjursundsbron')!
    for (const d of syd.delar.filter(x => x.b === syd.register.indexOf(bjursund))) {
      const vag = tvars(d)
      expect(broarLangsRutt(vag)).toEqual([])
      medStrackor(BADA, () => expect(broarLangsRutt(vag).map(t => t.bro)).toEqual([bjursund]))
    }
    medStrackor(BADA, () => {
      // 15 m: en båt på 14 m går under, en på 16 m gör det inte. Klaffbroarna stängs aldrig för en rutt.
      expect(stangningsNyckel(14).split('|')).not.toContain('Bjursundsbron')
      expect(stangningsNyckel(16).split('|')).toContain('Bjursundsbron')
      expect(stangningsNyckel(16).split('|')).toContain('Bron över Lagnöströmmen')
      expect(stangningsNyckel(30)).not.toMatch(/Händelöbron|Stegeholms kanal/)
    })
    expect(stangningsNyckel(16)).not.toMatch(/Bjursundsbron/)
  })

  it('Stockholms rutter får samma broar med sträckan i listan som utan', () => {
    const rutter = (fardiga as unknown as { routes: Array<{ id: string; waypoints: Punkt[] }> }).routes.filter(r => r.waypoints?.length > 1)
    const utan = rutter.map(r => broarLangsRutt(r.waypoints))
    expect(utan.filter(t => t.length > 0).length).toBeGreaterThan(1000)
    medStrackor(BADA, () => {
      rutter.forEach((r, i) => expect(broarLangsRutt(r.waypoints), r.id).toEqual(utan[i]))
    })
  })
})

describe('trånga sund längs en rutt, per sträcka', () => {
  const BADA = [STOCKHOLMS_KUST, LANDSORT_VASTERVIK]
  // Ett påhittat sund söderut, bara för provet: en skyltad begränsning och en bro som öppnas.
  const sund: Passage = {
    namn: 'Provsundet', kalla: 'Prov, inte ett riktigt sund.', maxDjupM: 1.5, segelfriHojdM: 3,
    oppningsbarBro: { namn: 'Provbron', oppettider: 'efter anmälan', kontakt: 'brovakten' },
    mittlinje: [[58.2, 17.0995], [58.2, 17.1005]],
  }
  const provbro: Bro = { namn: 'Provbron', vid: [[58.2, 17.1]], segelfriHojdM: 3, hojdOkand: false, passage: 'Provsundet', kalla: 'Prov, inte en riktig bro.' }
  const medSund = { ...LANDSORT_VASTERVIK, passager: () => [sund], broar: () => ({ ...LANDSORT_VASTERVIK.broar(), register: [...LANDSORT_VASTERVIK.broar().register, provbro] }) }
  // Öppet vatten utan någon bro i kartan, så att bara sundets rad kommer.
  const vag: Punkt[] = [[58.1997, 17.1], [58.2003, 17.1]]

  it('Stockholms passager är desamma med sträckan i listan, och sträckan har inga egna än', () => {
    const utan = allaPassager()
    // MÄTT 2026-12-31: åtta passager i Stockholms fil.
    expect(utan.length).toBe(8)
    expect(utan).toEqual(STOCKHOLMS_KUST.passager())
    utan.forEach((x, i) => expect(x).toBe(STOCKHOLMS_KUST.passager()[i]))
    // En passage läggs bara in när någon som känner vattnen har bekräftat den.
    expect(LANDSORT_VASTERVIK.passager()).toEqual([])
    medStrackor(BADA, () => expect(allaPassager()).toEqual(utan))
    expect(new Set(utan.map(p => p.namn)).size).toBe(utan.length)
  })

  it('ett sund söderut ger sin rad först när sträckan står i listan', () => {
    expect(passagerLangsRutt(vag)).toEqual([])
    medStrackor([STOCKHOLMS_KUST, medSund], () => {
      expect(allaPassager()).toContain(sund)
      expect(passagerLangsRutt(vag)).toEqual([sund])
      expect(tillKlient(sund).broNamn).toBe('Provbron')
      // Bron över sundet öppnas enligt sundets rad: den stängs inte för en hög båt.
      expect(arFastBro(provbro)).toBe(false)
      expect(stangningsNyckel(10).split('|')).not.toContain('Provbron')
    })
    expect(allaPassager()).not.toContain(sund)
    expect(passagerLangsRutt(vag)).toEqual([])
    expect(tillKlient(sund).broNamn).toBeNull()
    // Utan sundets rad i listan finns ingen uppgift om att bron öppnas.
    expect(arFastBro(provbro)).toBe(true)
  })

  it('en rutt under en bro söderut får brons rad med läst höjd och hur den öppnas', () => {
    const syd = LANDSORT_VASTERVIK.broar()
    const rad = (namn: string) => {
      const b = syd.register.find(x => x.namn === namn)!
      const d = syd.delar.find(x => x.b === syd.register.indexOf(b) && x.k !== 'bridge')!
      const i = Math.floor(d.p.length / 4) * 2
      const [la1, ln1, la2, ln2] = [d.p[i - 2]!, d.p[i - 1]!, d.p[i]!, d.p[i + 1]!]
      const mLat = (la1 + la2) / 2, mLng = (ln1 + ln2) / 2, k = 0.0004
      const dLat = la2 - la1, dLng = (ln2 - ln1) * Math.cos((mLat * Math.PI) / 180), l = Math.hypot(dLat, dLng)
      const tvars: Punkt[] = [[mLat - (dLng / l) * k, mLng + ((dLat / l) * k) / Math.cos((mLat * Math.PI) / 180)], [mLat + (dLng / l) * k, mLng - ((dLat / l) * k) / Math.cos((mLat * Math.PI) / 180)]]
      return medStrackor(BADA, () => broarSomPassager(tvars, []).map(tillKlient))
    }
    expect(rad('Bjursundsbron')).toEqual([expect.objectContaining({ namn: 'Bjursundsbron', segelfriHojdM: 15, bro: true, oppningsbarBro: null, broMedOkandHojd: null })])
    expect(rad('Bron mellan Djursö och Yxnö')).toEqual([expect.objectContaining({ segelfriHojdM: 3.6, anmarkning: 'Fri bredd 4,5 m enligt sjökortet.' })])
    const handelo = rad('Händelöbron')
    expect(handelo).toEqual([expect.objectContaining({ namn: 'Händelöbron', segelfriHojdM: 2.5 })])
    expect(handelo[0]!.oppningsbarBro).toEqual({ namn: 'Händelöbron', oppettider: 'för fritidsbåtar på tider som står på Norrköpings kommuns webbplats', kontakt: 'brovakten 0730-499 500, dygnet runt' })
    expect(handelo[0]!.anmarkning).toMatch(/5,0 m segelfri höjd och 11 m fri bredd/)
  })
})

describe('inlandsspärren för ruttens ändar, per sträcka', () => {
  // VARFÖR (2026-12-31): spärren mätte avståndet till närmaste nod i
  // ledgrafen. Den är tät i Stockholm och gles söderut. MÄTT: en punkt i
  // öppet hav utanför Arkösund fick ingen rutt, fast den ligger i vatten.
  // I en sträcka där kartan bara har hav svarar kartan i stället: rutten ska
  // börja inom 500 m från punkten (andenVidHavet i seaPathfinder.ts).
  const BADA = [STOCKHOLMS_KUST, LANDSORT_VASTERVIK]
  const HAVET: Punkt = [58.45, 17.1]
  const BRAVIKEN: Punkt = [58.6, 16.85]
  const sok = (a: Punkt, b: Punkt) => findSeaPathWithQuality(a[0], a[1], b[0], b[1], { utanFardiga: true })

  it('Stockholm mäter mot ledgrafen som förut, och söderns karta har bara hav', () => {
    expect(STOCKHOLMS_KUST.baraHav).toBe(false)
    expect(LANDSORT_VASTERVIK.baraHav).toBe(true)
    // Det som gör att kartan kan svara: sjöarna är land i den.
    for (const [namn, lat, lng] of INSJO) expect(karta.pointOnLand(lat, lng), namn).toBe(true)
  })

  it('en punkt i öppet hav långt från ledgrafens noder får en rutt, åt båda håll', () => {
    medStrackor(BADA, () => {
      for (const [a, b] of [[HAVET, BRAVIKEN], [BRAVIKEN, HAVET]] as const) {
        const r = sok(a, b)
        expect(r.quality).toBe('grid')
        expect(r.path![0]).toEqual(a)
        expect(r.path![r.path!.length - 1]).toEqual(b)
      }
    })
  })

  it('en punkt på kajen intill vattnet får en rutt, som börjar i vattnet nära den', () => {
    // Oxelösunds hamnbassäng är land i rastret: bassängens mitt ligger 72 m från där rutten börjar.
    const kaj: Punkt = [58.65781, 17.11195]
    medStrackor(BADA, () => {
      expect(karta.pointOnLand(kaj[0], kaj[1])).toBe(true)
      const r = sok(kaj, HAVET)
      expect(r.quality).toBe('grid')
      const m = Math.hypot((r.path![0]![0] - kaj[0]) * 111_320, (r.path![0]![1] - kaj[1]) * 111_320 * Math.cos((kaj[0] * Math.PI) / 180))
      expect(m).toBeLessThan(500)
    })
  })

  it('en insjö, en stad vid en å och en punkt i inlandet får ingen rutt, varken som start eller mål', () => {
    const INLAND: Array<[string, number, number]> = [
      ['Glan', 58.63, 16.165], ['Yxningen', 58.33, 16.3], ['Söderköping', 58.48, 16.32], ['Norrköpings centrum', 58.5877, 16.1924], ['Vikbolandet', 58.53, 16.7],
    ]
    medStrackor(BADA, () => {
      for (const [namn, lat, lng] of INLAND) {
        expect(sok([lat, lng], BRAVIKEN).quality, `${namn} som start`).toBe('unavailable')
        expect(sok(BRAVIKEN, [lat, lng]).quality, `${namn} som mål`).toBe('unavailable')
      }
    })
  })

  it('över skarven gäller varje sträckas egen regel för sin ände', () => {
    const sandhamn = DEPARTURES.find(d => d.id === 'sandhamn')!
    medStrackor(BADA, () => {
      // Stockholms ände är en hamn i listan, söderns en punkt i öppet hav.
      const r = sok([sandhamn.lat, sandhamn.lng], HAVET)
      expect(r.path).not.toBeNull()
      expect(r.path![r.path!.length - 1]).toEqual(HAVET)
      // Söderns ände i en insjö stoppas, fast Stockholms ände är en hamn.
      expect(sok([sandhamn.lat, sandhamn.lng], [58.63, 16.165]).quality).toBe('unavailable')
    })
  })
})
