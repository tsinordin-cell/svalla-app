import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { HANTVERKARE } from '@/app/o/hantverkare-data'
import { omritad } from './hantverkarBildfil'
import { innehallsruta, lasUppgifter, medBilder, nySokvag, senaste, vitaHorn, type Bildpost } from './hantverkarBildRegler'

const h = HANTVERKARE[0]!
const post = (p: Partial<Bildpost>): Bildpost => ({
  id: '1', slug: h.slug, typ: 'bild', url: 'https://x.supabase.co/a.jpg', alt: 'En brygga', foto: null, fokus: 50,
  ja_datum: '2026-12-28', dold_at: null, skapad_at: '2026-12-28T10:00:00Z', ...p,
})

describe('vilken bild som syns på kortet', () => {
  it('den nyaste raden gäller, per företag och typ', () => {
    const m = senaste([post({ id: 'gammal', skapad_at: '2026-12-01T00:00:00Z' }), post({ id: 'ny' }), post({ id: 'logga', typ: 'logga' })])
    expect(m.get(h.slug)?.bild?.id).toBe('ny')
    expect(m.get(h.slug)?.logga?.id).toBe('logga')
  })
  it('en dold bild väcker inte den äldre', () => {
    const m = senaste([post({ id: 'gammal', skapad_at: '2026-12-01T00:00:00Z' }), post({ dold_at: '2026-12-29T00:00:00Z' })])
    expect(medBilder(h, m.get(h.slug)).bild).toBeUndefined()
  })
  it('utan rader är företaget oförändrat', () => {
    expect(medBilder(h)).toBe(h)
    expect(medBilder(h, { logga: post({ typ: 'logga' }) })).toMatchObject({ logga: { ja: '2026-12-28' } })
  })
})

describe('uppgifterna', () => {
  const ok = { alt: ' Ny  brygga ', foto: '', fokus: 0, ja: '2026-12-27' }
  it('godtar en ifylld bild och städar texten', () => {
    expect(lasUppgifter('bild', ok, '2026-12-28')).toEqual({ uppgifter: { alt: 'Ny brygga', foto: null, fokus: 0, ja_datum: '2026-12-27' } })
  })
  it('kräver datum för företagets ja, även för loggan', () => {
    expect(lasUppgifter('logga', { ja: '' }, '2026-12-28')).toHaveProperty('fel')
    expect(lasUppgifter('logga', { ja: '2026-02-30' }, '2026-12-28')).toHaveProperty('fel')
    expect(lasUppgifter('logga', { ja: '2026-12-29' }, '2026-12-28')).toHaveProperty('fel')
    expect(lasUppgifter('logga', { ja: '2026-12-28' }, '2026-12-28')).toHaveProperty('uppgifter')
  })
  it('kräver beskrivning av bilden', () => {
    expect(lasUppgifter('bild', { ...ok, alt: ' ' }, '2026-12-28')).toHaveProperty('fel')
    expect(lasUppgifter('bild', { ...ok, fokus: 101 }, '2026-12-28')).toHaveProperty('fel')
  })
})

describe('filen', () => {
  it('får ett nytt namn varje gång', () => {
    expect(nySokvag('a-b', 'bild', 'x1', '2026-12-28')).toBe('hantverkare/a-b/bild-20261228-x1.jpg')
    expect(nySokvag('a-b', 'logga', 'x2', '2026-12-28')).not.toBe(nySokvag('a-b', 'logga', 'x3', '2026-12-28'))
  })
  it('skrivs aldrig över och raderas aldrig av rutten', () => {
    const kod = readFileSync(join(process.cwd(), 'src/app/api/admin/hantverkarbilder/route.ts'), 'utf8')
    expect(kod).toContain('upsert: false,')
    expect(kod).not.toMatch(/upsert:\s*true|\.remove\(|\.delete\(/)
  })
  it('bär inte med sig platsen, och står rätt', async () => {
    const original = await sharp({ create: { width: 80, height: 40, channels: 3, background: '#336699' } })
      .withExif({ IFD0: { Make: 'Provkamera' }, IFD3: { GPSLatitude: '59/1 19/1 0/1' } }).withMetadata({ orientation: 6 }).jpeg().toBuffer()
    expect((await sharp(original).metadata()).exif).toBeDefined()
    const bild = await sharp(await omritad('bild', original)).metadata()
    expect(bild.exif).toBeUndefined()
    expect([bild.width, bild.height]).toEqual([40, 80])
    const logga = await sharp(await omritad('logga', original)).metadata()
    expect(logga.exif).toBeUndefined()
    expect([logga.width, logga.height, logga.format]).toEqual([512, 512, 'webp'])
  })
})

describe('luften runt loggan', () => {
  const yta = (b: number, hojd: number, farg: (x: number, y: number) => number) => {
    const p = new Uint8ClampedArray(b * hojd * 4)
    for (let y = 0; y < hojd; y++) for (let x = 0; x < b; x++) p.set([farg(x, y), farg(x, y), farg(x, y), 255], (y * b + x) * 4)
    return p
  }
  it('hittar det som inte är vitt', () => {
    const p = yta(10, 6, (x, y) => (x >= 3 && x <= 6 && y >= 2 && y <= 3 ? 20 : 255))
    expect(vitaHorn(p, 10, 6)).toBe(true)
    expect(innehallsruta(p, 10, 6)).toEqual({ x: 3, y: 2, b: 4, h: 2 })
  })
  it('en vit logga ger ingen ruta, en färgad botten räknas inte som luft', () => {
    expect(innehallsruta(yta(4, 4, () => 255), 4, 4)).toBeNull()
    expect(vitaHorn(yta(4, 4, () => 60), 4, 4)).toBe(false)
  })
})
