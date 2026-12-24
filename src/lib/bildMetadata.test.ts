import { describe, it, expect } from 'vitest'
import sharp, { type Sharp } from 'sharp'
import { bildFormat, utanMetadata } from './bildMetadata'

const EXIF = {
  IFD0: { Make: 'Provkamera', ImageDescription: 'HEMLIGT-IFD0' },
  IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '59/1 19/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '18/1 4/1 0/1' },
}
const XMP = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:exif="http://ns.adobe.com/exif/1.0/" exif:GPSLatitude="59,19N"/></rdf:RDF></x:xmpmeta>'

/** Ett mönster som inte är symmetriskt, så att en tappad vridning syns. */
function grund() {
  const w = 60, h = 40, d = Buffer.alloc(w * h * 3)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set([x * 4, y * 6, (x * y) % 256], (y * w + x) * 3)
  return sharp(d, { raw: { width: w, height: h, channels: 3 } })
}
const medAllt = (s: Sharp, orientation = 6) =>
  s.withExif(EXIF).withXmp(XMP).withMetadata({ orientation, icc: 'p3', exif: undefined })
const text = (b: Uint8Array) => Buffer.from(b).toString('latin1')
const pixlar = (b: Uint8Array) => sharp(b, { animated: true }).raw().toBuffer()
const u8 = (b: Buffer) => new Uint8Array(b)

const FALL: [string, () => Promise<Buffer>][] = [
  ['jpeg', () => medAllt(grund().jpeg({ quality: 90 })).withExifMerge(EXIF).toBuffer()],
  ['jpeg (progressiv)', () => medAllt(grund().jpeg({ progressive: true })).withExifMerge(EXIF).toBuffer()],
  ['webp', () => medAllt(grund().webp({ quality: 80 })).withExifMerge(EXIF).toBuffer()],
  ['png', () => medAllt(grund().png(), 1).withExifMerge(EXIF).toBuffer()],
]

describe('utanMetadata', () => {
  for (const [namn, gor] of FALL) {
    it(`${namn}: platsdata bort, bild, färgprofil och vridning kvar`, async () => {
      const fore = u8(await gor())
      const mFore = await sharp(fore).metadata()
      expect(mFore.exif, 'provbilden ska ha Exif').toBeTruthy()
      expect(text(fore)).toContain('HEMLIGT')

      const efter = utanMetadata(fore)!
      const mEfter = await sharp(efter).metadata()
      expect(text(efter)).not.toContain('HEMLIGT')
      expect(text(efter)).not.toContain('Provkamera')
      expect(text(efter)).not.toContain('GPS')
      expect(mEfter.xmp).toBeUndefined()
      expect(mEfter.format).toBe(mFore.format)
      expect(mEfter.icc).toEqual(mFore.icc)
      expect(mEfter.icc).toBeTruthy()
      expect(mEfter.orientation ?? 1).toBe(mFore.orientation ?? 1)
      expect((await pixlar(efter)).equals(await pixlar(fore))).toBe(true)
      expect(efter.length).toBeLessThan(fore.length)
      // En gång till ändrar ingenting.
      expect(utanMetadata(efter)).toEqual(efter)
    })
  }

  it('jpeg: det som ligger efter bilden följer inte med', async () => {
    const bild = u8(await grund().jpeg().toBuffer())
    const medSvans = new Uint8Array([...bild, ...Buffer.from('extrabild med GPS')])
    expect(utanMetadata(medSvans)).toEqual(utanMetadata(bild))
  })

  it('gif: kommentarer bort, rörelsen kvar', async () => {
    const ram = await grund().raw().toBuffer()
    const tva = Buffer.concat([ram, Buffer.from(ram).reverse()])
    const g = await sharp(tva, { raw: { width: 60, height: 80, channels: 3, pageHeight: 40 } }).gif({ loop: 0, delay: [100, 100] }).toBuffer()
    const start = 13 + (g[10]! & 0x80 ? 3 * (2 << (g[10]! & 7)) : 0)
    const fore = new Uint8Array([...g.subarray(0, start), 0x21, 0xfe, 7, ...Buffer.from('HEMLIGT'), 0, ...g.subarray(start)])
    const efter = utanMetadata(fore)!
    expect(text(efter)).not.toContain('HEMLIGT')
    expect((await sharp(efter, { animated: true }).metadata()).pages).toBe(2)
    expect((await pixlar(efter)).equals(await pixlar(u8(g)))).toBe(true)
  })

  it('ger null för HEIC, annat än bilder och avklippta filer', async () => {
    const heic = u8(Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic0000')]))
    expect(bildFormat(heic)).toBe('heic')
    expect(utanMetadata(heic)).toBeNull()
    expect(utanMetadata(u8(Buffer.from('<html>hej</html>')))).toBeNull()
    expect(utanMetadata(new Uint8Array())).toBeNull()
    for (const [, gor] of FALL) {
      const hel = u8(await gor())
      for (const n of [3, 20, 200, hel.length >> 1, hel.length - 3]) expect(utanMetadata(hel.slice(0, n))).toBeNull()
    }
  })
})
