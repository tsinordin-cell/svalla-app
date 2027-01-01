/**
 * Broarna en rutt går under (src/lib/broar.ts, src/lib/data/broregister.json).
 *
 * VAD TESTERNA HÅLLER: ingen färdigräknad rutt går under en bro som saknas i
 * registret, varje bro rutten går under ger en rad i planeraren, en höjd
 * skrivs bara ut när den är läst, och en bro som ingen har lagt in syns ändå.
 *
 * MÄTT 2026-12-29 på de 3 063 färdigräknade rutterna: 1 062 går under minst
 * en bro, 16 av registrets 20 broar korsas. Danviksbron, Essingebron,
 * Fredhällsbron och Västerbron över Pålsundet korsas inte av någon
 * färdigräknad rutt: de prövas med egna linjer längre ner. Före registret
 * fick rutterna under tio av broställena ingen rad alls.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { BROAR, broarLangsRutt, type Bro } from './broar'
import { PASSAGER, broarSomPassager, passagerLangsRutt, tillKlient } from './farbaraPassager'
import karta from './data/broar-i-kartan.json'
import { pointOnLand } from './landMask'

type Punkt = [number, number]
type Del = { k: string; s?: string; b?: number; p: number[] }
const DELAR = (karta as { delar: Del[] }).delar
const RUTTER = (JSON.parse(readFileSync(join(__dirname, 'data', 'precomputed-routes.json'), 'utf8')) as {
  routes: Array<{ id: string; waypoints: Punkt[] | null }>
}).routes.filter(r => r.waypoints && r.waypoints.length > 1) as Array<{ id: string; waypoints: Punkt[] }>

const punkter = (d: Del): Punkt[] => Array.from({ length: d.p.length / 2 }, (_, i) => [d.p[2 * i]!, d.p[2 * i + 1]!])
const meter = (a: number[], b: number[]): number =>
  Math.hypot((b[0]! - a[0]!) * 111_320, (b[1]! - a[1]!) * 111_320 * Math.cos((a[0]! * Math.PI) / 180))
function meterTillDel(q: number[], d: Del): number {
  const p = punkter(d), kx = 111_320 * Math.cos((q[0]! * Math.PI) / 180), ky = 111_320
  let bast = Infinity
  for (let i = 0; i + 1 < p.length; i++) {
    const ax = (p[i]![1] - q[1]!) * kx, ay = (p[i]![0] - q[0]!) * ky, bx = (p[i + 1]![1] - q[1]!) * kx, by = (p[i + 1]![0] - q[0]!) * ky
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy
    const t = l2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0
    bast = Math.min(bast, Math.hypot(ax + t * dx, ay + t * dy))
  }
  return bast
}
/** Flyttar en punkt så många meter österut och norrut. */
const flytta = (p: number[], ost: number, norr: number): Punkt =>
  [p[0]! + norr / 111_320, p[1]! + ost / (111_320 * Math.cos((p[0]! * Math.PI) / 180))]
