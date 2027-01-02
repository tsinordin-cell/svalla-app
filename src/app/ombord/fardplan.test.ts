import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { dagsAttPrata, FORE_O, KLOCKSNACK, LANG_TYST, medSnack, planFor, snackFor, tystFore, TYST_MAX, valjSnack } from './fardplan'
import { kmVid, meningar, pekarForst, turMin } from './linje'
import { ALLA_TURER, LINJER, linjeMed } from './linjer'
import { ljudnyckel } from './linjetyp'
import { byggTakt } from './takt'

const HALL = ['ut', 'hem'] as const
const resor = ALLA_TURER.flatMap(l => HALL.flatMap(r => l.turer.flatMap(t => [
  ...l.sprak.map(s => ({ l, r, t, s, barn: false })), ...l.barn.map(s => ({ l, r, t, s, barn: true })),
]))).map(x => ({ ...x, namn: `${x.l.id} ${x.s} ${x.r} ${x.t}${x.barn ? ' barn' : ''}` }))
type Resa = (typeof resor)[number]
const fil = ({ l, s, r, barn }: Resa, id: string) => l.ljud[ljudnyckel(l, s, barn && !id.startsWith('snack-') ? `barn-${id}` : id, r)]!
const slutar = (x: Resa, [id, start]: [string, number]) => start + (2 + fil(x, id).sek) / 60
const arO = (x: Resa, id?: string) => x.l.klipp.some(k => k.id === id && k.lat !== undefined)

describe('Turens program', () => {
  it('är aldrig tyst längre än tre minuter på något språk, varken för vuxna eller barn', () => {
    for (const x of resor) {
      let forra = 0
      for (const p of [...medSnack(x.l, x.r, x.t, x.s, x.barn), ['slut', turMin(x.t, x.r, x.l)] as [string, number]]) {
        expect(p[1] - forra, `${x.namn} före ${p[0]}`).toBeLessThanOrEqual(TYST_MAX + 0.01)
        if (p[0] !== 'slut') forra = slutar(x, p)
      }
    }
  })
  it('säger ingenting två gånger, och låter öarna behålla sina tider', () => {
    for (const x of resor) {
      const p = medSnack(x.l, x.r, x.t, x.s, x.barn), ids = p.map(y => y[0])
      expect(new Set(ids).size, x.namn).toBe(ids.length)
      for (const fast of x.l.plan[x.r][x.t]!) expect(p, x.namn).toContainEqual(fast)
    }
  })
  it('hinner klart i tid, pratar inte vid bryggan och är tyst 40 sekunder före en ö', () => {
    for (const x of resor) {
      const p = medSnack(x.l, x.r, x.t, x.s, x.barn), fasta = x.l.plan[x.r][x.t]!.map(y => y[0]), slut = turMin(x.t, x.r, x.l)
      const stopp = x.l.bryggor.slice(1, -1).flatMap(b => { const m = x.l.tider[x.r][x.t]?.find(y => y[0] === b.km)?.[1]; return m === undefined ? [] : [x.r === 'ut' ? m : slut - m] })
      p.forEach((y, i) => {
        if (fasta.includes(y[0])) return
        const klar = slutar(x, y), nasta = p[i + 1]
        expect(klar, `${x.namn} ${y[0]}`).toBeLessThanOrEqual((nasta?.[1] ?? slut) - (arO(x, nasta?.[0]) ? FORE_O : 0) + 0.01)
        for (const b of stopp) expect(y[1] < b && klar > b, `${x.namn} ${y[0]} vid brygga ${b}`).toBe(false)
      })
    }
  })
  it('säger en gång per tur att klockan ringer, först i den första pausen över två minuter', () => {
    for (const x of resor) {
      const p = medSnack(x.l, x.r, x.t, x.s, x.barn), utan = planFor(x.l, x.r, x.t, x.s, x.barn)
      const langa = utan.filter((_, i) => tystFore(utan, i, x.l, x.r, x.s, x.barn) > LANG_TYST), i = p.findIndex(y => y[0] === KLOCKSNACK)
      expect(p.filter(y => y[0] === KLOCKSNACK).length, x.namn).toBe(langa.length ? 1 : 0)
      if (i < 0) continue
      expect(p[i]![1] - slutar(x, p[i - 1]!), x.namn).toBeLessThan(1)
      expect(p[i]![1], x.namn).toBeLessThan(langa[0]![1])
      expect(langa[0]![1] - utan[0]![1], x.namn).toBeGreaterThan(0)
    }
  })
  it('lägger de lånade och de nya historierna där de finns inspelade', () => {
    const l = linjeMed('sandhamn'), ids = (s: 'sv' | 'en' | 'de') => planFor(l, 'ut', '60', s).map(p => p[0])
    for (const s of ['sv', 'en', 'de'] as const) expect(ids(s)).toEqual(expect.arrayContaining(['oar', 'semafor', 'orn', 'transtromer', 'sopbaten', 'isen', 'spriten']))
    for (const s of ['sv', 'en', 'de'] as const) for (const r of HALL) for (const t of l.turer) {
      const p = planFor(l, r, t, s), m = (id: string) => p.find(y => y[0] === id)![1]
      expect(Math.abs(m('transtromer') - m('runmaro')), `${r} ${t}`).toBeLessThan(5)
    }
    const v = linjeMed('vrango')
    for (const s of ['sv', 'en', 'de'] as const) expect(planFor(v, 'hem', '35', s).map(p => p[0])).toEqual(expect.arrayContaining(v.mer!.map(k => k.id)))
  })
  it('har en tid per mening, en fil på disk och inget som pekar', () => {
    for (const l of LINJER) for (const k of [...l.mer!, ...l.snack!]) for (const s of l.sprak) for (const r of HALL) {
      const f = l.ljud[ljudnyckel(l, s, k.id, r)]
      expect(f, `${l.id} ${s} ${k.id}`).toBeDefined()
      if (!f) continue
      const rader = meningar(k, s, r)
      expect(f.tider.length, `${l.id} ${s} ${k.id}`).toBe(rader.length)
      expect(existsSync(join(process.cwd(), 'public', f.src)), f.src).toBe(true)
      // Styrbord och babord är en förklaring, inget han pekar på.
      if (k.id !== 'snack-styrbord') expect(pekarForst(rader), k.id).toBe(false)
      expect(rader.join(' ')).not.toMatch(/[[\]{}–—]|skärgården/)
    }
  })
  it('har en provtur där båten glider hela tiden, med alla historier', () => {
    for (const x of resor) {
      const p = planFor(x.l, x.r, x.t, x.s, x.barn), f = byggTakt(x.l, x.t, x.r, id => fil(x, id).sek, p)
      f.start.forEach(([id, sek], i) => { if (i) expect(f.km(sek), `${x.namn} ${id}`).toBeCloseTo(kmVid(p[i]![1], x.t, x.r, x.l), 5) })
      for (let w = 2; w < f.slut - 5; w += 1) expect((f.km(w + 1) - f.km(w)) * (x.r === 'ut' ? 1 : -1), `${x.namn} ${w}`).toBeGreaterThan(0.0005)
    }
  })
})

