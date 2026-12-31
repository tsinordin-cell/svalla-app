/**
 * En landkarta per kuststräcka (2026-12-31).
 *
 * Testet bygger små påhittade kartor på västkusten och i Bottenviken och
 * prövar att de lever helt skilda från Stockholms och från varandra: egen
 * täckning, eget land, egna lager, egen vägsökning och eget sökminne. Varje
 * prov körs i båda ordningarna där ordningen kan dölja ett delat värde.
 *
 * Den oberoende granskningen 2026-12-31 planterade tolv fel som den första
 * versionen av testet släppte igenom. De står som mutationer i PR 1171 och
 * fälls nu.
 */
import { describe, expect, it } from 'vitest'
import {
  skapaLandmask, kontrolleraUnderlag, tillstandsavtryck, inMaskCoverage, pointOnLand, findRasterPath, sokProv,
  iTilltradesforbud, iGrundsparr, iPassagezon, ralsLage, type LandmaskData,
} from './landMask'

const M_PER_GRAD = 111_320
type Punkt = [number, number]

/** Åtta byte per post: två tal om 32 bitar, minsta byten först. Så packar skripten under `scripts/` lagren. */
function packa(poster: Array<[number, number]>): string {
  const b = Buffer.alloc(poster.length * 8)
  poster.forEach(([x, y], i) => { b.writeUInt32LE(x, i * 8); b.writeUInt32LE(y, i * 8 + 4) })
  return b.toString('base64')
}

/** En karta om `rader` x `kolumner` rutor à 25 m med sydvästra hörnet i (s, w), och land där `land` svarar ja. */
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

// 15 x 15 km utanför Göteborg. Ön mitt i är 2,5 km från söder till norr och 1 km bred.
const S = 57.6, W = 11.6, N = 600
const medO = (r: number, k: number) => r >= 250 && r < 350 && k >= 280 && k < 320
const data = provkarta(S, W, N, N, medO)
const oppet = provkarta(S, W, N, N, () => false)
// Samma hav, men ön ligger längre norrut och inte i vägen mellan VAST och OST.
const onINorr = provkarta(S, W, N, N, (r, k) => r >= 420 && r < 520 && k >= 280 && k < 320)
const { cellLat, cellLng } = data.raster
const punkt = (r: number, k: number): Punkt => [S + (r + 0.5) * cellLat, W + (k + 0.5) * cellLng]
const nr = (r: number, k: number) => r * N + k
const meter = (a: Punkt, b: Punkt) =>
  Math.hypot((b[0] - a[0]) * M_PER_GRAD, (b[1] - a[1]) * M_PER_GRAD * Math.cos((a[0] * Math.PI) / 180))
const langd = (v: Punkt[]) => v.slice(1).reduce((m, p, i) => m + meter(v[i]!, p), 0)

const VAST = punkt(300, 200), OST = punkt(300, 400), PA_ON = punkt(300, 300)
const I_STOCKHOLM: Punkt = [59.3, 18.9]
const RAKT = meter(VAST, OST)

