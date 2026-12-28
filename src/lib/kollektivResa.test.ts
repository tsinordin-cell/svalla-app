import { describe, it, expect } from 'vitest'
import { benSlag, dagEtikett, giltigPosition, utanSlagna, kombineraDit, kombineraHem, kommandeDagar, nastaSokdagar, plusMinuter, tidPaOn } from './kollektivResa'
import { tolkaAnkomster } from './trafiklab'
import { kollektivaMal, kollektivtMal } from './kollektivaMal'
import { ISLAND_TRANSIT, ISLAND_NO_TRANSIT } from './transit-stops'

const ben = (fromTime: string) => ({ fromTime, toTime: '', category: 'Färja', operator: null, line: null, fromName: '', toName: '', isWalk: false })

describe('tidPaOn', () => {
  it('räknar från ankomst till sista båtens avgång från ön', () => {
    expect(tidPaOn({ endTime: '11:05', startDate: '2026-12-19', endDate: '2026-12-19' }, { startDate: '2026-12-19', legs: [ben('15:40')] })).toBe(275)
  })
  it('är negativ när sista båten går innan man är framme', () => {
    expect(tidPaOn({ endTime: '16:00', startDate: '2026-12-19' }, { startDate: '2026-12-19', legs: [ben('15:40')] })).toBe(-20)
  })
  it('ger null utan hemresa eller när dagarna skiljer sig', () => {
    expect(tidPaOn({ endTime: '11:05', startDate: '2026-12-19' }, null)).toBeNull()
    expect(tidPaOn({ endTime: '11:05', startDate: '2026-12-19' }, { startDate: '2026-12-20', legs: [ben('15:40')] })).toBeNull()
  })
})

describe('giltigPosition', () => {
  it('tar Stockholm och Göteborg men inte Oslo eller nollpunkten', () => {
    expect(giltigPosition({ lat: 59.33, lng: 18.07 })).toBe(true)
    expect(giltigPosition({ lat: 57.7, lng: 11.97 })).toBe(true)
    expect(giltigPosition({ lat: 59.91, lng: 10.0 })).toBe(false)
    expect(giltigPosition({ lat: 0, lng: 0 })).toBe(false)
    expect(giltigPosition({ lat: NaN, lng: 18 })).toBe(false)
  })
})

describe('benSlag', () => {
  it('känner igen båt på catCode 8 och buss på kategorin', () => {
    expect(benSlag({ category: 'Länstrafik - Färja', catCode: '8' })).toBe('bat')
    expect(benSlag({ category: 'Länstrafik - Buss' })).toBe('buss')
    expect(benSlag({ category: 'Länstrafik - Tunnelbana' })).toBe('tunnelbana')
  })
})

describe('dagar', () => {
  it('ger i dag, i morgon och veckodag', () => {
    const d = kommandeDagar('2026-12-17', 3)
    expect(d).toEqual(['2026-12-17', '2026-12-18', '2026-12-19'])
    expect(dagEtikett(d[0]!, '2026-12-17')).toBe('I dag')
    expect(dagEtikett(d[1]!, '2026-12-17')).toBe('I morgon')
    expect(dagEtikett(d[2]!, '2026-12-17')).toBe('Lör 19 dec')
  })
})

describe('kollektivaMal', () => {
  it('har bara öar med verifierad brygga och ingen utan trafik', () => {
    const mal = kollektivaMal()
    expect(mal.length).toBeGreaterThan(40)
    for (const m of mal) {
      expect(ISLAND_TRANSIT[m.slug]).toBeTruthy()
      expect(ISLAND_NO_TRANSIT[m.slug]).toBeUndefined()
    }
    expect(kollektivtMal('grinda')?.avgangshamn).toBe('Stockholm Strömkajen')
    expect(kollektivtMal('finns-inte')).toBeNull()
  })
})

