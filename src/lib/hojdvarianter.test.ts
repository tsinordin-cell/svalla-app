/**
 * Båtens höjd och ruttens andra vägar (batHojd.ts, hojdvarianter.ts,
 * src/lib/data/hojdvarianter.json).
 *
 * Löftet som prövas här: för varje färdigräknad rutt och varje båthöjd som går
 * att välja visar planeraren antingen en väg som båten går under med
 * marginalen kvar, eller säger rakt ut att den inte gör det.
 */
import { describe, it, expect } from 'vitest'
import data from './data/hojdvarianter.json'
import fardiga from './data/precomputed-routes.json'
import { hojdunderlag, nivaer } from '../../scripts/bygg-hojdvarianter'
import { FORVALD_HOJD_M, HOJDSTEG, HOJDMARGINAL_M, forLagaBroar, gaarUnder, giltigHojd, kravdHojdM, valjHojdsteg, valjVag } from './batHojd'
import { BROAR, arFastBro, broarLangsRutt } from './broar'
import { hojdstegFor } from './hojdvarianter'
import { passagerLangsRutt, tillKlient } from './farbaraPassager'
import { validatePathLand, vagIRastervatten } from './landMask'
import { hojdBesked, type PassageRad } from './passageText'
import { tolkaHojd } from './egenHojd'
import type { BoatProfile } from './routeTime'

type Vag = Array<[number, number]>
type Steg = { over: number; vag: number[][] | null }
const STEG = (data as unknown as { rutter: Record<string, Steg[]> }).rutter
const RUTTER = (fardiga as unknown as { routes: Array<{ id: string; validated: boolean; waypoints?: number[][] }> }).routes
  .filter(r => r.validated && r.waypoints && r.waypoints.length >= 2)
const vag = (w: number[][]): Vag => w.map(q => [q[0]!, q[1]!] as [number, number])
const lagstaFasta = (v: Vag): number => Math.min(Infinity, ...broarLangsRutt(v).filter(t => t.bro && arFastBro(t.bro)).map(t => t.bro!.segelfriHojdM!))
const PROFILER = Object.keys(FORVALD_HOJD_M) as BoatProfile[]

describe('båtens höjd mot en bro', () => {
  it('räknar i hela decimeter, med marginalen kvar', () => {
    expect(HOJDMARGINAL_M).toBe(0.5)
    expect(kravdHojdM(0.8)).toBe(1.3)
    expect(gaarUnder(1.3, 0.8)).toBe(true)    // kajak under Drottningholmsbron
    expect(gaarUnder(1.3, 0.9)).toBe(false)
    expect(gaarUnder(3.5, 3)).toBe(true)      // motorbåt under bron vid Skarpö
    expect(gaarUnder(3.5, 3.5)).toBe(false)
    expect(gaarUnder(15.2, 14)).toBe(true)    // segelbåt under järnvägsbron vid Stäket
    expect(gaarUnder(15.2, 15)).toBe(false)
    expect(gaarUnder(4.3, 14)).toBe(false)    // och inte under Lidingöbroarna
    // En brohöjd med två decimaler avrundas nedåt, aldrig uppåt.
    expect(gaarUnder(4.25, 3.8)).toBe(false)
    expect(gaarUnder(4.25, 3.7)).toBe(true)
  })

  it('förvalen går att välja, och en sparad höjd hålls inom gränserna', () => {
    for (const p of PROFILER) {
      expect(giltigHojd(p, FORVALD_HOJD_M[p]), p).toBe(FORVALD_HOJD_M[p])
      expect(giltigHojd(p, 999), p).toBe(HOJDSTEG[p].max)
      expect(giltigHojd(p, -1), p).toBe(HOJDSTEG[p].min)
      expect(giltigHojd(p, 'hög'), p).toBeNull()
    }
    expect(tolkaHojd(null)).toEqual(FORVALD_HOJD_M)
    expect(tolkaHojd('{"segel":16.2,"motor":"x"}')).toEqual({ ...FORVALD_HOJD_M, segel: 16 })
    expect(tolkaHojd('trasigt')).toEqual(FORVALD_HOJD_M)
  })

  it('en bro som öppnas är aldrig för låg, och en okänd höjd räknas inte som för låg', () => {
    const rad = (namn: string, h: number | null, oppnas = false): PassageRad =>
      ({ namn, maxDjupM: null, segelfriHojdM: h, bro: true, ...(oppnas ? { oppningsbarBro: { namn, oppettider: 'x', kontakt: 'y' } } : {}) })
    const rader = [rad('låg', 4.3), rad('öppnas', 2.7, true), rad('hög', 24.4), rad('okänd', null)]
    expect(forLagaBroar(rader, 14).map(r => r.namn)).toEqual(['låg'])
    expect(forLagaBroar(rader, 3).map(r => r.namn)).toEqual([])
  })

  it('väljer det sista steget vars bro båten inte går under', () => {
    const steg = [{ over: 3.5 }, { over: 4.3 }, { over: 15.2 }]
    expect(valjHojdsteg(steg, 0.8)).toBe(-1)
    expect(valjHojdsteg(steg, 3)).toBe(-1)
    expect(valjHojdsteg(steg, 3.5)).toBe(0)
    expect(valjHojdsteg(steg, 14)).toBe(1)
    expect(valjHojdsteg(steg, 15)).toBe(2)
    expect(valjHojdsteg([], 14)).toBe(-1)
  })
})