/** Mitten av delens längsta sträcka, och sträckans riktning som enhetsvektor (öst, norr). */
function mitt(d: Del): { m: Punkt; ost: number; norr: number } {
  const p = punkter(d)
  let bast = 0
  for (let i = 0; i + 1 < p.length; i++) if (meter(p[i]!, p[i + 1]!) > meter(p[bast]!, p[bast + 1]!)) bast = i
  const a = p[bast]!, b = p[bast + 1]!, l = meter(a, b)
  return {
    m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    ost: ((b[1] - a[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180)) / l, norr: ((b[0] - a[0]) * 111_320) / l,
  }
}
/** En rak linje tvärs över delen, så många meter åt var sida. */
function tvars(d: Del, m: number): Punkt[] {
  const x = mitt(d)
  return [flytta(x.m, -x.norr * m, x.ost * m), flytta(x.m, x.norr * m, -x.ost * m)]
}
const bro = (namn: string): Bro => BROAR.find(b => b.namn === namn)!
/**
 * UNDANTAG: broar som får stå utan höjd, med skälet. Tom 2026-12-29: höjden
 * ska vara läst innan något läggs in. Står inget tal i sjökortet eller hos
 * Sjöfartsverket skrivs bron in här med vad som är läst och varför talet
 * saknas, och planeraren säger då rakt ut att höjden är okänd. Listan är tom,
 * och den ska vara svår att fylla på: sök först i sjökortet (kartvisaren
 * Fyren), på Sjöfartsverkets brosidor och i Ufs.
 */
const UNDANTAG: Record<string, string> = {}

/** Minsta antal prov över vatten i testet om två broar på samma linje. Sätts efter mätning. */
// MÄTT 2026-12-29: 971 prov över vatten.
const PROVMINST = 800
const delarAv = (b: Bro): Del[] => DELAR.filter(d => d.b === BROAR.indexOf(b))
/** Brons längsta del som inte är en broyta: körbanan eller spåret. */
const banan = (b: Bro): Del => delarAv(b).filter(d => d.k !== 'bridge')
  .sort((x, y) => meter(punkter(y)[0]!, punkter(y).at(-1)!) - meter(punkter(x)[0]!, punkter(x).at(-1)!))[0]!

describe('broregistret', () => {
  it('varje bro har namn, läge och källa, och namnen är olika', () => {
    expect(BROAR.length).toBeGreaterThanOrEqual(20)
    expect(new Set(BROAR.map(b => b.namn)).size).toBe(BROAR.length)
    for (const b of BROAR) {
      expect(b.vid.length, b.namn).toBeGreaterThan(0)
      expect(b.kalla.length, b.namn).toBeGreaterThan(60)
    }
  })

  it('varje bro har en läst höjd, och källan säger var och när talet är läst', () => {
    // Tom 2026-12-29: höjden ska vara läst innan bron läggs in. Sjökortet
    // (Sjöfartsverkets kartvisare), Sjöfartsverkets brosida eller
    // sjökortstaggen, aldrig maxheight (CLAUDE.md p37), och talet som står
    // här ska stå ordagrant i källraden.
    for (const b of BROAR) {
      expect(b.hojdOkand, b.namn).toBe(b.segelfriHojdM === null)
      if (b.namn in UNDANTAG) { expect(b.segelfriHojdM, b.namn).toBeNull(); continue }
      expect(b.segelfriHojdM, b.namn).not.toBeNull()
      if (b.passage) continue
      expect(b.kalla, b.namn).toMatch(/Sjöfartsverkets sjökort i kartvisaren Fyren|seamark:bridge:clearance_height=/)
      expect(b.kalla, b.namn).toMatch(/(läst|LÄST) 20\d\d-\d\d-\d\d/)
      expect(b.kalla, b.namn).not.toMatch(/maxheight/)
      const tal = String(b.segelfriHojdM)
      expect([`"(${tal})"`, `"(${tal.replace('.', ',')})"`, `clearance_height=${tal}`].some(t => b.kalla.includes(t)), `${b.namn}: ${tal} står inte i källraden`).toBe(true)
    }
    expect(BROAR.filter(b => b.hojdOkand).map(b => b.namn).sort()).toEqual(Object.keys(UNDANTAG).sort())
    for (const [namn, skal] of Object.entries(UNDANTAG)) expect(skal.length, namn).toBeGreaterThan(60)
    // MÄTT 2026-12-29: 15 broar med egen läst höjd, fem som bärs av en passage.
    expect(BROAR.filter(b => !b.passage).length).toBeGreaterThanOrEqual(15)
  })

  it('en bro som öppnas säger när och hur, och en anmärkning är en hel mening', () => {
    const oppnas = BROAR.filter(b => b.oppningsbarBro)
    expect(oppnas.map(b => b.namn).sort()).toEqual(['Erikssundsbron', 'Nockebybron'])
    for (const b of oppnas) {
      expect(b.oppningsbarBro!.oppettider.length, b.namn).toBeGreaterThan(30)
      expect(b.oppningsbarBro!.kontakt, b.namn).toMatch(/\d{4}-\d\d \d\d \d\d/)
      // Numret ska stå i källraden, så som Sjöfartsverket skriver det (utan eller med mellanslag).
      const siffror = b.oppningsbarBro!.kontakt.match(/\d{4}-\d\d \d\d \d\d/)![0].replace(/\D/g, '')
      expect(b.kalla.replace(/[^\d]/g, ''), b.namn).toContain(siffror)
      expect(b.kalla, b.namn).toContain('Sjöfartsverket, Kanaler, slussar och broar')
    }
    for (const b of BROAR.filter(x => x.anmarkning)) expect(b.anmarkning, b.namn).toMatch(/^[A-ZÅÄÖ].*\.$/)
  })

  it('en bro som bärs av en passage säger samma sak som passagen', () => {
    const medPassage = BROAR.filter(b => b.passage)
    expect(medPassage.map(b => b.passage).sort()).toEqual(['Danvikskanalen', 'Skurusundet', 'Stäketsundet', 'Sundet under Singöbron', 'Tappströmskanalen'])
    for (const b of medPassage) {
      const p = PASSAGER.find(q => q.namn === b.passage)
      expect(p, b.namn).toBeDefined()
      expect(p!.segelfriHojdM, b.namn).toBe(b.segelfriHojdM)
      expect(!!p!.broMedOkandHojd, b.namn).toBe(b.hojdOkand)
    }
  })

  it('varje vid-punkt ligger på en brodel i kartan som är knuten till bron', () => {
    expect(DELAR.length).toBeGreaterThan(500)
    for (const d of DELAR) {
      expect(d.p.length % 2).toBe(0)
      expect(d.p.length).toBeGreaterThanOrEqual(4)
      if (d.b !== undefined) expect(BROAR[d.b]).toBeDefined()
    }
    for (const b of BROAR) {
      expect(delarAv(b).length, b.namn).toBeGreaterThan(0)
      for (const q of b.vid) expect(Math.min(...delarAv(b).map(d => meterTillDel(q, d))), `${b.namn} ${q}`).toBeLessThan(15)
    }
  })

  it('en höjd gäller bara bron den är läst för: delarna ligger nära brons vid-punkter', () => {
    // Bron följs vidare längs kartans delar, och en höjd får inte följa med
    // till en grannbro. MÄTT 2026-12-29: längst 295 m (bron vid Djurö, som är
    // 485 m lång i kartan). Broar utan höjd får sträcka sig längre: där är
    // beskedet ändå att höjden inte är känd.
    for (const b of BROAR.filter(x => x.segelfriHojdM !== null)) {
      for (const d of delarAv(b)) {
        for (const q of punkter(d)) {
          expect(Math.min(...b.vid.map(v => meter(q, v))), `${b.namn} ${q}`).toBeLessThan(350)
        }
      }
    }
  })

  it('hela bron är knuten: ingen oknuten brodel ligger intill en knuten', () => {
    // Annars får en rutt under bron på ett annat ställe raden om en bro som
    // saknas i registret. MÄTT 2026-12-29 före rättningen: 19 sådana delar.
    const knutna = DELAR.filter(d => d.b !== undefined)
    const intill: string[] = []
    for (const d of DELAR) {
      if (d.b !== undefined) continue
      const p = punkter(d)
      for (const k of knutna) {
        if (Math.abs(k.p[0]! - d.p[0]!) > 0.02) continue
        if (!BROAR[k.b!]!.vid.some(q => meterTillDel(q, d) <= 900)) continue
        if (Math.min(...p.map(q => meterTillDel(q, k)), ...punkter(k).map(q => meterTillDel(q, d))) < 25) {
          intill.push(`${d.k} vid ${p[0]} intill ${BROAR[k.b!]!.namn}`)
          break
        }
      }
    }
    expect(intill).toEqual([])
    // MÄTT 2026-12-29: 119 delar knutna till 20 broar.
    expect(knutna.length).toBeGreaterThan(100)
  })
})

describe('de färdigräknade rutterna och broarna', () => {
  const traffar = RUTTER.map(r => ({ id: r.id, vag: r.waypoints, broar: broarLangsRutt(r.waypoints) }))

  it('ingen rutt går under en bro som saknas i registret', () => {
    expect(traffar.filter(t => t.broar.some(x => x.bro === null)).map(t => t.id)).toEqual([])
  })

  it('ingen rutt går under en bro utan läst höjd', () => {
    // SPÄRREN för nya hamnar och rutter (Tom 2026-12-29: "Det ska alltid
    // kollas upp innan någonting adderas"). En ny färdigräknad rutt under en
    // bro som saknas i registret, eller som står där utan höjd, fäller bygget
    // tills höjden är läst och införd, eller bron står i UNDANTAG med skäl.
    expect(traffar.filter(t => t.broar.some(x => x.bro?.hojdOkand && !(x.bro.namn in UNDANTAG))).map(t => t.id)).toEqual([])
    for (const t of traffar) {
      for (const p of passagerLangsRutt(t.vag)) {
        if (p.broMedOkandHojd && p.broMedOkandHojd in UNDANTAG) continue
        expect(p.broMedOkandHojd, `${t.id}: ${p.namn}`).toBeUndefined()
      }
    }
  })

  it('tillräckligt många går under broar för att kraven ska betyda något', () => {
    // MÄTT 2026-12-29: 1 062 rutter, 16 olika broar (Lidingöbroarna, Gröndalsbron och Skurubroarna är en rad var, som i sjökortet).
    expect(traffar.filter(t => t.broar.length > 0).length).toBeGreaterThan(900)
    expect(new Set(traffar.flatMap(t => t.broar.map(x => x.bro!.namn))).size).toBeGreaterThanOrEqual(16)
  })

  it('varje bro rutten går under ger en rad i planeraren, med höjden eller med beskedet att den är okänd', () => {
    let rader = 0
    for (const t of traffar) {
      if (t.broar.length === 0) continue
      const svar = passagerLangsRutt(t.vag).map(tillKlient)
      for (const { bro: b } of t.broar) {
        const rad = svar.filter(p => p.namn === (b!.passage ?? b!.namn))
        expect(rad.length, `${t.id}: ${b!.namn}`).toBe(1)
        rader++
        if (b!.passage) continue
        expect(rad[0]!.segelfriHojdM, `${t.id}: ${b!.namn}`).toBe(b!.segelfriHojdM)
        expect(rad[0]!.broMedOkandHojd, `${t.id}: ${b!.namn}`).toBe(b!.hojdOkand ? b!.namn : null)
      }
    }
    // MÄTT 2026-12-29: 1 468 rader.
    expect(rader).toBeGreaterThan(1400)
  })

  it('broarna och luftledningarna kommer i den ordning rutten når dem', () => {
    const vag = RUTTER.find(r => r.id === 'birka_to_flottvik')!.waypoints
    const ordning = [
      'Luftledningen vid Färjudden', 'Svängbron på Enköpingsvägen över Stäketsundet', 'Järnvägsbron över Stäketsundet',
      'Motorvägsbron (E 18) över Stäketsundet', 'Luftledningen vid Tärnsund',
    ]
    expect(broarLangsRutt(vag).map(x => x.bro!.namn)).toEqual(ordning)
    expect(broarLangsRutt([...vag].reverse()).map(x => x.bro!.namn)).toEqual([...ordning].reverse())
  })

  it('Lidingöbroarna är en rad, med det lägre av sjökortets två tal och båda talen i anmärkningen', () => {
    const vag = RUTTER.find(r => r.id === 'frihamnen_to_boson')!.waypoints
    expect(broarLangsRutt(vag).map(x => x.bro!.namn)).toEqual(['Lidingöbroarna'])
    const [rad] = passagerLangsRutt(vag).map(tillKlient)
    expect(rad).toMatchObject({ namn: 'Lidingöbroarna', segelfriHojdM: 4.3, broMedOkandHojd: null, bro: true })
    expect(rad!.anmarkning).toContain('5,2 m')
    expect(rad!.anmarkning).toContain('4,3 m')
  })

  it('en bro som öppnas ger höjden vid stängd bro och öppningstiderna', () => {
    const r = RUTTER.find(x => broarLangsRutt(x.waypoints).some(t => t.bro?.namn === 'Nockebybron'))!
    const rad = passagerLangsRutt(r.waypoints).map(tillKlient).find(p => p.namn === 'Nockebybron')
    expect(rad).toMatchObject({ segelfriHojdM: 12, broMedOkandHojd: null, bro: true })
    expect(rad!.oppningsbarBro).toMatchObject({ namn: 'Nockebybron' })
  })

  it('Stäketsundets tre broar: svängbron bärs av passagen, de två fasta sägs var för sig', () => {
    const r = RUTTER.find(x => x.id === 'birka_to_flottvik')!
    const alla = passagerLangsRutt(r.waypoints).map(tillKlient)
    // Rutten går också under två luftledningar, som har egna rader (ledningar.test.ts).
    expect(alla.filter(p => p.ledning).map(p => [p.namn, p.segelfriHojdM])).toEqual([['Luftledningen vid Färjudden', 16], ['Luftledningen vid Tärnsund', 26.5]])
    const svar = alla.filter(p => !p.ledning)
    expect(svar.map(p => p.namn).sort()).toEqual(['Järnvägsbron över Stäketsundet', 'Motorvägsbron (E 18) över Stäketsundet', 'Stäketsundet'])
    expect(svar.find(p => p.namn === 'Stäketsundet')).toMatchObject({ segelfriHojdM: 2.7, broMedOkandHojd: null })
    expect(svar.find(p => p.namn === 'Stäketsundet')!.oppningsbarBro).not.toBeNull()
    expect(svar.find(p => p.namn.startsWith('Motorvägsbron'))).toMatchObject({ segelfriHojdM: 25.6, broMedOkandHojd: null, anmarkning: null })
    // Järnvägsbron har två öppningar: det lägre talet på raden, det högre i anmärkningen.
    const jarnvag = svar.find(p => p.namn.startsWith('Järnvägsbron'))!
    expect(jarnvag).toMatchObject({ segelfriHojdM: 15.2, broMedOkandHojd: null })
    expect(jarnvag.anmarkning).toContain('17,1 m')
  })

  it('en bro med läst höjd ger höjden och inget besked om okänd höjd', () => {
    const r = RUTTER.find(x => x.id === 'boson_to_djuro')!
    const rad = passagerLangsRutt(r.waypoints).map(tillKlient).find(p => p.namn === 'Bron på Sollenkrokavägen vid Djurö')
    expect(rad).toMatchObject({ segelfriHojdM: 18.8, broMedOkandHojd: null, oppningsbarBro: null, maxDjupM: null, anmarkning: null })
  })
})

describe('en linje och en bro', () => {
  const vasterbron = bro('Västerbron')

  it('en linje tvärs under bron ger bron, en gång', () => {
    const vag = tvars(banan(vasterbron), 80)
    expect(broarLangsRutt(vag).map(x => x.bro?.namn)).toEqual(['Västerbron'])
    // Fram och tillbaka under samma bro är fortfarande en rad.
    expect(broarLangsRutt([...vag, vag[0]!]).map(x => x.bro?.namn)).toEqual(['Västerbron'])
    expect(passagerLangsRutt(vag).map(tillKlient)).toEqual([
      { namn: 'Västerbron', maxDjupM: null, skyltad: false, segelfriHojdM: 24.4, oppningsbarBro: null, broMedOkandHojd: null, bro: true, ledning: false, anmarkning: null, broNamn: null },
    ])
  })

  it('träffen ligger där linjen korsar bron', () => {
    const d = banan(vasterbron)
    const [t] = broarLangsRutt(tvars(d, 80))
    expect(meterTillDel([t!.lat, t!.lng], d)).toBeLessThan(30)
    expect(meter([t!.lat, t!.lng], mitt(d).m)).toBeLessThan(30)
  })

  it('en linje som slutar före bron, eller går längs med den, ger ingenting', () => {
    const d = banan(vasterbron), x = mitt(d)
    // Från 80 m ut till 40 m från bron: broytan är smalare än så.
    expect(broarLangsRutt([flytta(x.m, -x.norr * 80, x.ost * 80), flytta(x.m, -x.norr * 40, x.ost * 40)])).toEqual([])
    // Längs med bron, 80 m vid sidan av.
    const sida = flytta(x.m, -x.norr * 80, x.ost * 80)
    expect(broarLangsRutt([flytta(sida, -x.ost * 60, -x.norr * 60), flytta(sida, x.ost * 60, x.norr * 60)])).toEqual([])
    expect(broarLangsRutt(null)).toEqual([])
    expect(broarLangsRutt([x.m])).toEqual([])
  })

  it('en linje under bron på ett annat ställe än de färdigräknade rutterna ger samma bro, och ingen rad om okänd bro', () => {
    // Varje del av bron som inte är en broyta, tvärs över dess längsta sträcka.
    let provade = 0
    for (const namn of ['Västerbron', 'Lidingöbroarna', 'Nockebybron', 'Gröndalsbron', 'Essingebron']) {
      const b = bro(namn)
      expect(b, namn).toBeDefined()
      for (const d of delarAv(b).filter(x => x.k !== 'bridge' && meter(punkter(x)[0]!, punkter(x).at(-1)!) > 30)) {
        const traff = broarLangsRutt(tvars(d, 6)).map(x => x.bro?.namn ?? 'okänd')
        expect(traff, `${b.namn} ${punkter(d)[0]}`).toContain(b.namn)
        expect(traff, `${b.namn} ${punkter(d)[0]}`).not.toContain('okänd')
        provade++
      }
    }
    // Utan talet går testet igenom tomt om en bro byter namn i registret.
    expect(provade).toBeGreaterThanOrEqual(10)
  })

  it('en linje under en bro ger aldrig två olika broar ur registret', () => {
    // FELET 2026-12-29: två av Essingeledens körbanor över Gröndalsbrons norra
    // ände var knutna till Essingebron. En linje där fick båda raderna,
    // Gröndalsbron 25,2 m och Essingebron 17,5 m. Här korsas varje knuten del
    // var 20:e meter där rastret har vatten (en rutt kan bara gå där), utom
    // närmast ändarna där nästa bro kan ta vid.
    let prov = 0
    for (const d of DELAR) {
      if (d.b === undefined) continue
      const p = punkter(d), namn = BROAR[d.b]!.namn
      for (let i = 0; i + 1 < p.length; i++) {
        const a = p[i]!, b = p[i + 1]!, l = meter(a, b)
        if (l < 1) continue
        const ost = ((b[1] - a[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180)) / l, norr = ((b[0] - a[0]) * 111_320) / l
        for (let s = 10; s < l; s += 20) {
          const x: Punkt = [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l]
          if (meter(x, p[0]!) < 25 || meter(x, p.at(-1)!) < 25) continue
          if (pointOnLand(x[0], x[1])) continue
          const traff = new Set(broarLangsRutt([flytta(x, -norr * 8, ost * 8), flytta(x, norr * 8, -ost * 8)]).map(t => t.bro?.namn).filter(Boolean))
          expect([...traff], `${namn} vid ${x[0].toFixed(5)}, ${x[1].toFixed(5)}`).toEqual([namn])
          prov++
        }
      }
    }
    expect(prov).toBeGreaterThan(PROVMINST)
  })

  it('en bro i kartan som saknas i registret sägs ändå, med läget', () => {
    // En brodel som inte är knuten till någon bro och ligger långt från alla som är det.
    const knutna = DELAR.filter(d => d.b !== undefined)
    const okand = DELAR.find(d => d.b === undefined && d.k !== 'bridge' && meter(punkter(d)[0]!, punkter(d).at(-1)!) > 20
      && knutna.every(k => meter(punkter(k)[0]!, mitt(d).m) > 1000))!
    expect(okand).toBeDefined()
    const vag = tvars(okand, 8)
    const t = broarLangsRutt(vag)
    expect(t.length).toBe(1)
    expect(t[0]!.bro).toBeNull()
    const svar = passagerLangsRutt(vag).map(tillKlient)
    expect(svar.length).toBe(1)
    expect(svar[0]!.namn).toMatch(/^Bro som saknas i vårt register \(\d{2},\d{3}° N, \d{2},\d{3}° O\)$/)
    expect(svar[0]).toMatchObject({ segelfriHojdM: null, broMedOkandHojd: svar[0]!.namn })
  })

  it('en bro som bärs av en passage ger passagens rad, även när linjen är för kort för att passagen ska märka den', () => {
    for (const b of BROAR.filter(x => x.passage)) {
      const namn = passagerLangsRutt(tvars(banan(b), 12)).map(p => p.namn)
      expect(namn.filter(n => n === b.passage).length, b.namn).toBe(1)
      expect(namn, b.namn).not.toContain(b.namn)
    }
    // I dag märker passagen själv varje sådan linje (inom 100 m från en
    // varningspunkt eller 250 m från mittlinjen), så bron behöver inte lägga
    // till raden. Men det är brons korsning som är löftet, inte avstånden:
    // när passagen inte har märkt linjen ska bron ge passagens rad.
    for (const b of BROAR.filter(x => x.passage)) {
      expect(broarSomPassager(tvars(banan(b), 12), []).map(p => p.namn), b.namn).toEqual([b.passage])
    }
  })

  it('varje bro i registret hittas av en linje tvärs under den', () => {
    for (const b of BROAR) {
      const namn = broarLangsRutt(tvars(banan(b), 12)).map(x => x.bro?.namn)
      expect(namn, b.namn).toContain(b.namn)
    }
  })
})
