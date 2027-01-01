/**
 * passagezoner.test.ts: spärren för de trånga sunden.
 *
 * VARFÖR (2026-12-26, Tom: ingen rutt får gå över land). MÄTT samma dag mot
 * kartans vattenytor: 139 färdigräknade rutter hade landsträckor på upp till
 * 222 m i fyra av sunden. Tre av mittlinjerna låg delvis på land, och rastret
 * hade vatten över stränderna längs alla sex.
 *
 * Det som bär en rutt genom ett trångt sund är tre filer som måste stämma med
 * varandra:
 *
 *   farbara-passager.json   sundens mittlinjer
 *   land-raster.json        land och vatten, ruta för ruta
 *   passagezoner.json       facit: vad kartan sa när mittlinjerna provades
 *
 * Facit skrivs av scripts/oppna-passager-i-raster.mjs, som provar varje
 * mittlinje mot kartan var halv meter och sätter rutorna runt sundet efter
 * kartan. Det här testet kan inte läsa kartan, den kräver nätet. Det håller i
 * stället filerna mot facit. Ändrar någon en mittlinje eller rastret utan att
 * köra skriptet faller bygget här.
 *
 * FALLER TESTET: kör `node scripts/oppna-passager-i-raster.mjs`, sedan
 * `npx tsx scripts/lagg-om-rutter-genom-sunden.ts`, sedan testerna igen.
 * Rätta aldrig facit för hand.
 */
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { findRasterPath, iPassagezon, pointOnLand, ralsLage, ruttensAndpunkt, sparadVagHaller, validatePathLand, vagIRastervatten } from './landMask'
import { calculatePathDistance, findSeaPathWithQuality } from './seaPathfinder'
import { passagerLangsRutt, tillKlient } from './farbaraPassager'
import { sjoledFor } from './islandsAlongRoute'
import { sjovagKm } from '@/app/planera/ruttkort'

type Punkt = [number, number]
type PassageRad = { namn: string; mittlinje: Punkt[]; varningspunkter?: Punkt[]; maxDjupM: number | null; segelfriHojdM: number | null; broMedOkandHojd?: string }
type Facit = {
  karta: string; zonM: number; frittMinM: number; kantM: number
  passager: Array<{ namn: string; avtryck: string; langdM: number; frittM: number }>
  land: number[]; vatten: number[]
}

const las = <T>(fil: string): T => JSON.parse(readFileSync(join(process.cwd(), 'src/lib/data', fil), 'utf8')) as T

const PASSAGER = las<{ passager: PassageRad[] }>('farbara-passager.json').passager
const FACIT = las<Facit>('passagezoner.json')
const RASTER = las<{ cols: number; rows: number; bits: string }>('land-raster.json')
const FARDIGA = las<{ routes: Array<{ id: string; waypoints?: Punkt[] }> }>('precomputed-routes.json').routes

const BITAR = Buffer.from(RASTER.bits, 'base64')
const arLandIFilen = (ruta: number): boolean => (BITAR[ruta >> 3]! & (1 << (ruta & 7))) !== 0

/** Samma fingeravtryck som scripts/oppna-passager-i-raster.mjs räknar. */
const avtryck = (mittlinje: Punkt[]): string => createHash('sha256').update(JSON.stringify(mittlinje)).digest('hex').slice(0, 16)

/** Kortaste avstånd i meter från en punkt till någon av vägens sträckor. */
function meterTillVag(p: Punkt, vag: Punkt[]): number {
  const kx = 111_320 * Math.cos((p[0] * Math.PI) / 180), ky = 111_320
  let bast = Infinity
  for (let i = 0; i + 1 < vag.length; i++) {
    const ax = (vag[i]![1] - p[1]) * kx, ay = (vag[i]![0] - p[0]) * ky
    const dx = (vag[i + 1]![1] - p[1]) * kx - ax, dy = (vag[i + 1]![0] - p[0]) * ky - ay
    const l2 = dx * dx + dy * dy
    const t = l2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0
    bast = Math.min(bast, Math.hypot(ax + t * dx, ay + t * dy))
  }
  return bast
}

