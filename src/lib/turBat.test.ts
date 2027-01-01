import { describe, it, expect } from 'vitest'
import { turensBatar, turForBat, valdBat, type TurBat, type TurLinjer } from './turBat'
import type { PassageForKlient } from './farbaraPassager'

const bro = (namn: string, hojd: number | null, mer: Partial<PassageForKlient> = {}): PassageForKlient => ({
  namn, maxDjupM: null, skyltad: false, segelfriHojdM: hojd, oppningsbarBro: null,
  broMedOkandHojd: null, bro: true, ledning: false, anmarkning: null, broNamn: null, ...mer,
})

const KORT: [number, number][] = [[59.3, 18.1], [59.4, 18.3]]
const RUNT: [number, number][] = [[59.3, 18.1], [59.42, 18.2], [59.4, 18.3]]
const LANGT: [number, number][] = [[59.3, 18.1], [59.5, 18.2], [59.4, 18.3]]

/** En tur vars vanliga väg går under en bro på 3,5 m, med en väg runt som är 0,6 km längre. */
const TUR: TurLinjer = {
  vanlig: { path: KORT, km: 59.2, passager: [bro('Lågbron', 3.5)] },
  steg: [{ over: 3.5, path: RUNT, km: 59.8, passager: [] }],
}

describe('turensBatar', () => {
  it('ger båttyperna med turens egna ord, segelbåten först', () => {
    expect(turensBatar(['motorbåt', 'segelbåt', 'RIB'])).toEqual([
      { profil: 'segel', namn: 'Segelbåt' },
      { profil: 'motor', namn: 'Motorbåt, RIB' },
    ])
  })

  it('tar med kajak och hoppar över färdsätt vi inte har någon höjd för', () => {
    expect(turensBatar(['kajak', 'SUP'])).toEqual([{ profil: 'kajak', namn: 'Kajak' }])
    expect(turensBatar(['SUP'])).toEqual([])
    expect(turensBatar([])).toEqual([])
  })
})

describe('valdBat', () => {
  // VARFÖR: valet låg i komponenten utan test. En granskning 2026-12-30 lät
  // motorbåten få segelbåtens höjd och den sparade båttypen gälla också på
  // en tur som inte har den, och inget test föll.
  const SEGEL_MOTOR: TurBat[] = [{ profil: 'segel', namn: 'Segelbåt' }, { profil: 'motor', namn: 'Motorbåt' }]
  const HOJD = { segel: 14, motor: 3, kajak: 0.8 }

  it('den sparade båttypen gäller när turen har den, med den båttypens höjd', () => {
    expect(valdBat(SEGEL_MOTOR, 'motor', HOJD)).toEqual({ profil: 'motor', batHojdM: 3 })
    expect(valdBat(SEGEL_MOTOR, 'segel', HOJD)).toEqual({ profil: 'segel', batHojdM: 14 })
    expect(valdBat(SEGEL_MOTOR, 'motor', { ...HOJD, motor: 3.5 })).toEqual({ profil: 'motor', batHojdM: 3.5 })
  })

  it('en sparad båttyp som turen inte har ger turens första', () => {
    expect(valdBat(SEGEL_MOTOR, 'kajak', HOJD)).toEqual({ profil: 'segel', batHojdM: 14 })
    expect(valdBat([{ profil: 'kajak', namn: 'Kajak' }], 'motor', HOJD)).toEqual({ profil: 'kajak', batHojdM: 0.8 })
  })

  it('en tur utan känd båttyp räknas som för en segelbåt, vad som än är sparat', () => {
    expect(valdBat([], 'motor', HOJD)).toEqual({ profil: 'segel', batHojdM: 14 })
  })
})

