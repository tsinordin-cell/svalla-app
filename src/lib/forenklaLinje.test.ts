import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  BILDTOLERANS, behallIndex, forenklaLatLng, forenklaVag, formvikter, svgBana, vagensUtstrackningM,
} from './forenklaLinje'
import { ruttPath, ruttProjektion } from './dela-klistermarken'
import { kartpunkter, KARTBILD_PX } from '@/app/planera/ruttkort'
import rutter from './data/precomputed-routes.json'

/** Avståndet från en punkt till en linje av sträckor. */
function avstandTillLinje(px: number, py: number, x: ArrayLike<number>, y: ArrayLike<number>): number {
  let minst = Infinity
  for (let i = 1; i < x.length; i++) {
    const ax = x[i - 1]!, ay = y[i - 1]!, dx = x[i]! - ax, dy = y[i]! - ay
    const l2 = dx * dx + dy * dy
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2))
    minst = Math.min(minst, Math.hypot(px - (ax + t * dx), py - (ay + t * dy)))
  }
  return minst
}

/** Hur långt den ursprungliga linjen som mest ligger från den förenklade. */
function storstaAvvikelse(x: ArrayLike<number>, y: ArrayLike<number>, kvar: number[]): number {
  const fx = kvar.map(i => x[i]!), fy = kvar.map(i => y[i]!)
  let storst = 0
  for (let i = 0; i < x.length; i++) storst = Math.max(storst, avstandTillLinje(x[i]!, y[i]!, fx, fy))
  return storst
}

/** Douglas-Peucker som den står i läroboken, att jämföra mot. */
function facit(x: number[], y: number[], tol: number): number[] {
  const kvar = new Set<number>([0, x.length - 1])
  const dela = (a: number, b: number) => {
    let storst = -1, vid = -1
    for (let i = a + 1; i < b; i++) {
      const d = avstandTillLinje(x[i]!, y[i]!, [x[a]!, x[b]!], [y[a]!, y[b]!])
      if (d > storst) { storst = d; vid = i }
    }
    if (vid >= 0 && storst > tol) { kvar.add(vid); dela(a, vid); dela(vid, b) }
  }
  dela(0, x.length - 1)
  return [...kvar].sort((p, q) => p - q)
}

/** Slumptal som blir samma varje gång. */
function slump(fro: number): () => number {
  let s = fro >>> 0
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
}

function slumplinje(n: number, fro: number): { x: number[]; y: number[] } {
  const r = slump(fro), x: number[] = [], y: number[] = []
  let px = 0, py = 0, kurs = r() * 6.28
  for (let i = 0; i < n; i++) {
    kurs += (r() - 0.5) * 1.2
    const steg = 5 + r() * 60
    px += Math.cos(kurs) * steg; py += Math.sin(kurs) * steg
    x.push(px); y.push(py)
  }
  return { x, y }
}