describe('kortHamn', async () => {
  const { kortHamn } = await import('./kollektivResa')
  it('kortar bara kända kajer', () => {
    expect(kortHamn('Stockholm Strömkajen')).toBe('Strömkajen')
    expect(kortHamn('Göteborg Saltholmen')).toBe('Saltholmen')
    expect(kortHamn('Stockholm Centralstation')).toBe('Stockholm C')
    expect(kortHamn('Nynäshamn färjeterminal')).toBe('Nynäshamn')
    expect(kortHamn('Slussen bussterminal')).toBe('Slussen')
    expect(kortHamn('Dalarö Hotellbryggan')).toBe('Dalarö')
    expect(kortHamn('Karlskrona Centralstation')).toBe('Karlskrona C')
  })
})

describe('rensaHallplats', async () => {
  const { rensaHallplats } = await import('./kollektivResa')
  it('tar bort kommunen men inget annat', () => {
    expect(rensaHallplats('Grinda Södra bryggan (Värmdö kn)')).toBe('Grinda Södra bryggan')
    expect(rensaHallplats('Stockholm Strömkajen')).toBe('Stockholm Strömkajen')
    expect(rensaHallplats('Vaxholm (Vaxholmen)')).toBe('Vaxholm (Vaxholmen)')
  })
})

describe('nastaSokdagar (2026-12-17)', () => {
  it('dagarna efter den valda, till och med en vecka från i dag', () => {
    expect(nastaSokdagar('2026-12-18', '2026-12-17')).toEqual(['2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'])
    expect(nastaSokdagar('2026-12-17', '2026-12-17')).toHaveLength(7)
  })
  it('tom när den valda dagen är den sista eller datumet är fel', () => {
    expect(nastaSokdagar('2026-12-24', '2026-12-17')).toEqual([])
    expect(nastaSokdagar('x', '2026-12-17')).toEqual([])
  })
})

describe('tolkaAnkomster (2026-12-17)', () => {
  it('bryggan där båten börjar, sorterat och utan dubbletter', () => {
    const ut = tolkaAnkomster([
      { time: '16:10:00', date: '2026-12-18', Product: [{ line: '28', operator: 'Waxholmsbolaget' }], Stops: { Stop: [{ name: 'Furusund brygga (Norrtälje kn)', depTime: '15:35:00', extId: '1' }, { name: 'Gräskö brygga', arrTime: '16:10:00', extId: '740034555' }] } },
      { time: '10:38:00', date: '2026-12-18', Product: [{ line: '28' }], origin: 'Furusund brygga' },
      { time: '10:38:00', date: '2026-12-18', Product: [{ line: '28' }], origin: 'Furusund brygga' },
      { time: '07:00:00', date: '2026-12-19', Product: [{ line: '28' }] },
    ], '740034555', '2026-12-18')
    expect(ut).toEqual([
      { line: '28', operator: null, fromName: 'Furusund brygga', fromId: null, fromTime: null, toTime: '10:38' },
      { line: '28', operator: 'Waxholmsbolaget', fromName: 'Furusund brygga (Norrtälje kn)', fromId: '1', fromTime: '15:35', toTime: '16:10' },
    ])
  })
})

