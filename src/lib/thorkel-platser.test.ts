import { describe, it, expect } from 'vitest'
import { byggPlatslista, rensaLankar, platsUrl, platsRegion, sammaPlatsnamn, type PlatsRad } from './thorkel-platser'

const GRINDA_ID = '11111111-2222-3333-4444-555555555555'
const FINNHAMN_ID = '66666666-7777-8888-9999-000000000000'

const rad = (r: Partial<PlatsRad> & { id: string }): PlatsRad => ({
  name: null, island: null, type: 'restaurant', booking_url: null, opening_hours: null, endast_medlemmar: false, ...r,
})

describe('byggPlatslista', () => {
  const lista = byggPlatslista([
    rad({ id: FINNHAMN_ID, name: 'Finnhamns Krog', island: 'Finnhamn', booking_url: 'http://www.finnhamn.se', opening_hours: 'Juni till Augusti: dagligen 12 till 21.' }),
    rad({ id: GRINDA_ID, name: 'Grinda Wärdshus', island: 'Grinda', booking_url: 'https://grinda.se/mat-fest/wardshuset/' }),
    rad({ id: 'a', name: 'Bastu utan ö', island: null, type: 'sauna' }),
    rad({ id: 'b', name: '  ', island: 'Grinda' }),
    rad({ id: 'c', name: 'Klubbastun', island: 'Ängsö', type: 'sauna', endast_medlemmar: true }),
    rad({ id: 'd', name: 'Utö Värdshus', island: 'Utö', type: 'hotel', booking_url: 'https://utovardshus.se' }),
  ])

  const platsrader = lista.text.split('\n').filter(r => !r.startsWith('---'))

  it('hoppar över platser utan ö eller namn', () => {
    expect(lista.antal).toBe(4)
    expect(lista.idn.has('a')).toBe(false)
    expect(lista.idn.has('b')).toBe(false)
  })

  it('sorterar per ö och namn med svensk ordning (Å, Ä, Ö sist) inom en region', () => {
    const oar = platsrader.map(r => r.split(' (')[1]!.split(',')[0])
    expect(oar).toEqual(['Finnhamn', 'Grinda', 'Utö', 'Ängsö'])
  })

  it('tar med bokningslänk, öppettider, medlemsmärkning och säger ut när tider saknas', () => {
    expect(platsrader[1]).toBe(`Grinda Wärdshus (Grinda, krog): ${platsUrl(GRINDA_ID)} · Boka bord: https://grinda.se/mat-fest/wardshuset/ · Öppettider: saknas`)
    expect(platsrader[0]).toContain('Öppettider: Juni till Augusti: dagligen 12 till 21.')
    expect(platsrader[2]).toContain('(Utö, boende)')
    expect(platsrader[2]).toContain('Boka: https://utovardshus.se')
    expect(platsrader[3]).toContain('Endast för medlemmar')
    expect(lista.bokningslankar.has('https://grinda.se/mat-fest/wardshuset/')).toBe(true)
  })

  it('kortar långa öppettider', () => {
    const lang = byggPlatslista([rad({ id: 'e', name: 'Kafé', island: 'Möja', type: 'cafe', opening_hours: 'x '.repeat(200) })])
    const del = lang.text.split('Öppettider: ')[1]!
    expect(del.length).toBeLessThanOrEqual(120)
    expect(del.endsWith('…')).toBe(true)
  })

  it('grupperar per region med en rubrik, så att Thorkel ser var platsen ligger', () => {
    const regioner = byggPlatslista([
      rad({ id: 'f', name: 'Bastu Sandhamn', island: 'Sandhamn', type: 'sauna', latitude: 59.29, longitude: 18.91 }),
      rad({ id: 'g', name: 'Glamping på Birka', island: 'Björkö (Mälaren)', type: 'camping', latitude: 59.33, longitude: 17.5333 }),
      rad({ id: 'h', name: 'Solhem', island: 'Björkö', type: 'hotel', latitude: 57.74, longitude: 11.68 }),
      rad({ id: 'i', name: 'Käringö Krog', island: 'Käringön', type: 'restaurant', latitude: 58.11, longitude: 11.38 }),
    ]).text.split('\n')
    expect(regioner).toEqual([
      '--- Stockholms skärgård ---', expect.stringContaining('Bastu Sandhamn'),
      '--- Mälaren ---', expect.stringContaining('Glamping på Birka'),
      '--- Göteborgs skärgård ---', expect.stringContaining('Solhem (Björkö'),
      '--- Bohuslän ---', expect.stringContaining('Käringö Krog'),
    ])
  })
})