describe('en landkarta per kuststräcka', () => {
  it('har sin egen täckning, och Stockholms karta har sin', () => {
    const kust = skapaLandmask(data)
    expect(kust.inMaskCoverage(...VAST)).toBe(true)
    expect(kust.inMaskCoverage(...I_STOCKHOLM)).toBe(false)
    expect(inMaskCoverage(...I_STOCKHOLM)).toBe(true)
    expect(inMaskCoverage(...VAST)).toBe(false)
  })

  it('har sitt eget land', () => {
    const kust = skapaLandmask(data)
    expect(kust.pointOnLand(...PA_ON)).toBe(true)
    expect(kust.pointOnLand(...VAST)).toBe(false)
    // Stockholms karta vet ingenting om ön och påstår därför inte land där.
    expect(pointOnLand(...PA_ON)).toBe(false)
    expect(kust.landavstandRutor(...punkt(300, 323))).toBe(4)
    expect(kust.landavstandRutor(...punkt(353, 300))).toBe(4)
  })

  it('söker väg runt ön, i vatten hela vägen', () => {
    const kust = skapaLandmask(data)
    const vag = kust.findRasterPath(...VAST, ...OST)
    expect(vag).not.toBeNull()
    for (const p of vag!) expect(kust.pointOnLand(...p)).toBe(false)
    expect(kust.validatePathLand(vag!)).toEqual({ ok: true, coverage: 'full' })
    expect(kust.vagIRastervatten(vag!).ok).toBe(true)
    // Rakt över ön är det 5 km. Runt den är det längre, men inte orimligt långt.
    expect(RAKT).toBeGreaterThan(4900)
    expect(langd(vag!)).toBeGreaterThan(RAKT + 300)
    expect(langd(vag!)).toBeLessThan(RAKT + 2500)
    expect(kust.findRasterPath(...OST, ...VAST)).toEqual([...vag!].reverse())
    // En rak linje över ön underkänns av kartans egen kontroll.
    expect(kust.validatePathLand([VAST, OST]).ok).toBe(false)
    expect(kust.isLineCrossingLand([VAST[1], VAST[0]], [OST[1], OST[0]]) || kust.segmentCrossesLand(...VAST, ...OST)).toBe(true)
  })

  it('Stockholms karta söker inte väg där den saknar täckning', () => {
    expect(findRasterPath(...VAST, ...OST)).toBeNull()
  })

  // Ordningen spelar roll: delat sökminne syns bara när kartan utan ö har sökt först.
  it.each([
    ['kartan med ön söker först', true, 296],
    ['kartan utan ö i vägen söker först', false, 304],
  ])('två kartor delar inte sökminne: %s', (_namn, onForst, rad) => {
    const fore = tillstandsavtryck()
    // Kartan utan ö i vägen har land på annat håll: annars byggs inget minne över fritt vatten att dela.
    const medOn = skapaLandmask(data), utan = skapaLandmask(onINorr)
    // Egna ändpunkter per fall: sökningens minne är knutet till sökrutan, och en ruta som ett
    // tidigare test redan har sökt i skulle dölja att minnet delas.
    const fran = punkt(rad, 200), till = punkt(rad, 400)
    const sok = (k: typeof medOn) => k.findRasterPath(...fran, ...till)
    const forst = onForst ? [sok(medOn), sok(utan)] : [sok(utan), sok(medOn)].reverse()
    const [runt, rak] = forst as [Punkt[] | null, Punkt[] | null]
    expect(runt).not.toBeNull()
    expect(rak).not.toBeNull()
    expect(langd(runt!)).toBeGreaterThan(RAKT + 300)
    expect(langd(rak!)).toBeLessThan(RAKT + 30)
    for (const p of runt!) expect(medOn.pointOnLand(...p)).toBe(false)
    // Samma svar en gång till, efter att den andra kartan har sökt.
    expect(sok(medOn)).toEqual(runt)
    expect(sok(utan)).toEqual(rak)
    expect(utan.pointOnLand(...PA_ON)).toBe(false)
    expect(medOn.pointOnLand(...PA_ON)).toBe(true)
    expect(tillstandsavtryck()).toBe(fore)
  })

  it('två kartor ur samma underlag delar inte rutnät: en stängd bro i den ena syns inte i den andra', () => {
    const a = skapaLandmask(oppet), b = skapaLandmask(oppet)
    const foreA = a.tillstandsavtryck(), foreB = b.tillstandsavtryck(), foreSthlm = tillstandsavtryck()
    expect(foreA).toBe(foreB)
    const rak = b.findRasterPath(...VAST, ...OST)
    // En spärr tvärs över hela kartan i a: ingen väg från väst till öst så länge den är stängd.
    const sparr: Punkt[] = Array.from({ length: N }, (_, r) => punkt(r, 300))
    a.medStangt(sparr, () => {
      expect(a.tillstandsavtryck()).not.toBe(foreA)
      expect(a.findRasterPath(...VAST, ...OST)).toBeNull()
      expect(b.tillstandsavtryck()).toBe(foreB)
      expect(b.findRasterPath(...VAST, ...OST)).toEqual(rak)
      expect(tillstandsavtryck()).toBe(foreSthlm)
      // Spärren mot att stänga broar inne i en stängning är kartans egen: b får stänga medan a har stängt.
      expect(b.medStangt([punkt(10, 10)], () => 'gick')).toBe('gick')
      expect(() => a.medStangt([punkt(10, 10)], () => 'gick')).toThrow()
    })
    expect(a.tillstandsavtryck()).toBe(foreA)
    expect(b.tillstandsavtryck()).toBe(foreB)
    expect(a.findRasterPath(...VAST, ...OST)).toEqual(rak)
  })

  it('sökningens provlägen är kartans egna', () => {
    const a = skapaLandmask(oppet), b = skapaLandmask(oppet)
    expect(a.sokProv).not.toBe(b.sokProv)
    expect(a.sokProv).not.toBe(sokProv)
    a.sokProv.utanFritt = true
    expect(b.sokProv.utanFritt).toBe(false)
    expect(sokProv.utanFritt).toBe(false)
  })
})

