import { describe, it, expect } from 'vitest'
import { battFranProfil } from './ruttkort'
import { estimateTravelTime, FORVALD_KNOP, marginalFor, MARGINAL, restidMedMarginal } from '@/lib/routeTime'
import { giltigFart, tolkaFart } from '@/lib/egenFart'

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
    // Ren gångtid sedan 2026-12-27: 19 km i 18 knop (33,3 km/h) och i 5 knop (9,3 km/h).
    expect(estimateTravelTime(19, 'motor').label).toBe('34 min')
    expect(estimateTravelTime(19, 'segel').label).toBe('2 h 3 min')
  })
  it('restiden stämmer med farten som står bredvid, och marginalen ligger bara i senaste avgång', () => {
    // Toms rutt 2026-12-27: Saltsjöqvarn till Kapellskär, 74 km, visades som
    // 8 h 21 min under "5,5 kn". 74 km i 5,5 knop är 7 h 16 min.
    expect(estimateTravelTime(74, 'segel', 5.5).label).toBe('7 h 16 min')
    expect(restidMedMarginal(74, 'segel', 5.5).label).toBe('8 h 21 min')
    expect(marginalFor(74, 'segel', 5.5).label).toBe('1 h 5 min')
    expect(MARGINAL).toBe(0.15)
  })
  it('utan egen fart räknas segel på 5 knop, och den egna farten styr när den finns', () => {
    expect(FORVALD_KNOP).toEqual({ segel: 5, motor: 18, kajak: 3.5 })
    // 74 km i 5 knop (9,26 km/h) är 7 h 59 min, i 6,5 knop 6 h 9 min.
    expect(estimateTravelTime(74, 'segel').label).toBe('7 h 59 min')
    expect(estimateTravelTime(74, 'segel', 6.5).label).toBe('6 h 9 min')
    // En fart som är noll eller saknas ger den förvalda, aldrig en delning med noll.
    expect(estimateTravelTime(74, 'segel', 0).label).toBe('7 h 59 min')
  })
  it('en sparad fart hålls inom det som går att välja, och skräp ger den förvalda', () => {
    expect(tolkaFart(null)).toEqual(FORVALD_KNOP)
    expect(tolkaFart('inte json')).toEqual(FORVALD_KNOP)
    expect(tolkaFart(JSON.stringify({ segel: 6.5 }))).toEqual({ segel: 6.5, motor: 18, kajak: 3.5 })
    expect(tolkaFart(JSON.stringify({ segel: 99, motor: -3, kajak: 'snabb' }))).toEqual({ segel: 9, motor: 5, kajak: 3.5 })
    expect(giltigFart('segel', 5.3)).toBe(5.5)
    expect(giltigFart('motor', 17.4)).toBe(17)
    expect(giltigFart('segel', NaN)).toBeNull()
  })
})
