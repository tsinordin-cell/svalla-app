/**
 * seaPathfinder.test.ts — regression-tester för routing safety layer.
 *
 * Skapad 2026-05-23, återskapad 2026-05-23 efter partial revert.
 * Skyddar invarianter som infördes som del av safety-layer:
 * 1. findSeaPathWithQuality returnerar ALDRIG en straight-fallback tyst.
 * 2. När path returneras får den ALDRIG korsa land (validatePathLand passes).
 * 3. Endpoint-check: inland-punkter (>5 km från saltvatten) → unavailable.
 * 4. qualityToConfidence mappar korrekt 0–5.
 */

import { describe, it, expect } from 'vitest'
import {
  findSeaPath,
  findSeaPathWithQuality,
  qualityToConfidence,
  calculatePathDistance,
  type RouteQuality,
} from './seaPathfinder'
import { validatePathLand, vagIRastervatten, vidAvskiltVatten, inMaskCoverage, ruttensAndpunkt } from './landMask'
import { passagerLangsRutt } from './farbaraPassager'
import { DEPARTURES, requiresLock, haversineKm } from './planner-client'

// ── qualityToConfidence ─────────────────────────────────────────────────────

describe('qualityToConfidence', () => {
  it('mappar precomputed → 5', () => {
    expect(qualityToConfidence('precomputed')).toBe(5)
  })
  it('mappar grid → 4', () => {
    expect(qualityToConfidence('grid')).toBe(4)
  })
  it('mappar waypoint → 3', () => {
    expect(qualityToConfidence('waypoint')).toBe(3)
  })
  it('mappar unavailable → 0', () => {
    expect(qualityToConfidence('unavailable')).toBe(0)
  })
})

// ── findSeaPathWithQuality — safety invariants ──────────────────────────────

describe('findSeaPathWithQuality: safety invariants', () => {
  it('returnerar aldrig quality: "straight" (borttagen 2026-05-23)', () => {
    const result = findSeaPathWithQuality(59.32, 18.10, 59.30, 18.55)
    const validQualities: RouteQuality[] = ['precomputed', 'grid', 'waypoint', 'unavailable']
    expect(validQualities).toContain(result.quality)
    expect(result.quality as string).not.toBe('straight')
  })

  it('Stadshuskajen → Tullinge (inland-sjö) returnerar unavailable', () => {
    // Stadshuskajen ~ 59.327, 18.054 (saltvatten)
    // Tullinge Båtsällskap ~ 59.181, 17.892 (Tullingesjön, insjö, ~15 km från saltvatten)
    const result = findSeaPathWithQuality(59.327, 18.054, 59.181, 17.892)
    expect(result.quality).toBe('unavailable')
    expect(result.path).toBeNull()
  }, 30_000)

  it('returnerad path korsar aldrig land om path !== null', () => {
    const result = findSeaPathWithQuality(59.33, 18.07, 59.29, 18.92)
    if (result.path) {
      const validation = validatePathLand(result.path)
      expect(validation.ok).toBe(true)
      expect(result.path.length).toBeGreaterThanOrEqual(2)
    }
  }, 120_000)
})

// ── Landkontrollen sitter i biblioteket (2026-12-24, kort de47716f) ─────────
//
// Uppmätt före rättningen: från Strömkajen gav nio av målen nedan quality
// 'waypoint' och en fyrpunktslinje rakt över land (hamnskarvningen lämnade
// ut sin väg okontrollerad). De två API:erna fångade det i efterhand, men
// biblioteket självt gjorde det inte. Nu ska ingen väg lämna
// findSeaPathWithQuality utan att ha klarat validatePathLand.

describe('findSeaPathWithQuality: ingen väg över land lämnar biblioteket', () => {
  const STROMKAJEN: [number, number] = [59.3289, 18.0761]
  const INLAND: Array<[string, number, number]> = [
    ['Flaten', 59.253, 18.160],
    ['Tullingesjön', 59.205, 17.8835],
    ['Magelungen', 59.230, 18.085],
    ['Drevviken', 59.215, 18.150],
    ['Ältasjön', 59.262, 18.175],
    ['Albysjön', 59.24, 17.84],
    ['Orlången', 59.195, 18.03],
    ['Ekerö', 59.290, 17.810],
    ['Sigtuna', 59.615, 17.718],
    ['Uppsala', 59.858, 17.645],
  ]

  it.each(INLAND)('Strömkajen → %s: ingen väg, och aldrig en som korsar land', (_namn, lat, lng) => {
    const r = findSeaPathWithQuality(...STROMKAJEN, lat, lng)
    if (r.path !== null) expect(validatePathLand(r.path).ok).toBe(true)
    expect(r.quality).toBe('unavailable')
    expect(r.path).toBeNull()
  }, 60_000)

  it('och åt andra hållet: Flaten → Strömkajen', () => {
    const r = findSeaPathWithQuality(59.253, 18.160, ...STROMKAJEN)
    expect(r.quality).toBe('unavailable')
    expect(r.path).toBeNull()
  }, 60_000)

  it('en riktig sjöväg finns kvar: Strömkajen → Vaxholm klarar landkontrollen', () => {
    const r = findSeaPathWithQuality(...STROMKAJEN, 59.4024, 18.3512)
    expect(r.path).not.toBeNull()
    expect(r.quality).not.toBe('unavailable')
    expect(validatePathLand(r.path!).ok).toBe(true)
  }, 120_000)
})

