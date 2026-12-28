import { describe, it, expect } from 'vitest'
import { skyddsomradenLangsRutt, SKYDDSOMRADEN_HAMTADE, SKYDDSOMRADE_NARA_M, KARTFORENKLING_M } from './skyddsomraden'
import {
  REGISTRET_HAMTAT, datumText, dagOchManad, gallerDen, helaAret, idagISverige, kartText, omradeText,
  skyddsomradeRubrik, skyddsomradeSammanfattning, skyddsord, tidText,
} from './skyddsomradeText'
import data from './data/tilltradesforbud.json'
import pre from './data/precomputed-routes.json'

type Omrade = { namn: string; skydd: string; fran: string; till: string; ram: number[]; ringar: number[][][] }
const OMRADEN = (data as unknown as { omraden: Omrade[] }).omraden
const RUTTER = (pre as unknown as { routes: Array<{ id: string; waypoints: [number, number][] }> }).routes
  .filter(r => Array.isArray(r.waypoints) && r.waypoints.length > 1)
const rutt = (id: string) => RUTTER.find(r => r.id === id)!.waypoints

const M = 111_320
function tillStracka(p: number[], a: number[], b: number[]): number {
  const k = M * Math.cos((p[0]! * Math.PI) / 180)
  const ax = (a[1]! - p[1]!) * k, ay = (a[0]! - p[0]!) * M, bx = (b[1]! - p[1]!) * k, by = (b[0]! - p[0]!) * M
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2))
  return Math.hypot(ax + t * dx, ay + t * dy)
}