describe('behallIndex', () => {
  it('ger samma urval som Douglas-Peucker, för många linjer och toleranser', () => {
    for (let fro = 1; fro <= 40; fro++) {
      const { x, y } = slumplinje(20 + fro * 13, fro)
      for (const tol of [0, 1, 7.5, 30, 120, 900]) {
        expect(behallIndex(x, y, tol), `frö ${fro}, tolerans ${tol}`).toEqual(facit(x, y, tol))
      }
    }
  })

  it('håller löftet: ingen punkt på den ursprungliga linjen ligger längre bort än toleransen', () => {
    for (let fro = 50; fro < 70; fro++) {
      const { x, y } = slumplinje(400, fro)
      for (const tol of [2, 15, 80]) {
        expect(storstaAvvikelse(x, y, behallIndex(x, y, tol))).toBeLessThanOrEqual(tol + 1e-9)
      }
    }
  })

  it('behåller alltid första och sista punkten, i stigande ordning', () => {
    const { x, y } = slumplinje(300, 7)
    for (const tol of [0, 50, 1e9]) {
      const k = behallIndex(x, y, tol)
      expect(k[0]).toBe(0)
      expect(k[k.length - 1]).toBe(299)
      expect([...k].sort((a, b) => a - b)).toEqual(k)
    }
    expect(behallIndex(x, y, 1e9)).toEqual([0, 299])
  })

  it('taket: högst så många punkter, och det är de minst viktiga som stryks', () => {
    const { x, y } = slumplinje(2000, 11)
    for (const max of [2, 3, 10, 80, 500]) {
      const k = behallIndex(x, y, 0, max)
      expect(k.length).toBeLessThanOrEqual(max)
      expect(k[0]).toBe(0)
      expect(k[k.length - 1]).toBe(1999)
      // Samma urval som Douglas-Peucker med den tolerans som taket kräver.
      const vikt = formvikter(x, y)
      const grans = Math.min(...k.slice(1, -1).map(i => vikt[i]!), Infinity)
      const allaTyngre = Array.from(vikt).filter(v => v >= grans).length
      expect(allaTyngre).toBe(k.length)
    }
  })

  it('taket ändrar ingenting när linjen redan ryms', () => {
    const { x, y } = slumplinje(60, 3)
    expect(behallIndex(x, y, 4, 500)).toEqual(behallIndex(x, y, 4))
  })

  it('klarar tomma, korta och trasiga linjer utan att hänga sig', () => {
    expect(behallIndex([], [], 1)).toEqual([])
    expect(behallIndex([1], [1], 1)).toEqual([0])
    expect(behallIndex([1, 2], [1, 2], 1)).toEqual([0, 1])
    expect(behallIndex([0, 0, 0, 0], [0, 0, 0, 0], 0)).toEqual([0, 3])
    expect(behallIndex([0, NaN, NaN, 10], [0, NaN, NaN, 0], 1)).toEqual([0, 3])
    expect(behallIndex([0, 5, 10], [0, 5, 0], NaN)).toEqual([0, 1, 2])
  })

  it('en lång linje med tiotusentals punkter går fort och utan rekursion', () => {
    const { x, y } = slumplinje(60_000, 99)
    const t0 = Date.now()
    const k = behallIndex(x, y, 3, 450)
    expect(k.length).toBeLessThanOrEqual(450)
    expect(Date.now() - t0).toBeLessThan(4000)
  })
})

describe('udden: det som gick fel med var n:te punkt', () => {
  // En väg som går rakt, runt en udde och rakt igen. Udden är 300 m djup.
  const lat: number[] = [], lng: number[] = []
  for (let i = 0; i <= 40; i++) { lat.push(59.3); lng.push(18.0 + i * 0.0005) }
  for (let i = 1; i <= 6; i++) { lat.push(59.3 - i * 0.00045); lng.push(18.02 + i * 0.0002) }
  for (let i = 1; i <= 6; i++) { lat.push(59.2973 + i * 0.00045); lng.push(18.0212 + i * 0.0002) }
  for (let i = 1; i <= 40; i++) { lat.push(59.3); lng.push(18.0224 + i * 0.0005) }
  const vag = lat.map((la, i) => [la, lng[i]!] as [number, number])
  const spets: [number, number] = [59.2973, 18.0212]

  it('uddens spets finns kvar hur hårt linjen än förenklas, så länge toleransen är mindre än udden', () => {
    for (const max of [3, 5, 10, 40]) {
      const ut = forenklaVag(vag, 0, max)
      expect(ut.length).toBeLessThanOrEqual(max)
      expect(ut.some(p => Math.abs(p[0] - spets[0]) < 1e-9 && Math.abs(p[1] - spets[1]) < 1e-9), `tak ${max}`).toBe(true)
    }
  })

  it('var n:te punkt hade strukit spetsen, det är därför den metoden är borta', () => {
    const steg = Math.ceil(vag.length / 10)
    const gammal = vag.filter((_, i) => i % steg === 0)
    expect(gammal.some(p => Math.abs(p[0] - spets[0]) < 1e-9)).toBe(false)
  })

  it('forenklaLatLng ger samma punkter som forenklaVag', () => {
    const a = forenklaVag(vag, 12, 30)
    const b = forenklaLatLng(vag.map(([la, ln]) => ({ lat: la, lng: ln })), 12, 30)
    expect(b.map(p => [p.lat, p.lng])).toEqual(a)
  })
})