// ── Landkontrollen provar var 25:e meter (2026-12-24, kort de47716f) ────────
//
// Förut 19 prov per delsträcka oavsett längd. På 2,8 km låg proven 147 m
// isär, och linjen tvärs över Slussen gick igenom fast 99 m av den ligger
// djupt i land.

describe('validatePathLand: långa delsträckor provas lika tätt som korta', () => {
  const RIDDARHOLMEN: [number, number] = [59.3245, 18.0616]
  const SALTSJOQVARN_KAJ: [number, number] = [59.3154, 18.1076]

  it('rak linje Riddarholmen → Saltsjöqvarn, tvärs över Slussen, underkänns', () => {
    const v = validatePathLand([RIDDARHOLMEN, SALTSJOQVARN_KAJ])
    expect(v.ok).toBe(false)
  })

  it('samma linje uppdelad i korta bitar ger samma besked (provtätheten beror inte på indelningen)', () => {
    const bitar: Array<[number, number]> = []
    for (let k = 0; k <= 40; k++) {
      const t = k / 40
      bitar.push([
        RIDDARHOLMEN[0] + (SALTSJOQVARN_KAJ[0] - RIDDARHOLMEN[0]) * t,
        RIDDARHOLMEN[1] + (SALTSJOQVARN_KAJ[1] - RIDDARHOLMEN[1]) * t,
      ])
    }
    expect(validatePathLand(bitar).ok).toBe(false)
  })

  it('öppet vatten godkänns fortfarande: 6,2 km rak delsträcka ur en handgjord rutt (Nämdöfjärden)', () => {
    // Delsträckan finns i furusund_to_dalaroe i precomputed-routes.json.
    const v = validatePathLand([[59.21125, 18.57467], [59.1706, 18.49967]])
    expect(v.ok).toBe(true)
    expect(v.coverage).toBe('full')
  })

  it('biblioteket lämnar inte ut någon väg genom Slussen', () => {
    const r = findSeaPathWithQuality(59.3245, 18.0625, 59.3157, 18.108)
    expect(r.quality).toBe('unavailable')
    expect(r.path).toBeNull()
  }, 60_000)
})

// ── Utanför rastrets täckning lämnas ingen skarvad linje ut (2026-12-24) ────
//
// Landrastret täcker Stockholms skärgård och Mälaren. Utanför det kontrollerar
// validatePathLand ingenting, och det enda biblioteket hade att ge var en rät
// linje mellan närmaste noder. Uppmätt före rättningen: alla sex paren nedan
// gav quality 'waypoint' och fyra punkter, Göteborg → Marstrand rakt över
// Hisingen.

describe('findSeaPathWithQuality: ingen skarvad linje utanför rastrets täckning', () => {
  const UTANFOR: Array<[string, number, number, number, number]> = [
    ['Göteborg Lilla Bommen → Marstrand', 57.7108, 11.9668, 57.886, 11.585],
    ['Marstrand → Smögen', 57.886, 11.585, 58.354, 11.224],
    ['Saltholmen → Styrsö', 57.6605, 11.8405, 57.617, 11.795],
    ['Strömstad → Sydkoster', 58.938, 11.171, 58.892, 11.022],
    ['Lysekil → Fiskebäckskil', 58.274, 11.435, 58.246, 11.461],
    ['Karlskrona → Aspö', 56.160, 15.59, 56.12, 15.52],
  ]

  it.each(UTANFOR)('%s: ingen väg', (_namn, a, b, c, d) => {
    expect(inMaskCoverage(a, b)).toBe(false)
    expect(inMaskCoverage(c, d)).toBe(false)
    const r = findSeaPathWithQuality(a, b, c, d)
    expect(r.quality).toBe('unavailable')
    expect(r.path).toBeNull()
  }, 60_000)

  it('svaret har bara path och quality, ingen intern märkning läcker ut', () => {
    const r = findSeaPathWithQuality(59.3289, 18.0761, 59.4024, 18.3512)
    expect(Object.keys(r).sort()).toEqual(['path', 'quality'])
  }, 120_000)

  it('den äldre funktionen ger fortfarande en linje att mäta stopp mot (ritas aldrig)', () => {
    const path = findSeaPath(57.886, 11.585, 58.354, 11.224)
    expect(path).toEqual([[57.886, 11.585], [58.354, 11.224]])
  }, 60_000)
})

