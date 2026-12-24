import { describe, it, expect } from 'vitest'
import { hittaHamn, KUSTER, kustForHamn, normaliseraHamn, ortForHamn, sokHamn, vik } from './hamnval'
import { byggHamnval, lanForKommun, type HamnRad } from './hamnvalData'
import { KOMMUNLISTA } from './vaderOrtnamn'
import { GUIDE_VERSION } from './guidenForst'

const rad = (name: string, type: string, island: string | null, archipelago_region: string | null): HamnRad => ({ name, type, island, archipelago_region })

// Riktiga rader ur restaurants, lästa 2026-12-24.
const RADER: HamnRad[] = [
  rad('Vaxholms Gästhamn', 'harbor', 'Vaxholm', 'stockholm'),
  rad('Norrhamnen', 'harbor', 'Vaxholm', 'stockholm'),
  rad('Blynäsvikens båtklubb', 'harbor', 'Vaxholm', 'stockholm'),
  rad('Kyrkviken', 'harbor', 'Möja', 'stockholm'),
  rad('Halmstads Segelsällskap', 'harbor', 'Halmstad', 'halland'),
  rad('Strömstad Marina AB', 'harbor', 'Strömstad', 'bohuslan'),
  rad('Singö Camping', 'harbor', 'Singö', 'stockholm'),
  rad('Finnhamns naturreservat', 'harbor', 'Finnhamn', 'stockholm'),
  rad('Kryssarklubbens uthamn', 'harbor', 'Runmarö', 'stockholm'),
  rad('Huvudskär', 'harbor', 'Huvudskär', 'stockholm_sodra'),
  rad('Fårösunds lanthamn', 'harbor', null, 'gotland'),
  rad('Väderöarnas gästhamn', 'harbor', 'Storö, Väderöarna', 'bohuslan'),
  rad('Katthammarsviks gästhamn', 'harbor', 'Gotland', 'gotland'),
  rad('Skärhamns gästhamn', 'harbor', 'Skärhamn', 'bohuslan'),
  rad('Sand (Nämdö) brygga', 'harbor', 'Nämdö', 'stockholm'),
  rad('En krog', 'restaurant', 'Skärhamn', 'bohuslan'),
]
const full = byggHamnval(RADER)
const utanDatabas = byggHamnval([])
const namn = (q: string, lista = full) => sokHamn(lista, q).map(p => p.n)

