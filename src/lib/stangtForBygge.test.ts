/**
 * Stängningen av broar som scripts/bygg-hojdvarianter.ts använder
 * (stangtForBygge.ts och kroken i landMask.ts).
 *
 * Den här filen fyller listan INNAN rastret laddas, precis som skriptets
 * arbetare gör. Vitest kör varje testfil i eget modulminne, så listan är tom
 * i alla andra tester (det hålls i hojdvarianter.test.ts).
 *
 * Två vägar räknas om och ska vara exakt de som står i hojdvarianter.json.
 * Ändras vägsökningens kod så att de blir andra faller testet, och då ska
 * skriptet köras om: fingeravtrycket i filen ser inte kodändringar.
 */
import { describe, it, expect } from 'vitest'
import data from './data/hojdvarianter.json'
import fardiga from './data/precomputed-routes.json'
import { stangBroar, sokVag } from '../../scripts/bygg-hojdvarianter'
import { STANGT } from './stangtForBygge'

type Vag = Array<[number, number]>
type Rutt = { id: string; from: { lat: number; lng: number }; to: { lat: number; lng: number }; waypoints?: number[][] }
const STEG = (data as unknown as { rutter: Record<string, Array<{ over: number; vag: number[][] | null }>> }).rutter
const RUTTER = (fardiga as unknown as { routes: Rutt[] }).routes
const rutt = (id: string): Rutt => RUTTER.find(r => r.id === id)!

describe('broar stängda för skriptet', () => {
  it('med broarna upp till 7,4 m stängda räknas samma vägar som står i filen', async () => {
    expect(STANGT.punkter).toEqual([])
    stangBroar(7.4)
    expect(STANGT.punkter.length).toBeGreaterThan(200)
    const { findSeaPathWithQuality } = await import('./seaPathfinder')
    const { broarLangsRutt } = await import('./broar')
    const under = (v: Vag): string[] => broarLangsRutt(v).map(t => t.bro?.namn ?? 'okänd')

    // Den vanliga vägen går under Lidingöbroarna. Med dem stängda går den runt ön.
    const bos = rutt('frihamnen_to_boson')
    expect(under(bos.waypoints as Vag)).toContain('Lidingöbroarna')
    const runt = sokVag(findSeaPathWithQuality, [bos.from.lat, bos.from.lng], [bos.to.lat, bos.to.lng])!
    expect(under(runt)).not.toContain('Lidingöbroarna')
    expect(runt).toEqual(STEG[bos.id]!.find(s => s.over === 4.3)!.vag)

    // Två hamnar 840 m isär på var sin sida om Singöbron: vägen runt Singö
    // ryms inte i sökningens vanliga ruta. MÄTT 2026-12-30: utan den större
    // rutan sparades "ingen väg" här, fast vägen är 33,5 km.
    const gr = rutt('grisslehamn_to_grisslehamn-vastra')
    expect(findSeaPathWithQuality(gr.from.lat, gr.from.lng, gr.to.lat, gr.to.lng, { utanFardiga: true }).path).toBeNull()
    const langt = sokVag(findSeaPathWithQuality, [gr.from.lat, gr.from.lng], [gr.to.lat, gr.to.lng])!
    expect(under(langt)).toEqual([])
    expect(langt).toEqual(STEG[gr.id]!.find(s => s.over === 7.4)!.vag)
  }, 120_000)
})