describe('lagren ovanpå rastret är kartans egna', () => {
  // Öppet vatten med ett skyddsområde, ett grund och en zon, alla på platser där Stockholms karta saknar täckning.
  const SKYDD = [nr(100, 100), 40] as [number, number]
  const lager: LandmaskData = {
    ...oppet,
    forbud: { rows: N, cols: N, data: packa([SKYDD]) },
    grund: { grund: [{ lat: punkt(450, 450)[0], lng: punkt(450, 450)[1], radie_m: 60 }] },
    zoner: { land: [], vatten: [nr(500, 100), nr(500, 101)] },
  }
  const kust = skapaLandmask(lager), tom = skapaLandmask(oppet)

  it('tillträdesförbudet läses ur kartans eget lager', () => {
    expect(kust.tilltradesforbudLage()).toEqual({ rutor: 40, vatten: 40 })
    expect(kust.iTilltradesforbud(...punkt(100, 120))).toBe(true)
    expect(kust.iTilltradesforbud(...punkt(100, 141))).toBe(false)
    expect(kust.pointOnLand(...punkt(100, 120))).toBe(true)
    expect(tom.tilltradesforbudLage()).toEqual({ rutor: 0, vatten: 0 })
    expect(tom.iTilltradesforbud(...punkt(100, 120))).toBe(false)
    expect(iTilltradesforbud(...punkt(100, 120))).toBe(false)
    // En väg tvärs över området går runt det.
    const vag = kust.findRasterPath(...punkt(90, 120), ...punkt(110, 120))
    expect(vag).not.toBeNull()
    for (const p of vag!) expect(kust.iTilltradesforbud(...p)).toBe(false)
    expect(langd(vag!)).toBeGreaterThan(meter(punkt(90, 120), punkt(110, 120)) + 200)
  })

  it('grunden läses ur kartans egen lista', () => {
    expect(kust.kandaGrundLage().rutor).toBeGreaterThan(0)
    expect(kust.iGrundsparr(...punkt(450, 450))).toBe(true)
    expect(kust.iGrundsparr(...punkt(450, 460))).toBe(false)
    expect(tom.kandaGrundLage().rutor).toBe(0)
    expect(tom.iGrundsparr(...punkt(450, 450))).toBe(false)
    expect(iGrundsparr(...punkt(450, 450))).toBe(false)
  })

  it('passagezonerna läses ur kartans eget lager', () => {
    expect(kust.iPassagezon(...punkt(500, 100))).toBe(true)
    expect(kust.iPassagezon(...punkt(500, 103))).toBe(false)
    expect(tom.iPassagezon(...punkt(500, 100))).toBe(false)
    expect(iPassagezon(...punkt(500, 100))).toBe(false)
  })

  it('passagerna läses ur kartans egen fil, och en mittlinje bär vägen genom land', () => {
    // En landremsa från söder till norr, två rutor bred. Enda vägen från väst till öst är mittlinjen genom den.
    const remsa = provkarta(S, W, N, N, (_r, k) => k === 300 || k === 301)
    const utan = skapaLandmask(remsa)
    expect(utan.findRasterPath(...VAST, ...OST)).toBeNull()
    expect(utan.ralsLage()).toEqual([])
    const mittlinje = [punkt(300, 296), punkt(300, 306)]
    const med = skapaLandmask({ ...remsa, passager: { passager: [{ namn: 'Provsundet', mittlinje }] } })
    const lage = med.ralsLage()
    expect(lage.map(l => l.namn)).toEqual(['Provsundet'])
    expect(lage[0]).toMatchObject({ landrutor: 2, krockar: 0, dubblaLandrutor: 0, borjarIVatten: true, slutarIVatten: true })
    const vag = med.findRasterPath(...VAST, ...OST)
    expect(vag).not.toBeNull()
    expect(langd(vag!)).toBeLessThan(RAKT + 50)
    expect(med.validatePathLand(vag!).ok).toBe(true)
    // Mittlinjen är 2 m bred åt varje håll, mätt i meter: 1,5 m norr om den är farbart, 2,6 m är land.
    const mitt = punkt(300, 300), norrut = (m: number): Punkt => [mitt[0] + m / M_PER_GRAD, mitt[1]]
    expect(med.pointOnLand(...mitt)).toBe(false)
    expect(med.pointOnLand(...norrut(1.5))).toBe(false)
    expect(med.pointOnLand(...norrut(2.6))).toBe(true)
    expect(utan.pointOnLand(...mitt)).toBe(true)
    // Stockholms passager är Stockholms, och provkartans är dess egna.
    expect(ralsLage().map(l => l.namn)).not.toContain('Provsundet')
    expect(ralsLage().length).toBeGreaterThan(0)
  })
})