describe('svgBana', () => {
  it('skriver M först och L sedan, med en decimal', () => {
    expect(svgBana([0, 10.04, 20], [0, 5.26, 0])).toBe('M 0.0 0.0 L 10.0 5.3 L 20.0 0.0')
  })
  it('ger tom bana för färre än två punkter', () => {
    expect(svgBana([1], [1])).toBe('')
  })
  it('stryker punkter som ligger inom en fjärdedels bildpunkt från linjen', () => {
    expect(svgBana([0, 10, 20], [0, 0.2, 0])).toBe('M 0.0 0.0 L 20.0 0.0')
    expect(svgBana([0, 10, 20], [0, 0.3, 0])).toBe('M 0.0 0.0 L 10.0 0.3 L 20.0 0.0')
  })
})

// ── Riktiga rutter ────────────────────────────────────────────────────────────
// Varje färdigräknad rutt körs genom samma förenkling som ruttkortet och
// delningsbilderna använder, och avvikelsen mäts mot löftet.

type Rutt = { id: string; waypoints: [number, number][] | null }
const medVag = (rutter as unknown as { routes: Rutt[] }).routes.filter(r => Array.isArray(r.waypoints) && r.waypoints.length >= 2)

function meter(vag: [number, number][], lat0: number): { x: number[]; y: number[] } {
  const k = Math.cos((lat0 * Math.PI) / 180)
  return { x: vag.map(p => p[1] * k * 111_320), y: vag.map(p => p[0] * 111_320) }
}

describe('ruttkortets karta (kartpunkter) på alla färdigräknade rutter', () => {
  it('det finns rutter att prova, och flera av dem har fler än 80 punkter', () => {
    expect(medVag.length).toBeGreaterThan(600)
    expect(medVag.filter(r => r.waypoints!.length > 80).length).toBeGreaterThan(30)
  })

  it('kortet får ruttens egen linje, punkt för punkt', () => {
    // Förut ströks var n:te punkt över 80. MÄTT 2026-12-26 mot kartans vatten:
    // det gav 272 km land som rutterna själva inte har.
    for (const r of medVag) {
      const vag = r.waypoints!
      const ut = kartpunkter({ cached_path: vag }, 1)!
      expect(ut.length, r.id).toBe(vag.length)
      for (let i = 0; i < vag.length; i++) {
        // Fem decimaler: högst 0,6 m i nord–syd.
        expect(Math.abs(ut[i]![0] - vag[i]![0])).toBeLessThanOrEqual(5.0001e-6)
        expect(Math.abs(ut[i]![1] - vag[i]![1])).toBeLessThanOrEqual(5.0001e-6)
      }
    }
  })

  it('en väg med fler punkter än taket förenklas med behållen form, högst en fjärdedels bildpunkt', () => {
    // Samma rutter, förtätade till tio gånger så många punkter med lite brus.
    const r = slump(5)
    for (const rutt of medVag.filter(x => x.waypoints!.length > 60)) {
      const tat: [number, number][] = []
      const v = rutt.waypoints!
      for (let i = 1; i < v.length; i++) {
        for (let k = 0; k < 10; k++) {
          const t = k / 10
          tat.push([v[i - 1]![0] + (v[i]![0] - v[i - 1]![0]) * t + (r() - 0.5) * 2e-5, v[i - 1]![1] + (v[i]![1] - v[i - 1]![1]) * t + (r() - 0.5) * 4e-5])
        }
      }
      tat.push(v[v.length - 1]!)
      const ut = kartpunkter({ cached_path: tat }, 1)!
      expect(ut.length).toBeLessThanOrEqual(200)
      const lat0 = tat.reduce((s, p) => s + p[0], 0) / tat.length
      const a = meter(tat, lat0), b = meter(ut, lat0)
      let storst = 0
      for (let i = 0; i < a.x.length; i++) storst = Math.max(storst, avstandTillLinje(a.x[i]!, a.y[i]!, b.x, b.y))
      const bildpunktM = vagensUtstrackningM(tat) / KARTBILD_PX
      // 0,8 m: avrundningen till fem decimaler.
      expect(storst, `${rutt.id}: ${(storst / bildpunktM).toFixed(2)} bildpunkter`).toBeLessThanOrEqual(bildpunktM * BILDTOLERANS + 0.8)
    }
  })

  it('utan känd längd skickas ingen väg, som förut', () => {
    expect(kartpunkter({ cached_path: medVag[0]!.waypoints! }, null)).toBeNull()
    expect(kartpunkter({ cached_path: null }, 5)).toBeNull()
    expect(kartpunkter({ cached_path: [[59, 18]] }, 5)).toBeNull()
  })
})