describe('hamnlistan', () => {
  it('har varje genväg i sökningen, även när databasen inte svarar', () => {
    for (const lista of [full, utanDatabas]) for (const k of KUSTER) for (const g of k.genvagar) {
      expect(lista.some(p => p.n === g), g).toBe(true)
    }
  })
  it('täcker hela kusten', () => {
    for (const o of ['Haparanda', 'Luleå', 'Umeå', 'Gävle', 'Västervik', 'Kalmar', 'Karlskrona', 'Ystad', 'Malmö', 'Varberg', 'Göteborg', 'Strömstad', 'Karlstad', 'Ven', 'Fårö'])
      expect(hittaHamn(utanDatabas, o)?.n, o).toBe(o)
  })
  it('hittar alla hemmahamnar i databasen som är orter vi känner till', () => {
    for (const o of ['Stockholm', 'Vaxholm', 'Dalarö', 'Sandhamn', 'Stavsnäs', 'Ingarö', 'Västerås', 'Saltsjöbaden', 'Smögen', 'Bosön', 'Gålö', 'Värmdö', 'Nynäshamn', 'sollenkroka', 'Göteborg', 'Tyresö', 'Nacka'])
      expect(hittaHamn(utanDatabas, o), o).not.toBeNull()
  })
  it('tar med båtklubbar men inte campingar, naturreservat och uthamnar', () => {
    const alla = full.map(p => p.n)
    expect(alla).toContain('Blynäsvikens båtklubb')
    expect(alla).toContain('Strömstad Marina')
    for (const n of ['Singö Camping', 'Finnhamns naturreservat', 'Kryssarklubbens uthamn', 'Storö, Väderöarna', 'En krog']) expect(alla).not.toContain(n)
  })
  it('listar öar som delar sida var för sig, och inga nationalparker', () => {
    const alla = full.map(p => p.n)
    for (const n of ['Agön', 'Kråkön', 'Flatön', 'Ängön', 'Hästholmen', 'Ytterön']) expect(alla).toContain(n)
    expect(alla.some(n => / och Kråkön|nationalpark|Kosterhavet/.test(n))).toBe(false)
  })
  it('har inga dubbletter och inga tomma namn', () => {
    for (const lista of [full, utanDatabas]) {
      const nycklar = lista.map(p => `${p.t === 'hamn' ? 'h' : 'o'}|${vik(p.n) === '' ? 'TOM' : p.n.toLowerCase()}|${p.t === 'hamn' ? p.o ?? '' : ''}`)
      expect(new Set(nycklar).size).toBe(nycklar.length)
      expect(lista.every(p => p.n.length >= 2 && p.n.length <= 60)).toBe(true)
    }
  })
  it('har samma hamn en gång, även när den finns i databasen och på en stor ös sida', () => {
    expect(full.filter(p => /^Skärhamns? gästhamn$/i.test(p.n)).length).toBe(1)
    expect(full.map(p => p.n)).toEqual(expect.arrayContaining(['Visby Gästhamn', 'Katthammarsviks gästhamn', 'Sand brygga']))
  })
  it('ger varje kommun rätt län', () => {
    const lan = lanForKommun()
    expect(KOMMUNLISTA.length).toBe(290)
    expect(new Set(lan.values()).size).toBe(21)
    expect(hittaHamn(full, 'Trosa')?.u).toBe('Södermanlands län')
    expect(lan.get('Karlskrona')).toBe('Blekinge län')
    expect(lan.get('Haparanda')).toBe('Norrbottens län')
    expect(lan.get('Malmö')).toBe('Skåne län')
    expect(lan.get('Strömstad')).toBe('Västra Götalands län')
    expect(lan.get('Hudiksvall')).toBe('Gävleborgs län')
    expect(lan.get('Oxelösund')).toBe('Södermanlands län')
  })
})

describe('sökningen', () => {
  it('visar orten före hamnarna på orten', () => {
    expect(namn('vaxh').slice(0, 2)).toEqual(['Vaxholm', 'Vaxholms Gästhamn'])
    expect(namn('vaxh')).toContain('Norrhamnen')
  })
  it('hittar utan prickar och ringar, mitt i namnet och på andra ordet', () => {
    expect(namn('vastervik')[0]).toBe('Västervik')
    expect(namn('segelsällskap')).toContain('Halmstads Segelsällskap')
    expect(namn('krona')).toContain('Karlskrona')
  })
  it('ger tomt för tomt och för det som inte finns', () => {
    expect(namn('')).toEqual([])
    expect(namn('   ')).toEqual([])
    expect(namn('xqzv')).toEqual([])
    expect(namn('%(')).toEqual([])
  })
})

describe('det som sparas', () => {
  it('rättar skiftläge men behåller fritext', () => {
    expect(normaliseraHamn('  åkersberga ')).toBe('Åkersberga')
    expect(normaliseraHamn('a')).toBe('')
    expect(hittaHamn(full, 'VASTERVIK')?.n).toBe('Västervik')
    expect(hittaHamn(full, 'Långsjövik')).toBeNull()
  })
  it('räknar hamnen till sin ort', () => {
    expect(ortForHamn(full, 'Vaxholms Gästhamn')).toBe(ortForHamn(full, 'vaxholm'))
    expect(ortForHamn(full, 'Långsjövik')).toBe('langsjovik')
    expect(ortForHamn(full, null)).toBe('')
  })
  it('öppnar kuststräckan där hamnen ligger', () => {
    expect(kustForHamn('Visby')).toBe('ost')
    expect(kustForHamn('')).toBe('stockholm')
  })
})

it('guiden visas inte igen för den som redan sett den', () => {
  // Bildsteget och hamnvalet (2026-12-24) är för nya konton. Höjs siffran får alla gå igenom guiden igen.
  expect(GUIDE_VERSION).toBe(3)
})