describe('rutans mått är kartans egna', () => {
  it('en mittlinje i Bottenviken ligger rätt, fast en grad där är 23 % smalare än i Stockholm', () => {
    // 65,7 N. Med Stockholms gradsteg skulle rutan vara 20 m bred här.
    const s = 65.7, w = 22.0
    // En landremsa från väst till öst, två rutor hög. Mittlinjen går från söder till norr genom den.
    const nord = provkarta(s, w, N, N, (r) => r === 300 || r === 301)
    const { cellLat: la, cellLng: lo } = nord.raster
    expect(lo).toBeGreaterThan(cellLng * 1.25)
    expect(lo * M_PER_GRAD * Math.cos(((s + (N * la) / 2) * Math.PI) / 180)).toBeCloseTo(25, 6)
    const p = (r: number, k: number): Punkt => [s + (r + 0.5) * la, w + (k + 0.5) * lo]
    const karta = skapaLandmask({ ...nord, passager: { passager: [{ namn: 'Norrsundet', mittlinje: [p(296, 300), p(306, 300)] }] } })
    expect(karta.ralsLage()[0]).toMatchObject({ landrutor: 2, borjarIVatten: true, slutarIVatten: true })
    const a = p(200, 300), b = p(400, 300)
    const vag = karta.findRasterPath(...a, ...b)
    expect(vag).not.toBeNull()
    // 200 rutor à 25 m är 5 km, också här.
    expect(langd(vag!)).toBeGreaterThan(4990)
    expect(langd(vag!)).toBeLessThan(5060)
    // Mittlinjens bredd mäts i meter på kartans egen breddgrad: 1,5 m öster om den är farbart, 2,3 m är land.
    // Med Stockholms gradsteg skulle 2,3 m räknas som 1,9 m och släppas igenom.
    const mitt = p(300, 300), osterut = (m: number): Punkt => [mitt[0], mitt[1] + m / (M_PER_GRAD * Math.cos((mitt[0] * Math.PI) / 180))]
    expect(karta.pointOnLand(...mitt)).toBe(false)
    expect(karta.pointOnLand(...osterut(1.5))).toBe(false)
    expect(karta.pointOnLand(...osterut(2.3))).toBe(true)
  })
})

