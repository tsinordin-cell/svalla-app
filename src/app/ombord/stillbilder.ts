import type { Ljus } from './ljus'

/**
 * Färdiga bilder av hela kartan, en per linje och ljus. De syns tills den riktiga kartan är helt ritad.
 * Bilderna är tagna ur kartan själv: mitt i bilden ligger `c` och skalan är `z`. Ändras linjens väg eller kartans färger måste de tas om.
 */
export const STILL_PX = 1400
export const STILL: Record<string, { c: [lng: number, lat: number]; z: number }> = {
  vaxholm: { c: [18.217085, 59.35974], z: 10.45 },
  sandhamn: { c: [18.8106, 59.298245], z: 10.876 },
  /** Öarna i Stockholms skärgård, för /ombord/sverige. Tas om när en ö längst ut läggs till. */
  stockholm: { c: [18.49125, 59.2948], z: 7.415 },
  vrango: { c: [11.814375, 57.6166], z: 11.069 },
}
export const stillUrl = (linje: string, ljus: Ljus) => `/ombord/karta/${linje}-${ljus}.webp`
