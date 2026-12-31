/**
 * Hamnarna på kuststräckan Landsort till Västervik (2026-12-31).
 *
 * Sträckan är inte i drift. Hamnarna står i sträckans egen fil
 * (data/strackor/landsort-vastervik/hamnlagen.json) med källa, kartobjektets
 * punkt och hamnens läge, mätta på samma sätt som Stockholms. De läggs i
 * planerarens lista (DEPARTURES) när sträckan tas i drift.
 *
 * Testet håller det som går att räkna här: filens form, att varje hamn
 * ligger vid sitt objekt och där en rutt får börja, att strandmasken är
 * byggd på just de här lägena, och att en sträcka som inte är i drift inte
 * rör planerarens lista eller grannsträckans underlag. Vägarna mellan
 * hamnparen kontrolleras för hand före PR (se "vagar" i filens _meta).
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import soder from './data/strackor/landsort-vastervik/hamnlagen.json'
import soderStrandmask from './data/strackor/landsort-vastervik/land-strandmask.json'
import soderRaster from './data/strackor/landsort-vastervik/land-raster.json'
import stockholm from './data/hamnlagen.json'
import { LANDSORT_VASTERVIK, kuststrackor } from './kuststrackor'
import { DEPARTURES } from './planner-client'

type Hamn = { namn: string; region: string; kalla: string; gasthamnssymbol?: boolean; vid: [number, number]; lage: [number, number]; osaker?: boolean; not?: string }
const FIL = soder as unknown as { _meta: { iDrift: boolean; vantar: Record<string, string> }; hamnar: Record<string, Hamn> }
const HAMNAR = FIL.hamnar
const karta = LANDSORT_VASTERVIK.karta
const meter = (a: readonly number[], b: readonly number[]): number =>
  Math.hypot((a[0]! - b[0]!) * 111_320, (a[1]! - b[1]!) * 111_320 * Math.cos((a[0]! * Math.PI) / 180))
const avtryck = (s: string): string => createHash('sha256').update(s).digest('hex').slice(0, 16)

/** Så långt från sitt objekt får en hamn ligga utan att skälet står i "not", i meter. MÄTT 2026-12-31: 21 av 26 ligger inom 20 m. */
const NARA_M = 20
/** Längsta avståndet över huvud taget. MÄTT 2026-12-31: Stegeborg 74 m, Oxelösund 72 m. */
const LANGST_M = 80

