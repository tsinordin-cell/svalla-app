import { VAXHOLM } from '../linjer'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ALLA_TURER } from '../linjer'
import { delar, efterAvbrott, rattaTill, SLARV, SLARV_PLATS } from './spar'
import { KLOCKLJUD, monster, RAM_SEK, ramar, sy, TYSTNAD } from './sy'

const lasIn = (src: string) => new Uint8Array(readFileSync(`public${src}`))
const alla = ALLA_TURER.flatMap(l => l.sprak.flatMap(s => (l.barn.includes(s) ? [false, true] : [false]).flatMap(b =>
  (['ut', 'hem'] as const).flatMap(r => l.turer.map(t => ({ l, s, b, r, t, namn: `${l.id} ${s} ${b ? 'barn ' : ''}${r} ${t}` }))))))

describe('Thorkel i fickan, hopsydd i telefonen', () => {
  it('har bara klipp i samma form, annars går de inte att sy ihop', () => {
    const filer = new Set([TYSTNAD, KLOCKLJUD, ...alla.flatMap(x => monster(x.l, x.r, x.t, x.s, x.b, true).stygn.map(s => s.src))])
    for (const f of filer) {
      const b = lasIn(f), r = ramar(b), langd = r.reduce((n, x) => n + x.length, 0)
      expect(r.length, f).toBeGreaterThan(20)
      // Allt utom taggen och den första, tomma ramen ska ha följt med.
      expect(b.length - langd, f).toBeLessThan(1500)
    }
  })
  it.each(alla)('$namn: allt får plats, i rätt ordning och på rätt tid', ({ l, s, b, r, t }) => {
    for (const ringer of [true, false]) {
      const m = monster(l, r, t, s, b, ringer), u = sy(m, new Map([TYSTNAD, ...m.stygn.map(x => x.src)].map(f => [f, lasIn(f)])))
      u.stygn.forEach((x, i) => {
        expect(Math.abs(x.sek - m.stygn[i]!.sek)).toBeLessThan(RAM_SEK)
        const n = u.stygn[i + 1]
        if (n) expect(x.sek + x.langd).toBeLessThan(n.sek + 0.05)
      })
      expect(u.bitar.length * RAM_SEK).toBeCloseTo(u.langd, 3)
      expect(u.stygn.some(x => x.id === null)).toBe(ringer)
      expect(u.stygn.some(x => x.id === 'snack-klocka')).toBe(ringer && m.stygn.some(x => x.id === 'snack-klocka'))
    }
  })

  const v = ALLA_TURER[0]!, m = monster(v, 'ut', '55', 'sv', false, true), D = delar(m.stygn), d = (id: string) => D.find(x => x.id === id)!
  it('avbryter aldrig en historia för att båten är någon annanstans', () => {
    expect(rattaTill(2000, d('fjader').talar + 3, D, m.langd)).toBeNull()
  })
  it('bryr sig inte om några sekunder', () => {
    const lugnt = d('fjader').till + 1
    expect(rattaTill(lugnt + SLARV - 5, lugnt, D, m.langd)).toBeNull()
  })
  it('börjar med klockan om båten är mitt i en historia', () => {
    expect(rattaTill(d('hasselud').talar + 8, d('fjader').till + 1, D, m.langd)).toBeCloseTo(d('hasselud').fran)
  })
  it('säger aldrig samma sak två gånger när båten är sen', () => {
    const nu = d('hasselud').fran - 0.5
    expect(rattaTill(d('fjader').fran, nu, D, m.langd) ?? nu).toBeGreaterThanOrEqual(d('fjader').till)
  })
  it('hoppar inte över en kort historia när båten är tjugo sekunder före', () => {
    for (const e of D.filter(x => !x.id.startsWith('snack-') && x.talar - x.fran >= 10 && x.till - x.talar < 15)) {
      // Klockan ringer: han får fortsätta. I tystnaden före: han hoppar till just före historien.
      expect(rattaTill(e.till + 5, e.fran + 2, D, m.langd, SLARV_PLATS), e.id).toBeNull()
      expect(rattaTill(e.till + 5, e.fran - 20, D, m.langd, SLARV_PLATS) ?? e.fran, e.id).toBeLessThanOrEqual(e.talar)
    }
  })
  it('säger inte något en gång till bara för att man lyssnade om på något äldre', () => {
    const b = D.find(d => d.id === 'hasselud')!, a = d('fjader')
    expect(rattaTill(b.till + 5, a.till + 1, D, m.langd, SLARV_PLATS, b.till)).toBeCloseTo(b.till + 5)
  })
  it('går vidare till där båten är efter ett samtal, men aldrig bakåt', () => {
    expect(efterAvbrott(m.langd - 30, 100, D, m.langd)).toBeGreaterThan(100)
    expect(efterAvbrott(100, 150, D, m.langd)).toBeNull()
  })
  it.each([['i tid', 1, 0], ['tio procent långsammare', 0.9, 0], ['snabbare', 1.1, 0], ['stannar åtta minuter', 1, 480]])('ringer inte om och om igen när båten är %s', (_, fart, stopp) => {
    // En sekund i taget. Båten är på plats `bat`, räknat i spårets tid, med några sekunders fel.
    let nu = 0
    const ringt = new Map<string, number>(), sagt: string[] = []
    for (let s = 0; s < 3 * 3600 && nu < m.langd - 2; s++) {
      const x = s * fart, stod = stopp ? Math.max(0, Math.min(stopp, x - 1500)) : 0, bat = x - stod + ((s * 7) % 5) - 2
      const till = rattaTill(bat, nu, D, m.langd, SLARV_PLATS), forr = till ?? nu
      nu = forr + 1
      for (const e of D) {
        if (e.talar > e.fran && forr <= e.fran && nu > e.fran) ringt.set(e.id, (ringt.get(e.id) ?? 0) + 1)
        if (forr <= e.talar && nu > e.talar) sagt.push(e.id)
      }
    }
    expect(Math.max(...ringt.values()), JSON.stringify([...ringt])).toBeLessThanOrEqual(2)
    expect(new Set(sagt).size).toBe(sagt.length)
  })
})

describe('bara det man missade', () => {
  it('har de valda historierna, och är aldrig tyst mer än sex minuter', () => {
    const m = monster(VAXHOLM, 'hem', '55', 'sv', false, true, undefined, false, ['fjader', 'kvarn']), sagt = m.stygn.filter(s => s.id !== null)
    expect(sagt[0]!.id).toBe('hej')
    expect(sagt.some(s => s.id === 'fjader')).toBe(true)
    expect(sagt.some(s => s.id === 'kvarn')).toBe(true)
    sagt.forEach((s, i) => { if (i) expect(s.sek - sagt[i - 1]!.sek - sagt[i - 1]!.langd).toBeLessThan(6 * 60 + 5) })
  })
})