describe('kombineraDit och kombineraHem (2026-12-17, Gräskö)', () => {
  const leg = (fromName: string, fromTime: string, toName: string, toTime: string, line: string, isWalk = false) =>
    ({ fromName, fromTime, toName, toTime, line, isWalk, category: isWalk ? 'Walk' : 'x', operator: null })
  const resa = (legs: ReturnType<typeof leg>[], date = '2026-12-22') => {
    const t = legs.filter(l => !l.isWalk)
    return { durationMin: 0, startTime: t[0]!.fromTime, startDate: date, endTime: t[t.length - 1]!.toTime, endDate: date, changes: 0, legs: t, allLegs: legs }
  }
  const buss = resa([leg('Stockholm', '06:26', 'Furusund färjeläge', '08:28', '634'), leg('Furusund färjeläge', '08:28', 'Furusund brygga', '08:40', '', true)])
  const buss2 = resa([leg('Stockholm', '13:14', 'Furusund färjeläge', '15:20', '634')])
  const bat = (fran: string, till: string) => resa([leg('Furusund brygga', fran, 'Gräskö brygga', till, '28')])

  it('varje båt får den senaste bussen som hinner fram, båtar som inte nås tas bort', () => {
    const ut = kombineraDit([buss2, buss], [bat('06:30', '06:45'), bat('10:03', '10:38'), bat('15:35', '16:10'), bat('15:22', '15:40')], '2026-12-22')
    expect(ut.map(t => `${t.startTime}-${t.endTime}`)).toEqual(['06:26-10:38', '13:14-16:10'])
    expect(ut[0]!.legs.map(l => l.line)).toEqual(['634', '28'])
    expect(ut[0]!.durationMin).toBe(252)
  })
  it('promenaden till bryggan räknas, marginalen gäller från den', () => {
    expect(kombineraDit([buss], [bat('08:44', '09:00')], '2026-12-22')).toEqual([])
    expect(kombineraDit([buss], [bat('08:45', '09:00')], '2026-12-22')).toHaveLength(1)
  })
  it('hemresan: sista båten och första resan vidare efter marginalen', () => {
    const hemBat = resa([leg('Gräskö brygga', '16:20', 'Furusund brygga', '16:55', '28')])
    const tidig = resa([leg('Furusund brygga', '16:57', 'Stockholm', '19:00', '634')])
    const sen = resa([leg('Furusund brygga', '17:10', 'Stockholm', '19:30', '634')])
    expect(kombineraHem(hemBat, [sen, tidig], '2026-12-22')?.legs.map(l => l.fromTime)).toEqual(['16:20', '17:10'])
    expect(kombineraHem(hemBat, [tidig], '2026-12-22')).toBeNull()
    expect(kombineraHem(null, [sen], '2026-12-22')).toBeNull()
  })
  it('en resa som startar samtidigt men kommer fram senare visas inte', () => {
    const tidig = resa([leg('Stockholm', '15:04', 'Furusund brygga', '17:00', '634')])
    const sen = resa([leg('Stockholm', '15:04', 'Furusund brygga', '18:05', '634')])
    const ut = kombineraDit([tidig, sen], [bat('17:10', '17:25'), bat('18:15', '18:50')], '2026-12-22')
    expect(ut.map(t => `${t.startTime}-${t.endTime}`)).toEqual(['15:04-17:25'])
  })
  it('utanSlagna: senare start och samma ankomst vinner, lika resor visas en gång', () => {
    const r = (a: string, b: string) => ({ startTime: a, endTime: b, startDate: '2026-12-22' })
    expect(utanSlagna([r('06:46', '09:15'), r('06:33', '09:15'), r('08:57', '12:25'), r('08:57', '12:25')])).toEqual([r('06:46', '09:15'), r('08:57', '12:25')])
  })
  it('plusMinuter passerar inte midnatt', () => {
    expect(plusMinuter('16:55', 5)).toBe('17:00')
    expect(plusMinuter('23:58', 5)).toBeNull()
  })
})

describe('startEtikett', () => {
  it('centralstationerna blir centrala staden, bryggorna som kortHamn', async () => {
    const { startEtikett } = await import('./kollektivResa')
    expect(startEtikett('Stockholm Centralstation')).toBe('centrala Stockholm')
    expect(startEtikett('Göteborg Centralstation')).toBe('centrala Göteborg')
    expect(startEtikett('Karlskrona Centralstation')).toBe('centrala Karlskrona')
    expect(startEtikett('Stockholm Strömkajen')).toBe('Strömkajen')
    expect(startEtikett('Nynäshamn färjeterminal')).toBe('Nynäshamn')
    expect(startEtikett('Slussen')).toBe('Slussen')
    expect(startEtikett('Stavsnäs vinterhamn')).toBe('Stavsnäs vinterhamn')
  })
})