describe('hamnarna på sträckan Landsort till Västervik', () => {
  it('filen har 26 hamnar, var och en med namn, region, källa, objektets punkt och läge', () => {
    // Låst antal: en hamn läggs till eller tas bort med flit, och då läses allt om den först (docs/ARBETSREGLER.md).
    expect(Object.keys(HAMNAR).length).toBe(26)
    for (const [id, h] of Object.entries(HAMNAR)) {
      expect(id, id).toMatch(/^[a-z0-9-]+$/)
      expect(h.namn.length, id).toBeGreaterThan(2)
      expect(['Sörmland', 'Bråviken', 'Östergötland', 'Tjust'], id).toContain(h.region)
      // Källan pekar ut objektet i kartan, med dess id, så att läget går att kontrollera i efterhand.
      expect(h.kalla, id).toMatch(/^Kartans (småbåtshamn|gästhamn|färjebrygga|brygga) .*\((way|node|relation) \d+\)/)
      expect(h.vid.length, id).toBe(2)
      expect(h.lage.length, id).toBe(2)
      expect(LANDSORT_VASTERVIK.omfang.s < h.lage[0] && h.lage[0] < LANDSORT_VASTERVIK.omfang.n, id).toBe(true)
      expect(LANDSORT_VASTERVIK.omfang.w < h.lage[1] && h.lage[1] < LANDSORT_VASTERVIK.omfang.e, id).toBe(true)
    }
  })

  it('en hamn vars objekt inte bär platsens namn har en andra källa som är läst', () => {
    // Oxelösund (kartan säger Fiskehamn), Nyköping och Valdemarsvik (inget namn i kartan), Nävekvarn (en brygga
    // utan namn): sjökortets gästhamnssymbol. Aspöja (kartan säger Gräsmarö), Gräsmarö (två bryggor bar samma
    // namn) och Ämtö (rutten slutar en bit från bryggan): Lantmäteriets karta.
    for (const id of ['oxelosund', 'nykoping', 'valdemarsvik', 'navekvarn']) {
      expect(HAMNAR[id]!.kalla, id).toMatch(/Sjöfartsverkets sjökort i kartvisaren Fyren .*läst \d{4}-\d{2}-\d{2}: gästhamnssymbol/)
      expect(HAMNAR[id]!.gasthamnssymbol, id).toBe(true)
    }
    const lantmateriet = Object.entries(HAMNAR).filter(([, h]) => /Lantmäteriets karta i visaren Min karta .*läst \d{4}-\d{2}-\d{2}/.test(h.kalla)).map(([id]) => id).sort()
    expect(lantmateriet).toEqual(['amto', 'aspoja', 'grasmaro'])
    // En bedömning sägs som en bedömning, med skälet.
    const osakra = Object.entries(HAMNAR).filter(([, h]) => h.osaker).map(([id]) => id).sort()
    expect(osakra).toEqual(['aspoja', 'valdemarsvik'])
    for (const id of osakra) expect(HAMNAR[id]!.not?.length ?? 0, id).toBeGreaterThan(20)
  })

  it('filen påstår inte gästplatser som ingen har läst: sjökortet är läst vid varje småbåtshamn, och utfallet står i filen', () => {
    // Kartans småbåtshamn kan vara en klubbs hamn. Om den tar emot gäster säger kartan inte. Därför är sjökortet
    // läst vid var och en, och fältet säger om det har en gästhamnssymbol där. Färjebryggorna har inget fält:
    // där är gästplatser inte lästa alls, och det står i filens _meta.
    const med: string[] = [], utan: string[] = []
    for (const [id, h] of Object.entries(HAMNAR)) {
      const farjebrygga = h.kalla.startsWith('Kartans färjebrygga')
      if (farjebrygga) { expect(h.gasthamnssymbol, id).toBeUndefined(); continue }
      expect(typeof h.gasthamnssymbol, id).toBe('boolean')
      expect(h.kalla, id).toMatch(/Sjöfartsverkets sjökort i kartvisaren Fyren .*läst \d{4}-\d{2}-\d{2}/)
      expect(h.kalla, id).toMatch(h.gasthamnssymbol ? /: (två )?gästhamnssymbol/ : /: ingen gästhamnssymbol/)
      ;(h.gasthamnssymbol ? med : utan).push(id)
      // Ordet gästhamn står bara där objektets eget namn säger det.
      if (/^Kartans gästhamn/.test(h.kalla)) expect(h.kalla, id).toMatch(/^Kartans gästhamn [^(]*gästhamn/)
    }
    expect(med.sort()).toEqual(['arkosund', 'lindo-norrkoping', 'navekvarn', 'nykoping', 'oxelosund', 'stegeborg', 'valdemarsvik'])
    expect(utan.sort()).toEqual(['broken', 'kolmarden', 'kvarsebo', 'uvmaro'])
    expect((FIL._meta as unknown as { gastplatser: string }).gastplatser).toMatch(/inte att den tar emot gäster/)
  })

  it('varje hamn ligger vid sitt objekt i kartan, och längre bort bara med skälet utskrivet', () => {
    const langtBort: string[] = []
    for (const [id, h] of Object.entries(HAMNAR)) {
      const m = meter(h.vid, h.lage)
      expect(m, id).toBeLessThan(LANGST_M)
      if (m > NARA_M + 0.5) {
        langtBort.push(id)
        expect(h.not ?? '', id).toMatch(/Rutten slutar \d+ m från/)
        // Talet i texten är det som går att räkna här.
        const sagt = Number(/Rutten slutar (\d+) m från/.exec(h.not ?? '')?.[1])
        expect(Math.abs(sagt - m), id).toBeLessThan(2)
      }
    }
    expect(langtBort.sort()).toEqual(['amto', 'kolmarden', 'oxelosund', 'stegeborg', 'valdemarsvik'])
  })

  it('en rutt får börja i hamnens egen punkt: i vatten, inte i avskilt vatten, och utan att flyttas', () => {
    for (const [id, h] of Object.entries(HAMNAR)) {
      expect(karta.pointOnLand(h.lage[0], h.lage[1]), id).toBe(false)
      expect(karta.vidAvskiltVatten(h.lage[0], h.lage[1]), id).toBe(false)
      expect(karta.ruttensAndpunkt(h.lage[0], h.lage[1]), id).toEqual(h.lage)
      expect(karta.iTilltradesforbud(h.lage[0], h.lage[1]), id).toBe(false)
    }
  })

  it('vägsökningen hittar väg mellan hamnar i norr, mitten och söder, och vägen håller från punkt till punkt', () => {
    for (const [a, b] of [['oxelosund', 'broken'], ['arkosund', 'harstena'], ['vastervik', 'ido']] as const) {
      const p = HAMNAR[a]!.lage, q = HAMNAR[b]!.lage
      const rutvag = karta.findRasterPath(p[0], p[1], q[0], q[1], undefined, { exaktaAndar: true })
      expect(rutvag, `${a} till ${b}`).not.toBeNull()
      // Rutnätets väg tar vid en bit från hamnen. Hamnens egen punkt läggs först och sist, som produktionens
      // sökning gör (findPathViaGrid i seaPathfinder.ts), och hela vägen ska hålla mot land.
      const vag: Array<[number, number]> = [...rutvag!]
      if (meter(vag[0]!, p) > 0.5) vag.unshift(p)
      if (meter(vag[vag.length - 1]!, q) > 0.5) vag.push(q)
      expect(karta.validatePathLand(vag).ok, `${a} till ${b}`).toBe(true)
    }
  })

  it('strandmasken är byggd på de här lägena', () => {
    // Samma uträkning som i scripts/bygg-strandmask.mjs (hamnarInom i scripts/lib/stracka.mjs): varje hamn i
    // sträckans yta, också Stockholms hamnar i överlappet. Faller det här har en hamn flyttats eller lagts till
    // utan att masken byggts om: node scripts/bygg-strandmask.mjs --stracka=landsort-vastervik
    const b = (soderRaster as unknown as { bbox: { s: number; w: number; n: number; e: number } }).bbox
    const inom = (l: readonly number[]): boolean => l[0]! >= b.s && l[0]! < b.n && l[1]! >= b.w && l[1]! < b.e
    const alla: Record<string, { lage: [number, number] }> = {}
    for (const [id, h] of Object.entries((stockholm as unknown as { hamnar: Record<string, { lage: [number, number] }> }).hamnar)) if (inom(h.lage)) alla[id] = h
    for (const [id, h] of Object.entries(HAMNAR)) { expect(alla[id], `${id} står i två filer`).toBeUndefined(); alla[id] = h }
    const lagen = Object.keys(alla).sort().map(id => `${id}:${alla[id]!.lage[0]},${alla[id]!.lage[1]}`).join('|')
    expect((soderStrandmask as unknown as { _meta: { hamnar: string } })._meta.hamnar).toBe(avtryck(lagen))
  })

  it('så länge sträckan inte är i drift står ingen av hamnarna i planeraren, och filen säger det', () => {
    const iDrift = kuststrackor().some(s => s.id === LANDSORT_VASTERVIK.id)
    // iDrift i filen styr om hamnarna räknas in i grannsträckans strandmask (scripts/lib/stracka.mjs).
    // Den ska följa registret: sätts sträckan i drift ska flaggan sättas, och då byggs Stockholms strandmask om
    // med hamnarna i överlappet (src/lib/strandmask.test.ts faller tills det är gjort).
    expect(FIL._meta.iDrift).toBe(iDrift)
    const idn = new Set(DEPARTURES.map(d => d.id)), namn = new Set(DEPARTURES.map(d => d.name))
    for (const [id, h] of Object.entries(HAMNAR)) {
      if (iDrift) {
        const d = DEPARTURES.find(x => x.id === id)
        expect(d, id).toBeDefined()
        expect([d!.lat, d!.lng], id).toEqual(h.lage)
        expect(d!.name, id).toBe(h.namn)
      } else {
        expect(idn.has(id), id).toBe(false)
        expect(namn.has(h.namn), id).toBe(false)
      }
    }
  })

  it('hamnar som väntar står inte i listan, och var och en har sitt skäl', () => {
    const vantar = FIL._meta.vantar
    expect(Object.keys(vantar).sort()).toEqual(['lammskar', 'loftahammar', 'visby'])
    for (const [id, skal] of Object.entries(vantar)) {
      expect(HAMNAR[id], id).toBeUndefined()
      expect(skal.length, id).toBeGreaterThan(40)
    }
  })
})
