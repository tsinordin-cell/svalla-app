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
import { hasNavigableWaterNear, inMaskCoverage, ruttensAndpunkt, sparadForeVagsokningen, sparadVagHaller, iStracka, lastStracka, latStracka, medStangt, slappSokminne, tacker, kuststrackor, medStrackor, nyStracka, strackaFor, validatePathLand, vagIRastervatten, vidAvskiltVatten, andeIVatten, findRasterPath, type Kuststracka } from './kuststrackor'
import { LANDSORT_VASTERVIK } from './kuststrackor'
import { findSeaPathWithQuality } from './seaPathfinder'
import { M_PER_GRAD, provkarta, type Punkt } from './provkarta'
import { DEPARTURES } from './planner-client'
import pre from './data/precomputed-routes.json'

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
const vast: Kuststracka = nyStracka('prov-vast', 'Provsträcka väst', skapaLandmask(data))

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

  it('en rutt mellan två sträckor utan skarv (de möts inte) får ingen väg, och ingen linje över land', () => {
    medStrackor([stockholm, vast], () => {
      expect(findRasterPath(...VAST, ...STHLM_A)).toBeNull()
      expect(findRasterPath(...STHLM_A, ...VAST)).toBeNull()
    })
  })
})

describe('bara en karta i taget håller sökminne', () => {
  it('en sökning i en sträcka släpper sökminnet i de andra, och bara i dem', () => {
    const slappA = vi.fn(), slappB = vi.fn()
    const a: Kuststracka = nyStracka('a', 'A', { ...stockholm.karta, slappSokminne: slappA })
    const b: Kuststracka = nyStracka('b', 'B', { ...vast.karta, slappSokminne: slappB })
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
    medStrackor([nyStracka('a', 'A', { ...stockholm.karta, slappSokminne: slapp })], () => {
      findRasterPath(...STHLM_A, ...STHLM_B)
      expect(slapp).not.toHaveBeenCalled()
    })
  })
})