describe('ruttens andra vägar', () => {
  it('filen är räknad på dagens rutter, broar och underlag', () => {
    // Skiljer det har rutterna, broregistret, brokartan eller ruttunderlaget
    // ändrats sedan varianterna räknades. Kör scripts/bygg-hojdvarianter.ts.
    const meta = (data as unknown as { _meta: { underlag: Record<string, string>; nivaer: number[] } })._meta
    expect(meta.underlag).toEqual(hojdunderlag())
    expect(meta.nivaer).toEqual(nivaer())
  })

  it('nivåerna är de fasta broarnas och luftledningarnas höjder, och en bro som öppnas stänger aldrig en rutt', () => {
    const broarna = [1.3, 1.6, 3.5, 4.3, 7.4, 7.5, 11.2, 15.2, 17.5, 18.8, 22, 24.4, 25.2, 25.6]
    // Ledningarnas höjder under 28,5 m (ledningar.json). 22 m har både Farstabron och ledningen vid Sjöhagen.
    const ledningarna = [2, 6, 7, 8, 11, 12, 12.7, 15, 16, 20, 22, 23.5, 24, 25, 26.5]
    expect(nivaer()).toEqual([...new Set([...broarna, ...ledningarna])].sort((a, b) => a - b))
    for (const namn of ['Nockebybron', 'Erikssundsbron', 'Tappströmsbron', 'Danviksbron', 'Svängbron på Enköpingsvägen över Stäketsundet']) {
      expect(arFastBro(BROAR.find(b => b.namn === namn)!), namn).toBe(false)
    }
    expect(BROAR.filter(arFastBro).length).toBe(15)
  })

  it('varje rutt har ett steg för varje bro som stänger dess väg, i stigande ordning', () => {
    // Samma gång som skriptet: nivå för nivå, och en väg som går under en
    // stängd bro ska ha ett steg just där.
    let medSteg = 0
    for (const r of RUTTER) {
      const steg = STEG[r.id] ?? []
      if (steg.length) medSteg++
      for (let i = 1; i < steg.length; i++) expect(steg[i]!.over, r.id).toBeGreaterThan(steg[i - 1]!.over)
      let nu: Vag | null = vag(r.waypoints!)
      for (const niva of nivaer()) {
        const s = steg.find(x => x.over === niva)
        if (nu === null) { expect(s, `${r.id} nivå ${niva}: steg efter att vägen tog slut`).toBeUndefined(); continue }
        const stangd = lagstaFasta(nu) <= niva
        expect(s !== undefined, `${r.id} nivå ${niva}`).toBe(stangd)
        if (s) nu = s.vag ? vag(s.vag) : null
      }
    }
    // MÄTT 2026-12-30: 718 rutter med 789 steg, varav 197 utan väg.
    expect(medSteg).toBeGreaterThan(650)
    expect(Object.keys(STEG).every(id => RUTTER.some(r => r.id === id))).toBe(true)
  })

  it('en variant går från samma brygga till samma brygga, i vatten, och aldrig under en stängd eller oläst bro', () => {
    let provade = 0
    for (const r of RUTTER) {
      const w = r.waypoints!
      for (const s of STEG[r.id] ?? []) {
        if (!s.vag) continue
        provade++
        const v = vag(s.vag)
        expect(v[0], r.id).toEqual([w[0]![0], w[0]![1]])
        expect(v[v.length - 1], r.id).toEqual([w[w.length - 1]![0], w[w.length - 1]![1]])
        const k = validatePathLand(v)
        expect(k.ok && k.coverage === 'full', `${r.id} över ${s.over}`).toBe(true)
        // Samma hårda kontroll som de vanliga rutterna hålls mot (precomputedRoutes.test.ts).
        expect(vagIRastervatten(v).ok, `${r.id} över ${s.over}`).toBe(true)
        const broar = broarLangsRutt(v)
        expect(broar.filter(t => t.bro === null).length, `${r.id}: bro som saknas i registret`).toBe(0)
        expect(lagstaFasta(v), `${r.id} över ${s.over}`).toBeGreaterThan(s.over)
      }
    }
    expect(provade).toBeGreaterThan(500)
  })

  it('LÖFTET: för varje rutt, varje valbar höjd och båda håll visas en väg båten går under, eller en varning', () => {
    // Urvalet av väg är ruttsidans eget (valjVag). Kontrollen är däremot
    // räknad här, på broarna längs den visade vägen och i hela decimeter,
    // utan gaarUnder och utan raderna. MÄTT 2026-12-30: 416 568 prov.
    const hojder = new Set<number>()
    for (const p of PROFILER) for (let dm = Math.round(HOJDSTEG[p].min * 10); dm <= Math.round(HOJDSTEG[p].max * 10); dm += Math.round(HOJDSTEG[p].steg * 10)) hojder.add(dm / 10)
    expect(hojder.size).toBe(68)
    const fastaPa = (v: Vag): number[] => broarLangsRutt(v).filter(t => t.bro && arFastBro(t.bro)).map(t => Math.floor(t.bro!.segelfriHojdM! * 10 + 1e-6))
    let prov = 0, omlagda = 0, varnade = 0
    for (const r of RUTTER) {
      const fram = vag(r.waypoints!)
      for (const bas of [fram, [...fram].reverse()]) {
        const steg = hojdstegFor(bas)
        expect(steg.map(s => s.over), r.id).toEqual((STEG[r.id] ?? []).map(s => s.over))
        const basRader = passagerLangsRutt(bas).map(tillKlient)
        const basBroar = fastaPa(bas)
        const stegBroar = steg.map(s => (s.path ? fastaPa(s.path) : []))
        for (const h of hojder) {
          prov++
          const krav = Math.round(h * 10) + 5
          const { visas, ingenVag } = valjVag(steg, h)
          const broar = visas ? stegBroar[steg.indexOf(visas)]! : basBroar
          const forLag = broar.some(b => b < krav)
          const rader = visas ? visas.passager : basRader
          const forLaga = forLagaBroar(rader, h)
          const besked = hojdBesked({
            batHojdM: h, marginalM: HOJDMARGINAL_M, forLaga, ingenVag,
            undvikna: visas ? forLagaBroar(basRader, h) : [], kmLangre: visas ? 1 : null,
          })
          if (visas) {
            // En väg som är lagd om går under allt, och säger varför den är lagd om.
            expect(forLag, `${r.id} höjd ${h}: varianten går under en för låg bro`).toBe(false)
            expect(besked?.ton, `${r.id} höjd ${h}`).toBe('info')
            omlagda++
          } else if (forLag) {
            expect(besked?.ton, `${r.id} höjd ${h}: för låg bro utan varning`).toBe('danger')
            varnade++
          } else {
            expect(besked, `${r.id} höjd ${h}: besked utan för låg bro`).toBeNull()
            expect(ingenVag, `${r.id} höjd ${h}`).toBe(false)
          }
        }
      }
    }
    expect(prov).toBe(RUTTER.length * 2 * 68)
    expect(omlagda).toBeGreaterThan(20_000)
    expect(varnade).toBeGreaterThan(5_000)
  })

  it('stegen följer vägens håll, och en väg som inte är ruttens egen får inga', () => {
    const r = RUTTER.find(x => x.id === 'frihamnen_to_boson')!
    const fram = vag(r.waypoints!), bak = [...fram].reverse()
    const a = hojdstegFor(fram), b = hojdstegFor(bak)
    expect(a.length).toBeGreaterThan(0)
    expect(b.map(s => s.over)).toEqual(a.map(s => s.over))
    expect(b[0]!.path).toEqual([...a[0]!.path!].reverse())
    expect(b[0]!.path![0]).toEqual(bak[0])
    expect(hojdstegFor([...fram.slice(0, -1), [fram[fram.length - 1]![0] + 0.001, fram[fram.length - 1]![1]]])).toEqual([])
    expect(hojdstegFor(fram.filter((_, i) => i !== 1))).toEqual([])
    // Samma ändar och lika många punkter, men en punkt på vägen flyttad: inte ruttens egen väg.
    expect(hojdstegFor(fram.map((q, i) => (i === 2 ? [q[0] + 0.0001, q[1]] as [number, number] : q)))).toEqual([])
    expect(hojdstegFor(null)).toEqual([])
  })

  it('Frihamnen till Bosön: segelbåten går runt Lidingö, motorbåten och kajaken under broarna', () => {
    const r = RUTTER.find(x => x.id === 'frihamnen_to_boson')!
    const steg = hojdstegFor(vag(r.waypoints!))
    expect(valjHojdsteg(steg, FORVALD_HOJD_M.kajak)).toBe(-1)
    expect(valjHojdsteg(steg, FORVALD_HOJD_M.motor)).toBe(-1)
    expect(valjVag(steg, FORVALD_HOJD_M.motor)).toEqual({ visas: null, ingenVag: false })
    const segel = valjVag(steg, FORVALD_HOJD_M.segel).visas!
    expect(segel.over).toBe(4.3)
    expect(segel.passager.some(p => p.namn === 'Lidingöbroarna')).toBe(false)
  })
})

