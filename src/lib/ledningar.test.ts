/**
 * Luftledningar över vattnet (2026-12-31).
 *
 * En kraftledning över ett sund stoppar en mast på samma sätt som en fast
 * bro. Till 2026-12-31 kände planeraren bara broar. MÄTT samma dag: 564 av de
 * 3 063 färdigräknade rutterna gick under en ledning, och ingen av dem fick
 * en rad om den.
 *
 * Testerna håller tre saker: att varje ledning i filerna har en läst höjd
 * eller är uttryckligen okänd, att en rutt under en ledning får en rad och
 * läggs om för en båt som inte går under, och att en kuststräcka inte kan
 * tas i drift medan sjökortet har ledningar som filen saknar läge för.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { KANDA_STRACKOR, LANDSORT_VASTERVIK, STOCKHOLMS_KUST, kuststrackor, medStrackor, tacker } from './kuststrackor'
import { allaBroar, allaHinder, allaLedningar, arFastBro, broarLangsRutt, type Ledning } from './broar'
import { forLagaPaVagen, okandaPaVagen, stangdFor, stangningsNyckel } from './hojdsokning'
import { broarSomPassager, tillKlient } from './farbaraPassager'
import { hojdBesked, okandHojdText, passageRubrik, passageSammanfattning, passageUppmaning, type PassageRad } from './passageText'
import fardiga from './data/precomputed-routes.json'

type Fil = {
  ledningar: Ledning[]
  strukna: Array<{ vid: number[]; plats: string; osm: string; skal: string }>
  saknarLage?: Array<{ plats: string; segelfriHojdM: number | null; kalla: string }>
}
const fil = (id: string): Fil => JSON.parse(readFileSync(
  join(process.cwd(), 'src', 'lib', 'data', ...(id === 'stockholm' ? [] : ['strackor', id]), 'ledningar.json'), 'utf8',
)) as Fil

type Vag = Array<[number, number]>
/** En kort väg tvärs över mitten av ett spann, 60 m lång. */
function tvars(p: number[]): Vag {
  const i = Math.max(0, Math.floor((p.length / 2 - 1) / 2)) * 2
  const lat1 = p[i]!, lng1 = p[i + 1]!, lat2 = p[i + 2]!, lng2 = p[i + 3]!
  const kx = 111_320 * Math.cos((lat1 * Math.PI) / 180)
  const dx = (lng2 - lng1) * kx, dy = (lat2 - lat1) * 111_320, l = Math.hypot(dx, dy)
  const mLat = (lat1 + lat2) / 2, mLng = (lng1 + lng2) / 2
  const nx = (-dy / l) * 30, ny = (dx / l) * 30
  return [[mLat - ny / 111_320, mLng - nx / kx], [mLat + ny / 111_320, mLng + nx / kx]]
}

const rutter = (fardiga as unknown as { routes: Array<{ validated: boolean; waypoints?: number[][] }> }).routes
  .filter(r => r.validated && r.waypoints && r.waypoints.length > 1)
  .map(r => r.waypoints!.map(q => [q[0]!, q[1]!] as [number, number]))

