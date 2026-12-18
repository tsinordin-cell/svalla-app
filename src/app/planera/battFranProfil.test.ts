import { describe, it, expect } from 'vitest'
import { battFranProfil } from './ruttkort'
import { estimateTravelTime } from '@/lib/routeTime'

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
    expect(estimateTravelTime(19, 'motor').label).toBe('39 min')
    expect(estimateTravelTime(19, 'segel').label).toBe('2 h 9 min')
  })
})
