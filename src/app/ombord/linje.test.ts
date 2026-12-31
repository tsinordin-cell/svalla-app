import { describe, expect, it } from 'vitest'
import { BRYGGOR, KLIPP, LANGD_KM, LJUDFILER, PLAN, RUTT } from './data'
import { BARN, FLER, STAMPEL } from './fler'
import { VAXHOLM_BARN } from './vaxholmbarn'
import { qrRutor } from './qr'
import { egenKurs, hallFor, iNarheten, klippHar, kmVid, langd, meningar, minutVid, mjukKurs, mjukPlats, motLinjen, omTid, plats, rimligt, sidaFor, skrift, tillPunkt, vartTitta } from './linje'

const klipp = (id: string) => KLIPP.find(k => k.id === id)!

describe('Thorkel ombord', () => {
  it('säger hur länge det är till nästa historia', () => {
    expect(omTid(4.2, 'sv')).toBe('Nästa historia om 4 minuter')
    expect(omTid(1, 'sv')).toBe('Nästa historia om en minut')
    expect(omTid(-0.3, 'sv')).toBe('Nästa historia strax')
    expect(omTid(3, 'en', 'framme')).toBe('Arriving in 3 minutes')
    expect(omTid(2, 'de')).toBe('Nächste Geschichte in 2 Minuten')
  })
  it('börjar vid Strömkajen och slutar i Vaxholm, åt båda hållen', () => {
    expect(kmVid(0, '55', 'ut')).toBe(0)
    expect(kmVid(55, '55', 'ut')).toBeCloseTo(LANGD_KM)
    expect(kmVid(0, '80', 'hem')).toBeCloseTo(LANGD_KM)
    expect(kmVid(80, '80', 'hem')).toBe(0)
  })
  it('räknar fram och tillbaka mellan tid och plats', () => {
    for (const m of [5, 20, 40]) expect(minutVid(kmVid(m, '55', 'ut'), '55', 'ut')).toBeCloseTo(m)
  })
  it('hittar linjen från en position på den', () => {
    const [lat, lng] = plats(10)
    const p = motLinjen(lat, lng)
    expect(p.km).toBeCloseTo(10, 1)
    expect(p.bortKm).toBeLessThan(0.01)
  })
  it('vänder höger och vänster på hemvägen', () => {
    const k = klipp('kastell')
    expect(vartTitta(k, 'sv', 'ut')).toBe('Till vänster')
    expect(vartTitta(k, 'sv', 'hem')).toBe('Till höger')
    expect(meningar(k, 'sv', 'hem')[0]).toContain(' till höger, ')
  })
  it('har varje historia med i planen, i ordning', () => {
    for (const r of ['ut', 'hem'] as const) for (const t of ['55', '80'] as const) {
      expect(PLAN[r][t].map(p => p[0]).sort()).toEqual(KLIPP.map(k => k.id).sort())
      const tider = PLAN[r][t].map(p => p[1])
      expect(tider).toEqual([...tider].sort((a, b) => a - b))
    }
  })
  it('spelar en historia där planen säger det', () => {
    const start = PLAN.ut['55'].find(p => p[0] === 'fjader')![1]
    expect(klippHar(kmVid(start, '55', 'ut'), 'ut', klipp('fjader'))).toBe(true)
    expect(klippHar(1, 'ut', klipp('fjader'))).toBe(false)
  })
  it('skriver årtal med siffror i bild', () => {
    expect(skrift('Nittonhundratre köptes ön av en grosshandlare.', 'sv')).toBe('1903 köptes ön av en grosshandlare.')
    expect(skrift('In nineteen ninety two it opened.', 'en')).toBe('In 1992 it opened.')
  })
  it('har bryggorna på linjen', () => {
    expect(RUTT.length).toBeGreaterThan(10)
    for (const b of BRYGGOR) expect(b.km).toBeLessThanOrEqual(LANGD_KM + 0.01)
  })
  it('rundar hörnen utan att lämna linjen', () => {
    for (let km = 0; km <= LANGD_KM; km += 0.5) {
      const [lat, lng] = mjukPlats(km)
      expect(motLinjen(lat, lng).bortKm).toBeLessThan(0.15)
      expect(Number.isFinite(mjukKurs(km))).toBe(true)
    }
  })
  it('räknar höger och framåt längs kursen', () => {
    const [lng, lat] = tillPunkt(59.36, 18.2, 0, 0, 1000)
    expect(lat).toBeCloseTo(59.36 + 1 / 111.32, 4)
    expect(lng).toBeCloseTo(18.2, 6)
    expect(tillPunkt(59.36, 18.2, 0, 100, 0)[0]).toBeGreaterThan(18.2)
  })
  it('har de nya platserna på rätt sida', () => {
    for (const k of FLER) {
      if (k.lat === undefined || k.lng === undefined || k.km === undefined) continue
      const [lat, lng] = mjukPlats(k.km)
      const v = Math.atan2((k.lng - lng) * Math.cos((lat * Math.PI) / 180), k.lat - lat) - mjukKurs(k.km)
      expect(Math.sin(v) >= 0 ? 'h' : 'v', k.id).toBe(k.sida)
    }
  })
  it('hinner klart med en historia innan nästa börjar', () => {
    for (const r of ['ut', 'hem'] as const) for (const t of ['55', '80'] as const) {
      PLAN[r][t].slice(0, -1).forEach(([id, start], i) => {
        expect(start + LJUDFILER[`sv-${id}-${r}`]!.sek / 60, `${r} ${t} ${id}`).toBeLessThan(PLAN[r][t][i + 1]![1])
      })
    }
  })
  it('har historierna jämnt över turen', () => {
    for (const r of ['ut', 'hem'] as const) for (const t of ['55', '80'] as const) {
      let slut = 0
      for (const [id, start] of [...PLAN[r][t], ['mål', Number(t)] as [string, number]]) {
        expect(start - slut, `${r} ${t} före ${id}`).toBeLessThan(9)
        slut = id === 'mål' ? start : start + langd(meningar(klipp(id), 'sv', r)) / 60
      }
    }
  })
  it('litar inte på en position som båten inte kan ha hunnit till', () => {
    expect(rimligt(null, 5, 0, 20)).toBe(true)
    expect(rimligt(null, 5, 0, 900)).toBe(false)
    expect(rimligt({ km: 5, vid: 0 }, 5.4, 60_000, 20)).toBe(true)
    expect(rimligt({ km: 5, vid: 0 }, 8, 60_000, 20)).toBe(false)
  })
  it('har en inspelning till varje historia på båda språken, med en tid per mening', () => {
    for (const k of KLIPP) for (const r of ['ut', 'hem'] as const) {
      for (const s of ['sv', 'en'] as const) expect(LJUDFILER[`${s}-${k.id}-${r}`]?.tider.length, `${s} ${k.id} ${r}`).toBe(meningar(k, s, r).length)
    }
  })
  it('skriver sidan mitt i meningen med liten bokstav', () => {
    expect(meningar(klipp('waldemar'), 'sv', 'ut')[0]).toContain(' till vänster?')
    expect(meningar(klipp('waldemar'), 'en', 'hem')[0]).toContain(' on your right?')
  })
  it('spelar varje ny historia på båten, åt båda hållen', () => {
    for (const r of ['ut', 'hem'] as const) for (const k of FLER) {
      if (k.km === undefined) continue
      const start = PLAN[r]['55'].find(p => p[0] === k.id)![1]
      expect(klippHar(kmVid(start + 0.05, '55', r), r, k), `${r} ${k.id}`).toBe(true)
    }
  })
  it('har barnspår till varje historia och stämpel till varje plats', () => {
    for (const k of KLIPP) {
      for (const r of ['ut', 'hem'] as const) expect(VAXHOLM_BARN[k.id]?.[r].text.length, k.id).toBeLessThanOrEqual(VAXHOLM_BARN[k.id]![r].tider.length)
      expect(BARN[k.id]?.en.length, k.id).toBeGreaterThan(0)
      if (k.lat !== undefined) expect(k.id in STAMPEL, k.id).toBe(true)
    }
  })
  it('hittar närmaste ö i en egen båt och pekar åt rätt håll', () => {
    const f = klipp('fjader')
    const lat = f.lat! - 0.002, lng = f.lng! - 0.008
    expect(iNarheten(lat, lng, 0, new Set(), KLIPP)).toMatchObject({ klipp: { id: 'fjader' }, sida: 'h' })
    expect(iNarheten(lat, f.lng! + 0.004, 0, new Set(), KLIPP)?.sida).toBe('v')
    // Rakt fram säger han inte vänster eller höger.
    expect(iNarheten(f.lat! - 0.004, f.lng!, 0, new Set(), KLIPP)?.klipp.id).not.toBe('fjader')
    // Ligger ön redan bakom båten är han tyst.
    expect(iNarheten(lat, lng, -Math.PI * 0.8, new Set(), KLIPP)?.klipp.id).not.toBe('fjader')
    expect(iNarheten(lat, lng, 0, new Set(['fjader']), KLIPP)?.klipp.id).not.toBe('fjader')
    expect(iNarheten(59, 18.9, 0, new Set(), KLIPP)).toBeNull()
    expect([hallFor(f, 'v'), hallFor(f, 'h')]).toEqual(['ut', 'hem'])
  })
  it('gör en kod med rätt storlek och säger till när texten är för lång', () => {
    const m = qrRutor('https://svalla.se/ombord?q=biljett')
    expect(m.length).toBe(29)
    expect(m.every(r => r.length === 29)).toBe(true)
    expect(() => qrRutor('x'.repeat(200))).toThrow()
  })
  it('vet vilken sida ön ligger på', () => {
    expect(sidaFor(klipp('fjader'), 'ut')).toBe('v')
    expect(sidaFor(klipp('fjader'), 'hem')).toBe('h')
  })
})

describe('kursen i egen båt', () => {
  const norrut = (m: number) => ({ latitude: 59 + m / 111_195, longitude: 18.5 })
  it('litar på telefonens kurs när båten rör sig, men inte när den ligger still', () => {
    const m = { fran: null, kurs: null }
    expect(egenKurs(m, { ...norrut(0), heading: 90, speed: 0.2, accuracy: 5 })).toBeNull()
    expect(egenKurs(m, { ...norrut(1), heading: 90, speed: 5, accuracy: 5 })).toBeCloseTo(Math.PI / 2)
  })
  it('väntar längre med att räkna kursen när positionen är dålig', () => {
    const bra = { fran: null, kurs: null }, dalig = { fran: null, kurs: null }
    egenKurs(bra, { ...norrut(0), accuracy: 5 }); egenKurs(dalig, { ...norrut(0), accuracy: 40 })
    expect(egenKurs(bra, { ...norrut(80), accuracy: 5 })).toBeCloseTo(0)
    expect(egenKurs(dalig, { ...norrut(80), accuracy: 40 })).toBeNull()
    expect(egenKurs(dalig, { ...norrut(210), accuracy: 40 })).toBeCloseTo(0)
  })
})
