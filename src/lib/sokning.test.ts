import { describe, it, expect, afterEach } from 'vitest'
import { DEPARTURES } from './planner-client'
import { findRasterPath, landavstandRutor, landkartaProv, sokProv, vagIRastervatten } from './landMask'

/**
 * SNABBARE SÖKNING (2026-12-29), se landMask.ts.
 *
 * Sökningen tar tre genvägar i fritt vatten: den hoppar över steg som aldrig
 * ligger i en billigaste väg (gallringen), den hoppar över proven mot land
 * och påslagen där kartan över fritt vatten säger att de inte behövs, och den
 * söker mot målet med en uppskattning av avståndet. Ingen av dem får ändra
 * vad den billigaste vägen kostar. Här räknas samma sträcka med var och en
 * avstängd (sokProv i landMask.ts), och kostnaden ska vara densamma på
 * enheten, i båda sökningarna (med långa steg och med bara de åtta).
 *
 * Vad varje prov fångar, prövat 2026-12-29 genom att ändra koden:
 *   - utan gallring: en gallring som stryker för mycket.
 *   - utan fritt vatten: ett fritt vatten som börjar för nära land
 *     (FRITT_STEG 1 i stället för 2), och en karta som bara räknar land som
 *     hinder och glömmer strandkanter, mittlinjer och avgifter. Det senare
 *     fångas bara av sträckorna genom sunden.
 *   - utan uppskattning: en sökning som slutar för tidigt (vid första
 *     träffen, med en uppskattning som är 30 procent för hög).
 *
 * AVSTÅND TILL LAND (2026-12-29): linjen läggs om i en korridor kring vägen,
 * med påslag för avståndet till land, och den sökningen tar samma genvägar.
 * Prövat samma dag genom att ändra koden:
 *   - utan fritt vatten, bara i korridoren: ett fritt vatten som börjar ett
 *     steg för nära land (friAvLand), så att ett steg utan påslag går till en
 *     ruta som har påslag. Alla sex sträckorna faller.
 *   - samma prov fångar en genvägskontroll i efterarbetet som litar på
 *     kartan över fritt vatten en ruta för tidigt (Smådalarö till Dalarö
 *     faller: linjen går då för nära land).
 *   - vägen går inte utanför korridoren: en karta över fritt vatten som
 *     inte räknar korridorens kant. Kostnaden är då densamma med och utan
 *     genvägarna, också med en korridor på två rutor, så de proven ser det
 *     inte. Men ett långt steg går då över rutor utanför korridoren, och
 *     det räknas (sokProv.utanfor).
 *
 * MÄTT 2026-12-29 på var 13:e färdigräknad rutt, 236 stycken: samma kostnad
 * och samma linje med och utan gallring i alla. Mot sökningen som fanns förut
 * (flyttal, varje ruta behandlades en gång), på 77 rutter och 154 sökningar:
 * den nya var aldrig mer än 0,24 rutor dyrare, vilket är avrundningen, och i
 * 11 sökningar 1,2 till 4,1 rutor billigare.
 */
const hamn = (id: string): [number, number] => {
  const d = DEPARTURES.find(x => x.id === id)
  if (!d) throw new Error(`hamnen ${id} finns inte i planner-client.ts`)
  return [d.lat, d.lng]
}

type Brytare = 'utanGallring' | 'utanFritt' | 'utanUppskattning' | 'utanKorridor' | 'utanSnabbsvar'
const stang = () => { sokProv.utanGallring = false; sokProv.utanFritt = false; sokProv.utanUppskattning = false; sokProv.utanKorridor = false; sokProv.utanSnabbsvar = false; sokProv.baraKorridor = false; sokProv.korridor = 0; sokProv.matUtanfor = false }

/** Kostnaden i de två sökningarna (åtta steg, långa steg) och linjen, med en genväg avstängd eller ingen. */
function sok(fran: string, till: string, brytare?: Brytare, baraKorridor = false, korridor = 0): { kostnad: number[]; avst: number[]; utanfor: number[]; vag: Array<[number, number]> | null } {
  const a = hamn(fran), b = hamn(till)
  stang()
  if (brytare) sokProv[brytare] = true
  sokProv.baraKorridor = baraKorridor
  sokProv.korridor = korridor
  sokProv.matUtanfor = true
  const vag = findRasterPath(a[0], a[1], b[0], b[1], undefined, { exaktaAndar: true })
  const kostnad = [...sokProv.kostnad], avst = [...sokProv.kostnadAvst], utanfor = [...sokProv.utanfor]
  stang()
  return { kostnad, avst, utanfor, vag }
}

