import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { getLandvag, LANDVAG_OAR } from './landvag'
import { BATVAG_OAR, getBatvag } from './batvag'

const RAKNEORD: Record<string, string> = { '3': 'tre', '4': 'fyra', '5': 'fem', '6': 'sex', '7': 'sju', '10': 'tio', '30': 'trettio' }
const KALLOR = ['src/app/o/island-data.ts', 'src/app/o/bohuslan-data.ts'].map(f => readFileSync(f, 'utf8')).join('\n')

describe('landvägar', () => {
  it.each([...LANDVAG_OAR, ...BATVAG_OAR])('%s: varje namn och tal står i öns egna fakta', slug => {
    const o = ALL_ISLANDS.find(x => x.slug === slug)
    expect(o).toBeTruthy()
    const fakta = [o!.name, o!.facts.travel_time, o!.facts.season, ...o!.getting_there.flatMap(g => [g.method, g.from, g.time, g.desc])].join(' ')
    const l = (getLandvag(slug) ?? getBatvag(slug))!
    const text = [l.kort, l.hem?.kort, l.hem?.mer].filter(Boolean).join('. ')
    const namn = (text.match(/(?<![.] )(?<!^)\b[A-ZÅÄÖ][a-zåäö]+/g) ?? [])
    const tal = text.match(/\d+(?:,\d+)?/g) ?? []
    for (const n of namn) expect(fakta, n).toContain(n)
    for (const t of tal) expect(new RegExp(`(?<!\\d)${t}(?!\\d)`).test(fakta) || (!!RAKNEORD[t] && fakta.includes(RAKNEORD[t]!)), t).toBe(true)
  })
  it('ger varje ö högst ett besked', () => {
    expect(BATVAG_OAR.filter(s => getLandvag(s))).toEqual([])
  })
  it('länkar bara till turer som redan är lästa källor', () => {
    for (const s of BATVAG_OAR) { const t = getBatvag(s)!.turer; if (t) expect(KALLOR, s).toContain(t) }
  })
  it('länkar bara till färjesidor som redan är lästa källor', () => {
    for (const s of LANDVAG_OAR) { const led = getLandvag(s)!.led; if (led) expect(KALLOR, s).toContain(led) }
  })
  it('ger null för öar utan källa och för okända namn', () => {
    for (const s of ['oaxen', 'torso', 'granso', 'maloren', 'sandhamn', 'constructor']) expect(getLandvag(s) ?? getBatvag(s)).toBeNull()
  })
})