describe('platsRegion', () => {
  it('låter koordinaten gå före regionkoden', () => {
    expect(platsRegion({ latitude: 57.69, longitude: 11.69, archipelago_region: 'stockholm' })).toBe('Göteborgs skärgård')
  })
  it('faller tillbaka på regionkoden och sist på Övriga platser', () => {
    expect(platsRegion({ latitude: null, longitude: null, archipelago_region: 'bohuslan' })).toBe('Bohuslän')
    expect(platsRegion({ latitude: 56.2, longitude: 12.55, archipelago_region: 'oresund' })).toBe('Öresund')
    expect(platsRegion({ latitude: null, longitude: null, archipelago_region: null })).toBe('Övriga platser')
  })
})

describe('rensaLankar', () => {
  const tillatet = {
    platsIdn: new Set([GRINDA_ID]),
    bokningslankar: new Set(['https://grinda.se/mat-fest/wardshuset/']),
    oSlugs: new Set(['grinda']),
  }

  it('behåller länkar till platssidor ur listan, både /upptack och /platser', () => {
    const t = `[Grinda Wärdshus](${platsUrl(GRINDA_ID)}) och [samma](https://svalla.se/platser/${GRINDA_ID})`
    expect(rensaLankar(t, tillatet)).toBe(t)
  })

  it('stryker länkar till platser som inte finns i listan men behåller namnet', () => {
    expect(rensaLankar(`[Påhittad krog](${platsUrl(FINNHAMN_ID)})`, tillatet)).toBe('Påhittad krog')
  })

  it('behåller bokningslänkar ur listan och stryker andra externa länkar', () => {
    expect(rensaLankar('[Boka bord →](https://grinda.se/mat-fest/wardshuset/)', tillatet))
      .toBe('[Boka bord →](https://grinda.se/mat-fest/wardshuset/)')
    expect(rensaLankar('[Boka här](https://example.com/boka)', tillatet)).toBe('Boka här')
  })

  it('behåller ösidor som finns, med undersidor, och Svallas egna sidor', () => {
    const t = '[Grinda](/o/grinda) [Krogar](https://svalla.se/o/grinda/restauranger) [Planera](/planera) [Karta](https://svalla.se/karta?o=grinda)'
    expect(rensaLankar(t, tillatet)).toBe(t)
    expect(rensaLankar('[Okänd ö](/o/okand)', tillatet)).toBe('Okänd ö')
  })
})

describe('rensaLankar rättar ett felskrivet plats-id (batteriet 2026-12-13)', () => {
  const MUSEET = '5a5f3bb0-0fa1-4e70-8125-e7655247ca00'
  const KROGEN = '5a4a58b7-fcaf-47bc-981c-7f1be7a872cf'
  const HALLEN = 'f5dbe21b-add6-46c4-bb37-7973ab1157b8'
  const tillatet = {
    platsIdn: new Set([MUSEET, KROGEN, HALLEN]),
    bokningslankar: new Set<string>(),
    oSlugs: new Set<string>(),
    platsNamn: new Map([[MUSEET, 'Roland Svensson Museet'], [KROGEN, 'Grebbestadsgrannen Bistro & Bar'], [HALLEN, 'Möjahallen']]),
  }

  it('pekar om länken till platsen som bär etikettens namn', () => {
    expect(rensaLankar(`[Roland Svensson Museet](${platsUrl(KROGEN)})`, tillatet))
      .toBe(`[Roland Svensson Museet](${platsUrl(MUSEET)})`)
  })

  it('rör inte en länk vars etikett stämmer med platsen', () => {
    const t = `[bastun i Möjahallen](${platsUrl(HALLEN)})`
    expect(rensaLankar(t, tillatet)).toBe(t)
  })

  it('lämnar en allmän etikett som inte är något platsnamn', () => {
    const t = `[platssidan](${platsUrl(KROGEN)})`
    expect(rensaLankar(t, tillatet)).toBe(t)
  })

  it('sammaPlatsnamn tål diakriter och delnamn', () => {
    expect(sammaPlatsnamn('Möjahallen', 'Möjahallen bastu')).toBe(true)
    expect(sammaPlatsnamn('Roland Svensson Museet', 'Grebbestadsgrannen Bistro & Bar')).toBe(false)
  })
})