describe('omslagen skickar vidare exakt det de får', () => {
  const spion = () => {
    const sok = vi.fn(vast.karta.findRasterPath), vatten = vi.fn(vast.karta.vagIRastervatten)
    return { sok, vatten, stracka: nyStracka('spion', 'Spion', { ...vast.karta, findRasterPath: sok, vagIRastervatten: vatten }) }
  }

  it('sökningens marginal och val går vidare, och utelämnade argument förblir utelämnade', () => {
    const { sok, stracka } = spion()
    medStrackor([stockholm, stracka], () => {
      findRasterPath(...VAST, ...OST)
      expect(sok).toHaveBeenLastCalledWith(...VAST, ...OST)
      expect(sok.mock.lastCall).toHaveLength(4)
      findRasterPath(...VAST, ...OST, 3, { exaktaAndar: true })
      expect(sok).toHaveBeenLastCalledWith(...VAST, ...OST, 3, { exaktaAndar: true })
    })
  })

  it('vattenkontrollens val går vidare', () => {
    const { vatten, stracka } = spion()
    medStrackor([stockholm, stracka], () => {
      vagIRastervatten([VAST, punkt(300, 250)], { baraSunden: true })
      expect(vatten).toHaveBeenLastCalledWith([VAST, punkt(300, 250)], { baraSunden: true })
    })
  })

  it('ändkontrollen och insjökontrollen får punkterna i den ordning de gavs', () => {
    // Inom en karta ger ändkontrollen samma svar åt båda håll i varje fall jag har hittat,
    // så ordningen prövas på anropet och inte på svaret.
    const ande = vi.fn(vast.karta.andeIVatten), avskilt = vi.fn(vast.karta.vidAvskiltVatten)
    const stracka: Kuststracka = nyStracka('spion', 'Spion', { ...vast.karta, andeIVatten: ande, vidAvskiltVatten: avskilt })
    medStrackor([stockholm, stracka], () => {
      andeIVatten(...VAST, ...OST)
      expect(ande.mock.lastCall).toEqual([...VAST, ...OST])
      vidAvskiltVatten(...OST)
      expect(avskilt.mock.lastCall).toEqual([...OST])
    })
  })

  it('sökminnet i de andra kartorna släpps före sökningen, inte efter', () => {
    const ordning: string[] = []
    const a: Kuststracka = nyStracka('a', 'A', { ...stockholm.karta, slappSokminne: () => { ordning.push('släpp') } })
    const b: Kuststracka = nyStracka('b', 'B', { ...vast.karta, findRasterPath: (...arg) => { ordning.push('sök'); return vast.karta.findRasterPath(...arg) } })
    medStrackor([a, b], () => { findRasterPath(...VAST, ...OST) })
    expect(ordning).toEqual(['släpp', 'sök'])
  })

  it('en tom väg och en väg med en punkt kastar inte', () => {
    expect(validatePathLand([])).toEqual({ ok: true, coverage: 'none' })
    expect(vagIRastervatten([]).ok).toBe(true)
    medStrackor([stockholm, vast], () => {
      expect(validatePathLand([])).toEqual({ ok: true, coverage: 'none' })
      expect(vagIRastervatten([VAST]).ok).toBe(true)
    })
  })

  it('en väg väljer karta efter både första och sista punkten, hur lång den än är', () => {
    medStrackor([stockholm, vast], () => {
      // Börjar i sträckan och slutar utanför alla kartor.
      expect(validatePathLand([VAST, OST, UTANFOR]).ok).toBe(false)
      // Sökningens egen väg, många punkter: kontrollen ska gå i samma karta som sökningen.
      const vag = findRasterPath(...VAST, ...OST)!
      expect(vag.length).toBeGreaterThan(3)
      expect(validatePathLand(vag)).toEqual({ ok: true, coverage: 'full' })
      expect(vagIRastervatten(vag).ok).toBe(true)
    })
  })

  it('ändkontrollen prövar den första punkten, inte den andra', () => {
    // Sergels torg ligger på land i Stockholms karta. UTE är öppet vatten i provsträckan, norr om ön,
    // så att linjen mot Stockholm inte går över den.
    const TORGET: Punkt = [59.3326, 18.0649], UTE = punkt(450, 100)
    expect(STOCKHOLM.pointOnLand(...TORGET)).toBe(true)
    medStrackor([stockholm, vast], () => {
      expect(andeIVatten(...TORGET, ...UTE)).toBe(false)
      expect(andeIVatten(...UTE, ...TORGET)).toBe(true)
    })
  })

  it('en insjö utan väg ut känns igen i sin egen sträcka', () => {
    // Ett land på 5 x 5 km med en sjö på 500 x 500 m mitt i. Sjön är avskild: närmaste farbara vatten är 2 km bort.
    const sjo = (r: number, k: number) => r >= 290 && r < 310 && k >= 290 && k < 310
    const land = provkarta(S, W, N, N, (r, k) => r >= 200 && r < 400 && k >= 200 && k < 400 && !sjo(r, k))
    const insjo: Kuststracka = nyStracka('prov-sjo', 'Provsträcka med sjö', skapaLandmask(land))
    const ISJON = punkt(300, 300)
    expect(insjo.karta.pointOnLand(...ISJON)).toBe(false)
    expect(vidAvskiltVatten(...ISJON)).toBe(false)
    medStrackor([stockholm, insjo], () => {
      expect(vidAvskiltVatten(...ISJON)).toBe(true)
      expect(vidAvskiltVatten(...VAST)).toBe(false)
    })
  })
})