describe('Mellansnack när telefonens position styr', () => {
  it('fyller tystnaden också när båten är sen eller tidig', () => {
    for (const x of resor) for (const takt of [0.85, 1, 1.1]) {
      const p = planFor(x.l, x.r, x.t, x.s, x.barn).map(([id, m]): [string, number] => [id, m * takt]), slut = turMin(x.t, x.r, x.l) * takt
      const alla = snackFor(x.l, x.r, x.s, x.barn), sagda = new Set<string>()
      let upptagen = 0, i = 0, langst = 0
      for (let tid = 0; tid < slut; tid += 1 / 60) {
        if (tid < upptagen) continue
        langst = Math.max(langst, tid - upptagen)
        if (p[i] && tid >= p[i]![1]) { upptagen = slutar(x, [p[i]![0], tid]); i++; continue }
        if (!dagsAttPrata(tid - upptagen, (p[i]?.[1] ?? slut) - tid)) continue
        const id = valjSnack(alla, y => sagda.has(y), false, null)
        if (!id) continue
        sagda.add(id); upptagen = slutar(x, [id, tid])
        if (arO(x, p[i]?.[0])) expect(p[i]![1] - upptagen, `${x.namn} ${takt} ${id}`).toBeGreaterThan(FORE_O - 0.01)
      }
      // På de längsta turerna kan klippen ta slut när båten är sen. Hellre tyst då än samma sak två gånger.
      if (takt > 1 && sagda.size >= alla.kvar.length + alla.smaprat.length - 1) continue
      expect(langst, `${x.namn} ${takt}`).toBeLessThanOrEqual(3.1)
    }
  })
  it('lovar bara en ö när det kommer en', () => {
    const alla = snackFor(linjeMed('vaxholm'), 'ut', 'sv', false), andra = (id: string) => id !== 'snack-tyst2'
    expect(valjSnack(alla, andra, true, 4)).toBe('snack-tyst2')
    expect(valjSnack(alla, andra, true, null)).toBeUndefined()
    expect(valjSnack(alla, andra, true, 1)).toBeUndefined()
    for (const s of ['en', 'de'] as const) expect(snackFor(linjeMed('vaxholm'), 'ut', s, false)).toEqual(alla)
  })
})