describe('luftledningar: filerna', () => {
  it('varje kuststräcka har sin fil, och varje ledning har namn, linje över sträckans vatten och höjd eller uttryckligen okänd höjd', () => {
    for (const s of KANDA_STRACKOR) {
      const f = fil(s.id)
      expect(s.broar().ledningar, s.id).toEqual(f.ledningar)
      expect(new Set(f.ledningar.map(l => l.namn)).size, s.id).toBe(f.ledningar.length)
      for (const l of f.ledningar) {
        expect(l.namn, l.namn).toMatch(/uftledning/)
        expect(l.linjer.length, l.namn).toBeGreaterThan(0)
        expect(l.hojdOkand, l.namn).toBe(l.segelfriHojdM === null)
        for (const p of l.linjer) {
          expect(p.length, l.namn).toBeGreaterThanOrEqual(4)
          expect(p.length % 2, l.namn).toBe(0)
          // Linjen går över vatten i sträckans karta: någon punkt var femte meter ligger inte på land.
          let vatten = false
          for (let j = 0; j + 3 < p.length && !vatten; j += 2) {
            const m = Math.hypot((p[j + 2]! - p[j]!) * 111_320, (p[j + 3]! - p[j + 1]!) * 111_320 * Math.cos((p[j]! * Math.PI) / 180))
            const n = Math.max(1, Math.ceil(m / 5))
            for (let i = 0; i <= n && !vatten; i++) {
              const lat = p[j]! + ((p[j + 2]! - p[j]!) * i) / n, lng = p[j + 1]! + ((p[j + 3]! - p[j + 1]!) * i) / n
              if (tacker(s, lat, lng) && !s.karta.pointOnLand(lat, lng)) vatten = true
            }
          }
          expect(vatten, `${l.namn}: linjen går inte över vatten i ${s.id}`).toBe(true)
        }
      }
    }
  }, 120_000)

  it('höjden är läst: källan har läsdatum, och talet står inom citattecken så som sjökortet skriver det', () => {
    for (const s of KANDA_STRACKOR) {
      for (const l of fil(s.id).ledningar) {
        expect(l.kalla, l.namn).toMatch(/läst 2026-\d\d-\d\d/)
        expect(l.kalla, l.namn).toMatch(/Läget ur OpenStreetMap \(väg \d+/)
        if (l.segelfriHojdM !== null) expect(l.kalla, l.namn).toContain(`"(${l.segelfriHojdM})"`)
        // En ledning utan höjd säger varför: sjökortet anger ingen, eller ingen källa har den.
        else expect(l.kalla, l.namn).toMatch(/anger ingen höjd|inget tal|utan eget tal|Ingen källa anger höjden/)
      }
    }
  })

  it('antalet ledningar per sträcka är låst, så att en ledning inte försvinner obemärkt', () => {
    const sthlm = fil('stockholm'), syd = fil('landsort-vastervik')
    expect(sthlm.ledningar.length).toBe(39)
    expect(sthlm.ledningar.filter(l => l.hojdOkand).map(l => l.namn).sort()).toEqual([
      'Luftledningarna vid Forsmarks kärnkraftverk', 'Luftledningen till Sundbyholme', 'Luftledningen vid Bergängen',
      'Luftledningen vid Roparören', 'Luftledningen över Kilsvikens mynning', 'Luftledningen över Rumpsaxvikar',
    ])
    expect(Math.min(...sthlm.ledningar.map(l => l.segelfriHojdM ?? Infinity))).toBe(2)
    expect(syd.ledningar.length).toBe(10)
    expect(syd.ledningar.filter(l => !l.hojdOkand).map(l => [l.namn, l.segelfriHojdM])).toEqual([
      ['Luftledningen vid Händelö', 25], ['Luftledningen vid Kardonholmen', 8], ['Luftledningen vid Askö by', 11],
      ['Luftledningen vid Bredvassa', 13], ['Luftledningen vid Lilla Risö', 13],
      ['Luftledningen vid bron mellan Ängelholm och Torrön', 5], ['Luftledningen vid Översö', 10],
    ])
  })

  it('ett ställe stryks bara med ett läst skäl, och står då inte kvar bland ledningarna', () => {
    const f = fil('stockholm')
    expect(f.strukna.length).toBe(6)
    for (const x of f.strukna) {
      expect(x.skal, x.plats).toMatch(/^Läst 2026-\d\d-\d\d: /)
      expect(x.skal, x.plats).toMatch(/sjökab(el|lar)|slutar vid str(anden|änderna)|ingen ledning över/)
      expect(x.osm, x.plats).toMatch(/^väg \d+$/)
      expect(f.ledningar.some(l => l.kalla.includes(x.osm.slice(4)) && l.linjer.some(p => Math.abs(p[0]! - x.vid[0]!) < 0.002 && Math.abs(p[1]! - x.vid[1]!) < 0.004)), x.plats).toBe(false)
    }
  })

  it('en kuststräcka i drift har ingen ledning som saknar läge', () => {
    // Sjökortet har ledningar som kartdatan saknar. De står i saknarLage med
    // sitt lästa tal tills läget är inlagt. Så länge listan inte är tom kan
    // en rutt gå under en sådan ledning utan ett ord, och sträckan får inte
    // tas i drift.
    for (const s of kuststrackor()) expect(fil(s.id).saknarLage ?? [], s.id).toEqual([])
    const syd = fil('landsort-vastervik').saknarLage!
    expect(syd.length).toBe(12)
    for (const x of syd) expect(x.kalla, x.plats).toMatch(/läst 2026-\d\d-\d\d/)
    expect(kuststrackor().some(s => s.id === 'landsort-vastervik')).toBe(false)
  })
})

describe('luftledningar: längs en rutt', () => {
  it('ledningarna räknas som fasta hinder med höjd, bredvid broarna', () => {
    expect(allaBroar().some(b => b.ledning)).toBe(false)
    expect(allaLedningar().length).toBe(39)
    expect(allaLedningar().every(l => l.ledning === true && arFastBro(l))).toBe(true)
    expect(allaHinder().length).toBe(allaBroar().length + 39)
    for (const l of allaLedningar()) expect(l.vid.length, l.namn).toBeGreaterThan(0)
  })

  it('ledningen i överlappet mellan två sträckor tas med en gång, i vilken ordning sträckorna än står', () => {
    for (const lista of [[STOCKHOLMS_KUST, LANDSORT_VASTERVIK], [LANDSORT_VASTERVIK, STOCKHOLMS_KUST]]) {
      medStrackor(lista, () => {
        const namn = allaLedningar().map(l => l.namn)
        expect(namn.length).toBe(48)
        expect(new Set(namn).size).toBe(48)
        const rumpsax = fil(lista[0]!.id).ledningar.find(l => l.namn === 'Luftledningen över Rumpsaxvikar')!
        expect(broarLangsRutt(tvars(rumpsax.linjer[0]!)).map(t => t.bro?.namn)).toEqual(['Luftledningen över Rumpsaxvikar'])
      })
    }
  })

  it('de färdigräknade rutterna går under nio ledningar, alla med läst höjd', () => {
    const per = new Map<string, number | null>()
    let under = 0
    for (const r of rutter) {
      const t = broarLangsRutt(r).filter(x => x.bro?.ledning)
      if (t.length > 0) under++
      for (const x of t) per.set(x.bro!.namn, x.bro!.segelfriHojdM)
    }
    expect(rutter.length).toBe(3063)
    expect(under).toBe(564)
    expect([...per].sort((a, b) => a[0].localeCompare(b[0], 'sv'))).toEqual([
      ['Luftledningen mellan Skeppsbacka och Göholmen', 30],
      ['Luftledningen vid Farstabron', 24],
      ['Luftledningen vid Färjudden', 16],
      ['Luftledningen vid Getholmen i Upplands-Bro', 24],
      ['Luftledningen vid Mårtens holme', 30],
      ['Luftledningen vid Sjöhagen', 22],
      ['Luftledningen vid Tärnsund', 26.5],
      ['Västra luftledningen vid Helgö', 35],
      ['Östra luftledningen vid Helgö', 35],
    ])
  }, 120_000)

  it('en väg under en ledning får en rad som säger ledning och har höjden', () => {
    const l = fil('stockholm').ledningar.find(x => x.namn === 'Luftledningen vid Mårtens holme')!
    for (const p of l.linjer) {
      const rader = broarSomPassager(tvars(p), []).map(tillKlient)
      expect(rader).toEqual([{
        namn: 'Luftledningen vid Mårtens holme', maxDjupM: null, skyltad: false, segelfriHojdM: 30, oppningsbarBro: null,
        broMedOkandHojd: null, bro: true, ledning: true, anmarkning: null, broNamn: null,
      }])
      expect(passageRubrik(rader)).toBe('1 luftledning på vägen')
      expect(passageSammanfattning(rader)).toBe('30 m segelfri höjd')
    }
  })

  it('varje spann av varje ledning ger en träff för en väg tvärs över det', () => {
    medStrackor([STOCKHOLMS_KUST, LANDSORT_VASTERVIK], () => {
      for (const s of KANDA_STRACKOR) {
        for (const l of fil(s.id).ledningar) {
          for (const p of l.linjer) expect(broarLangsRutt(tvars(p)).map(t => t.bro?.namn), l.namn).toContain(l.namn)
        }
      }
    })
  })

  it('en ledning med okänd höjd ger en rad som säger det, och stängs aldrig', () => {
    const l = fil('stockholm').ledningar.find(x => x.namn === 'Luftledningen över Kilsvikens mynning')!
    const vag = tvars(l.linjer[0]!)
    const rader = broarSomPassager(vag, []).map(tillKlient)
    expect(rader.map(r => [r.namn, r.segelfriHojdM, r.broMedOkandHojd, r.ledning])).toEqual([[l.namn, null, l.namn, true]])
    expect(okandHojdText(rader[0]!)).toBe(': vi känner inte ledningens höjd, och sjökortet anger den inte. Gå inte under med mast utan att veta att du går fri.')
    expect(passageSammanfattning(rader)).toBe('okänd segelfri höjd')
    expect(forLagaPaVagen(vag, 28)).toEqual([])
    expect(stangdFor(allaLedningar().find(x => x.namn === l.namn)!, 28)).toBe(false)
    // En omlagd väg under den får inte kallas lagd för båten: den räknas som ett ställe med okänd höjd.
    expect(okandaPaVagen(vag)).toBe(1)
    expect(okandaPaVagen(tvars(fil('stockholm').ledningar.find(x => x.namn === 'Luftledningen vid Mårtens holme')!.linjer[0]!))).toBe(0)
  })

  it('höjdvalet stänger en ledning som är för låg för båten, med samma marginal som för en bro', () => {
    const marten = allaLedningar().find(l => l.namn === 'Luftledningen vid Mårtens holme')!
    // 30 m ledning och 0,5 m marginal: 29,5 m går under, 29,6 m gör det inte.
    expect(stangdFor(marten, 14)).toBe(false)
    expect(stangdFor(marten, 29.5)).toBe(false)
    expect(stangdFor(marten, 29.6)).toBe(true)
    const vag = tvars(fil('stockholm').ledningar.find(l => l.namn === marten.namn)!.linjer[0]!)
    expect(forLagaPaVagen(vag, 14)).toEqual([])
    expect(forLagaPaVagen(vag, 29.6)).toEqual([marten])
    // Nyckeln för vilka hinder som är stängda har ledningarna med: 16 m vid Färjudden stänger för 16 m båt, inte för 15,5 m.
    expect(stangningsNyckel(15.5).split('|')).toContain('Norra luftledningen vid Edslösa')
    expect(stangningsNyckel(15.5).split('|')).not.toContain('Luftledningen vid Färjudden')
    expect(stangningsNyckel(16).split('|')).toContain('Luftledningen vid Färjudden')
  })
})

describe('luftledningar: orden', () => {
  const rad = (namn: string, hojd: number | null, mer: Partial<PassageRad> = {}): PassageRad =>
    ({ namn, maxDjupM: null, segelfriHojdM: hojd, bro: true, ...mer })
  const bro = rad('Västerbron', 24.4)
  const ledning = rad('Luftledningen vid Färjudden', 16, { ledning: true })
  const okand = rad('Luftledningen vid Roparören', null, { ledning: true, broMedOkandHojd: 'Luftledningen vid Roparören' })
  const sund: PassageRad = { namn: 'Skurusundet', maxDjupM: 3, segelfriHojdM: null }

  it('rubriken skiljer broar, luftledningar och trånga passager', () => {
    expect(passageRubrik([bro])).toBe('1 bro på vägen')
    expect(passageRubrik([ledning])).toBe('1 luftledning på vägen')
    expect(passageRubrik([ledning, okand])).toBe('2 luftledningar på vägen')
    expect(passageRubrik([bro, ledning])).toBe('1 bro och 1 luftledning på vägen')
    expect(passageRubrik([sund, bro])).toBe('1 trång passage och 1 bro')
    expect(passageRubrik([sund, sund, bro, bro, ledning])).toBe('2 trånga passager, 2 broar och 1 luftledning')
    expect(passageRubrik([sund, ledning])).toBe('1 trång passage och 1 luftledning')
    expect(passageRubrik([sund])).toBe('1 trång passage')
  })

  it('sammanfattningen säger vad det är som har okänd höjd', () => {
    expect(passageSammanfattning([bro, ledning])).toBe('lägst 16 m segelfri höjd')
    expect(passageSammanfattning([bro, okand])).toBe('24,4 m segelfri höjd · 1 luftledning med okänd höjd')
    expect(passageSammanfattning([bro, okand, okand, rad('Bro som saknas', null, { broMedOkandHojd: 'Bro som saknas' })]))
      .toBe('24,4 m segelfri höjd · 1 bro och 2 luftledningar med okänd höjd')
    expect(passageSammanfattning([bro, rad('Gamla bron', null, { broMedOkandHojd: 'Gamla bron' })])).toBe('24,4 m segelfri höjd · 1 bro med okänd höjd')
  })

  it('uppmaningen nämner ledningen där raderna gäller en ledning', () => {
    expect(passageUppmaning([ledning])).toMatch(/^Höjden gäller där sjökortet anger den, inte under hela ledningen\. /)
    expect(passageUppmaning([bro, ledning])).toMatch(/^Höjden gäller där sjökortet anger den, inte under hela bron eller ledningen\. /)
    expect(passageUppmaning([bro])).toMatch(/^Höjden gäller där sjökortet anger den, inte under hela bron\. /)
  })

  it('en bro utan känd höjd hänvisar till sjökortet, en ledning gör det inte', () => {
    expect(okandHojdText(rad('Gamla bron', null, { broMedOkandHojd: 'Gamla bron' }))).toBe(': vi känner inte brons segelfria höjd. Läs av den i sjökortet innan du går under med mast.')
    expect(okandHojdText({ namn: 'Pålsundet', maxDjupM: 2, segelfriHojdM: null, broMedOkandHojd: 'Gamla bron' }))
      .toBe(': vi känner inte Gamla brons segelfria höjd. Läs av den i sjökortet innan du går under med mast.')
    expect(okandHojdText(okand)).not.toMatch(/Läs av/)
  })

  it('beskedet om båtens höjd skriver ledningen med liten bokstav inne i meningen, och nämner ledningar i marginalen', () => {
    const b = hojdBesked({ batHojdM: 18, marginalM: 0.5, forLaga: [{ namn: 'Luftledningen vid Färjudden', segelfriHojdM: 16 }], undvikna: [], ingenVag: true, kmLangre: null })!
    expect(b.rubrik).toBe('Båten går inte under luftledningen vid Färjudden (16 m)')
    expect(b.text).toBe('Vi räknar med en båt som är 18 m hög och 0,5 m till godo under fasta broar och luftledningar. Vi hittar ingen annan väg dit.')
    const o = hojdBesked({ batHojdM: 18, marginalM: 0.5, forLaga: [], undvikna: [{ namn: 'Västra luftledningen vid Helgö', segelfriHojdM: 35 }, { namn: 'Västerbron', segelfriHojdM: 24.4 }], ingenVag: false, kmLangre: 3 })!
    expect(o.text).toBe('Den vanliga vägen går under västra luftledningen vid Helgö (35 m) och Västerbron (24,4 m), och där kommer båten inte under med 0,5 m till godo. Den här vägen är 3 km längre.')
  })
})
