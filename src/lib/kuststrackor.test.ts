/**
 * Valet av karta för en rutt (2026-12-31).
 *
 * Testet lägger en påhittad sträcka utanför Göteborg bredvid Stockholms och
 * prövar att vägsökningen (seaPathfinder.ts) söker i rätt karta, att
 * Stockholms rutter är orörda av att en sträcka till finns, och att bara en
 * karta i taget håller sökminne.
 */
import { describe, expect, it, vi } from 'vitest'
import { STOCKHOLM, skapaLandmask } from './landMask'
import { kuststrackor, medStrackor, strackaFor, validatePathLand, vagIRastervatten, vidAvskiltVatten, andeIVatten, findRasterPath, type Kuststracka } from './kuststrackor'
import { findSeaPathWithQuality } from './seaPathfinder'
import { M_PER_GRAD, provkarta, type Punkt } from './provkarta'

// 15 x 15 km utanför Göteborg med en ö mitt i, 2,5 km från söder till norr och 1 km bred.
const S = 57.6, W = 11.6, N = 600
const data = provkarta(S, W, N, N, (r, k) => r >= 250 && r < 350 && k >= 280 && k < 320)
const { cellLat, cellLng } = data.raster
const punkt = (r: number, k: number): Punkt => [S + (r + 0.5) * cellLat, W + (k + 0.5) * cellLng]
const meter = (a: Punkt, b: Punkt) =>
  Math.hypot((b[0] - a[0]) * M_PER_GRAD, (b[1] - a[1]) * M_PER_GRAD * Math.cos((a[0] * Math.PI) / 180))
const langd = (v: Punkt[]) => v.slice(1).reduce((m, p, i) => m + meter(v[i]!, p), 0)

const VAST = punkt(300, 200), OST = punkt(300, 400), PA_ON = punkt(300, 300)
// Två punkter i Stockholms karta, i öppet vatten på Kanholmsfjärden.
const STHLM_A: Punkt = [59.34, 18.78], STHLM_B: Punkt = [59.36, 18.84]
const UTANFOR: Punkt = [56.0, 16.5]

const stockholm = kuststrackor()[0]!
const vast: Kuststracka = { id: 'prov-vast', namn: 'Provsträcka väst', karta: skapaLandmask(data) }

describe('registret över kuststräckor', () => {
  it('har Stockholm som enda sträcka i dag, med Stockholms karta', () => {
    expect(kuststrackor().map(s => s.id)).toEqual(['stockholm'])
    expect(stockholm.karta).toBe(STOCKHOLM)
  })

  it('väljer Stockholm för allt när ingen annan sträcka finns, också utanför kartan', () => {
    expect(strackaFor(...STHLM_A, ...STHLM_B)).toBe(stockholm)
    expect(strackaFor(...VAST, ...OST)).toBe(stockholm)
    expect(strackaFor(...UTANFOR, ...UTANFOR)).toBe(stockholm)
  })

  it('väljer sträckan som täcker båda ändarna, annars starten, annars målet, annars den första', () => {
    medStrackor([stockholm, vast], () => {
      expect(strackaFor(...VAST, ...OST)).toBe(vast)
      expect(strackaFor(...STHLM_A, ...STHLM_B)).toBe(stockholm)
      expect(strackaFor(...VAST, ...STHLM_A)).toBe(vast)
      expect(strackaFor(...STHLM_A, ...VAST)).toBe(stockholm)
      expect(strackaFor(...UTANFOR, ...VAST)).toBe(vast)
      expect(strackaFor(...UTANFOR, ...STHLM_A)).toBe(stockholm)
      expect(strackaFor(...UTANFOR, ...UTANFOR)).toBe(stockholm)
    })
    // Ordningen i listan avgör bara när ingen karta täcker rutten.
    medStrackor([vast, stockholm], () => {
      expect(strackaFor(...UTANFOR, ...UTANFOR)).toBe(vast)
      expect(strackaFor(...STHLM_A, ...STHLM_B)).toBe(stockholm)
    })
  })

  it('listan är återställd efter medStrackor, också när anropet kastar', () => {
    expect(() => medStrackor([vast], () => { throw new Error('prov') })).toThrow('prov')
    expect(kuststrackor()).toEqual([stockholm])
    expect(medStrackor([stockholm, vast], () => kuststrackor().length)).toBe(2)
    expect(kuststrackor()).toEqual([stockholm])
    expect(() => medStrackor([], () => 0)).toThrow(/minst en/)
  })
})