describe('två sträckor som överlappar', () => {
  // Sträckan i söder börjar 7,5 km söder om den i norr och överlappar dess södra halva. Den har ingen ö.
  const S2 = S - 300 * cellLat
  const syd: Kuststracka = nyStracka('prov-syd', 'Provsträcka syd', skapaLandmask(provkarta(S2, W, N, N, () => false)))
  const nord = vast
  // I överlappet: på öns södra del (land i norr, vatten i söder) och i öppet vatten i båda.
  const PA_ON_I_OVERLAPPET = punkt(270, 300), I_OVERLAPPET = punkt(100, 200)
  const BARA_SYD: Punkt = [S - 100 * cellLat, I_OVERLAPPET[1]], BARA_NORD = punkt(500, 200)

  it('fixturen är som den ska', () => {
    for (const p of [PA_ON_I_OVERLAPPET, I_OVERLAPPET]) {
      expect(nord.karta.inMaskCoverage(...p)).toBe(true)
      expect(syd.karta.inMaskCoverage(...p)).toBe(true)
    }
    expect(nord.karta.inMaskCoverage(...BARA_SYD)).toBe(false)
    expect(syd.karta.inMaskCoverage(...BARA_NORD)).toBe(false)
    expect(nord.karta.pointOnLand(...PA_ON_I_OVERLAPPET)).toBe(true)
    expect(syd.karta.pointOnLand(...PA_ON_I_OVERLAPPET)).toBe(false)
  })

  it('sträckan som täcker båda ändarna går före den som står först', () => {
    medStrackor([nord, syd], () => {
      expect(strackaFor(...I_OVERLAPPET, ...BARA_SYD)).toBe(syd)
      expect(strackaFor(...BARA_SYD, ...I_OVERLAPPET)).toBe(syd)
      expect(strackaFor(...I_OVERLAPPET, ...BARA_NORD)).toBe(nord)
    })
    medStrackor([syd, nord], () => {
      expect(strackaFor(...I_OVERLAPPET, ...BARA_NORD)).toBe(nord)
      expect(strackaFor(...I_OVERLAPPET, ...BARA_SYD)).toBe(syd)
    })
  })

  it('täcker flera sträckor båda ändarna, eller bara den ena, gäller den som står först', () => {
    medStrackor([nord, syd], () => {
      expect(strackaFor(...I_OVERLAPPET, ...PA_ON_I_OVERLAPPET)).toBe(nord)
      expect(strackaFor(...I_OVERLAPPET, ...UTANFOR)).toBe(nord)
      expect(strackaFor(...UTANFOR, ...I_OVERLAPPET)).toBe(nord)
    })
    medStrackor([syd, nord], () => {
      expect(strackaFor(...I_OVERLAPPET, ...PA_ON_I_OVERLAPPET)).toBe(syd)
      expect(strackaFor(...I_OVERLAPPET, ...UTANFOR)).toBe(syd)
      expect(strackaFor(...UTANFOR, ...I_OVERLAPPET)).toBe(syd)
    })
  })

  it('sökningen och ändkontrollen väljer karta efter båda punkterna', () => {
    medStrackor([nord, syd], () => {
      // Från överlappet till en punkt som bara sträckan i söder täcker: vägen finns bara i den.
      expect(findRasterPath(...I_OVERLAPPET, ...BARA_SYD)).not.toBeNull()
      expect(findRasterPath(...BARA_SYD, ...I_OVERLAPPET)).not.toBeNull()
      // Punkten är land i norr och vatten i söder. Mot ett mål i söder gäller söderns karta.
      expect(andeIVatten(...PA_ON_I_OVERLAPPET, ...BARA_SYD)).toBe(true)
      expect(andeIVatten(...PA_ON_I_OVERLAPPET, ...BARA_NORD)).toBe(false)
    })
  })
})

describe('medStrackor', () => {
  it('kapslade anrop återställer till listan som gällde närmast före', () => {
    medStrackor([stockholm, vast], () => {
      medStrackor([vast], () => { expect(kuststrackor()).toEqual([vast]) })
      expect(kuststrackor()).toEqual([stockholm, vast])
    })
    expect(kuststrackor()).toEqual([stockholm])
  })

  it('vägrar ett anrop som svarar med ett löfte, och återställer listan', () => {
    expect(() => medStrackor([stockholm, vast], async () => 1)).toThrow(/synkrona/)
    expect(kuststrackor()).toEqual([stockholm])
  })
})

