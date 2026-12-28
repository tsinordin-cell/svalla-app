/**
 * Reglerna för märket och bilden på hantverkarkorten (2026-12-28).
 * Ligger utanför komponenten så att de går att testa utan React.
 */
import type { IconName } from '@/components/Icon'
import type { Yrke } from '@/app/o/hantverkare-data'

export const YRKE_IKON: Record<Yrke, IconName> = {
  snickare: 'hammer', totalentreprenad: 'hammer', elektriker: 'bolt',
  rormokare: 'faucet', brunnsborrning: 'faucet', malare: 'roller',
  murare: 'bricks', betong: 'bricks', taklaggare: 'roof', sotare: 'roof',
  markarbete: 'shovel', batmekaniker: 'wrench', dykare: 'mask', sjotransport: 'ship',
}

/**
 * Yrket som ikonen visar. I en lista för ett visst behov visas det yrke som
 * gjorde att företaget hamnade där: en byggfirma med egen båt får en båt under
 * "Behöver du få hit något?" och en hammare under "Behöver du hjälp med huset?".
 */
export function ikonYrke(yrken: Yrke[], behov?: Yrke[]): Yrke | undefined {
  return yrken.find(y => behov?.includes(y)) ?? yrken[0]
}

/** "Bild och logga från företaget." Bara det som faktiskt visas på kortet. */
export function bildRad(bild: boolean, logga: boolean, foto?: string): string {
  if (!bild && !logga) return ''
  const vad = bild && logga ? 'Bild och logga' : bild ? 'Bild' : 'Logga'
  return `${vad} från företaget.${bild && foto ? ` Foto: ${foto}.` : ''}`
}