describe('turForBat', () => {
  it('en båt som går under bron får den vanliga vägen, med bron på vägen och inget besked', () => {
    const v = turForBat(TUR, 3)
    expect(v.path).toBe(KORT)
    expect(v.km).toBe(59.2)
    expect(v.passager.map(p => p.namn)).toEqual(['Lågbron'])
    expect(v.forLaga).toEqual([])
    expect(v.besked).toBeNull()
  })

  it('en båt som inte går under bron får vägen runt, och beskedet säger varför', () => {
    const v = turForBat(TUR, 14)
    expect(v.path).toBe(RUNT)
    expect(v.km).toBe(59.8)
    expect(v.passager).toEqual([])
    expect(v.besked?.ton).toBe('info')
    expect(v.besked?.rubrik).toBe('Lagd för en båt som är 14 m hög')
    expect(v.besked?.text).toContain('Lågbron (3,5 m)')
    expect(v.besked?.text).toContain('1 km längre')
  })

  it('marginalen räknas: 3 m går under 3,5 m, 3,5 m gör det inte', () => {
    expect(turForBat(TUR, 3).path).toBe(KORT)
    expect(turForBat(TUR, 3.5).path).toBe(RUNT)
  })

  it('finns ingen väg runt ritas den vanliga vägen, med en varning som namnger bron', () => {
    const utan: TurLinjer = { vanlig: TUR.vanlig, steg: [{ over: 3.5, path: null, km: null, passager: [] }] }
    const v = turForBat(utan, 14)
    expect(v.path).toBe(KORT)
    expect(v.forLaga.map(p => p.namn)).toEqual(['Lågbron'])
    expect(v.besked?.ton).toBe('danger')
    expect(v.besked?.rubrik).toBe('Båten går inte under Lågbron (3,5 m)')
    expect(v.besked?.text).toContain('Vi hittar ingen annan väg dit.')
  })

  it('med två broar får varje båt vägen den går under', () => {
    const tva: TurLinjer = {
      vanlig: { path: KORT, km: 10, passager: [bro('Lågbron', 3.5)] },
      steg: [
        { over: 3.5, path: RUNT, km: 12, passager: [bro('Högbron', 12)] },
        { over: 12, path: LANGT, km: 20, passager: [] },
      ],
    }
    expect(turForBat(tva, 3).path).toBe(KORT)
    expect(turForBat(tva, 8).path).toBe(RUNT)
    expect(turForBat(tva, 8).passager.map(p => p.namn)).toEqual(['Högbron'])
    expect(turForBat(tva, 14).path).toBe(LANGT)
    expect(turForBat(tva, 14).besked?.text).toContain('10 km längre')
  })

  it('en väg runt som går under en bro utan känd höjd ger en varning, inte ett lugnande besked', () => {
    const okand: TurLinjer = {
      vanlig: TUR.vanlig,
      steg: [{ over: 3.5, path: RUNT, km: 59.8, passager: [bro('Bro vid 59,4000, 18,2000', null, { broMedOkandHojd: 'Bro vid 59,4000, 18,2000' })] }],
    }
    const v = turForBat(okand, 14)
    expect(v.besked?.ton).toBe('danger')
    expect(v.besked?.text).toContain('Vägen går ändå under en bro eller luftledning där vi inte känner höjden.')
  })

  it('en tur utan låga broar har inga steg och inget besked', () => {
    const fri: TurLinjer = { vanlig: { path: KORT, km: 6.7, passager: [] }, steg: [] }
    for (const h of [0.8, 3, 14, 28]) {
      expect(turForBat(fri, h).path).toBe(KORT)
      expect(turForBat(fri, h).besked).toBeNull()
    }
  })

  it('beskedet räknar skillnaden i hela kilometer, så som sträckorna står på sidan', () => {
    // Granskningen 2026-12-30: skillnaden räknades på decimalerna, så 59,4
    // mot 59,6 km (59 och 60 km på sidan) blev "ungefär lika lång", och 59,5
    // mot 60,4 km (60 km båda) blev "1 km längre".
    const med = (vanligKm: number, runtKm: number): string => turForBat({
      vanlig: { path: KORT, km: vanligKm, passager: [bro('Lågbron', 3.5)] },
      steg: [{ over: 3.5, path: RUNT, km: runtKm, passager: [] }],
    }, 14).besked!.text
    expect(med(59.4, 59.6)).toMatch(/Den här vägen är 1 km längre\./)
    expect(med(59.5, 60.4)).toMatch(/ungefär lika lång/)
    expect(med(59.5, 60.4)).not.toMatch(/km längre/)
    // Vägen runt kan vara kortare än den vanliga: MÄTT 2026-12-30 mellan
    // Strömkajen och Bosön, 18,5 km runt Lidingöbroarna mot 19,3 km under
    // dem. Båda står som 19 km på sidan, och då är de ungefär lika långa.
    expect(med(19.3, 18.5)).toMatch(/ungefär lika lång/)
    expect(med(19.6, 18.4)).toMatch(/Den här vägen är 2 km kortare\./)
    expect(med(19.6, 18.4)).not.toMatch(/längre/)
  })
})