// ─── En karta byggs när den behövs, en rutt har en karta, broar stängs i kartan som söks (2026-12-31) ───

describe('en sen sträcka', () => {
  const S2 = 55.3, W2 = 13.0
  const data2 = provkarta(S2, W2, 200, 200, () => false)
  const yta = { s: data2.raster.bbox.s, w: data2.raster.bbox.w, n: data2.raster.bbox.n, e: data2.raster.bbox.e }

  it('bygger kartan först när den läses, och bara en gång', () => {
    const bygg = vi.fn(() => skapaLandmask(data2))
    const sen = latStracka('sen', 'Sen', yta, bygg)
    expect(sen.byggd()).toBe(false)
    // Täckningen avgörs av ytan, utan att kartan byggs.
    expect(tacker(sen, S2 + 0.01, W2 + 0.01)).toBe(true)
    expect(tacker(sen, S2 - 0.01, W2 + 0.01)).toBe(false)
    medStrackor([stockholm, sen], () => {
      expect(strackaFor(S2 + 0.01, W2 + 0.01, S2 + 0.02, W2 + 0.02)).toBe(sen)
      // Sökminnet släpps bara i byggda kartor: en obyggd karta byggs inte för det.
      slappSokminne(0)
      findRasterPath(59.3, 18.9, 59.31, 18.95)
    })
    expect(bygg).not.toHaveBeenCalled()
    expect(sen.karta).toBe(sen.karta)
    expect(bygg).toHaveBeenCalledTimes(1)
    expect(sen.byggd()).toBe(true)
  })

  it('täckningen från ytan är samma svar som kartans egen', () => {
    const sen = latStracka('sen', 'Sen', yta, () => skapaLandmask(data2))
    for (const [lat, lng] of [[yta.s, yta.w], [yta.n, yta.w], [yta.s, yta.e], [yta.n - 1e-9, yta.e - 1e-9], [yta.s - 1e-9, yta.w], [(yta.s + yta.n) / 2, (yta.w + yta.e) / 2]] as Punkt[]) {
      expect(tacker(sen, lat, lng), `${lat}, ${lng}`).toBe(sen.karta.inMaskCoverage(lat, lng))
    }
  })

  it('en yta som inte är kartans ger ett fel när kartan byggs', () => {
    const fel = latStracka('fel', 'Fel', { ...yta, n: yta.n + 0.1 }, () => skapaLandmask(data2))
    expect(() => fel.karta).toThrow(/ytan för fel stämmer inte/)
    expect(fel.byggd()).toBe(false)
  })
})

