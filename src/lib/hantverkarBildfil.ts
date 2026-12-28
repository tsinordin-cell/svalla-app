import sharp from 'sharp'
import type { Bildtyp } from './hantverkarBildRegler'

/**
 * Ritar om filen en gång till på servern, efter webbläsaren. sharp tar inte med metadata,
 * så platsdata kan inte följa med ens om någon skickar originalet förbi sidan.
 */
export async function omritad(typ: Bildtyp, fil: Buffer): Promise<Buffer> {
  const s = sharp(fil, { limitInputPixels: 40_000_000 }).rotate().flatten({ background: '#ffffff' })
  return typ === 'bild'
    ? s.resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer()
    : s.resize({ width: 512, height: 512, fit: 'contain', background: '#ffffff' }).webp({ quality: 92 }).toBuffer()
}