describe('ett underlag som inte håller stoppar bygget', () => {
  const fel = { rows: 10, cols: 10, data: '' }
  const utanfor = N * N

  it.each<[string, LandmaskData, RegExp]>([
    ['okänt format', { ...data, raster: { ...data.raster, format: 'okänt' } }, /rasterformat/],
    ['rastret har för få bitar', { ...data, raster: { ...data.raster, bits: data.raster.bits.slice(0, 40000) } }, /rastret har \d+ byte/],
    ['rastret har för många bitar', { ...data, raster: { ...data.raster, rows: N - 8 } }, /rastret har|norra kant/],
    ['norra kanten stämmer inte', { ...data, raster: { ...data.raster, bbox: { ...data.raster.bbox, n: data.raster.bbox.n + 0.01 } } }, /norra kant/],
    ['östra kanten stämmer inte', { ...data, raster: { ...data.raster, bbox: { ...data.raster.bbox, e: data.raster.bbox.e + 0.01 } } }, /östra kant/],
    ['rutan är 50 m hög', { ...data, raster: { ...data.raster, cellLat: cellLat * 2, bbox: { ...data.raster.bbox, n: S + N * cellLat * 2 } } }, /m hög/],
    ['rutan är 50 m bred', { ...data, raster: { ...data.raster, cellLng: cellLng * 2, bbox: { ...data.raster.bbox, e: W + N * cellLng * 2 } } }, /m bred/],
    ['Stockholms gradsteg i Skåne', (() => { const k = provkarta(55.3, 13.0, N, N, () => false); const lo = 0.00044380001824143446; return { ...k, raster: { ...k.raster, cellLng: lo, bbox: { ...k.raster.bbox, e: 13.0 + N * lo } } } })(), /m bred mitt i kartan/],
    ['tillträdesförbud för ett annat raster', { ...data, forbud: fel }, /annat raster/],
    ['finmask för ett annat raster', { ...data, finmask: fel }, /annat raster/],
    ['strandmask för ett annat raster', { ...data, strandmask: fel }, /annat raster/],
    ['grundrutor för ett annat raster', { ...data, grund: { grund: [], rutor: fel } }, /annat raster/],
    ['tillträdesförbud utanför rastret', { ...data, forbud: { rows: N, cols: N, data: packa([[utanfor - 5, 10]]) } }, /utanför rastret/],
    ['finmask utanför rastret', { ...data, finmask: { rows: N, cols: N, data: packa([[utanfor, 1]]) } }, /utanför rastret/],
    ['strandmask utanför rastret', { ...data, strandmask: { rows: N, cols: N, data: packa([[utanfor, 1]]) } }, /utanför rastret/],
    ['grundrutor utanför rastret', { ...data, grund: { grund: [], rutor: { rows: N, cols: N, data: packa([[utanfor, 1]]) } } }, /utanför rastret/],
    ['avhugget lager', { ...data, forbud: { rows: N, cols: N, data: Buffer.alloc(12).toString('base64') } }, /jämna åttor/],
    ['zon utanför rastret', { ...data, zoner: { land: [utanfor], vatten: [] } }, /zonerna/],
    ['zon med negativt nummer', { ...data, zoner: { land: [], vatten: [-1] } }, /zonerna/],
    ['passage utan mittlinje', { ...data, passager: { passager: [{ namn: 'Tom' } as unknown as { namn: string; mittlinje: number[][] }] } }, /saknar mittlinje/],
    ['passage med en enda punkt', { ...data, passager: { passager: [{ namn: 'Kort', mittlinje: [[57.7, 11.7]] }] } }, /saknar mittlinje/],
  ])('%s', (_namn, underlag, monster) => {
    expect(() => skapaLandmask(underlag)).toThrow(monster)
  })

  it('ett helt underlag går igenom, och kartan över en kuststräcka får vara två breddgrader hög', () => {
    expect(() => kontrolleraUnderlag(data)).not.toThrow()
    // Stockholms karta är 1,8 breddgrader hög: rutan är 25,7 m bred i söder och 24,3 m i norr.
    const hog = provkarta(58.7, 17.2, 8016, 40, () => false)
    expect(() => kontrolleraUnderlag(hog)).not.toThrow()
    // Fyra breddgrader är för mycket: rutan blir mer än 5 % för bred eller smal i kanterna.
    const forHog = provkarta(58.0, 17.2, 17800, 40, () => false)
    expect(() => kontrolleraUnderlag(forHog)).toThrow(/för många breddgrader/)
  })
})
