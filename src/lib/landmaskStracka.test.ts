/**
 * En landkarta per kuststräcka (2026-12-31).
 *
 * Testet bygger små påhittade kartor på västkusten och prövar att de lever
 * helt skilda från Stockholms: egen täckning, eget land, egen vägsökning och
 * eget sökminne. Faller något här har ett värde blivit gemensamt för alla
 * kartor igen, och då kan en sträcka förstöra en annan.
 */
import { describe, expect, it } from 'vitest'
import { skapaLandmask, tillstandsavtryck, inMaskCoverage, pointOnLand, findRasterPath, type LandmaskData } from './landMask'

const M_PER_GRAD = 111_320

/** En karta om `rader` x `kolumner` rutor à 25 m, med land där `land` svarar ja. */
function provkarta(s: number, w: number, rader: number, kolumner: number, land: (r: number, k: number) => boolean): LandmaskData {
  const cellLat = 25 / M_PER_GRAD
  const cellLng = 25 / (M_PER_GRAD * Math.cos(((s + (rader * cellLat) / 2) * Math.PI) / 180))
  const bitar = new Uint8Array(Math.ceil((rader * kolumner) / 8))
  for (let r = 0; r < rader; r++) {
    for (let k = 0; k < kolumner; k++) {
      if (land(r, k)) { const i = r * kolumner + k; bitar[i >> 3] = bitar[i >> 3]! | (1 << (i & 7)) }
    }
  }
  const tomt = { rows: rader, cols: kolumner, data: '' }
  return {
    raster: { format: 'land-raster-v1', bbox: { s, w, n: s + rader * cellLat, e: w + kolumner * cellLng }, cellLat, cellLng, rows: rader, cols: kolumner, bits: Buffer.from(bitar).toString('base64') },
    passager: { passager: [] },
    zoner: { land: [], vatten: [] },
    finmask: tomt,
    strandmask: tomt,
    forbud: tomt,
    grund: { grund: [] },
  }
}

// 15 x 15 km öppet vatten utanför Göteborg, med en ö mitt i: 2,5 km från söder till norr, 1 km bred.
const S = 57.6, W = 11.6, N_RUTOR = 600
const o = (r: number, k: number) => r >= 250 && r < 350 && k >= 280 && k < 320
const data = provkarta(S, W, N_RUTOR, N_RUTOR, o)
const { cellLat, cellLng } = data.raster
const punkt = (r: number, k: number): [number, number] => [S + (r + 0.5) * cellLat, W + (k + 0.5) * cellLng]
const meter = (a: [number, number], b: [number, number]) =>
  Math.hypot((b[0] - a[0]) * M_PER_GRAD, (b[1] - a[1]) * M_PER_GRAD * Math.cos((a[0] * Math.PI) / 180))
const langd = (v: Array<[number, number]>) => v.slice(1).reduce((m, p, i) => m + meter(v[i]!, p), 0)

const VAST = punkt(300, 200), OST = punkt(300, 400), PA_ON = punkt(300, 300)
const I_STOCKHOLM: [number, number] = [59.3, 18.9]

describe('en landkarta per kuststräcka', () => {
  const kust = skapaLandmask(data)

  it('har sin egen täckning, och Stockholms karta har sin', () => {
    expect(kust.inMaskCoverage(...VAST)).toBe(true)
    expect(kust.inMaskCoverage(...I_STOCKHOLM)).toBe(false)
    expect(inMaskCoverage(...I_STOCKHOLM)).toBe(true)
    expect(inMaskCoverage(...VAST)).toBe(false)
  })

  it('har sitt eget land', () => {
    expect(kust.pointOnLand(...PA_ON)).toBe(true)
    expect(kust.pointOnLand(...VAST)).toBe(false)
    // Stockholms karta vet ingenting om ön och påstår därför inte land där.
    expect(pointOnLand(...PA_ON)).toBe(false)
  })

  it('rutan är 25 m åt båda håll på sträckans egen breddgrad', () => {
    expect(cellLat * M_PER_GRAD).toBeCloseTo(25, 6)
    expect(cellLng * M_PER_GRAD * Math.cos((57.6675 * Math.PI) / 180)).toBeCloseTo(25, 1)
    // Fyra rutor öster om ön är fyra rutor från land, alltså 100 m.
    expect(kust.landavstandRutor(...punkt(300, 323))).toBe(4)
    expect(kust.landavstandRutor(...punkt(353, 300))).toBe(4)
  })

  it('söker väg runt ön, i vatten hela vägen', () => {
    const vag = kust.findRasterPath(...VAST, ...OST)
    expect(vag).not.toBeNull()
    for (const p of vag!) expect(kust.pointOnLand(...p)).toBe(false)
    expect(kust.validatePathLand(vag!)).toEqual({ ok: true, coverage: 'full' })
    expect(kust.vagIRastervatten(vag!).ok).toBe(true)
    // Rakt över ön är det 5 km. Runt den är det längre, men inte orimligt långt.
    const rakt = meter(VAST, OST)
    expect(rakt).toBeGreaterThan(4900)
    expect(langd(vag!)).toBeGreaterThan(rakt + 300)
    expect(langd(vag!)).toBeLessThan(rakt + 2500)
    // Samma väg åt andra hållet.
    expect(kust.findRasterPath(...OST, ...VAST)).toEqual([...vag!].reverse())
  })

  it('Stockholms karta söker inte väg där den saknar täckning', () => {
    expect(findRasterPath(...VAST, ...OST)).toBeNull()
  })

  it('två kartor delar ingenting: varken land, sökminne eller Stockholms tillstånd', () => {
    const fore = tillstandsavtryck()
    const forst = kust.findRasterPath(...VAST, ...OST)
    // Samma ruta, men ön ligger längre norrut: där den första kartan har ö har den här vatten.
    const annan = skapaLandmask(provkarta(S, W, N_RUTOR, N_RUTOR, (r, k) => r >= 420 && r < 520 && k >= 280 && k < 320))
    expect(annan.pointOnLand(...PA_ON)).toBe(false)
    expect(kust.pointOnLand(...PA_ON)).toBe(true)
    const rak = annan.findRasterPath(...VAST, ...OST)
    expect(rak).not.toBeNull()
    expect(langd(rak!)).toBeLessThan(meter(VAST, OST) + 30)
    // Den första kartan svarar som förut efter att den andra har sökt.
    expect(kust.findRasterPath(...VAST, ...OST)).toEqual(forst)
    expect(kust.tillstandsavtryck()).not.toBe(annan.tillstandsavtryck())
    expect(tillstandsavtryck()).toBe(fore)
  })

  it('ett lager som hör till ett annat raster stoppar bygget av kartan', () => {
    const fel = { rows: 10, cols: 10, data: '' }
    expect(() => skapaLandmask({ ...data, forbud: fel })).toThrow(/annat raster/)
    expect(() => skapaLandmask({ ...data, finmask: fel })).toThrow()
    expect(() => skapaLandmask({ ...data, strandmask: fel })).toThrow()
    expect(() => skapaLandmask({ ...data, raster: { ...data.raster, format: 'okänt' } })).toThrow(/rasterformat/)
  })
})