describe('iStracka låser sträckan för en rutt', () => {
  it('varje kartanrop går i den låsta sträckan, vad punkterna än är', () => {
    const spion = { ...vast.karta, findRasterPath: vi.fn(vast.karta.findRasterPath), validatePathLand: vi.fn(vast.karta.validatePathLand), vagIRastervatten: vi.fn(vast.karta.vagIRastervatten), vidAvskiltVatten: vi.fn(vast.karta.vidAvskiltVatten), andeIVatten: vi.fn(vast.karta.andeIVatten) }
    const last = nyStracka('last', 'Låst', spion)
    medStrackor([stockholm, last], () => {
      // Punkterna ligger i Stockholm. Utan lås väljs Stockholm, med lås den låsta.
      iStracka(last, () => {
        expect(lastStracka()).toBe(last)
        findRasterPath(59.3, 18.9, 59.31, 18.95)
        validatePathLand([[59.3, 18.9], [59.31, 18.95]])
        vagIRastervatten([[59.3, 18.9], [59.31, 18.95]])
        vidAvskiltVatten(59.3, 18.9)
        andeIVatten(59.3, 18.9, 59.31, 18.95)
      })
      for (const f of [spion.findRasterPath, spion.validatePathLand, spion.vagIRastervatten, spion.vidAvskiltVatten, spion.andeIVatten]) expect(f).toHaveBeenCalledTimes(1)
      expect(lastStracka()).toBeNull()
      vidAvskiltVatten(59.3, 18.9)
      expect(spion.vidAvskiltVatten).toHaveBeenCalledTimes(1)
    })
  })

  it('kan kapslas, är återställd efter ett fel, och tar inte ett löfte', () => {
    iStracka(stockholm, () => {
      iStracka(vast, () => expect(lastStracka()).toBe(vast))
      expect(lastStracka()).toBe(stockholm)
      expect(() => iStracka(vast, () => { throw new Error('pang') })).toThrow('pang')
      expect(lastStracka()).toBe(stockholm)
    })
    expect(lastStracka()).toBeNull()
    expect(() => iStracka(vast, () => Promise.resolve(1))).toThrow(/synkrona/)
    expect(lastStracka()).toBeNull()
  })

  it('en väg som söks i en karta kontrolleras i samma karta', () => {
    // Två kartor över samma yta: i den ena ligger en ö mitt i, i den andra inte.
    const medO = nyStracka('med-o', 'Med ö', skapaLandmask(provkarta(S, W, N, N, (r, k) => r >= 180 && r < 220 && k >= 100 && k < 300)))
    const utanO = nyStracka('utan-o', 'Utan ö', skapaLandmask(provkarta(S, W, N, N, () => false)))
    const a = punkt(200, 50), b = punkt(200, 350)
    medStrackor([medO, utanO], () => {
      // Utan lås väljs den första kartan, med ön: den raka linjen är land.
      expect(validatePathLand([a, b]).ok).toBe(false)
      // Låst till kartan utan ö söks och kontrolleras vägen där: rak och godkänd.
      const r = iStracka(utanO, () => ({ vag: findRasterPath(a[0], a[1], b[0], b[1])!, ok: validatePathLand([a, b]).ok }))
      expect(r.ok).toBe(true)
      expect(r.vag.length).toBe(2)
    })
  })
})

