import { describe, it, expect } from 'vitest'
import { datumRad, arstid, kontrolleraOppettider, oppetManader, resmanad, manaderIText } from './fakta'

describe('datumRad', () => {
  it('ger svenskt datum och årstid, även när UTC-dygnet inte har bytt', () => {
    // 23.30 UTC den 31 december är redan nyårsdagen i Stockholm.
    const rad = datumRad(new Date('2026-12-31T23:30:00Z'))
    expect(rad).toContain('fredag 1 januari 2027')
    expect(rad).toContain('Det är vinter.')
    expect(rad).toContain('bara öppet på sommaren')
  })
  it('säger ingenting om stängda sommarställen på sommaren', () => {
    const rad = datumRad(new Date('2026-07-04T10:00:00Z'))
    expect(rad).toContain('lördag 4 juli 2026')
    expect(rad).not.toContain('bara öppet på sommaren')
  })
  it('delar året i fyra årstider', () => {
    expect([1, 3, 6, 9, 12].map(arstid)).toEqual(['vinter', 'vår', 'sommar', 'höst', 'vinter'])
  })
})

describe('kontrolleraOppettider', () => {
  const platser = [
    { name: 'Lotsen', opening_hours: 'Maj till september: 10–18.' },
    { name: "Bratten's Wärdshus", opening_hours: null },
    { name: 'Marstrands Wärdshus', opening_hours: 'Påsk till september, fredag–lördag 11.30-22' },
  ]

  it('stryker tider som inte står i platsens data (Lotsen 11–21 mot 10–18, testet 2026-12-12)', () => {
    const { text, struket } = kontrolleraOppettider('Prova Lotsen. Lotsen har öppet fre–lör 11–21 enligt Svalla. Ring innan.', platser)
    expect(struket).toHaveLength(1)
    expect(text).toBe('Prova Lotsen. Öppettiderna för Lotsen har jag inga säkra uppgifter om. Titta på platssidan och ring innan du åker. Ring innan.')
  })

  it('stryker "enligt Svalla" för en plats som saknar tider (Bratten\'s Wärdshus)', () => {
    const { text, struket } = kontrolleraOppettider("- [Bratten's Wärdshus](https://svalla.se/upptack/x) har öppet lördagar 12–16 enligt Svalla.", platser)
    expect(struket).toHaveLength(1)
    expect(text.startsWith('- Öppettiderna för Bratten\'s Wärdshus')).toBe(true)
  })

  it('låter rätt tider stå, oavsett skrivsätt', () => {
    const t = 'Lotsen har öppet 10-18 i maj. Marstrands Wärdshus har öppet 11:30–22:00 fredagar.'
    expect(kontrolleraOppettider(t, platser)).toEqual({ text: t, struket: [] })
  })

  it('rör inte meningar som inte handlar om öppettider eller inte nämner en plats', () => {
    const t = 'Båten går 10–11 från Saltholmen. Krogen på ön har öppet 11–21.'
    expect(kontrolleraOppettider(t, platser).struket).toEqual([])
  })

  it('behåller radbrytningar och följdfrågeraden', () => {
    const t = 'Lotsen har öppet 12–20.\n\nFÖLJDFRÅGOR: Ett | Två | Tre'
    const { text } = kontrolleraOppettider(t, platser)
    expect(text.endsWith('\n\nFÖLJDFRÅGOR: Ett | Två | Tre')).toBe(true)
  })
})

describe('månader i öppettider', () => {
  it('Jun–aug täcker juni till augusti', () => {
    expect([...oppetManader('Jun–aug: 12–24')!].sort((a, b) => a - b)).toEqual([6, 7, 8])
  })
  it('året runt och övrig tid begränsar inte', () => {
    expect(oppetManader('Restaurangen: dagligen från mitten av juni till mitten av september, övrig tid främst helger.')).toBeNull()
    expect(oppetManader('Öppet året runt')).toBeNull()
    expect(oppetManader(null)).toBeNull()
    expect(oppetManader('Mån–fre 11–14')).toBeNull()
  })
  it('intervall över årsskiftet', () => {
    expect([...oppetManader('nov–feb')!].sort((a, b) => a - b)).toEqual([1, 2, 11, 12])
  })
  it('mitten av juni till mitten av september', () => {
    expect([...oppetManader('Från mitten av juni till mitten av september')!].sort((a, b) => a - b)).toEqual([6, 7, 8, 9])
  })
  it('resmånad ur frågan, annars dagens', () => {
    const nu = new Date('2026-12-13T12:00:00Z')
    expect(resmanad('Helg på Utö i januari?', nu)).toBe(1)
    expect(resmanad('Vad ska jag göra på Marstrand en lördag?', nu)).toBe(12)
    expect(manaderIText('Marstrand i maj')).toEqual([5])
  })
})