// ── En väg som rutnätet inte har byggt ska ligga i vatten cell för cell (2026-12-24) ──
//
// Uppmätt över hamnparen i ruttplaneraren: Riddarholmen → Saltsjöqvarn och
// tillbaka gav quality 'waypoint' och en fyrpunktslinje förbi Slussen.
// validatePathLand godkände den, för landremsan vid Slussen är smalare än de
// cirka 175 m som den kontrollen kräver. Den direkta rutten stoppades av
// slusskontrollen i /api/route/calculate, men /api/route/via har ingen sådan
// och lämnade ut linjen.

describe('vagIRastervatten: cellnivå för vägar som rutnätet inte har byggt', () => {
  // Delsträckan förbi Slussen ur vägen som biblioteket lämnade ut. Båda
  // ändarna ligger i vattenceller, en på var sida om slussen.
  const FORBI_SLUSSEN: Array<[number, number]> = [[59.3219, 18.07], [59.3154199, 18.1075576]]

  it('linjen förbi Slussen klarar grovkontrollen men inte cellnivån', () => {
    expect(validatePathLand(FORBI_SLUSSEN)).toEqual({ ok: true, coverage: 'full' })
    const v = vagIRastervatten(FORBI_SLUSSEN)
    expect(v.ok).toBe(false)
    expect(v.landVid).toContain('delsträcka 0-1')
  })

  it('en punkt på land underkänns, också när den är vägens första punkt', () => {
    // Riddarholmens hamnpunkt i ruttplaneraren ligger i en landcell (kajen).
    const v = vagIRastervatten([[59.3238, 18.0666], [59.3219, 18.07]])
    expect(v.ok).toBe(false)
    expect(v.landVid).toContain('punkt 0')
  })

  it('rak linje över öppet vatten godkänns (6,2 km, Nämdöfjärden)', () => {
    expect(vagIRastervatten([[59.21125, 18.57467], [59.1706, 18.49967]])).toEqual({ ok: true })
  })

  it('rutnätets egna vägar håller samma mått (Öregrund → Gräsö)', () => {
    const r = findSeaPathWithQuality(60.3406, 18.4444, 60.345, 18.47)
    expect(r.quality).toBe('grid')
    expect(vagIRastervatten(r.path!)).toEqual({ ok: true })
  }, 60_000)

  it('punkter utanför rastrets täckning kan inte bedömas och räknas inte som land', () => {
    expect(inMaskCoverage(57.886, 11.585)).toBe(false)
    expect(vagIRastervatten([[57.886, 11.585], [58.354, 11.224]])).toEqual({ ok: true })
  })
})

describe('findSeaPathWithQuality: ingen väg förbi en sluss', () => {
  // Alla hamnpar i ruttplaneraren med sluss emellan och högst 5 km fågelväg,
  // åt båda håll. Det är de korta paren som en skarvad linje har lättast att
  // klara. Riddarholmen → Saltsjöqvarn (2,5 km) är ett av dem.
  const SLUSSPAR = DEPARTURES.flatMap(a =>
    DEPARTURES
      .filter(b => a !== b && requiresLock(a, b) && haversineKm(a.lat, a.lng, b.lat, b.lng) <= 5)
      .map(b => [`${a.name} → ${b.name}`, a, b] as const),
  )

  it('listan har de par som mättes 2026-12-24', () => {
    expect(SLUSSPAR.length).toBeGreaterThanOrEqual(22)
    expect(SLUSSPAR.map(p => p[0])).toContain('Riddarholmen → Saltsjöqvarn')
    expect(SLUSSPAR.map(p => p[0])).toContain('Saltsjöqvarn → Riddarholmen')
  })

  it.each(SLUSSPAR)('%s: ingen väg', (_namn, a, b) => {
    const r = findSeaPathWithQuality(a.lat, a.lng, b.lat, b.lng)
    expect(r.quality).toBe('unavailable')
    expect(r.path).toBeNull()
  }, 60_000)
})

// ── findSeaPath legacy — backwards compat for planner.ts ────────────────────

describe('findSeaPath (legacy): backwards compat', () => {
  it('returnerar alltid Array<[number, number]> (aldrig null) för planner.ts', () => {
    const path = findSeaPath(59.33, 18.07, 59.29, 18.92)
    expect(Array.isArray(path)).toBe(true)
    expect(path.length).toBeGreaterThanOrEqual(2)
    expect(path[0]).toEqual([59.33, 18.07])
    expect(path[path.length - 1]).toEqual([59.29, 18.92])
  }, 120_000)

  it('fallback till straight ger 2-punkts-array (start+end) för inland', () => {
    // Tullinge → annan inland-punkt
    const path = findSeaPath(59.181, 17.892, 59.20, 17.95)
    expect(path.length).toBeGreaterThanOrEqual(2)
    expect(path[0]).toEqual([59.181, 17.892])
  }, 30_000)
})

