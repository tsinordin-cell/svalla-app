import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import raster from './data/land-raster.json'
import strandmask from './data/land-strandmask.json'
import finmask from './data/land-finmask.json'
import zoner from './data/passagezoner.json'
import hamnlagen from './data/hamnlagen.json'
import soderHamnlagen from './data/strackor/landsort-vastervik/hamnlagen.json'
import fardiga from './data/precomputed-routes.json'
import { findRasterPath, strandmaskLage, vagIRastervatten } from './landMask'
import { DEPARTURES } from './planner-client'

/**
 * STRANDMASKEN OCH UTFARTEN: ruttens första och sista ben.
 * Se src/lib/landMask.ts (STRANDMASKEN, UTFARTEN) och scripts/bygg-strandmask.mjs.
 *
 * Testerna läser land-strandmask.json själva och provar vägarna meter för
 * meter. De använder inte vägsökningens egen kontroll, så ett fel i den syns här.
 */

const R = raster as { bbox: { s: number; w: number; n: number; e: number }; cellLat: number; cellLng: number; rows: number; cols: number; bits: string }
const F = strandmask as { _meta: { marginalM: number; radieRutor: number; rutor: number; raster: string; hamnar: string }; rows: number; cols: number; data: string }
const BITS = Buffer.from(R.bits, 'base64')
const filLand = (i: number): boolean => (BITS[i >> 3]! & (1 << (i & 7))) !== 0
const MASK = new Map<number, number>()
{
  const b = Buffer.from(F.data, 'base64')
  for (let o = 0; o + 8 <= b.length; o += 8) MASK.set(b.readUInt32LE(o), b.readUInt32LE(o + 4))
}
const ALLA = (1 << 25) - 1
const ZONLAND = new Set<number>((zoner as { land: number[] }).land)
const avtryck = (s: string): string => createHash('sha256').update(s).digest('hex').slice(0, 16)
const meter = (a: readonly number[], b: readonly number[]): number =>
  Math.hypot((a[0]! - b[0]!) * 111_320, (a[1]! - b[1]!) * 111_320 * Math.cos((a[0]! * Math.PI) / 180))
const svang = (a: readonly number[], b: readonly number[], c: readonly number[]): number => {
  const k = Math.cos((b[0]! * Math.PI) / 180)
  const ux = (b[1]! - a[1]!) * k, uy = b[0]! - a[0]!, vx = (c[1]! - b[1]!) * k, vy = c[0]! - b[0]!
  return (Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)) * 180) / Math.PI
}
const hamn = (id: string): [number, number] => {
  const h = DEPARTURES.find(d => d.id === id)
  if (!h) throw new Error(`hamnen ${id} finns inte i planeraren`)
  return [h.lat, h.lng]
}

/**
 * En krok i ruttens ände: första benet är kortare än 40 m och linjen svänger
 * mer än 40 grader direkt efter det, i en sväng eller i två med ett kort ben
 * emellan. Det var det Toms skärmbild visade 2026-12-27.
 */
function krok(w: ReadonlyArray<readonly number[]>): boolean {
  if (w.length < 4 || meter(w[0]!, w[1]!) >= 40) return false
  const forsta = svang(w[0]!, w[1]!, w[2]!)
  return forsta > 40 || (meter(w[1]!, w[2]!) < 40 && forsta + svang(w[1]!, w[2]!, w[3]!) > 40)
}

