// SMHI:s vädersymbol (Wsymb2, 1–27) → ikon och svensk text. Egen fil utan
// nätverkskod, så att klientkomponenter kan använda den. Se src/lib/smhi.ts.
//
// KÄLLA: https://opendata.smhi.se/metfcst/snow1gv1/parameters — tabellen
// "Weather Symbol", värdena 1–27 (läst 2026-12-05).

/** SMHI:s villkor (CC BY 4.0): SMHI ska anges som källa. */
export const SMHI_KALLA = 'SMHI'

export type VaderIkon = 'sun' | 'moon' | 'cloud' | 'fog' | 'rain' | 'snow'

/**
 * SMHI:s vädersymbol → ikon och svensk text. Texterna är översatta från SMHI:s
 * engelska tabell (parameters-sidan, läst 2026-12-05). Ikonerna följer samma
 * val som den tidigare tabellen för Open-Meteos koder: halvklart = sol,
 * åska = moln, okänd = moln.
 */
export function smhiSymbol(symbol: number, isDay: boolean): { icon: VaderIkon; text: string } {
  switch (symbol) {
    case 1: return { icon: isDay ? 'sun' : 'moon', text: isDay ? 'Klart' : 'Klar natt' }
    case 2: return { icon: 'sun', text: 'Nästan klart' }
    case 3: return { icon: 'sun', text: 'Växlande molnighet' }
    case 4: return { icon: 'sun', text: 'Halvklart' }
    case 5: return { icon: 'cloud', text: 'Molnigt' }
    case 6: return { icon: 'cloud', text: 'Mulet' }
    case 7: return { icon: 'fog', text: 'Dimma' }
    case 8: return { icon: 'rain', text: 'Lätta regnskurar' }
    case 9: return { icon: 'rain', text: 'Regnskurar' }
    case 10: return { icon: 'rain', text: 'Kraftiga regnskurar' }
    case 11: return { icon: 'cloud', text: 'Åskväder' }
    case 12: return { icon: 'rain', text: 'Lätta byar av snöblandat regn' }
    case 13: return { icon: 'rain', text: 'Byar av snöblandat regn' }
    case 14: return { icon: 'rain', text: 'Kraftiga byar av snöblandat regn' }
    case 15: return { icon: 'snow', text: 'Lätta snöbyar' }
    case 16: return { icon: 'snow', text: 'Snöbyar' }
    case 17: return { icon: 'snow', text: 'Kraftiga snöbyar' }
    case 18: return { icon: 'rain', text: 'Lätt regn' }
    case 19: return { icon: 'rain', text: 'Regn' }
    case 20: return { icon: 'rain', text: 'Kraftigt regn' }
    case 21: return { icon: 'cloud', text: 'Åska' }
    case 22: return { icon: 'rain', text: 'Lätt snöblandat regn' }
    case 23: return { icon: 'rain', text: 'Snöblandat regn' }
    case 24: return { icon: 'rain', text: 'Kraftigt snöblandat regn' }
    case 25: return { icon: 'snow', text: 'Lätt snöfall' }
    case 26: return { icon: 'snow', text: 'Snöfall' }
    case 27: return { icon: 'snow', text: 'Kraftigt snöfall' }
    default: return { icon: 'cloud', text: 'Okänt väder' }
  }
}