describe('skyddsområden längs en rutt', () => {
  it('visar samma hämtningsdatum i planeraren som datafilen har', () => {
    expect(REGISTRET_HAMTAT).toBe(SKYDDSOMRADEN_HAMTADE)
    expect(datumText(REGISTRET_HAMTAT)).toMatch(/^\d{1,2} [a-zåäö]+ \d{4}$/)
  })

  it('Nåttarö till Häringe: ett område, med båda registrens namn och ytan en gång', () => {
    const o = skyddsomradenLangsRutt(rutt('nattaro_to_haringe'))
    expect(o.map(x => `${x.namn}|${x.skydd}|${x.fran}|${x.till}`)).toEqual(['Nåttarö och Nåttaröfladen|Fågel|1/2|15/8'])
    // Två poster i registret med åtta ytor var över samma vatten, men inte samma gränser:
    // alla sexton ringarna följer med, så att ingen del av någon av dem saknas på kartan.
    expect(o[0]!.ringar.length).toBe(16)
    expect(o[0]!.genom).toBeUndefined()
  })

  it('en yta som står två gånger i registret med samma gräns ritas en gång', () => {
    const tva = OMRADEN.filter(x => x.namn === 'Garnsviken')
    expect(tva.length).toBe(2)
    const ring = tva[0]!.ringar[0]!
    const lat = Math.max(...ring.map(p => p[0]!)) + 0.002
    const o = skyddsomradenLangsRutt([[lat, Math.min(...ring.map(p => p[1]!))], [lat, Math.max(...ring.map(p => p[1]!))]])
    const g = o.filter(x => x.namn === 'Garnsviken')
    expect(g.length).toBe(1)
    expect(g[0]!.ringar.length).toBe(tva[0]!.ringar.length)
  })

  it('varje ring i registret har samma omloppsriktning utom hål, så att kartans fyllning blir rätt', () => {
    // Kartan fyller med "nonzero": ringar åt samma håll blir en yta, en ring åt andra hållet ett hål.
    const tecken = (r: number[][]) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j]![1]! * r[i]![0]! - r[i]![1]! * r[j]![0]!; return Math.sign(s) }
    const at: Record<string, number> = {}
    for (const x of OMRADEN) for (const r of x.ringar) at[tecken(r)] = (at[tecken(r)] ?? 0) + 1
    // MÄTT 2026-12-28: 406 ringar åt ett håll och en åt det andra (hålet i Hjälstaviken).
    expect(Math.min(...Object.values(at))).toBeLessThanOrEqual(1)
  })

  it('ger inget för en väg långt från alla områden, en tom väg eller en enda punkt', () => {
    expect(skyddsomradenLangsRutt([[57.0, 20.5], [57.1, 20.6]])).toEqual([])
    expect(skyddsomradenLangsRutt(null)).toEqual([])
    expect(skyddsomradenLangsRutt([[58.9, 18.1]])).toEqual([])
  })

  it('säger ifrån när en linje går genom ett område, också när ingen punkt ligger i det', () => {
    const o = OMRADEN.find(x => x.namn === 'Nåttaröfladen')!
    const ring = o.ringar[0]!
    const lat = (Math.min(...ring.map(p => p[0]!)) + Math.max(...ring.map(p => p[0]!))) / 2
    const vast = Math.min(...ring.map(p => p[1]!)) - 0.002, ost = Math.max(...ring.map(p => p[1]!)) + 0.002
    const traff = skyddsomradenLangsRutt([[lat, vast], [lat, ost]])
    expect(traff.find(x => x.namn.includes('Nåttaröfladen'))?.genom).toBe(true)
    expect(skyddsomradeSammanfattning(traff)).toMatch(/^Linjen går genom .*\. Välj en väg utanför\.$/)
  })

  it('ingen färdigräknad rutt går genom ett område, och varje område som visas ligger inom en kilometer', () => {
    let med = 0, flest = 0
    for (const r of RUTTER) {
      const o = skyddsomradenLangsRutt(r.waypoints)
      if (o.length > 0) med++
      if (o.length > flest) flest = o.length
      for (const x of o) {
        if (x.genom) throw new Error(`${r.id} går genom ${x.namn}`)
        expect(new Set(o.map(y => `${y.namn}|${y.skydd}|${y.fran}|${y.till}`)).size).toBe(o.length)
      }
    }
    // MÄTT 2026-12-28: 1 948 av 2 988 rutter har minst ett område, som mest 9.
    expect(med).toBeGreaterThan(1000)
    expect(flest).toBeLessThanOrEqual(12)
    // Oberoende mätning på en rutt: närmaste hörn i varje visat område ligger inom gränsen (plus en kantlängd).
    const vag = rutt('nattaro_to_haringe')
    for (const x of skyddsomradenLangsRutt(vag)) {
      let minst = Infinity
      for (const ring of x.ringar) for (const p of ring) for (let i = 0; i + 1 < vag.length; i++) minst = Math.min(minst, tillStracka(p, vag[i]!, vag[i + 1]!))
      expect(minst).toBeLessThan(SKYDDSOMRADE_NARA_M)
    }
  }, 60_000)

  it('förenklar gränserna för kartan högst tre meter, och bara med punkter ur registret', () => {
    const forenklat = skyddsomradenLangsRutt(rutt('nattaro_to_haringe'))[0]!
    const kalla = OMRADEN.filter(x => (x.namn === 'Nåttarö' || x.namn === 'Nåttaröfladen') && x.fran === '1/2').flatMap(x => x.ringar)
    expect(kalla.length).toBe(16)
    const fore = kalla.reduce((s, r) => s + r.length, 0), efter = forenklat.ringar.reduce((s, r) => s + r.length, 0)
    expect(efter).toBeLessThan(fore)
    kalla.forEach((ring, n) => {
      const enkel = forenklat.ringar[n]!
      const finns = new Set(ring.map(p => `${p[0]},${p[1]}`))
      for (const p of enkel) expect(finns.has(`${p[0]},${p[1]}`)).toBe(true)
      for (const p of ring) {
        let minst = Infinity
        for (let i = 0; i + 1 < enkel.length; i++) minst = Math.min(minst, tillStracka(p, enkel[i]!, enkel[i + 1]!))
        expect(minst).toBeLessThanOrEqual(KARTFORENKLING_M + 0.01)
      }
    })
  })
})