describe('medStangt stänger broar i kartan som söks', () => {
  const sund = (): ReturnType<typeof skapaLandmask> => skapaLandmask(provkarta(S, W, N, N, (r, k) => r >= 190 && r < 210 && !(k >= 195 && k < 205)))
  const bro: Punkt[] = Array.from({ length: 12 }, (_, i) => punkt(200, 194 + i))

  it('stänger i den karta som används, öppnar efteråt, och rör inte en karta som inte används', () => {
    const a = nyStracka('a', 'A', sund())
    const bKarta = sund()
    const stangB = vi.fn(bKarta.stang)
    const b = nyStracka('b', 'B', { ...bKarta, stang: stangB })
    const fore = a.karta.tillstandsavtryck()
    const syd = punkt(100, 200), nord = punkt(300, 200)
    medStrackor([a, b], () => {
      expect(findRasterPath(syd[0], syd[1], nord[0], nord[1])).not.toBeNull()
      medStangt(bro, () => {
        // Sundet är enda vägen: med bron stängd finns ingen.
        expect(findRasterPath(syd[0], syd[1], nord[0], nord[1])).toBeNull()
        expect(a.karta.tillstandsavtryck()).not.toBe(fore)
      })
      expect(a.karta.tillstandsavtryck()).toBe(fore)
      expect(findRasterPath(syd[0], syd[1], nord[0], nord[1])).not.toBeNull()
    })
    expect(stangB).not.toHaveBeenCalled()
  })

  it('stänger i varje karta som används under tiden, en gång var', () => {
    const ka = sund(), kb = sund()
    const sa = vi.fn(ka.stang), sb = vi.fn(kb.stang)
    const a = nyStracka('a', 'A', { ...ka, stang: sa }), b = nyStracka('b', 'B', { ...kb, stang: sb })
    const syd = punkt(100, 200), nord = punkt(300, 200)
    medStangt(bro, () => {
      for (const s of [a, b, a, b]) expect(iStracka(s, () => findRasterPath(syd[0], syd[1], nord[0], nord[1]))).toBeNull()
    })
    expect(sa).toHaveBeenCalledTimes(1)
    expect(sb).toHaveBeenCalledTimes(1)
    for (const s of [a, b]) expect(iStracka(s, () => findRasterPath(syd[0], syd[1], nord[0], nord[1]))).not.toBeNull()
  })

  it('en sen sträcka som byggs under stängningen får bron stängd', () => {
    const data = provkarta(S, W, N, N, (r, k) => r >= 190 && r < 210 && !(k >= 195 && k < 205))
    const sen = latStracka('sen', 'Sen', data.raster.bbox, () => skapaLandmask(data))
    const syd = punkt(100, 200), nord = punkt(300, 200)
    medStangt(bro, () => {
      expect(sen.byggd()).toBe(false)
      expect(iStracka(sen, () => findRasterPath(syd[0], syd[1], nord[0], nord[1]))).toBeNull()
    })
    expect(iStracka(sen, () => findRasterPath(syd[0], syd[1], nord[0], nord[1]))).not.toBeNull()
  })

  it('kan inte kapslas, öppnar efter ett fel, och tar inte ett löfte', () => {
    const a = nyStracka('a', 'A', sund())
    const fore = a.karta.tillstandsavtryck()
    medStrackor([a], () => {
      expect(() => medStangt(bro, () => medStangt(bro, () => 1))).toThrow(/kan inte kapslas/)
      expect(() => medStangt(bro, () => { vidAvskiltVatten(S + 0.001, W + 0.001); throw new Error('pang') })).toThrow('pang')
      expect(a.karta.tillstandsavtryck()).toBe(fore)
      expect(() => medStangt(bro, () => Promise.resolve(1))).toThrow(/synkrona/)
      // Efter felen går det att stänga igen.
      expect(medStangt(bro, () => 7)).toBe(7)
    })
  })

  it('Stockholms karta är orörd efter en stängning genom registret', () => {
    const fore = STOCKHOLM.tillstandsavtryck()
    medStangt([[59.3128, 18.1637], [59.3129, 18.1640]], () => {
      findRasterPath(59.32, 18.1, 59.3, 18.3)
      expect(STOCKHOLM.tillstandsavtryck()).not.toBe(fore)
    })
    expect(STOCKHOLM.tillstandsavtryck()).toBe(fore)
  })
})