describe('beskedet om höjden', () => {
  const rad = (namn: string, h: number): PassageRad => ({ namn, maxDjupM: null, segelfriHojdM: h, bro: true })
  it('säger vilken bro båten inte går under, och om vi har letat efter en annan väg', () => {
    const b = hojdBesked({ batHojdM: 15, marginalM: 0.5, forLaga: [rad('Järnvägsbron över Stäketsundet', 15.2)], undvikna: [], ingenVag: true, kmLangre: null })!
    expect(b.ton).toBe('danger')
    expect(b.rubrik).toBe('Båten går inte under Järnvägsbron över Stäketsundet (15,2 m)')
    expect(b.text).toBe('Vi räknar med en båt som är 15 m hög och 0,5 m till godo under fasta broar och luftledningar. Vi hittar ingen annan väg dit.')
    const c = hojdBesked({ batHojdM: 14, marginalM: 0.5, forLaga: [rad('A', 4.3), rad('B', 1.3)], undvikna: [], ingenVag: false, kmLangre: null })!
    expect(c.rubrik).toBe('Båten går inte under A (4,3 m) och B (1,3 m)')
    expect(c.text).toContain('Vi har ingen annan väg uträknad för den här sträckan.')
  })
  it('säger varför en annan väg visas, och hur mycket längre den är', () => {
    const b = hojdBesked({ batHojdM: 14, marginalM: 0.5, forLaga: [], undvikna: [rad('Lidingöbroarna', 4.3)], ingenVag: false, kmLangre: 8.6 })!
    expect(b.ton).toBe('info')
    expect(b.rubrik).toBe('Lagd för en båt som är 14 m hög')
    expect(b.text).toBe('Den vanliga vägen går under Lidingöbroarna (4,3 m), och där kommer båten inte under med 0,5 m till godo. Den här vägen är 9 km längre.')
    const med = (km: number) => hojdBesked({ batHojdM: 14, marginalM: 0.5, forLaga: [], undvikna: [rad('A', 4.3)], ingenVag: false, kmLangre: km })!.text
    expect(med(0)).toContain('ungefär lika lång')
    // Den vanliga vägen är den sökningen föredrar, inte alltid den kortaste.
    expect(med(-3)).toContain('Den här vägen är 3 km kortare.')
  })
  it('säger rakt ut när vägen inte gick att räkna om för höjden', () => {
    const utan = hojdBesked({ batHojdM: 3, marginalM: 0.5, forLaga: [], undvikna: [], ingenVag: false, kmLangre: null, ejRaknad: 'fel' })!
    expect(utan.ton).toBe('danger')
    expect(utan.rubrik).toBe('Vägen är inte räknad för båtens höjd')
    expect(utan.text).toBe('Det gick inte att räkna om vägen för en båt som är 3 m hög. Ladda om sidan och försök igen.')
    const med = hojdBesked({ batHojdM: 14, marginalM: 0.5, forLaga: [rad('Lidingöbroarna', 4.3)], undvikna: [], ingenVag: false, kmLangre: null, ejRaknad: 'fel' })!
    expect(med.rubrik).toBe('Båten går inte under Lidingöbroarna (4,3 m)')
    expect(med.text).toContain('Det gick inte att räkna om vägen')
    const b = (ejRaknad: 'forManga' | 'tid') => hojdBesked({ batHojdM: 14, marginalM: 0.5, forLaga: [], undvikna: [], ingenVag: false, kmLangre: null, ejRaknad })!.text
    expect(b('forManga')).toBe('Vi fick för många frågor på kort tid och räknade inte om vägen för en båt som är 14 m hög. Vänta en minut och ladda om sidan.')
    expect(b('tid')).toBe('Vi hann inte räkna om vägen för en båt som är 14 m hög. Ladda om sidan och försök igen.')
    expect(hojdBesked({ batHojdM: 14, marginalM: 0.5, forLaga: [], undvikna: [], ingenVag: false, kmLangre: null, ejRaknad: 'tid', medStopp: true })!.text)
      .toBe('Vi hann inte räkna om vägen för en båt som är 14 m hög. Ladda om sidan och försök igen, eller ta bort ett stopp.')
  })
  it('påstår inte att vägen är lagd för båten när den går under en bro som saknas i registret', () => {
    const b = hojdBesked({ batHojdM: 14, marginalM: 0.5, forLaga: [], undvikna: [rad('Lidingöbroarna', 4.3)], ingenVag: false, kmLangre: 4, okandaBroar: 1 })!
    expect(b.ton).toBe('danger')
    expect(b.rubrik).toBe('Lagd runt Lidingöbroarna (4,3 m)')
    expect(b.text).toBe('Där kommer en båt som är 14 m hög inte under med 0,5 m till godo. Den här vägen är 4 km längre. Vägen går ändå under en bro eller luftledning där vi inte känner höjden.')
    expect(hojdBesked({ batHojdM: 14, marginalM: 0.5, forLaga: [], undvikna: [rad('A', 4.3)], ingenVag: false, kmLangre: 4, okandaBroar: 2 })!.text).toContain('under 2 broar eller luftledningar där vi inte känner höjden')
    expect(hojdBesked({ batHojdM: 14, marginalM: 0.5, forLaga: [], undvikna: [rad('A', 4.3)], ingenVag: false, kmLangre: 4, okandaBroar: 0 })!.rubrik).toBe('Lagd för en båt som är 14 m hög')
  })
  it('säger att det är stoppen som inte går att nå, när vägen har stopp', () => {
    const med = (medStopp: boolean) => hojdBesked({ batHojdM: 22, marginalM: 0.5, forLaga: [rad('Farstabron', 22)], undvikna: [], ingenVag: true, kmLangre: null, medStopp })!.text
    expect(med(true)).toContain('Vi hittar ingen annan väg genom dina stopp.')
    expect(med(false)).toContain('Vi hittar ingen annan väg dit.')
  })
  it('nämner bron vid namn, inte passagen som bär den', () => {
    // Raden för Singöbron heter "Sundet under Singöbron". MÄTT 2026-12-30: 148 rutter med förvald segelbåt.
    const rader = RUTTER.map(x => passagerLangsRutt(vag(x.waypoints!)).map(tillKlient))
      .find(x => { const f = forLagaBroar(x, 14); return f.length === 1 && f[0]!.namn === 'Sundet under Singöbron' })!
    const singo = forLagaBroar(rader, 14)
    expect(singo.map(p => [p.namn, p.broNamn])).toEqual([['Sundet under Singöbron', 'Singöbron']])
    expect(hojdBesked({ batHojdM: 14, marginalM: 0.5, forLaga: [], undvikna: singo, ingenVag: false, kmLangre: 2 })!.text).toContain('går under Singöbron (7,4 m)')
  })
  it('säger ingenting när höjden inte spelar någon roll', () => {
    expect(hojdBesked({ batHojdM: 3, marginalM: 0.5, forLaga: [], undvikna: [], ingenVag: false, kmLangre: null })).toBeNull()
  })
})
