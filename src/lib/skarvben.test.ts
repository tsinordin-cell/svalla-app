/**
 * De färdigräknade benen från hamnarna till portarna i en skarv
 * (data/strackor/skarvben.json) hålls mot kartorna, portarna och hamnarna
 * som finns nu (2026-12-31).
 */
import { describe, expect, it } from 'vitest'
import bendata from './data/strackor/skarvben.json'
import skarvdata from './data/strackor/skarvar.json'
import { LANDSORT_VASTERVIK, STOCKHOLMS_KUST, medStrackor, tacker } from './kuststrackor'
import { DEPARTURES, waterOf } from './planner-client'
import { fardigtBen, skarvbenLage, uppskattaBen } from './skarvben'
import { meter, overgangFor, vagMeter, type Punkt } from './skarv'
import { findSeaPathWithQuality, sokSkarvben } from './seaPathfinder'

type Ben = { skarv: string; sida: 'a' | 'b'; hamn: string; lage: Punkt; port: Punkt; m: number; vag: Punkt[] }
const BEN = (bendata as unknown as { ben: Ben[] }).ben
const META = (bendata as unknown as { _meta: { kartor: Record<string, string>; utanBen: string[] } })._meta
const BADA = [STOCKHOLMS_KUST, LANDSORT_VASTERVIK]
const post = skarvdata.skarvar[0]!
const PORTAR: Punkt[] = post.portar.map(p => [p.lat, p.lng])

describe('skarvben.json', () => {
  it('är räknad på kartorna som finns nu', () => {
    // Faller testet: kör scripts/bygg-skarvben.ts igen (se filens huvud).
    for (const s of BADA) expect(META.kartor[s.id], s.id).toBe(s.karta.tillstandsavtryck())
  })

  it('har ett ben från varje saltvattenshamn i Stockholms sträcka utanför överlappet till varje port', () => {
    const hamnar = DEPARTURES.filter(d => waterOf(d) === 'saltsjon' && tacker(STOCKHOLMS_KUST, d.lat, d.lng) && !tacker(LANDSORT_VASTERVIK, d.lat, d.lng))
    expect(hamnar.length).toBeGreaterThan(60)
    const finns = new Set(BEN.filter(b => b.sida === 'a').map(b => `${b.hamn}|${b.port}`))
    const utan = new Set(META.utanBen)
    for (const d of hamnar) for (const p of PORTAR) {
      expect(finns.has(`${d.id}|${p}`) || utan.has(`${post.id}|a|${d.id}|${p}`), `${d.id} till ${p}`).toBe(true)
    }
    expect(BEN.length).toBe(hamnar.length * PORTAR.length - utan.size)
    expect(skarvbenLage()).toEqual([{ skarv: post.id, sida: 'a', ben: BEN.length, hamnar: hamnar.length }])
  })

  it('varje ben går från hamnens läge till porten, i vatten hela vägen, med rätt längd', () => {
    const lagen = new Map(DEPARTURES.map(d => [d.id, [d.lat, d.lng] as Punkt]))
    for (const b of BEN) {
      const s = b.sida === 'a' ? STOCKHOLMS_KUST : LANDSORT_VASTERVIK
      expect(b.lage, b.hamn).toEqual(lagen.get(b.hamn))
      expect(PORTAR.some(p => p[0] === b.port[0] && p[1] === b.port[1]), `${b.hamn}: porten finns`).toBe(true)
      expect(b.vag[b.vag.length - 1], b.hamn).toEqual(b.port)
      // Benet börjar vid hamnen: i hamnens läge, eller i vattnet intill när läget ligger på land i rastret.
      expect(meter(b.vag[0]!, b.lage), `${b.hamn}: början`).toBeLessThan(400)
      expect(b.m).toBe(Math.round(vagMeter(b.vag)))
      expect(s.karta.vagIRastervatten(b.vag).ok, `${b.hamn} till ${b.port}: rastervatten`).toBe(true)
      expect(s.karta.validatePathLand(b.vag).ok, `${b.hamn} till ${b.port}: landkontroll`).toBe(true)
      expect(b.vag.filter(p => s.karta.iTilltradesforbud(p[0], p[1])), `${b.hamn} till ${b.port}: skyddsområde`).toEqual([])
    }
  })

  it('ett ben är samma väg som sökningen ger nu', () => {
    // Fem ben spridda över filen. Alla 876 räknas om av skriptet, inte här: det tar åtta minuter.
    medStrackor(BADA, () => {
      for (const i of [0, 211, 437, 650, 875]) {
        const b = BEN[i]!
        expect(sokSkarvben(STOCKHOLMS_KUST, b.lage, b.port), `${b.hamn} till ${b.port}`).toEqual(b.vag)
      }
    })
  }, 120_000)
})