describe('en väg som går i två sträckor kontrolleras delsträcka för delsträcka', () => {
  // Samma två sträckor som ovan: den norra har ön (rad 250 till 350), den södra
  // börjar 7,5 km längre söderut, har ingen ö och överlappar den norras södra halva.
  const S2 = S - 300 * cellLat
  const syd: Kuststracka = nyStracka('prov-syd', 'Provsträcka syd', skapaLandmask(provkarta(S2, W, N, N, () => false)))
  const nord = vast
  const sydpunkt = (k: number): Punkt => [S - 100 * cellLat, W + (k + 0.5) * cellLng]

  it('en väg i vatten håller, i den ordning sträckorna än står', () => {
    const vag = [punkt(500, 200), punkt(150, 200), sydpunkt(200)]
    for (const lista of [[nord, syd], [syd, nord]]) {
      medStrackor(lista, () => {
        expect(validatePathLand(vag)).toEqual({ ok: true, coverage: 'full' })
        expect(vagIRastervatten(vag).ok).toBe(true)
        expect(validatePathLand(vag.slice().reverse()).ok).toBe(true)
      })
    }
  })

  it('en delsträcka över ön fälls, fast vägens ändar ligger i var sin sträcka', () => {
    // Förut valdes en karta efter vägens ändar. Den södra täcker inte ön, och den norra inte målet.
    const vag = [punkt(500, 300), punkt(360, 300), punkt(240, 300), punkt(150, 300), sydpunkt(300)]
    medStrackor([nord, syd], () => {
      const land = validatePathLand(vag)
      expect(land.ok).toBe(false)
      expect(land.crossesAt).toContain('segment 1-2')
      expect(vagIRastervatten(vag).ok).toBe(false)
    })
  })

  it('en delsträcka som ingen sträcka täcker i sin helhet fälls', () => {
    const vag = [punkt(500, 200), sydpunkt(200)]
    medStrackor([nord, syd], () => {
      const land = validatePathLand(vag)
      expect(land.ok).toBe(false)
      expect(land.crossesAt).toContain('ingen kuststräcka täcker båda punkterna')
      expect(vagIRastervatten(vag).ok).toBe(false)
    })
  })

  it('i överlappet räcker det att en av kartorna har vatten: biten söktes i en av dem', () => {
    // Rad 290 ligger på öns södra del i den norra kartan. Den södra har hav där.
    const vag = [punkt(500, 200), punkt(290, 200), punkt(290, 400), punkt(100, 400), sydpunkt(400)]
    expect(nord.karta.validatePathLand([punkt(290, 200), punkt(290, 400)]).ok).toBe(false)
    medStrackor([nord, syd], () => {
      expect(validatePathLand(vag).ok).toBe(true)
      expect(vagIRastervatten(vag).ok).toBe(true)
    })
  })

  it('en väg som en sträcka täcker i båda ändar kontrolleras i den, som förut', () => {
    const over = [punkt(290, 200), punkt(290, 400)]
    medStrackor([nord, syd], () => expect(validatePathLand(over).ok).toBe(false))
    medStrackor([syd, nord], () => expect(validatePathLand(over).ok).toBe(true))
  })
})

describe('en sträcka som inte används kostar inget', () => {
  it('en rutt i Stockholm bygger inte den södra sträckans karta, fast den står i listan', () => {
    medStrackor([stockholm, LANDSORT_VASTERVIK], () => {
      expect(findSeaPathWithQuality(...STHLM_A, ...STHLM_B, { utanFardiga: true }).path).not.toBeNull()
      expect(LANDSORT_VASTERVIK.byggd()).toBe(false)
    })
  })
})