describe('land-strandmask.json hör ihop med land-raster.json och hamnarna', () => {
  it('räknas i fasta fönster, samma som finmaskens, och aldrig kring hamnens eget läge', () => {
    // MÄTT 2026-12-28: strandmasken lade sitt meternät kring varje hamns läge.
    // Nätet flyttade sig en bråkdels meter när läget flyttades, och en punkt
    // 5 till 6 m från land blev fri eller spärrad beroende på var hamnen låg.
    // Svenska Högarnas läge höll när masken byggdes kring en punkt 30 m bort
    // och föll när den byggdes kring läget självt. En ny hamn kunde på samma
    // sätt ändra masken för en hamn intill. Nu räknas båda maskerna i fönstren
    // från maskfonster() i scripts/lib/kartvatten.mjs. Efter bytet: samma mask
    // i alla gemensamma rutor, byggd kring tre olika lägen.
    for (const fil of ['scripts/bygg-strandmask.mjs', 'scripts/bygg-finmask.mjs']) {
      const kod = readFileSync(fil, 'utf8')
      expect(kod.split('vattenraster(').length - 1, fil).toBe(1)
      // Kartutsnittet kommer från maskfonster() och ingen annanstans.
      expect(kod, fil).toMatch(/vattenraster\((maskfonster\(R, \w+, \w+\)\.utsnitt|utsnitt), cache\)/)
      expect(kod, fil).not.toMatch(/vattenraster\(\{/)
    }
    expect(readFileSync('scripts/bygg-finmask.mjs', 'utf8')).toMatch(/\{ r1, c1, utsnitt \} = maskfonster\(R, r0, c0\)/)
  })

  it('spärrar allt som finmasken spärrar i en vattenruta med spärrad mitt', () => {
    // I en sådan ruta läser vägsökningen bara strandmasken. MÄTT av en
    // oberoende granskning 2026-12-27, då maskerna räknades i var sitt
    // meternät: i 60 av 324 rutor var 75 delrutor spärrade i finmasken men
    // fria här. scripts/bygg-strandmask.mjs lägger därför till finmaskens
    // delrutor. Sedan 2026-12-28 räknas de i samma fönster och tillägget är 0.
    const fb = Buffer.from((finmask as { data: string }).data, 'base64')
    const MITT = 1 << 12
    let rutor = 0
    const fel: number[] = []
    for (let o = 0; o + 8 <= fb.length; o += 8) {
      const i = fb.readUInt32LE(o), fin = fb.readUInt32LE(o + 4)
      const strand = MASK.get(i)
      if ((fin & MITT) === 0 || strand === undefined) continue
      rutor++
      if ((fin & ~strand) !== 0) fel.push(i)
    }
    expect(rutor).toBeGreaterThan(100)
    expect(fel).toEqual([])
  })

  it('har samma rutnät', () => {
    expect([F.rows, F.cols]).toEqual([R.rows, R.cols])
  })

  it('är byggd på det raster och de hamnlägen som ligger i repot', () => {
    // Fingeravtrycken skrivs av scripts/bygg-strandmask.mjs. Faller det här har
    // rastret ändrats eller en hamn flyttats utan att strandmasken byggts om.
    // Kör: node scripts/bygg-strandmask.mjs, och räkna sedan om rutterna.
    const h: Record<string, { lage: [number, number] }> = { ...(hamnlagen as unknown as { hamnar: Record<string, { lage: [number, number] }> }).hamnar }
    // En grannsträcka i drift har hamnar i överlappet, och de ska ha vatten vid bryggan också i den här kartan
    // (hamnarInom i scripts/lib/stracka.mjs). En sträcka som inte är i drift rör inte det här underlaget.
    const granne = soderHamnlagen as unknown as { _meta: { iDrift: boolean }; hamnar: Record<string, { lage: [number, number] }> }
    if (granne._meta.iDrift === true) {
      for (const [id, x] of Object.entries(granne.hamnar)) {
        if (x.lage[0] < R.bbox.s || x.lage[0] >= R.bbox.n || x.lage[1] < R.bbox.w || x.lage[1] >= R.bbox.e) continue
        expect(h[id], `${id} står i två hamnlagen.json`).toBeUndefined()
        h[id] = x
      }
    }
    const lagen = Object.keys(h).sort().map(id => `${id}:${h[id]!.lage[0]},${h[id]!.lage[1]}`).join('|')
    expect(F._meta.raster).toBe(avtryck(R.bits))
    expect(F._meta.hamnar).toBe(avtryck(lagen))
  })

  it('har bara rutor med minst en fri delruta, och stämmer med sitt huvud', () => {
    let hela = 0
    for (const m of MASK.values()) if (m === ALLA) hela++
    expect(hela).toBe(0)
    expect(MASK.size).toBe(F._meta.rutor)
    expect(F._meta.marginalM).toBe(5)
    // MÄTT 2026-12-27 mot kartan 20261220: 2 647 rutor kring 80 hamnar.
    expect(MASK.size).toBeGreaterThan(2_000)
    // Vägsökningen läser bara in rutor som är land hos den. Resten är vattenrutor
    // med spärrad mitt enligt allt land, som finmasken (som bara räknar land i
    // vattenrutor) inte stänger.
    const inlasta = strandmaskLage().rutor
    expect(inlasta).toBeGreaterThan(2_000)
    expect(inlasta).toBeLessThanOrEqual(MASK.size)
  })

  it('ligger bara nära en hamn', () => {
    const h = (hamnlagen as unknown as { hamnar: Record<string, { lage: [number, number] }> }).hamnar
    const mitt = Object.values(h).map(x => [Math.floor((x.lage[0] - R.bbox.s) / R.cellLat), Math.floor((x.lage[1] - R.bbox.w) / R.cellLng)] as const)
    let langtBort = 0
    for (const i of MASK.keys()) {
      const r = Math.floor(i / R.cols), c = i % R.cols
      if (!mitt.some(([hr, hc]) => Math.abs(r - hr) <= F._meta.radieRutor && Math.abs(c - hc) <= F._meta.radieRutor)) langtBort++
    }
    expect(langtBort).toBe(0)
  })
})

describe('de färdigräknade rutterna går bara i landrutor där kartan har vatten', () => {
  it('varje prov i en landruta ligger i en fri delruta nära ruttens ände, eller i ett sund', () => {
    // Prov var meter. En landruta i filen får bara passeras på två sätt: på
    // mittlinjen i ett sund (rutorna i passagezoner.json, hålls av
    // passagezoner.test.ts) eller i ruttens första eller sista 175 m genom en
    // delruta som strandmasken har fri.
    const fel: string[] = []
    let iStrand = 0, rutterMedStrand = 0
    for (const r of (fardiga as unknown as { routes: Array<{ id: string; waypoints?: Array<[number, number]> }> }).routes) {
      const w = r.waypoints
      if (!w || w.length < 2) continue
      const start = w[0]!, slut = w[w.length - 1]!
      let dennaRutt = 0
      for (let i = 0; i + 1 < w.length; i++) {
        const a = w[i]!, b = w[i + 1]!
        const steg = Math.max(1, Math.ceil(meter(a, b)))
        for (let j = 0; j <= steg; j++) {
          const lat = a[0] + ((b[0] - a[0]) * j) / steg, lng = a[1] + ((b[1] - a[1]) * j) / steg
          const y = (lat - R.bbox.s) / R.cellLat, x = (lng - R.bbox.w) / R.cellLng
          const rad = Math.floor(y), kol = Math.floor(x)
          if (rad < 0 || rad >= R.rows || kol < 0 || kol >= R.cols) continue
          const ruta = rad * R.cols + kol
          if (!filLand(ruta) || ZONLAND.has(ruta)) continue
          const mask = MASK.get(ruta)
          const dr = Math.min(4, Math.floor((y - rad) * 5)), dk = Math.min(4, Math.floor((x - kol) * 5))
          const fri = mask !== undefined && (mask & (1 << (dr * 5 + dk))) === 0
          const nara = Math.min(meter([lat, lng], start), meter([lat, lng], slut)) <= 175
          if (!fri || !nara) { if (fel.length < 5) fel.push(`${r.id} vid ${lat.toFixed(5)},${lng.toFixed(5)}`) } else dennaRutt++
        }
      }
      if (dennaRutt > 0) { rutterMedStrand++; iStrand += dennaRutt }
    }
    expect(fel).toEqual([])
    // Testet ska pröva något: utfarten går genom landrutor i minst några hundra rutter.
    expect(rutterMedStrand).toBeGreaterThan(100)
    expect(iStrand).toBeGreaterThan(1_000)
  })
})

describe('utfarten: rutten lämnar bryggan i ett rakt ben', () => {
  it('Saltsjöqvarn till Kapellskär börjar inte med en krok (Toms skärmbild 2026-12-27)', () => {
    // Förut: 13 m rakt norrut, 38 grader, 20 m, 37 grader, och sedan 849 m rakt.
    const a = hamn('saltsjoqvarn'), b = hamn('kapellskar')
    const w = findRasterPath(a[0], a[1], b[0], b[1], undefined, { exaktaAndar: true })
    expect(w).not.toBeNull()
    expect(w![0]).toEqual(a)
    // Sedan hamnen flyttades intill färjebryggan (38 m österut) är första benet 66 m och svängen 25 grader.
    expect(meter(w![0]!, w![1]!)).toBeGreaterThan(50)
    expect(svang(w![0]!, w![1]!, w![2]!)).toBeLessThan(30)
    expect(krok(w!)).toBe(false)
    expect(vagIRastervatten(w!).ok).toBe(true)
  }, 30_000)

  it('Möja till Svartlöga slutar med ett rakt ben, inte med två svängar intill bryggan', () => {
    // MÄTT 2026-12-29, när sökningen fick långa steg: rutten kom in 25 m längre
    // norrut, och utfarten med 10 m luft lämnade två svängar (30 och 36 grader)
    // inom 65 m från bryggan. Utfarten med 5 m luft går rakt, 96 m, och tas nu.
    const a = hamn('möja'), b = hamn('svartloga')
    const w = findRasterPath(a[0], a[1], b[0], b[1], undefined, { exaktaAndar: true })
    expect(w).not.toBeNull()
    const bak = [...w!].reverse()
    expect(bak[0]).toEqual(b)
    expect(meter(bak[0]!, bak[1]!)).toBeGreaterThan(80)
    expect(krok(bak)).toBe(false)
    expect(vagIRastervatten(w!).ok).toBe(true)
  }, 60_000)

  it('ger samma linje åt båda håll, också när de två utfarterna möts', () => {
    // En kort sträcka: båda ändarnas utfarter når in i samma ben.
    for (const [fran, till] of [['saltsjoqvarn', 'fjaderholmarna'], ['möja', 'ramsmora'], ['norrtälje', 'furusund']] as const) {
      const a = hamn(fran), b = hamn(till)
      const dit = findRasterPath(a[0], a[1], b[0], b[1], undefined, { exaktaAndar: true })
      const hem = findRasterPath(b[0], b[1], a[0], a[1], undefined, { exaktaAndar: true })
      expect(dit).not.toBeNull()
      expect(hem).toEqual([...dit!].reverse())
      expect(vagIRastervatten(dit!).ok).toBe(true)
    }
  }, 60_000)

  it('kontrollen godkänner inte en sträcka genom en spärrad delruta eller en landruta utan strandmask', () => {
    const a = hamn('saltsjoqvarn')
    // Rakt österut längs kajen: kajen går ut i linjen 40 m bort.
    expect(vagIRastervatten([a, [a[0], a[1] + 0.0018]]).ok).toBe(false)
    // Rakt söderut, upp på kajen.
    expect(vagIRastervatten([a, [a[0] - 0.0005, a[1]]]).ok).toBe(false)
    // Rutan öster om bryggan har fria delrutor i norr. En sträcka snett genom dem går i vatten.
    expect(vagIRastervatten([a, [a[0] + 0.00035, a[1] + 0.0012]]).ok).toBe(true)
  })

  it('krokarna i de färdigräknade rutterna: listan ska bara krympa', () => {
    // MÄTT 2026-12-27 före utfarten: 617 av 3 572 ruttändar i 19 hamnar.
    // Efter: 97 i sex hamnar (Landsort 56, Flottvik 17, Fjäderholmarna 13,
    // Svartsö 8, Jungfrusund 2, Ingarö 1). Där ligger bryggan i en vik eller
    // ett trångt inlopp, och rutten måste svänga runt land direkt.
    // Samma dag, sedan hamnarna flyttades intill sina bryggor till en punkt
    // med fri väg ut: 10 i sex hamnar (Bosön 4, Jungfrusund 2, Ingarö 1,
    // Stadshuskajen 1, Skokloster 1, Lambarö 1).
    // Samma dag, sedan bryggorna lades in som hinder och hamnarna valdes om:
    // 21 i tre hamnar (Nacka strand 17, Arholma 3, Ingarö 1). Vid Nacka strand
    // börjar rutten utanför vågbrytaren och rundar pirhuvudet i två svängar:
    // svängen finns i verkligheten, för hamnen öppnar sig åt väster och de
    // flesta rutter går österut. Ingen av dem går över en brygga, vilket
    // 1 122 rutter gjorde före.
    // 2026-12-28, med 17 nya hamnar och 1 052 nya rutter: 27 i samma tre hamnar
    // (Nacka strand 22, Arholma 4, Ingarö 1). Ingen ny hamn har en krok. De
    // sex nya är rutter från Nacka strand och Arholma till nya hamnar, runt
    // samma pirhuvud och samma udde som de äldre.
    // Samma dag, med Svenska Högarna som artonde hamn och 73 rutter till: 27.
    // En rutt österifrån gjorde en krok in mot Huvudskär, och Huvudskär
    // flyttades 7 m till ett läge där alla 73 rutter går rakt.
    // Djurö hade 18 från sitt första läge och fick därför ett läge i
    // hamnbassängens mynning (data/hamnlagen.json).
    const perHamn = new Map<string, number>()
    for (const r of (fardiga as unknown as { routes: Array<{ id: string; waypoints?: Array<[number, number]> }> }).routes) {
      const w = r.waypoints
      if (!w || w.length < 4) continue
      const [fran, till] = r.id.split('_to_') as [string, string]
      if (krok(w)) perHamn.set(fran, (perHamn.get(fran) ?? 0) + 1)
      if (krok([...w].reverse())) perHamn.set(till, (perHamn.get(till) ?? 0) + 1)
    }
    const antal = [...perHamn.values()].reduce((s, n) => s + n, 0)
    expect(antal).toBeLessThanOrEqual(KROKAR_KVAR)
    expect(perHamn.has('saltsjoqvarn')).toBe(false)
  })
})

/**
 * Ruttändar med krok i precomputed-routes.json. Ska bara krympa. MÄTT 2026-12-27 med bryggorna som
 * hinder: 21. MÄTT 2026-12-28 med 1 052 nya rutter: 27, fem fler vid Nacka strand, en vid Arholma och
 * ingen i en ny hamn. MÄTT 2026-12-29, sedan sökningen fick långa steg och
 * tar den kortaste av två linjer: 25 (Nacka strand 20, Arholma 4, Ingarö 1).
 * På vägen dit fick 32 rutter söderifrån en krok vid Svartlöga, och utfarten
 * prövar därför en snävare luft när den vidare lämnar en krok (arKrok i
 * landMask.ts).
 *
 * MÄTT 2026-12-29 på filen som den låg då: 5 (Arholma 4, Ingarö 1).
 * Samma dag, sedan linjen håller avstånd till land (AVSTÅND TILL LAND i
 * landMask.ts): 45 (Svartsö 42, Arholma 3). Svartsös brygga ligger mellan
 * två pirar, och rutten rundar en pirspets åt vartdera hållet. Svängarna
 * fanns förut också, men 42 m från bryggan, och måttet räknar bara första
 * ben under 40 m: 13 ruttändar svängde då 48 till 51 grader och 26 svängde
 * 37 grader.
 *   - 36 ruttändar västerut svänger 48 grader 39 m från bryggan, runt den
 *     västra pirens spets (cirka 13 m från spetsen, avläst i kartbilden i
 *     största förstoringen). Linjen går sedan 78 m från närmaste land där
 *     den förut gick 41 m från skäret sydväst om bryggan (59,4367 N,
 *     18,6521 O).
 *   - 6 ruttändar sydost: 15 m rakt ut, 18 grader, 29 m och sedan 44 grader
 *     runt den östra pirens spets. 23 ruttändar söderut har samma två första
 *     ben och svänger sedan 17 grader, under måttets gräns.
 */
const KROKAR_KVAR = 45