afterEach(stang)

// Trångt (Smådalarö till Dalarö), genom sund med mittlinje och avgift
// (Saltsjöbaden till Gustavsberg genom Farstavikens inlopp, Nacka strand till
// Saltsjöbaden), skärgård (Finnhamn till Nämdö, Ingmarsö till Ornö) och öppet
// hav (Huvudskär till Svenska Högarna). Sunden behövs: utan dem märker provet
// inte en karta över fritt vatten som glömt mittlinjerna och avgifterna.
const PAR: Array<[string, string]> = [
  ['smadalaroe', 'dalaroe'],
  ['saltsjobaden', 'gustavsberg'],
  ['nacka-strand', 'saltsjobaden'],
  ['finnhamn', 'namdo'],
  ['ingmarso', 'orno'],
  ['huvudskar', 'svenska-hogarna'],
]

describe('genvägarna i fritt vatten ändrar inte vad vägen kostar', () => {
  for (const [fran, till] of PAR) {
    it(`${fran} till ${till}: samma kostnad utan gallring och utan fritt vatten`, () => {
      const vanlig = sok(fran, till)
      expect(vanlig.vag).not.toBeNull()
      expect(vanlig.kostnad[0]).toBeGreaterThan(0)
      expect(vanlig.kostnad[1]).toBeGreaterThan(0)
      // Med långa steg är varje väg med åtta steg också tillåten.
      expect(vanlig.kostnad[1]).toBeLessThanOrEqual(vanlig.kostnad[0]!)
      expect(vagIRastervatten(vanlig.vag!).ok).toBe(true)
      // Linjen läggs sedan om i korridoren kring vägen, med påslag för
      // avståndet till land (se KORRIDOREN i landMask.ts). Den sökningen tar
      // samma genvägar, och de får inte ändra kostnaden där heller. Påslaget
      // är aldrig lägre än det som gällde förut, så kostnaden är aldrig lägre.
      expect(vanlig.avst[0]).toBeGreaterThanOrEqual(vanlig.kostnad[0]!)
      expect(vanlig.avst[1]).toBeGreaterThanOrEqual(vanlig.kostnad[1]!)
      expect(sok(fran, till, 'utanGallring').kostnad).toEqual(vanlig.kostnad)
      expect(sok(fran, till, 'utanFritt').kostnad).toEqual(vanlig.kostnad)
      // Här stängs genvägen av bara i korridoren. Stängs den av i den första
      // sökningen också kan den välja en annan lika dyr väg, och då är
      // korridoren en annan.
      expect(sok(fran, till, 'utanGallring', true).avst).toEqual(vanlig.avst)
      expect(sok(fran, till, 'utanFritt', true).avst).toEqual(vanlig.avst)
      // Vägen går aldrig över en ruta utanför korridoren.
      expect(vanlig.utanfor).toEqual([0, 0])
      // Samma sak med en korridor på två rutor i stället för tolv, där
      // nästan varje ruta ligger vid kanten.
      const smal = sok(fran, till, undefined, false, 2)
      expect(smal.avst[0]).toBeGreaterThanOrEqual(vanlig.avst[0]!)
      expect(smal.avst[1]).toBeGreaterThanOrEqual(vanlig.avst[1]!)
      expect(sok(fran, till, 'utanGallring', true, 2).avst).toEqual(smal.avst)
      expect(sok(fran, till, 'utanFritt', true, 2).avst).toEqual(smal.avst)
      expect(smal.utanfor).toEqual([0, 0])
    }, 120_000)
  }
})

describe('sökningen hittar den billigaste vägen', () => {
  // Utan uppskattning går sökningen i ren kostnadsordning genom hela rutan,
  // så bara korta sträckor prövas här. MÄTT 2026-12-29: alla 212
  // färdigräknade hamnpar som ligger högst 10 km isär ger samma kostnad.
  for (const [fran, till] of [['smadalaroe', 'dalaroe'], ['grinda', 'gallno'], ['sandhamn', 'bullero']] as const) {
    it(`${fran} till ${till}: samma kostnad utan uppskattning`, () => {
      const vanlig = sok(fran, till)
      expect(vanlig.kostnad[0]).toBeGreaterThan(0)
      expect(sok(fran, till, 'utanUppskattning').kostnad).toEqual(vanlig.kostnad)
    }, 120_000)
  }
})