describe('kartfunktionerna API-lagret använder', () => {
  // VARFÖR: till 2026-12-31 läste API-lagret Stockholms karta direkt ur
  // landMask. Med en sträcka till hade en rutt där fått sina svar ur fel karta.
  it('med bara Stockholm svarar de som Stockholms karta, för varje hamn i planeraren', () => {
    for (const h of DEPARTURES) {
      expect(inMaskCoverage(h.lat, h.lng), h.id).toBe(STOCKHOLM.inMaskCoverage(h.lat, h.lng))
      expect(hasNavigableWaterNear(h.lat, h.lng), h.id).toBe(STOCKHOLM.hasNavigableWaterNear(h.lat, h.lng))
      expect(vidAvskiltVatten(h.lat, h.lng), h.id).toBe(STOCKHOLM.vidAvskiltVatten(h.lat, h.lng))
      expect(ruttensAndpunkt(h.lat, h.lng), h.id).toEqual(STOCKHOLM.ruttensAndpunkt(h.lat, h.lng))
    }
    expect(inMaskCoverage(...UTANFOR)).toBe(false)
  })

  it('en sparad väg prövas mot sunden som i Stockholms karta', () => {
    const rutter = (pre as unknown as { routes: Array<{ id: string; waypoints: Punkt[] }> }).routes.filter(r => r.waypoints?.length > 1)
    for (const r of rutter.slice(0, 200)) expect(sparadVagHaller(r.waypoints), r.id).toBe(STOCKHOLM.sparadVagHaller(r.waypoints))
    // En väg rakt över Värmdö faller i sunden, i båda.
    const overLand: Punkt[] = [[59.42, 18.33], [59.40, 18.36]]
    expect(sparadVagHaller(overLand)).toBe(STOCKHOLM.sparadVagHaller(overLand))
  })

  it('tidpunkten för dagens vägsökning är kartans', () => {
    for (const t of [null, undefined, '', 'inget datum', '2020-01-01T00:00:00Z', '2999-01-01T00:00:00Z', STOCKHOLM.VAGSOKNING_FRAN]) {
      expect(sparadForeVagsokningen(t)).toBe(STOCKHOLM.sparadForeVagsokningen(t))
    }
    expect(sparadForeVagsokningen('2020-01-01T00:00:00Z')).toBe(true)
    expect(sparadForeVagsokningen('2999-01-01T00:00:00Z')).toBe(false)
  })

  it('med en sträcka till ligger dess punkter i täckningen, och frågan om en punkt går till sträckan som täcker den', () => {
    medStrackor([stockholm, vast], () => {
      expect(inMaskCoverage(...VAST)).toBe(true)
      expect(inMaskCoverage(...STHLM_A)).toBe(true)
      expect(inMaskCoverage(...UTANFOR)).toBe(false)
      // I den västra kartan är punkten öppet vatten. I Stockholms ligger den utanför.
      expect(ruttensAndpunkt(...VAST)).toEqual(vast.karta.ruttensAndpunkt(...VAST))
      expect(ruttensAndpunkt(...VAST)).not.toBeNull()
      expect(hasNavigableWaterNear(...VAST)).toBe(true)
      expect(hasNavigableWaterNear(...PA_ON)).toBe(vast.karta.hasNavigableWaterNear(...PA_ON))
    })
    // Utan den västra sträckan finns ingen karta för punkten: Stockholms svarar, och den har inget vatten där.
    expect(inMaskCoverage(...VAST)).toBe(false)
    expect(hasNavigableWaterNear(...VAST)).toBe(STOCKHOLM.hasNavigableWaterNear(...VAST))
  })

  it('en låst sträcka svarar, vad punkten än är', () => {
    const spion = { ...vast.karta, hasNavigableWaterNear: vi.fn(vast.karta.hasNavigableWaterNear), ruttensAndpunkt: vi.fn(vast.karta.ruttensAndpunkt) }
    const last = nyStracka('last', 'Låst', spion)
    medStrackor([stockholm, last], () => {
      iStracka(last, () => { hasNavigableWaterNear(...STHLM_A); ruttensAndpunkt(...STHLM_A) })
      expect(spion.hasNavigableWaterNear).toHaveBeenCalledTimes(1)
      expect(spion.ruttensAndpunkt).toHaveBeenCalledTimes(1)
      hasNavigableWaterNear(...STHLM_A); ruttensAndpunkt(...STHLM_A)
      expect(spion.hasNavigableWaterNear).toHaveBeenCalledTimes(1)
      expect(spion.ruttensAndpunkt).toHaveBeenCalledTimes(1)
    })
  })

  it('en sparad väg i en annan sträcka prövas i den sträckans karta', () => {
    const spion = { ...vast.karta, vagIRastervatten: vi.fn(vast.karta.vagIRastervatten) }
    const med = nyStracka('prov-vast', 'Provsträcka väst', spion)
    medStrackor([stockholm, med], () => {
      expect(sparadVagHaller([VAST, punkt(200, 200)])).toBe(true)
      expect(spion.vagIRastervatten).toHaveBeenCalledWith([VAST, punkt(200, 200)], { baraSunden: true })
    })
  })

  it('en sträcka utan egen områdesfil har inga skyddsområden, och filen läses en gång', () => {
    expect(vast.skyddsomraden().omraden).toEqual([])
    const las = vi.fn(() => ({ _meta: { hamtad: '2026-12-28' }, omraden: [] }))
    const s = nyStracka('prov', 'Prov', vast.karta, las)
    expect(las).not.toHaveBeenCalled()
    expect(s.skyddsomraden()).toBe(s.skyddsomraden())
    expect(las).toHaveBeenCalledTimes(1)
  })
})