describe('texten om skyddsområden', () => {
  it('skriver datum och tid i klartext', () => {
    expect(dagOchManad('1/4')).toBe('1 april')
    expect(dagOchManad('15/8')).toBe('15 augusti')
    expect(dagOchManad('vår')).toBe('vår')
    expect(tidText({ fran: '1/2', till: '15/8' })).toBe('1 februari till 15 augusti')
    expect(helaAret({ fran: '1/1', till: '31/12' })).toBe(true)
    expect(tidText({ fran: '1/1', till: '31/12' })).toBe('hela året')
    expect(datumText('2026-12-28')).toBe('28 december 2026')
  })

  it('har ett ord för varje skydd som finns i registret, och inget påhittat för "Övrigt"', () => {
    for (const s of new Set(OMRADEN.map(o => o.skydd))) {
      if (s === 'Övrigt') expect(skyddsord(s)).toBe('')
      else expect(skyddsord(s)).not.toBe('')
    }
    expect(omradeText({ skydd: 'Fågel', fran: '1/4', till: '31/7' })).toBe('fågelskydd, tillträdesförbud 1 april till 31 juli')
    expect(omradeText({ skydd: 'Fågel och säl', fran: '1/2', till: '31/8' })).toBe('fågel- och sälskydd, tillträdesförbud 1 februari till 31 augusti')
    expect(omradeText({ skydd: 'Övrigt', fran: '1/1', till: '31/12' })).toBe('tillträdesförbud hela året')
    expect(kartText({ namn: 'Skrubban', skydd: 'Fågel', fran: '1/4', till: '31/7' })).toEqual({ rubrik: 'Skrubban', rad: 'Fågelskydd, tillträdesförbud 1 april till 31 juli' })
  })

  it('vet om förbudet gäller en viss dag, med båda gränsdagarna inräknade', () => {
    const o = { fran: '1/4', till: '31/7' }
    expect(gallerDen(o, 3, 31)).toBe(false)
    expect(gallerDen(o, 4, 1)).toBe(true)
    expect(gallerDen(o, 7, 31)).toBe(true)
    expect(gallerDen(o, 8, 1)).toBe(false)
    expect(gallerDen(o, 12, 28)).toBe(false)
    expect(gallerDen({ fran: '1/1', till: '31/12' }, 12, 28)).toBe(true)
    // Över årsskiftet, och ett format som inte går att läsa: hellre ett förbud för mycket.
    expect(gallerDen({ fran: '1/11', till: '31/3' }, 1, 15)).toBe(true)
    expect(gallerDen({ fran: '1/11', till: '31/3' }, 6, 15)).toBe(false)
    expect(gallerDen({ fran: 'vår', till: 'höst' }, 6, 15)).toBe(true)
    // Varje tid i registret går att läsa.
    for (const x of OMRADEN) expect(`${x.fran} ${x.till}`).toMatch(/^\d{1,2}\/\d{1,2} \d{1,2}\/\d{1,2}$/)
  })

  it('räknar dagen i svensk tid', () => {
    expect(idagISverige(new Date('2026-07-31T22:30:00Z'))).toEqual({ manad: 8, dag: 1 })
    expect(idagISverige(new Date('2026-12-28T10:00:00Z'))).toEqual({ manad: 12, dag: 28 })
  })

  it('skriver rubrik och sammanfattning', () => {
    expect(skyddsomradeRubrik(1)).toBe('1 skyddsområde längs rutten')
    expect(skyddsomradeRubrik(4)).toBe('4 skyddsområden längs rutten')
    expect(skyddsomradeSammanfattning([{ namn: 'A' }, { namn: 'B' }])).toBe('A, B. Rutten går utanför.')
    expect(skyddsomradeSammanfattning([{ namn: 'A' }, { namn: 'A' }, { namn: 'B' }, { namn: 'C' }, { namn: 'D' }, { namn: 'E' }]))
      .toBe('A, B, C och 2 till. Rutten går utanför.')
    expect(skyddsomradeSammanfattning([{ namn: 'A' }, { namn: 'B', genom: true }])).toBe('Linjen går genom B. Välj en väg utanför.')
  })
})