/**
 * AVSTÅND TILL LAND (2026-12-29), se landMask.ts. Linjen läggs om i en
 * korridor kring den valda vägen, med påslag för avståndet till land, och
 * efterarbetet får inte räta ut den närmare land igen. Här mäts hur många
 * meter av linjen som går inom två rutor (upp till 62 m) från land, utan de
 * första och sista 400 m där hamnen ligger, med och utan korridoren.
 *
 * MÄTT 2026-12-29, med korridor mot utan: Eknö till Ornö 1 999 mot 6 426 m
 * (linjen 40,02 mot 39,36 km), Sandhamn till Bullerö 89 mot 1 749 m (12,34
 * mot 12,18 km), Grinda till Gällnö 497 mot 2 514 m (6,99 mot 6,80 km).
 *
 * Vad provet fångar, prövat samma dag genom att ändra koden: ett påslag som
 * bara gäller rutan intill land (AVST_FORST 0), och ett efterarbete som
 * rätar ut linjen utan att räkna landnärheten.
 */
function naraLand(vag: Array<[number, number]>, hopp = 400, rutor = 2): { nara: number; langd: number } {
  const meter = (a: [number, number], b: [number, number]): number =>
    Math.hypot((b[0] - a[0]) * 111_320, (b[1] - a[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180))
  let langd = 0
  for (let i = 1; i < vag.length; i++) langd += meter(vag[i - 1]!, vag[i]!)
  let nara = 0, gatt = 0
  for (let i = 1; i < vag.length; i++) {
    const a = vag[i - 1]!, b = vag[i]!, l = meter(a, b), n = Math.max(1, Math.round(l / 10))
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, s = gatt + t * l
      if (s < hopp || s > langd - hopp) continue
      if (landavstandRutor(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])) <= rutor) nara += l / n
    }
    gatt += l
  }
  return { nara, langd }
}

describe('linjen håller avstånd till land där det finns plats', () => {
  for (const [fran, till] of [['ekno', 'orno'], ['sandhamn', 'bullero'], ['grinda', 'gallno']] as const) {
    it(`${fran} till ${till}: under hälften så långt nära land som utan korridoren, och högst 4 procent längre`, () => {
      const med = sok(fran, till), utan = sok(fran, till, 'utanKorridor')
      expect(med.vag).not.toBeNull()
      expect(utan.vag).not.toBeNull()
      expect(vagIRastervatten(med.vag!).ok).toBe(true)
      // Utan korridoren görs ingen andra sökning.
      expect(utan.avst).toEqual([-1, -1])
      const m = naraLand(med.vag!), u = naraLand(utan.vag!)
      expect(u.nara).toBeGreaterThan(1000)
      expect(m.nara).toBeLessThan(u.nara * 0.5)
      expect(m.langd).toBeLessThan(u.langd * 1.04)
    }, 120_000)
  }
})

/**
 * UTFARTEN HÅLLER AVSTÅNDET. Ruttens första och sista ben dras rakt från
 * bryggan (utfartFran i landMask.ts), och bortom de första 150 m får det
 * benet inte kosta mer i landnärhet än vägen det ersätter.
 *
 * MÄTT 2026-12-29 av en oberoende granskning, innan regeln fanns: Tranholmen
 * till Bosön började med ett rakt ben på 1,2 km som gick inom en ruta från
 * land 560 till 860 m från bryggan. Med regeln: första benet är 920 m och
 * linjen går ingenstans inom två rutor från land, räknat från 150 m från
 * ändarna.
 */
describe('utfarten drar inte linjen tillbaka mot land', () => {
  it('tranholmen till boson: inget av linjen inom två rutor från land, från 150 m från ändarna', () => {
    const { vag } = sok('tranholmen', 'boson')
    expect(vag).not.toBeNull()
    expect(vagIRastervatten(vag!).ok).toBe(true)
    expect(naraLand(vag!, 150, 2).nara).toBe(0)
  }, 60_000)
})