// ── calculatePathDistance ────────────────────────────────────────────────────

describe('calculatePathDistance', () => {
  it('returnerar 0 för en enda punkt', () => {
    expect(calculatePathDistance([[59.32, 18.07]])).toBe(0)
  })
  it('beräknar haversine-summa för flera segment', () => {
    const path: [number, number][] = [
      [59.32, 18.07],
      [59.32, 18.17],
      [59.32, 18.27],
    ]
    const total = calculatePathDistance(path)
    expect(total).toBeGreaterThan(10)
    expect(total).toBeLessThan(13)
  })
})

// ── Hammarby Sjöstad och Danvikskanalen (2026-12-16) ───────────────────────
//
// Nacka Strand → Hammarby Sjöstad ritades som "Beräknad sjöled" in i
// Svindersviken och slutade 1,0 km från målnålen: Danvikskanalen saknades i
// rastret, så Hammarby sjö var en avskild ficka. Kanalen är nu öppnad som
// farbar passage (farbara-passager.json). vidAvskiltVatten står kvar som
// spärr ifall en liknande hamn tillkommer.

describe('Hammarby Sjöstad genom Danvikskanalen', () => {
  const NACKA_STRAND: [number, number] = [59.3183, 18.1601]
  const HAMMARBY_SJOSTAD: [number, number] = [59.3047, 18.1058]
  const STROMKAJEN: [number, number] = [59.3289, 18.0761]
  const SALTSJOQVARN: [number, number] = [59.3157, 18.108]
  // Testerna prövar räkningen. Hamnpar ligger annars färdigräknade i
  // precomputed-routes.json (2026-12-27) och hade besvarats ur filen.
  const RAKNA = { utanFardiga: true } as const
  const meter = (a: [number, number], b: [number, number]) =>
    Math.hypot((b[0] - a[0]) * 111_320, (b[1] - a[1]) * 111_320 * Math.cos(a[0] * Math.PI / 180))

  it('Nacka Strand → Hammarby Sjöstad når fram, i vatten, genom kanalen', () => {
    const r = findSeaPathWithQuality(...NACKA_STRAND, ...HAMMARBY_SJOSTAD, RAKNA)
    expect(r.quality).toBe('grid')
    expect(r.path).not.toBeNull()
    const sista = r.path![r.path!.length - 1]!
    expect(meter(sista, HAMMARBY_SJOSTAD)).toBeLessThan(300)
    expect(validatePathLand(r.path!).ok).toBe(true)
    expect(passagerLangsRutt(r.path).map(p => p.namn)).toContain('Danvikskanalen')
  })

  it('åt andra hållet också', () => {
    const r = findSeaPathWithQuality(...HAMMARBY_SJOSTAD, ...NACKA_STRAND, RAKNA)
    expect(r.quality).toBe('grid')
    expect(meter(r.path![0]!, HAMMARBY_SJOSTAD)).toBeLessThan(300)
  })

  it('ingen hamn inom täckningen ligger längre vid avskilt vatten', () => {
    const fangade = DEPARTURES
      .filter(d => inMaskCoverage(d.lat, d.lng) && vidAvskiltVatten(d.lat, d.lng))
      .map(d => d.id)
    expect(fangade).toEqual([])
  })

  it('Strömkajen → Saltsjöqvarn slutar vid kanalmynningen men får ingen kanalvarning', () => {
    const r = findSeaPathWithQuality(...STROMKAJEN, ...SALTSJOQVARN, RAKNA)
    expect(r.quality).toBe('grid')
    expect(passagerLangsRutt(r.path).map(p => p.namn)).not.toContain('Danvikskanalen')
  })

  it('Mälaren hänger fortfarande inte ihop med havet (Stadshuskajen → Hammarby Sjöstad ritas inte som rutnätsväg)', () => {
    const r = findSeaPathWithQuality(59.3275, 18.0537, ...HAMMARBY_SJOSTAD)
    expect(r.quality).not.toBe('grid')
  })

  it('ruttensAndpunkt för Hammarby Sjöstad ligger i Hammarby sjö, inte i Svindersviken', () => {
    const e = ruttensAndpunkt(...HAMMARBY_SJOSTAD)!
    expect(meter(e, HAMMARBY_SJOSTAD)).toBeLessThan(300)
    expect(meter(e, [59.30962, 18.12066])).toBeGreaterThan(800)
  })
})
