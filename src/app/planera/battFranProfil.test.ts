import { describe, it, expect } from 'vitest'
import { battFranProfil } from './ruttkort'
import { estimateTravelTime, marginalFor, MARGINAL, restidMedMarginal } from '@/lib/routeTime'

// Listan på /planera och ruttsidan /planera/[id] ska visa samma restid för
// samma rutt: båda tar båttypen ur profilen via battFranProfil och räknar med
// estimateTravelTime på sjövägen avrundad till hela km (2026-12-10).
describe('battFranProfil', () => {
  it('känner igen profilens båttyper', () => {
    expect(battFranProfil('Segelbåt')).toBe('segel')
    expect(battFranProfil('motorbåt')).toBe('motor')
    expect(battFranProfil('Kajak')).toBe('kajak')
    expect(battFranProfil('SUP')).toBe('kajak')
  })
  it('ger null när båttypen saknas eller är okänd', () => {
    expect(battFranProfil(null)).toBeNull()
    expect(battFranProfil(undefined)).toBeNull()
    expect(battFranProfil('')).toBeNull()
    expect(battFranProfil('roddbåt')).toBeNull()
  })
  it('samma km och båttyp ger samma restid', () => {
    // Ren gångtid sedan 2026-12-27: 19 km i 18 knop (33,3 km/h) och i 5,5 knop (10,2 km/h).
    expect(estimateTravelTime(19, 'motor').label).toBe('34 min')
    expect(estimateTravelTime(19, 'segel').label).toBe('1 h 52 min')
  })
  it('restiden stämmer med farten som står bredvid, och marginalen ligger bara i senaste avgång', () => {
    // Toms rutt 2026-12-27: Saltsjöqvarn till Kapellskär, 74 km, visades som
    // 8 h 21 min under "5,5 kn". 74 km i 5,5 knop är 7 h 16 min.
    expect(estimateTravelTime(74, 'segel').label).toBe('7 h 16 min')
    expect(restidMedMarginal(74, 'segel').label).toBe('8 h 21 min')
    expect(marginalFor(74, 'segel').label).toBe('1 h 5 min')
    expect(MARGINAL).toBe(0.15)
  })
})