/**
 * SNABBSVAREN ÄNDRAR INGENTING. Efterarbetet frågar kartan över fritt vatten
 * (friVid) innan det prövar en sträcka mot land ruta för ruta: i fri(), i
 * friMedLuft() och i landVid(). Med utanSnabbsvar svarar kartan alltid noll,
 * så att allt räknas den långa vägen. Linjen ska bli densamma.
 *
 * Vad provet fångar, prövat 2026-12-29 genom att ändra koden: ett snabbsvar
 * i friMedLuft som släpper igenom en ruta för nära (friVid > n - 1), och ett
 * i fri() som gör detsamma. Snabbsvaret i landVid används nästan bara
 * utanför bandet kring vägen, dit efterarbetet sällan når: ett sådant som
 * svarar "öppet vatten" en ruta för tidigt ändrar ingen av de här linjerna.
 * Det fångas i stället av provet "kartan över avståndet till land stämmer".
 */
describe('snabbsvaren i efterarbetet ändrar inte linjen', () => {
  for (const [fran, till] of [['smadalaroe', 'dalaroe'], ['saltsjobaden', 'gustavsberg'], ['grinda', 'gallno'], ['finnhamn', 'namdo']] as const) {
    it(`${fran} till ${till}: samma linje med och utan snabbsvar`, () => {
      const med = sok(fran, till), utan = sok(fran, till, 'utanSnabbsvar')
      expect(med.vag).not.toBeNull()
      expect(utan.vag).toEqual(med.vag)
      expect(utan.avst).toEqual(med.avst)
    }, 120_000)
  }
})

describe('kartan över avståndet till land stämmer', () => {
  // Kartan räknas bara i ett band kring vägen, med två varv över raderna (se
  // fyllLand i landMask.ts). Här jämförs avståndet som efterarbetet får
  // (landVid) med avståndet räknat på stället: i varje ruta i bandet där
  // kartan säger sig vara exakt, och utanför bandet i varje ruta där kartan
  // över fritt vatten ger snabbsvaret eller är nära att ge det.
  // MÄTT 2026-12-29: Finnhamn till Nämdö 166 221 rutor i bandet och
  // 1 172 561 utanför, Saltsjöbaden till Gustavsberg 41 210 och 32 957,
  // inget fel.
  for (const [fran, till] of [['finnhamn', 'namdo'], ['saltsjobaden', 'gustavsberg']] as const) {
    it(`${fran} till ${till}: samma avstånd i kartan som räknat på stället`, () => {
      expect(sok(fran, till).vag).not.toBeNull()
      const prov = landkartaProv()
      expect(prov.rutor).toBeGreaterThan(20_000)
      expect(prov.utanforBandet).toBeGreaterThan(20_000)
      expect(prov.fel).toBe(0)
    }, 120_000)
  }
})

describe('sökningen är densamma varje gång', () => {
  it('samma sträcka två gånger ger samma linje och samma kostnad', () => {
    const ett = sok('finnhamn', 'namdo')
    // En annan sträcka emellan, så att buffertarna har använts till annat.
    sok('smadalaroe', 'dalaroe')
    const tva = sok('finnhamn', 'namdo')
    expect(tva.vag).toEqual(ett.vag)
    expect(tva.kostnad).toEqual(ett.kostnad)
    expect(tva.avst).toEqual(ett.avst)
  }, 60_000)

  it('mätvärdena nollställs när en sträcka ligger utanför rastret', () => {
    sok('finnhamn', 'namdo')
    // Väster om rastret (västkanten ligger vid 17,2 O): ingen sökning görs.
    sokProv.matUtanfor = true
    expect(findRasterPath(59.60, 16.0, 59.61, 16.0)).toBeNull()
    expect(sokProv.kostnad).toEqual([-1, -1])
    expect(sokProv.kostnadAvst).toEqual([-1, -1])
    expect(sokProv.utanfor).toEqual([-1, -1])
  }, 60_000)

  it('mätvärdena nollställs när en sträcka saknar väg', () => {
    sok('finnhamn', 'namdo')
    // Två vatten inne i rastret utan förbindelse. Sökningen med långa steg
    // går igenom hela den största rutan utan att nå målet, och sökningen med
    // åtta steg görs då inte (se kortasteVag). En oberoende granskning
    // 2026-12-29 visade att förra sträckans värden då stod kvar på plats 0.
    sokProv.matUtanfor = true
    expect(findRasterPath(60.38613210693002, 18.34094205041416, 60.3046070925574, 18.358863786517368)).toBeNull()
    expect(sokProv.kostnad).toEqual([-1, -1])
    expect(sokProv.kostnadAvst).toEqual([-1, -1])
    expect(sokProv.utanfor).toEqual([-1, -1])
  }, 120_000)
})