/** Svängen i q, i grader, när linjen går p → q → r. Plus åt ena hållet, minus åt det andra. */
function svangMedTecken(p: Punkt, q: Punkt, r: Punkt): number {
  const k = Math.cos((q[0] * Math.PI) / 180)
  const ax = (q[1] - p[1]) * k, ay = q[0] - p[0], bx = (r[1] - q[1]) * k, by = r[0] - q[0]
  if (Math.hypot(ax, ay) === 0 || Math.hypot(bx, by) === 0) return 0
  return (Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180) / Math.PI
}
const svang = (p: Punkt, q: Punkt, r: Punkt): number => Math.abs(svangMedTecken(p, q, r))

/** Avståndet mellan två punkter i meter. */
const meter = (a: Punkt, b: Punkt): number =>
  Math.hypot((b[0] - a[0]) * 111_320, (b[1] - a[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180))

const storstaSvang = (vag: Punkt[], bara: (p: Punkt) => boolean = () => true): number => {
  let storst = 0
  for (let i = 1; i + 1 < vag.length; i++) if (bara(vag[i]!)) storst = Math.max(storst, svang(vag[i - 1]!, vag[i]!, vag[i + 1]!))
  return storst
}

/**
 * Ingen rutt ska svänga mer än så här i en enda punkt i ett sund. MÄTT
 * 2026-12-26: den största svängen bland de färdigräknade rutternas 5 088 hörn
 * i zonerna är 67 grader, där rutten viker in i Baggensstäket från
 * Lännerstasundet. Över 90 grader har linjen vänt, och det har den gjort när
 * den fogats ihop fel eller gått in till en rutas mitt och tillbaka.
 */
const STORSTA_SVANG = 90

describe('facit för de trånga sunden', () => {
  it('varje passage finns i facit, och ingen annan', () => {
    expect(FACIT.passager.map(p => p.namn)).toEqual(PASSAGER.map(p => p.namn))
  })

  it('varje mittlinje är den som provades mot kartan', () => {
    // Ändras en mittlinje utan att scripts/oppna-passager-i-raster.mjs körs
    // är den inte provad, och rutorna runt den stämmer inte längre.
    for (const p of PASSAGER) {
      expect(avtryck(p.mittlinje), p.namn).toBe(FACIT.passager.find(f => f.namn === p.namn)!.avtryck)
    }
  })

  it('varje mittlinje gick fritt från land när den provades', () => {
    for (const f of FACIT.passager) expect(f.frittM, f.namn).toBeGreaterThanOrEqual(FACIT.frittMinM)
  })

  it('rastret har land och vatten i zonerna precis som kartan', () => {
    // En ruta i en zon är land om kartan har land i den, annars vatten. En
    // vattenruta med land i är en ruta där en rutt kan gå över en strand.
    expect(FACIT.land.length + FACIT.vatten.length).toBeGreaterThan(5000)
    expect(FACIT.land.filter(r => !arLandIFilen(r))).toEqual([])
    expect(FACIT.vatten.filter(r => arLandIFilen(r))).toEqual([])
  })

  it('varningspunkterna ligger på mittlinjen', () => {
    // De avgör om en rutt går igenom sundet. En punkt vid sidan av linjen
    // ger besked om djupgående och broar för fel rutter.
    for (const p of PASSAGER) for (const v of p.varningspunkter ?? []) {
      expect(meterTillVag(v, p.mittlinje), `${p.namn} ${JSON.stringify(v)}`).toBeLessThan(5)
    }
  })
})

describe('ruttmotorn i de trånga sunden', () => {
  it('varje passage har sin räls, från vatten till vatten', () => {
    for (const l of ralsLage()) {
      expect(l.rutor, l.namn).toBeGreaterThan(0)
      expect(l.krockar, l.namn).toBe(0)
      // En mittlinje som går genom samma landruta två gånger (en hårnål) ger en sträcka som ingen kontroll prövar.
      expect(l.dubblaLandrutor, l.namn).toBe(0)
      expect(l.borjarIVatten, l.namn).toBe(true)
      expect(l.slutarIVatten, l.namn).toBe(true)
    }
  })

  /**
   * En rutt genom varje sund, från öppet vatten till öppet vatten, åt båda
   * håll. `foljer` är punkter på mittlinjen i det trånga stycket: där ska
   * rutten gå precis på linjen. Skurusundet är brett nog för rastret och har
   * inga sådana punkter. Där räcker det att rutten går genom sundet.
   *
   * MÄTT 2026-12-26 mot kartans vattenytor var halv meter: 0 m över land på
   * alla. Som närmast land går rutterna 8,4 m (Knapens hål), 14,7 m
   * (Stäketsundet), 21,5 m (Skurusundet), 9,8 m (Farstaviken, vid
   * Gustavsbergs kaj) och 10,1 m (Danvikskanalen).
   */
  // broar (2026-12-29): broarna rutten går under som inte redan står i en
  // passage, se src/lib/broar.ts. Förut sa planeraren ingenting om dem.
  const GENOM: Array<{ namn: string; a: Punkt; b: Punkt; passager: string[]; broar?: string[] }> = [
    { namn: 'Baggensstäket', a: [59.29749, 18.26978], b: [59.30602, 18.30484], passager: ['Baggensstäket, västra passagen', 'Knapens hål'] },
    { namn: 'Stäketsundet', a: [59.45537, 17.79403], b: [59.49152, 17.78959], passager: ['Stäketsundet'], broar: ['Järnvägsbron över Stäketsundet', 'Motorvägsbron (E 18) över Stäketsundet'] },
    { namn: 'Skurusundet', a: [59.29996, 18.22584], b: [59.3341, 18.21608], passager: ['Skurusundet'] },
    { namn: 'Farstaviken', a: [59.31905, 18.34744], b: [59.32646, 18.36786], passager: ['Farstaviken, inloppet'], broar: ['Farstabron', 'Luftledningen vid Farstabron'] },
    { namn: 'Danvikskanalen', a: [59.31905, 18.11489], b: [59.30692, 18.0998], passager: ['Danvikskanalen'] },
    // 2026-12-27: från Tappströmsfjärden i väster till Fiskarfjärden i öster, under Tappströmsbron.
    { namn: 'Tappströmskanalen', a: [59.2948, 17.803], b: [59.2904, 17.8275], passager: ['Tappströmskanalen'] },
    // 2026-12-27: under Singöbron, mellan Singö och Fogdö. Punkterna ligger 47 m från land på var sida.
    { namn: 'Singöbron', a: [60.14864, 18.78193], b: [60.14617, 18.78814], passager: ['Sundet under Singöbron'] },
  ]

  it('provrutterna täcker alla passager', () => {
    expect(GENOM.flatMap(g => g.passager).sort()).toEqual(PASSAGER.map(p => p.namn).sort())
  })

  for (const g of GENOM) for (const [fran, till, hall] of [[g.a, g.b, 'fram'], [g.b, g.a, 'åter']] as const) {
    describe(`${g.namn}, ${hall}`, () => {
      const vag = findRasterPath(fran[0], fran[1], till[0], till[1], undefined, { exaktaAndar: true })

      it('har en väg som börjar och slutar i de punkter som gavs', () => {
        expect(vag).not.toBeNull()
        expect(vag![0]).toEqual(fran)
        expect(vag![vag!.length - 1]).toEqual(till)
      })

      it('går bara i vattenrutor, och på mittlinjen där sundet är trängre än en ruta', () => {
        expect(vagIRastervatten(vag!)).toEqual({ ok: true })
        expect(validatePathLand(vag!).ok).toBe(true)
      })

      it('går genom sundet och följer mittlinjen i det trånga stycket', () => {
        for (const namn of g.passager) {
          const p = PASSAGER.find(q => q.namn === namn)!
          // Genom hela sundet: ingen punkt på mittlinjen ligger långt från rutten.
          for (const m of p.mittlinje) expect(meterTillVag(m, vag!), `${namn} ${JSON.stringify(m)}`).toBeLessThan(100)
          // Precis på linjen där det är trångt.
          const foljer = p.varningspunkter ?? (namn === 'Skurusundet' ? [] : p.mittlinje.slice(1, -1))
          for (const m of foljer) expect(meterTillVag(m, vag!), `${namn} ${JSON.stringify(m)}`).toBeLessThan(2)
        }
      })

      it('vänder inte och går inte in till en rutas mitt och tillbaka', () => {
        expect(storstaSvang(vag!)).toBeLessThan(STORSTA_SVANG)
        for (let i = 1; i < vag!.length; i++) expect(vag![i]).not.toEqual(vag![i - 1])
      })

      it('säger vilka begränsningar sundet har', () => {
        const medGrans = g.passager.filter(namn => {
          const p = PASSAGER.find(q => q.namn === namn)!
          return p.maxDjupM != null || p.segelfriHojdM != null || !!p.broMedOkandHojd
        })
        expect(passagerLangsRutt(vag!).map(p => p.namn).sort()).toEqual([...medGrans, ...(g.broar ?? [])].sort())
      })
    })
  }

  it('planeraren ger samma slags väg genom ett sund som motorn', () => {
    // Det är findSeaPathWithQuality som /api/route/calculate anropar.
    const r = findSeaPathWithQuality(59.29749, 18.26978, 59.30602, 18.30484)
    expect(r.path).not.toBeNull()
    expect(vagIRastervatten(r.path!)).toEqual({ ok: true })
    expect(storstaSvang(r.path!)).toBeLessThan(STORSTA_SVANG)
    expect(passagerLangsRutt(r.path!).map(p => p.namn).sort()).toEqual(['Baggensstäket, västra passagen', 'Knapens hål'])
  })
})

describe('bron över ett sund sägs rakt ut, med höjden eller med att den är okänd', () => {
  // Tom 2026-12-27, Singöbron: utan beskedet får en segelbåt en rutt under
  // bron utan ett ord, för null i segelfriHojdM betyder "ingen känd gräns".
  it('en rutt under Singöbron får beskedet, med brons höjd', () => {
    const vag = findRasterPath(60.14864, 18.78193, 60.14617, 18.78814, undefined, { exaktaAndar: true })
    expect(vag).not.toBeNull()
    const p = passagerLangsRutt(vag!)
    expect(p.map(x => x.namn)).toEqual(['Sundet under Singöbron'])
    // Höjden är läst i sjökortet 2026-12-29: 7,4 m. Fram till dess stod den som okänd.
    expect(tillKlient(p[0]!)).toMatchObject({ segelfriHojdM: 7.4, broMedOkandHojd: null })
  })

  it('ingen passage har både en höjd och en bro med okänd höjd', () => {
    for (const p of PASSAGER) if (p.broMedOkandHojd) expect(p.segelfriHojdM, p.namn).toBeNull()
  })

  it('en rutt som går norr om Singö får inte beskedet', () => {
    const vag = findRasterPath(60.2, 18.72, 60.2, 18.85, undefined, { exaktaAndar: true })
    expect(vag).not.toBeNull()
    expect(passagerLangsRutt(vag!).map(x => x.namn)).toEqual([])
  })
})

describe('besked om djupgående och broar', () => {
  /**
   * Mittlinjerna går från öppet vatten till öppet vatten, så ändarna ligger
   * ute i fjärden. En rutt som bara passerar mynningen ska inte få beskedet
   * om 2 m djupgående eller om bron. MÄTT 2026-12-26: utan varningspunkter
   * fick de tre första rutterna här beskedet ändå.
   */
  const FORBI: Array<{ namn: string; a: Punkt; b: Punkt; inom: number; mittlinje: string; broar?: string[] }> = [
    { namn: 'Baggensfjärden förbi Knapens håls mynning', a: [59.30932, 18.30115], b: [59.30411, 18.30115], inom: 200, mittlinje: 'Knapens hål' },
    { namn: 'Lännerstasundet förbi Baggensstäkets västra mynning', a: [59.29749, 18.26978], b: [59.29839, 18.27777], inom: 50, mittlinje: 'Baggensstäket, västra passagen' },
    { namn: 'Görväln förbi Stäketsundets södra mynning', a: [59.4665, 17.793], b: [59.4665, 17.799], inom: 150, mittlinje: 'Stäketsundet' },
    // Rutten börjar norr om svängbron och går under motorvägsbron 170 m längre norrut. Den bron
    // ska sägas (2026-12-29), men svängbrons besked om 2,7 m och öppningstider gäller inte här.
    { namn: 'norr om Stäketbron, norrut', a: [59.476, 17.7925], b: [59.48502, 17.79314], inom: 250, mittlinje: 'Stäketsundet', broar: ['Motorvägsbron (E 18) över Stäketsundet'] },
    // Gästbryggan vid Ekerö centrum ligger 220 m öster om Tappströmsbron. Österut går rutten aldrig under bron.
    { namn: 'Ekerö centrum österut, inte under Tappströmsbron', a: [59.292121, 17.814238], b: [59.2904, 17.8275], inom: 10, mittlinje: 'Tappströmskanalen' },
  ]

  for (const f of FORBI) {
    it(`${f.namn}: inget besked om sundet`, () => {
      expect(pointOnLand(f.a[0], f.a[1])).toBe(false)
      expect(pointOnLand(f.b[0], f.b[1])).toBe(false)
      const vag = findRasterPath(f.a[0], f.a[1], f.b[0], f.b[1], undefined, { exaktaAndar: true })
      expect(vag).not.toBeNull()
      // Rutten går verkligen nära mittlinjens ände, annars prövar testet ingenting.
      const linje = PASSAGER.find(p => p.namn === f.mittlinje)!.mittlinje
      expect(Math.min(...linje.map(m => meterTillVag(m, vag!)))).toBeLessThan(f.inom)
      expect(passagerLangsRutt(vag!).map(p => p.namn)).toEqual(f.broar ?? [])
    })
  }
})

describe('de färdigräknade rutterna i sunden', () => {
  const medVag = FARDIGA.filter(r => r.waypoints && r.waypoints.length >= 2)

  it('ingen går över en landruta i en passagezon', () => {
    // I zonerna är rastret satt efter kartan, så där är kravet skarpt. Före
    // rättningen föll 165 av 724 rutter här.
    expect(medVag.length).toBeGreaterThan(700)
    const faller = medVag.filter(r => !vagIRastervatten(r.waypoints!, { baraSunden: true }).ok).map(r => r.id)
    expect(faller).toEqual([])
  })

  it('ingen vänder i ett sund', () => {
    const vander = medVag
      .filter(r => storstaSvang(r.waypoints!, p => iPassagezon(p[0], p[1])) >= STORSTA_SVANG)
      .map(r => r.id)
    expect(vander).toEqual([])
  })

  it('ingen går i sidsteg i ett sund', () => {
    // Ett sidsteg är två svängar åt var sitt håll med under 60 m emellan: vägen
    // kliver av mittlinjen och går bredvid den. Det händer när rutorna bredvid
    // kedjan är lika billiga som kedjan, se RALSSTEG i landMask.ts. MÄTT
    // 2026-12-26: 23 rutter före rättningen, 0 efter. Tre kostnadsmodeller som
    // provades samma dag gav mellan 20 och 323 knyckar och hade fallit här.
    const SIDSTEG_GRADER = 25, SIDSTEG_BEN_M = 60
    const sidsteg = medVag.filter(r => {
      const w = r.waypoints!
      for (let i = 1; i + 2 < w.length; i++) {
        if (!iPassagezon(w[i]![0], w[i]![1]) || !iPassagezon(w[i + 1]![0], w[i + 1]![1])) continue
        if (meter(w[i]!, w[i + 1]!) >= SIDSTEG_BEN_M) continue
        const a = svangMedTecken(w[i - 1]!, w[i]!, w[i + 1]!), b = svangMedTecken(w[i]!, w[i + 1]!, w[i + 2]!)
        if (Math.abs(a) > SIDSTEG_GRADER && Math.abs(b) > SIDSTEG_GRADER && a * b < 0) return true
      }
      return false
    }).map(r => r.id)
    expect(sidsteg).toEqual([])
  })

  it('tillräckligt många går genom sunden för att kraven ovan ska betyda något', () => {
    // MÄTT 2026-12-26: 165 rutter lades om genom sunden.
    const genom = medVag.filter(r => r.waypoints!.some(p => iPassagezon(p[0], p[1])))
    expect(genom.length).toBeGreaterThan(150)
  })
})

describe('valet mellan ett sund och öppet vatten', () => {
  /**
   * Mittlinjen ska vara billig nog att följa, men sundet får varken bli en
   * genväg som inte finns eller en väg som undviks. Avgiften som styr det
   * (TULL_ANDEL i landMask.ts) har ett fönster, så valet prövas här från
   * båda sidor av fönstret och åt båda håll, på sex av de nio hamnpar som
   * fönstret mättes på. MÄTT 2026-12-26 över alla 3 160 hamnpar, när
   * sökningen hade vikt 1,3:
   *   - utan avgift fick sex hamnpar rutten genom Skurusundet, Baggensstäket
   *     och Knapens hål, 1,2 till 2,5 km längre än farleden norr om Värmdö
   *     och genom en passage med gräns för djupgående.
   *   - med full avgift fick tre hamnpar rutten runt Värmdö, 3,2 till 4,5 km
   *     längre än genom Baggensstäket.
   * Med vikt 1,0 (samma dag) är fönstret bredare: 0,1 till 0,6 ger alla nio
   * den kortaste vägen. Vid 0,7 går Saltsjöbaden till Norrtälje runt Värmdö.
   */
  const GENOM_BAGGENSSTAKET = ['Skurusundet', 'Baggensstäket, västra passagen', 'Knapens hål']
  // Hamnarnas lägen ur planner-client.ts.
  const RESARO: Punkt = [59.4288, 18.3356], FJARDLANG: Punkt = [59.0371, 18.5233], NORRTALJE: Punkt = [59.7579, 18.7077]
  // maxKm är den mätta längden med cirka en halv procents marginal. Längden är densamma åt
  // båda håll sedan 2026-12-26 (se sammaVag.test.ts). Förut skilde hållen:
  // Sandhamn till Frihamnen 54,96 km, andra hållet 56,56.
  // broar (2026-12-29): broarna rutten går under, se src/lib/broar.ts. Den
  // öppna leden går i dag genom sundet mellan Rindö och Skarpö, under bron på
  // Skarpövägen. Höjden är läst i sjökortet: 3,5 m, så en segelbåt går inte
  // under, och sundet är inte bekräftat av någon som känner vattnet. Stängs
  // sundet ska bron bort ur listorna här. Skurusundets två broar bärs av
  // passagen Skurusundet och ger ingen egen rad.
  const SKARPO = 'Bron på Skarpövägen mellan Rindö och Skarpö'
  // Vägen genom Baggensstäket går genom Lännerstasundet, under luftledningen vid Mårtens holme (30 m).
  const MARTENS_HOLME = 'Luftledningen vid Mårtens holme'
  const VAL: Array<{ namn: string; a: Punkt; b: Punkt; passager: string[]; broar: string[]; maxKm: number }> = [
    // MÄTT 2026-12-29, sedan linjen håller avstånd till land (AVSTÅND TILL
    // LAND i landMask.ts): samma sund som förut för alla sex, och linjerna är
    // 0,25 till 1,23 km längre. Gränserna är flyttade efter de nya längderna
    // och ligger kvar under den andra vägens längd, som mättes före ändringen.
    //
    // Öppna leden är kortast. MÄTT 55,87, 52,39 och 43,98 km (förut 55,00, 51,65 och 43,15. Genom sunden 58,5, 54,4 och 45,9).
    { namn: 'Frihamnen och Sandhamn', a: [59.3434, 18.119], b: [59.2879, 18.9108], passager: [], broar: [SKARPO], maxKm: 56.1 },
    { namn: 'Fjäderholmarna och Sandhamn', a: [59.3295, 18.176], b: [59.2879, 18.9108], passager: [], broar: [SKARPO], maxKm: 52.65 },
    { namn: 'Fjäderholmarna och Stavsnäs', a: [59.3295, 18.176], b: [59.2912, 18.6905], passager: [], broar: [SKARPO, 'Bron på Sollenkrokavägen vid Djurö'], maxKm: 44.2 },
    // Baggensstäket är kortast. MÄTT 59,27 och 107,07 km (förut 58,30 och 105,82. Runt Värmdö 63,7 och 110,8).
    { namn: 'Resarö och Fjärdlång', a: RESARO, b: FJARDLANG, passager: GENOM_BAGGENSSTAKET, broar: [MARTENS_HOLME], maxKm: 59.6 },
    { namn: 'Saltsjöbaden och Norrtälje', a: [59.2787, 18.3111], b: NORRTALJE, passager: GENOM_BAGGENSSTAKET, broar: [MARTENS_HOLME], maxKm: 107.6 },
    // Klart kortast genom sunden, och enda vägen som inte går runt hela Värmdö. MÄTT 16,11 km (förut 15,85).
    { namn: 'Värtahamnen och Boo', a: [59.352, 18.118], b: [59.3307, 18.2867], passager: GENOM_BAGGENSSTAKET, broar: [MARTENS_HOLME], maxKm: 16.2 },
  ]
  for (const v of VAL) {
    for (const [fran, till, hall] of [[v.a, v.b, 'fram'], [v.b, v.a, 'åter']] as const) {
      it(`${v.namn}, ${hall}: ${v.passager.length > 0 ? 'genom Baggensstäket' : 'öppna leden'}`, () => {
        const r = findSeaPathWithQuality(fran[0], fran[1], till[0], till[1], { utanFardiga: true }) // räkna, läs inte filen
        expect(r.path).not.toBeNull()
        expect(passagerLangsRutt(r.path!).map(p => p.namn).sort()).toEqual([...v.passager, ...v.broar].sort())
        expect(calculatePathDistance(r.path!)).toBeLessThan(v.maxKm)
        expect(vagIRastervatten(r.path!).ok).toBe(true)
      }, 30_000)
    }
  }
})

describe('sparade vägar genom sunden', () => {
  /**
   * Fyra punkter ur den färdigräknade rutten staket_to_kungsangen så som den
   * låg i filen före 2026-12-26. Sträckan mellan de två mittersta går över
   * stranden i Stäketsundet. En väg som sparats på en rutt före rättningen
   * kan se ut så.
   */
  const GAMMAL: Punkt[] = [[59.47154, 17.79181], [59.47064, 17.79269], [59.46862, 17.79625], [59.46772, 17.79625]]
  const START: Punkt = GAMMAL[0]!, MAL: Punkt = GAMMAL[GAMMAL.length - 1]!
  const rad = (vag: Punkt[]) => ({
    start_lat: START[0], start_lng: START[1], end_lat: MAL[0], end_lng: MAL[1],
    cached_path: vag, cached_quality: 'grid',
  })

  it('en väg över land i ett sund döms ut', () => {
    expect(sparadVagHaller(GAMMAL)).toBe(false)
  })

  it('en väg som räknas nu mellan samma punkter håller', () => {
    const ny = findRasterPath(START[0], START[1], MAL[0], MAL[1], undefined, { exaktaAndar: true })
    expect(ny).not.toBeNull()
    expect(sparadVagHaller(ny!)).toBe(true)
  })

  it('ruttkortet visar varken längd eller karta för en utdömd väg', () => {
    // Kartan ritas bara när längden finns (minikarta och kartpunkter i ruttkort.ts).
    expect(sjovagKm(rad(GAMMAL))).toBeNull()
    const ny = findRasterPath(START[0], START[1], MAL[0], MAL[1], undefined, { exaktaAndar: true })!
    expect(sjovagKm(rad(ny))).not.toBeNull()
  })

  it('ruttsidan räknar längs en ny led i stället för den utdömda', () => {
    expect(sjoledFor(rad(GAMMAL), { rakna: false })).toEqual([START, MAL])
    const led = sjoledFor(rad(GAMMAL))
    expect(led).not.toEqual(GAMMAL)
    expect(sparadVagHaller(led)).toBe(true)
  })

  it('en väg utanför sunden berörs inte', () => {
    // Kanholmsfjärden, öppet vatten långt från varje sund.
    const fri: Punkt[] = [[59.35, 18.75], [59.36, 18.78]]
    expect(sparadVagHaller(fri)).toBe(true)
    expect(sjoledFor({ start_lat: 59.35, start_lng: 18.75, end_lat: 59.36, end_lng: 18.78, cached_path: fri }, { rakna: false })).toEqual(fri)
  })

  it('en nyräknad väg börjar och slutar där ruttensAndpunkt säger', () => {
    // /api/route/calculate dömer ut en sparad väg vars ände ligger mer än
    // 150 m från ruttensAndpunkt. Säger den något annat än vägsökningen
    // räknas vägen om vid varje anrop. FICKA ligger i en vik som rutnätet inte
    // når: vägen börjar då i närmaste farbara vatten, 214 m därifrån (MÄTT
    // 2026-12-26 av en oberoende granskning, som hittade felet).
    const FICKA: Punkt = [59.35201, 18.52419]
    const par: Array<[Punkt, Punkt]> = [
      [FICKA, [59.34, 18.65]],
      [[59.29749, 18.26978], [59.30602, 18.30484]], // genom Baggensstäket
      [[59.3434, 18.119], [59.2912, 18.6905]], // Frihamnen till Stavsnäs
    ]
    for (const [a, b] of par) {
      const r = findSeaPathWithQuality(a[0], a[1], b[0], b[1], { utanFardiga: true }) // Frihamnen till Stavsnäs ligger i filen
      expect(r.quality).toBe('grid')
      const s = ruttensAndpunkt(a[0], a[1]), e = ruttensAndpunkt(b[0], b[1])
      expect(s).not.toBeNull()
      expect(e).not.toBeNull()
      expect(meter(r.path![0]!, s!)).toBeLessThan(1)
      expect(meter(r.path![r.path!.length - 1]!, e!)).toBeLessThan(1)
    }
    // Och felet fanns: punkten själv ligger långt från där vägen börjar.
    const forst = findSeaPathWithQuality(FICKA[0], FICKA[1], 59.34, 18.65).path![0]!
    expect(meter(forst, FICKA)).toBeGreaterThan(150)
  }, 30_000)
})
