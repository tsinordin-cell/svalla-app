import { describe, it, expect } from 'vitest'
import { antalDagar, arstid, FORSTA_TURER, medLagomSpar, perManad, senasteForst, narmasteMarke, nationalitet, senasteManader, turDatum, turFakta, upplastaSenastForst, RAKNADE_MARKEN } from './profilVisning'
import { ACHIEVEMENTS, computeUnlocked, type TripForAch } from './achievements'

const nu = new Date('2026-12-30T12:00:00Z')
const tur = (o: Partial<TripForAch> = {}): TripForAch => ({ created_at: '2026-10-01T10:00:00Z', distance: 0, ...o })

describe('turFakta', () => {
  it('visar bara det som är mätt', () => {
    expect(turFakta({ distance: 0, duration: 0 })).toEqual([])
    expect(turFakta({ distance: 3.48, duration: 36 })).toEqual(['3,5 NM', '36 min'])
    expect(turFakta({ distance: 12, duration: 120 })).toEqual(['12,0 NM', '2 h'])
    expect(turFakta({ duration: 135 })).toEqual(['2 h 15 min'])
  })
})

describe('narmasteMarke', () => {
  it('väljer det man är närmast, inte det första i listan', () => {
    const trips = Array.from({ length: 5 }, (_, i) => tur({ distance: 9, location_name: `Plats ${i % 4}` }))
    const n = narmasteMarke(trips, 0, nu)!
    expect(n.marke.id).toBe('dist50')
    expect(n.text).toBe('45 av 50 NM')
  })
  it('utan turer: första turen', () => {
    expect(narmasteMarke([], 0, nu)!.marke.id).toBe('first')
  })
  it('gränserna är desamma som märkenas egna', () => {
    for (const id of RAKNADE_MARKEN) {
      const a = ACHIEVEMENTS.find(x => x.id === id)!
      const mal = Number(id === 'first' ? 1 : id === 'boats' ? 3 : a.desc.match(/\d+/)![0])
      const bygg = (n: number): [TripForAch[], number, number] => {
        const trips = Array.from({ length: n }, (_, i) => tur({ location_name: `P${i}`, boat_type: `B${i}`, pinnar_rating: 3, distance: 1 }))
        return [trips, n, n]
      }
      expect(a.check(...bygg(mal)), id).toBe(true)
      expect(a.check(...bygg(mal - 1)), id).toBe(false)
      const [t, , s] = bygg(mal - 1)
      expect(narmasteMarke(t, s, nu)?.text, id).toContain(' av ')
    }
  })
})

describe('turens dag', () => {
  it('räknas i svensk tid', () => {
    expect(turDatum({ created_at: '2026-07-31T22:30:00Z' })).toBe('1 aug 2026')
    expect(turDatum({ created_at: '2026-01-01T00:00:00Z', started_at: '2026-07-03T09:00:00Z' }, true)).toBe('3 juli 2026')
  })
  it('årstiden följer månaden', () => {
    expect(['2026-01-10', '2026-04-10', '2026-07-10', '2026-10-10', '2026-12-10'].map(d => arstid({ created_at: `${d}T10:00:00Z` })))
      .toEqual(['vinter', 'var', 'sommar', 'host', 'vinter'])
  })
})

describe('senasteManader', () => {
  it('tar med månader utan turer', () => {
    const m = senasteManader([{ created_at: '2026-11-10T10:00:00Z' }, { created_at: '2026-08-10T10:00:00Z' }, { created_at: '2026-08-12T10:00:00Z' }])
    expect(m.map(x => [x.namn, x.antal])).toEqual([['jun', 0], ['jul', 0], ['aug', 2], ['sep', 0], ['okt', 0], ['nov', 1]])
  })
  it('går över årsskiftet', () => {
    const m = senasteManader([{ created_at: '2027-02-10T10:00:00Z' }])
    expect(m.map(x => x.nyckel)).toEqual(['2026-9', '2026-10', '2026-11', '2026-12', '2027-1', '2027-2'])
  })
  it('är tom utan turer', () => expect(senasteManader([])).toEqual([]))
})

describe('upplastaSenastForst', () => {
  const trips = Array.from({ length: 12 }, (_, i) => tur({
    distance: 9, location_name: `Plats ${i}`, boat_type: `B${i % 3}`, created_at: `2026-0${1 + Math.floor(i / 2)}-1${i % 2}T10:00:00Z`,
  }))
  it('har samma märken som förut, bara i annan ordning', () => {
    for (const streak of [0, 5]) {
      expect(upplastaSenastForst(trips, streak).map(a => a.id).sort()).toEqual(computeUnlocked(trips, streak).map(a => a.id).sort())
    }
  })
  it('det nyaste först, och ordningen på turerna spelar ingen roll', () => {
    const ids = upplastaSenastForst(trips, 0).map(a => a.id)
    expect(ids.at(-1)).toBe('first')
    expect(ids.indexOf('dist100')).toBeLessThan(ids.indexOf('dist50'))
    expect(upplastaSenastForst([...trips].reverse(), 0).map(a => a.id)).toEqual(ids)
  })
})

it('nationalitet visas utan flagga', () => {
  expect(nationalitet('🇸🇪 Sverige')).toBe('Sverige')
  expect(nationalitet('Åland')).toBe('Åland')
})

it('GPS-spår följer bara med där kartan syns', () => {
  const t = (image: string | null) => ({ image, route_points: [1] })
  const ut = medLagomSpar([t(null), t('x'), ...Array.from({ length: 10 }, () => t(null))]).map(x => !!x.route_points)
  expect(ut).toEqual([true, false, ...Array(FORSTA_TURER - 2).fill(true), false, false, false])
})

it('varje märke har sin egen ikon', () => {
  const ikoner = ACHIEVEMENTS.map(a => a.icon)
  expect(ikoner.filter((x, i) => ikoner.indexOf(x) !== i)).toEqual([])
})

it('listan månad för månad: efter turens dag i Sverige, inte när den lades in', () => {
  const t = (id: string, started_at: string | null, created_at = '2026-12-01T10:00:00Z') => ({ id, started_at, created_at })
  const ut = perManad(senasteForst([t('gammal', '2025-07-02T10:00:00Z'), t('sen kväll', '2026-07-31T22:30:00Z'), t('utan start', null, '2026-08-20T10:00:00Z'), t('juli', '2026-07-05T10:00:00Z')]))
  expect(ut.map(m => [m.namn, m.turer.map(x => [x.tur.id, x.dag])])).toEqual([
    ['Augusti 2026', [['utan start', 20], ['sen kväll', 1]]],
    ['Juli 2026', [['juli', 5]]],
    ['Juli 2025', [['gammal', 2]]],
  ])
})

it('två turer samma svenska dag är en dag på sjön', () => {
  const t = (started_at: string) => ({ started_at, created_at: '2026-12-01T10:00:00Z' })
  expect(antalDagar([t('2026-07-01T08:00:00Z'), t('2026-07-01T20:00:00Z'), t('2026-07-01T22:30:00Z')])).toBe(2)
  expect(antalDagar([])).toBe(0)
})