describe('ruttPath på alla färdigräknade rutter', () => {
  const rutor: Array<[number, number, number, number]> = [[60, 60, 0.18, 60], [396, 368, 0.1, 200], [1080, 1920, 0.12, 200]]

  it('linjen i bilden flyttas aldrig mer än en fjärdedels bildpunkt, i alla tre storlekarna', () => {
    for (const [W, H, pad, max] of rutor) {
      for (const r of medVag) {
        const pts = r.waypoints!.map(([lat, lng]) => ({ lat, lng }))
        const { x, y } = ruttProjektion(pts, W, H, pad)
        const tal = ruttPath(pts, W, H, pad, max).match(/-?\d+(\.\d+)?/g)!.map(Number)
        const fx = tal.filter((_, i) => i % 2 === 0), fy = tal.filter((_, i) => i % 2 === 1)
        expect(fx.length).toBeLessThanOrEqual(max)
        let storst = 0
        for (let i = 0; i < x.length; i++) storst = Math.max(storst, avstandTillLinje(x[i]!, y[i]!, fx, fy))
        // 0,08: banan skrivs med en decimal.
        expect(storst, `${r.id} i ${W}×${H}: ${storst.toFixed(2)} bildpunkter`).toBeLessThanOrEqual(BILDTOLERANS + 0.08)
      }
    }
  })
})

// ── Spärr: ingen linje tunnas ut med var n:te punkt ───────────────────────────

describe('spärr mot uttunning med var n:te punkt', () => {
  const rot = join(process.cwd(), 'src')
  const filer: string[] = []
  const ga = (mapp: string) => {
    for (const namn of readdirSync(mapp)) {
      const full = join(mapp, namn)
      if (statSync(full).isDirectory()) ga(full)
      else if (/\.(ts|tsx)$/.test(namn) && !/\.test\.tsx?$/.test(namn)) filer.push(full)
    }
  }
  ga(rot)

  /**
   * Filer som får glesa punkter med ett fast steg, och varför: de ritar ingen
   * linje. Lägg aldrig till en fil som ritar eller sparar en rutt här.
   */
  const UNDANTAG = new Set([
    'src/lib/islandCoords.ts', // letar öar nära turen: punkterna är prov, inte en linje
    'src/lib/weatherGrid.ts', // väljer platser att hämta väder för
  ])

  it('hittar källfilerna', () => {
    expect(filer.length).toBeGreaterThan(500)
  })

  it('ingen fil utom undantagen filtrerar punkter med i % steg === 0', () => {
    const monster = /\bi\s*%\s*[A-Za-z_]\w*\s*===?\s*0/
    const fynd = filer
      .map(f => f.slice(process.cwd().length + 1))
      .filter(f => !UNDANTAG.has(f))
      .filter(f => readFileSync(join(process.cwd(), f), 'utf8').split('\n').some(rad => /\.filter\(/.test(rad) && monster.test(rad)))
    expect(fynd, 'Förenkla linjer med src/lib/forenklaLinje.ts, aldrig var n:te punkt').toEqual([])
  })

  it('undantagen finns kvar och glesar fortfarande, annars ska de bort ur listan', () => {
    for (const f of UNDANTAG) {
      expect(readFileSync(join(process.cwd(), f), 'utf8')).toMatch(/\.filter\(\(_, i\) => i % \w+ === 0/)
    }
  })
})