describe('kartfunktionerna går till rätt sträckas karta', () => {
  it('utan den nya sträckan vet ingen karta om ön, med den gör rätt karta det', () => {
    expect(validatePathLand([VAST, OST])).toEqual({ ok: true, coverage: 'none' })
    medStrackor([stockholm, vast], () => {
      expect(validatePathLand([VAST, OST]).ok).toBe(false)
      expect(validatePathLand([VAST, punkt(300, 250)])).toEqual({ ok: true, coverage: 'full' })
      expect(vagIRastervatten([VAST, OST]).ok).toBe(false)
      // En väg väljer karta efter både första och sista punkten: den här börjar utanför alla kartor.
      expect(validatePathLand([UTANFOR, VAST, OST]).ok).toBe(false)
      expect(vagIRastervatten([VAST, punkt(300, 250)]).ok).toBe(true)
      expect(andeIVatten(...VAST, ...punkt(300, 210))).toBe(true)
      expect(andeIVatten(...PA_ON, ...punkt(300, 305))).toBe(false)
      expect(vidAvskiltVatten(...VAST)).toBe(false)
    })
  })

  it('vägsökningen hittar vägen runt ön i den nya sträckan', () => {
    expect(findSeaPathWithQuality(...VAST, ...OST).path).toBeNull()
    medStrackor([stockholm, vast], () => {
      const svar = findSeaPathWithQuality(...VAST, ...OST)
      expect(svar.quality).toBe('grid')
      expect(svar.path).not.toBeNull()
      for (const p of svar.path!) expect(vast.karta.pointOnLand(...p)).toBe(false)
      expect(vast.karta.validatePathLand(svar.path!)).toEqual({ ok: true, coverage: 'full' })
      expect(langd(svar.path!)).toBeGreaterThan(meter(VAST, OST) + 300)
      expect(langd(svar.path!)).toBeLessThan(meter(VAST, OST) + 2500)
    })
  })

  it('en väg i Stockholm är densamma med och utan en sträcka till, vilken ordning de än står i', () => {
    const ensam = findSeaPathWithQuality(...STHLM_A, ...STHLM_B)
    expect(ensam.path).not.toBeNull()
    expect(ensam.quality).toBe('grid')
    expect(medStrackor([stockholm, vast], () => findSeaPathWithQuality(...STHLM_A, ...STHLM_B))).toEqual(ensam)
    expect(medStrackor([vast, stockholm], () => findSeaPathWithQuality(...STHLM_A, ...STHLM_B))).toEqual(ensam)
  })

  it('en rutt från en sträcka till en annan får ingen väg (inte byggt än), och ingen linje över land', () => {
    medStrackor([stockholm, vast], () => {
      expect(findRasterPath(...VAST, ...STHLM_A)).toBeNull()
      expect(findRasterPath(...STHLM_A, ...VAST)).toBeNull()
    })
  })
})

describe('bara en karta i taget håller sökminne', () => {
  it('en sökning i en sträcka släpper sökminnet i de andra, och bara i dem', () => {
    const slappA = vi.fn(), slappB = vi.fn()
    const a: Kuststracka = { id: 'a', namn: 'A', karta: { ...stockholm.karta, slappSokminne: slappA } }
    const b: Kuststracka = { id: 'b', namn: 'B', karta: { ...vast.karta, slappSokminne: slappB } }
    medStrackor([a, b], () => {
      findRasterPath(...VAST, ...OST)
      expect(slappA).toHaveBeenCalledWith(0)
      expect(slappB).not.toHaveBeenCalled()
      slappA.mockClear()
      findRasterPath(...STHLM_A, ...STHLM_B)
      expect(slappB).toHaveBeenCalledWith(0)
      expect(slappA).not.toHaveBeenCalled()
    })
  })

  it('med en enda sträcka släpps ingenting', () => {
    const slapp = vi.fn()
    medStrackor([{ id: 'a', namn: 'A', karta: { ...stockholm.karta, slappSokminne: slapp } }], () => {
      findRasterPath(...STHLM_A, ...STHLM_B)
      expect(slapp).not.toHaveBeenCalled()
    })
  })
})
