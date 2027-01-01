/**
 * Orden i planerarens rad om passager och broar (src/lib/passageText.ts).
 * Raderna i testerna är de servern skickar för riktiga rutter.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { passageRubrik, passageSammanfattning, passageUppmaning, type PassageRad } from './passageText'
import { passagerLangsRutt, tillKlient } from './farbaraPassager'

const RUTTER = (JSON.parse(readFileSync(join(__dirname, 'data', 'precomputed-routes.json'), 'utf8')) as {
  routes: Array<{ id: string; waypoints: Array<[number, number]> | null }>
}).routes
const rader = (id: string): PassageRad[] => passagerLangsRutt(RUTTER.find(r => r.id === id)!.waypoints).map(tillKlient)

const bro = (namn: string, hojd: number | null): PassageRad =>
  ({ namn, maxDjupM: null, segelfriHojdM: hojd, broMedOkandHojd: hojd === null ? namn : null, bro: true })
const sund = (namn: string, djup: number | null, hojd: number | null): PassageRad =>
  ({ namn, maxDjupM: djup, segelfriHojdM: hojd, broMedOkandHojd: null, bro: false })

describe('rubriken', () => {
  it('bara passager: som förut', () => {
    expect(passageRubrik([sund('a', 2, null)])).toBe('1 trång passage')
    expect(passageRubrik([sund('a', 2, null), sund('b', null, 29)])).toBe('2 trånga passager')
  })
  it('bara broar: broar, inte trånga passager', () => {
    expect(passageRubrik([bro('Västerbron', null)])).toBe('1 bro på vägen')
    expect(passageRubrik([bro('Järnvägsbron över Stäketsundet', 15.2), bro('Motorvägsbron (E 18) över Stäketsundet', 25.6)])).toBe('2 broar på vägen')
  })
  it('båda: var för sig', () => {
    expect(passageRubrik([sund('a', 2, null), bro('b', null)])).toBe('1 trång passage och 1 bro')
    expect(passageRubrik([sund('a', 2, null), sund('c', 3, null), bro('b', null), bro('d', 18.8)])).toBe('2 trånga passager och 2 broar')
  })
  it('ett äldre svar utan fältet bro räknas som passager', () => {
    expect(passageRubrik([{ namn: 'a', maxDjupM: 2, segelfriHojdM: null }])).toBe('1 trång passage')
  })
})

describe('sammanfattningen', () => {
  it('snävaste djupet och lägsta höjden', () => {
    expect(passageSammanfattning([sund('a', 2, null), sund('b', 1.5, 29)])).toBe('max 1,5 m djupgående · 29 m segelfri höjd')
    expect(passageSammanfattning([sund('a', null, 29), bro('b', 18.8)])).toBe('lägst 18,8 m segelfri höjd')
  })
  it('okänd höjd syns alltid, och säger hur många broar det gäller', () => {
    expect(passageSammanfattning([bro('a', null)])).toBe('okänd segelfri höjd')
    expect(passageSammanfattning([bro('a', null), bro('b', null)])).toBe('okänd segelfri höjd')
    expect(passageSammanfattning([bro('a', null), bro('b', 18.8)])).toBe('18,8 m segelfri höjd · 1 bro med okänd höjd')
    expect(passageSammanfattning([sund('s', 2, 2.7), bro('a', null), bro('b', null)])).toBe('max 2 m djupgående · 2,7 m segelfri höjd · 2 broar med okänd höjd')
  })
  it('ingenting att säga ger tom rad', () => {
    expect(passageSammanfattning([])).toBe('')
  })
  it('en bro som öppnas står för sig, så att den lägsta fasta bron syns', () => {
    const oppnas = (namn: string, hojd: number): PassageRad => ({ ...bro(namn, hojd), oppningsbarBro: { namn, oppettider: 'efter anmälan', kontakt: 'VHF kanal 14' } })
    expect(passageSammanfattning([bro('a', 24.4), bro('b', 25.2), oppnas('c', 12)])).toBe('lägst 24,4 m segelfri höjd · 1 öppningsbar bro (12 m stängd)')
    expect(passageSammanfattning([oppnas('c', 2.7)])).toBe('1 öppningsbar bro (2,7 m stängd)')
    expect(passageSammanfattning([oppnas('c', 2.7), oppnas('d', 12), bro('a', 15.2)])).toBe('15,2 m segelfri höjd · 2 öppningsbara broar (lägst 2,7 m stängda)')
  })
})

describe('uppmaningen', () => {
  it('under en bro är det höjden som räknas', () => {
    expect(passageUppmaning([bro('a', null)])).toContain('går under')
    expect(passageUppmaning([bro('a', null)])).toContain('segelfria höjden')
    expect(passageUppmaning([bro('a', null)])).not.toContain('djupet')
  })
  it('med en trång passage gäller djupet som förut', () => {
    expect(passageUppmaning([sund('a', 2, null)])).toContain('djupet varierar')
    expect(passageUppmaning([sund('a', 2, null)])).not.toContain('höjd')
    expect(passageUppmaning([sund('a', 2, null), bro('b', null)])).toContain('djup och segelfri höjd varierar')
  })
  it('en passage som bara har en höjd talar om höjd, inte om djup', () => {
    // Stäketsundet och Skurusundet har ingen djupgräns: förut stod "djupet varierar" ändå.
    expect(passageUppmaning([sund('a', null, 29)])).toContain('segelfria höjden')
    expect(passageUppmaning([sund('a', null, 29)])).not.toContain('djup')
    expect(passageUppmaning([sund('a', null, 2.7), bro('b', 15.2)])).not.toContain('djup')
    expect(passageUppmaning([sund('a', null, 29)])).toContain('där sjökortet anger den')
  })
})

describe('riktiga rutter', () => {
  it('Frihamnen till Bosön: Lidingöbroarna, ingen trång passage, och höjden står', () => {
    // Tom 2026-12-29 om just den här rutten: "Känns väldigt B att två gånger
    // i rad skriva att vi inte har info." Höjden är läst i sjökortet.
    const r = rader('frihamnen_to_boson')
    expect(r.map(x => x.bro)).toEqual([true])
    expect([passageRubrik(r), passageSammanfattning(r)]).toEqual(['1 bro på vägen', '4,3 m segelfri höjd'])
  })
  it('de tre rutterna som förut fick beskedet om okänd höjd får det inte längre', () => {
    // Hela mängden prövas i broar.test.ts (ingen rutt går under en bro utan läst höjd).
    for (const id of ['frihamnen_to_boson', 'boson_to_djuro', 'birka_to_flottvik']) expect(passageSammanfattning(rader(id)), id).not.toContain('okänd')
  })
  it('Bosön till Djurö: bron med läst höjd står med sin höjd', () => {
    const r = rader('boson_to_djuro')
    // Bron på Skarpövägen (3,5 m) är lägre än bron vid Djurö (18,8 m): det lägsta talet ska synas utan tryck.
    expect(passageSammanfattning(r)).toBe('lägst 3,5 m segelfri höjd')
    expect(passageRubrik(r)).toMatch(/bro/)
  })
  it('Birka till Flottvik: Stäketsundet är en passage, de två fasta broarna är broar och de två ledningarna är ledningar', () => {
    const r = rader('birka_to_flottvik')
    expect(r.filter(x => !x.bro).map(x => x.namn)).toContain('Stäketsundet')
    expect(r.filter(x => x.bro && !x.ledning).map(x => x.namn).sort()).toEqual(['Järnvägsbron över Stäketsundet', 'Motorvägsbron (E 18) över Stäketsundet'])
    expect(r.filter(x => x.ledning).map(x => x.namn).sort()).toEqual(['Luftledningen vid Färjudden', 'Luftledningen vid Tärnsund'])
    expect(passageRubrik(r)).toBe('1 trång passage, 2 broar och 2 luftledningar')
    // Svängbron öppnas. Den lägsta fasta bron är järnvägsbron.
    expect(passageSammanfattning(r)).toBe('lägst 15,2 m segelfri höjd · 1 öppningsbar bro (2,7 m stängd)')
    // Ingen rad på den här rutten har en djupgräns.
    expect(passageUppmaning(r)).toContain('segelfria höjden varierar')
    expect(passageUppmaning(r)).not.toContain('djup')
  })
  it('modulen drar inte med sig data till webbläsaren', () => {
    const kod = readFileSync(join(__dirname, 'passageText.ts'), 'utf8')
    expect(kod).not.toMatch(/^import /m)
  })
})
