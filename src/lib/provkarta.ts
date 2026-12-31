/**
 * Påhittade landkartor för tester (2026-12-31). Används inte i drift.
 *
 * En provkarta har samma format som skripten under `scripts/` skriver, med
 * rutor som är 25 m på kartans egen breddgrad.
 */
import type { LandmaskData } from './landMask'

export const M_PER_GRAD = 111_320
export type Punkt = [number, number]

/** Åtta byte per post: två tal om 32 bitar, minsta byten först. Så packar skripten under `scripts/` lagren. */
export function packa(poster: Array<[number, number]>): string {
  const b = Buffer.alloc(poster.length * 8)
  poster.forEach(([x, y], i) => { b.writeUInt32LE(x, i * 8); b.writeUInt32LE(y, i * 8 + 4) })
  return b.toString('base64')
}

/** En karta om `rader` x `kolumner` rutor à 25 m med sydvästra hörnet i (s, w), och land där `land` svarar ja. */
export function provkarta(s: number, w: number, rader: number, kolumner: number, land: (r: number, k: number) => boolean): LandmaskData {
  const cellLat = 25 / M_PER_GRAD
  const cellLng = 25 / (M_PER_GRAD * Math.cos(((s + (rader * cellLat) / 2) * Math.PI) / 180))
  const bitar = new Uint8Array(Math.ceil((rader * kolumner) / 8))
  for (let r = 0; r < rader; r++) {
    for (let k = 0; k < kolumner; k++) {
      if (land(r, k)) { const i = r * kolumner + k; bitar[i >> 3] = bitar[i >> 3]! | (1 << (i & 7)) }
    }
  }
  const tomt = { rows: rader, cols: kolumner, data: '' }
  return {
    raster: { format: 'land-raster-v1', bbox: { s, w, n: s + rader * cellLat, e: w + kolumner * cellLng }, cellLat, cellLng, rows: rader, cols: kolumner, bits: Buffer.from(bitar).toString('base64') },
    passager: { passager: [] },
    zoner: { land: [], vatten: [] },
    finmask: tomt,
    strandmask: tomt,
    forbud: tomt,
    grund: { grund: [] },
  }
}
