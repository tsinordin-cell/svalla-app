import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const MAPP = 'public/ombord'
const filer = readdirSync(MAPP, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.mp3'))

/** Formen på varje ram: MPEG 1 lager 3, 44,1 kHz, mono, 80 kbit/s. En annan form går inte att sy ihop till ett spår. */
function fel(b: Uint8Array): string | null {
  let i = 0, ramar = 0
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) i = 10 + ((b[6]! & 127) << 21 | (b[7]! & 127) << 14 | (b[8]! & 127) << 7 | (b[9]! & 127))
  for (; i + 4 <= b.length; ramar++) {
    if (b[i] !== 0xff || (b[i + 1]! & 0xfe) !== 0xfa) return `ingen ram vid ${i}`
    if ((b[i + 2]! & 0x0c) !== 0) return 'inte 44,1 kHz'
    if (b[i + 3]! >> 6 !== 3) return 'inte mono'
    if (b[i + 2]! >> 4 !== 6) return 'inte 80 kbit/s'
    i += Math.floor((144_000 * 80) / 44_100) + ((b[i + 2]! >> 1) & 1)
  }
  return ramar > 20 ? null : 'för kort'
}

describe('ljudfilerna', () => {
  it('har alla samma form: 44,1 kHz, mono, 80 kbit/s', () => {
    expect(filer.length).toBeGreaterThan(300)
    expect(filer.map(f => [f, fel(new Uint8Array(readFileSync(join(MAPP, f))))]).filter(x => x[1])).toEqual([])
  })
})