describe('uppslagningen', () => {
  const SANDHAMN: Punkt = [59.29012, 18.91222]
  const o = (): NonNullable<ReturnType<typeof overgangFor>> => overgangFor(SANDHAMN[0], SANDHAMN[1], 57.757, 16.648)!

  it('ger benet åt båda håll, också för en punkt inom 80 m från hamnen', () => {
    medStrackor(BADA, () => {
      const fram = fardigtBen(o(), STOCKHOLMS_KUST, SANDHAMN, PORTAR[6]!)!
      expect(fram[fram.length - 1]).toEqual(PORTAR[6])
      const bak = fardigtBen(o(), STOCKHOLMS_KUST, PORTAR[6]!, SANDHAMN)!
      expect(bak.slice().reverse()).toEqual(fram)
      expect(fardigtBen(o(), STOCKHOLMS_KUST, [SANDHAMN[0] + 0.0005, SANDHAMN[1]], PORTAR[6]!)).toEqual(fram)
    })
  })

  it('ger inget för en punkt som inte är en hamn, en punkt som inte är en port, eller fel sträcka', () => {
    medStrackor(BADA, () => {
      expect(fardigtBen(o(), STOCKHOLMS_KUST, [59.2, 18.7], PORTAR[6]!)).toBeNull()
      expect(fardigtBen(o(), STOCKHOLMS_KUST, SANDHAMN, [PORTAR[6]![0] + 0.00001, PORTAR[6]![1]])).toBeNull()
      expect(fardigtBen(o(), LANDSORT_VASTERVIK, SANDHAMN, PORTAR[6]!)).toBeNull()
    })
  })

  it('uppskattar en punkts ben med närmaste hamns, och svarar null långt från varje hamn', () => {
    medStrackor(BADA, () => {
      const hamnens = BEN.find(b => b.hamn === 'sandhamn' && b.port[0] === PORTAR[6]![0] && b.port[1] === PORTAR[6]![1])!.m
      expect(uppskattaBen(o(), 'a', SANDHAMN, PORTAR[6]!)).toBe(hamnens)
      const nara: Punkt = [59.28, 18.93]
      const u = uppskattaBen(o(), 'a', nara, PORTAR[6]!)!
      expect(u).toBeGreaterThan(hamnens - 3000)
      expect(u).toBeLessThan(hamnens + 3000)
      expect(uppskattaBen(o(), 'a', [60.45, 19.5], PORTAR[6]!)).toBeNull()
      expect(uppskattaBen(o(), 'b', [57.757, 16.648], PORTAR[6]!)).toBeNull()
    })
  })

  it('en rutt från en hamn över skarven är samma väg med de färdiga benen som utan dem', () => {
    // MÄTT 2026-12-31 på sju rutter: identiska punkt för punkt, på 2 till 9 s mot 12 till 75 s.
    medStrackor(BADA, () => {
      const med = findSeaPathWithQuality(59.12937, 18.40514, 58.6, 16.85, { skarvSlutMs: Infinity })
      const utan = findSeaPathWithQuality(59.12937, 18.40514, 58.6, 16.85, { utanFardiga: true, skarvSlutMs: Infinity })
      expect(med.quality).toBe('grid')
      expect(med.path).toEqual(utan.path)
    })
  }, 240_000)
})
